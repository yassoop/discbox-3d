import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Track } from '../shared/types.ts';
import {
  fetchAndCacheCoverForTrack,
  saveCustomCoverFile,
  upgradeSpotifyThumbnailToHD,
  type FetchLike,
} from '../electron/coverFetcher.ts';

function makeTrack(overrides?: Partial<Track>): Track {
  return {
    id: 'abc1234567890def',
    filePath: '/music/Be My Baby - The Ronettes.mp3',
    fileName: 'Be My Baby - The Ronettes.mp3',
    folderName: 'Sunnify',
    rootFolder: '/music',
    title: 'Be My Baby',
    artist: 'The Ronettes',
    album: 'Sunnify',
    duration: 160,
    mtimeMs: 1000,
    spotifyId: '2G2YzndIA6jeWFPBXhUjh5',
    coverUrl: null,
    coverStatus: 'pending',
    ...overrides,
  };
}

describe('coverFetcher', () => {
  it('upgrades Spotify 300x300 oEmbed URLs to 640x640 HD with fallback', () => {
    const urls = upgradeSpotifyThumbnailToHD(
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0260fc79eea7acba5248619f82'
    );
    expect(urls).toEqual([
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d0000b27360fc79eea7acba5248619f82',
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0260fc79eea7acba5248619f82',
    ]);
  });

  it('fetches via Spotify oEmbed HD first and caches bytes to coversDir', async () => {
    const tmpCovers = await fs.mkdtemp(path.join(os.tmpdir(), 'x360-covers-'));
    const fakeJpg = Buffer.alloc(1024, 0xff);
    const requestedUrls: string[] = [];

    const mockFetch: FetchLike = async (input) => {
      const url = String(input);
      requestedUrls.push(url);
      if (url.includes('open.spotify.com/oembed')) {
        return new Response(
          JSON.stringify({
            thumbnail_url: 'https://i.scdn.co/image/ab67616d00001e02abcdef',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (url === 'https://i.scdn.co/image/ab67616d0000b273abcdef') {
        return new Response(fakeJpg, {
          status: 200,
          headers: { 'content-type': 'image/jpeg' },
        });
      }
      return new Response('Not found', { status: 404 });
    };

    try {
      const track = makeTrack();
      const coverUrl = await fetchAndCacheCoverForTrack(track, {
        coversDir: tmpCovers,
        fetchImpl: mockFetch,
      });

      expect(coverUrl).toContain(`local-media://cover/${track.id}.jpg`);
      expect(requestedUrls).toContain('https://i.scdn.co/image/ab67616d0000b273abcdef');
      const saved = await fs.readFile(path.join(tmpCovers, `${track.id}.jpg`));
      expect(saved.length).toBe(1024);

      // Second call hits local disk cache without network
      requestedUrls.length = 0;
      const secondUrl = await fetchAndCacheCoverForTrack(track, {
        coversDir: tmpCovers,
        fetchImpl: mockFetch,
      });
      expect(secondUrl).toBe(`local-media://cover/${track.id}.jpg`);
      expect(requestedUrls).toHaveLength(0);
    } finally {
      await fs.rm(tmpCovers, { recursive: true, force: true });
    }
  });

  it('falls back to iTunes then Deezer XL artwork when earlier providers fail', async () => {
    const tmpCovers = await fs.mkdtemp(path.join(os.tmpdir(), 'x360-covers-dz-'));
    const fakeJpg = Buffer.alloc(1200, 0xbb);

    const mockFetch: FetchLike = async (input) => {
      const url = String(input);
      if (url.includes('open.spotify.com/oembed')) {
        return new Response('Not found', { status: 404 });
      }
      if (url.includes('itunes.apple.com/search')) {
        return new Response(JSON.stringify({ results: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.includes('api.deezer.com/search')) {
        return new Response(
          JSON.stringify({
            data: [{ album: { cover_xl: 'https://cdn-images.dzcdn.net/cover-1000.jpg' } }],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (url === 'https://cdn-images.dzcdn.net/cover-1000.jpg') {
        return new Response(fakeJpg, {
          status: 200,
          headers: { 'content-type': 'image/jpeg' },
        });
      }
      return new Response('Not found', { status: 404 });
    };

    try {
      const track = makeTrack({ id: 'deezer123' });
      const coverUrl = await fetchAndCacheCoverForTrack(track, {
        coversDir: tmpCovers,
        fetchImpl: mockFetch,
      });

      expect(coverUrl).toContain('local-media://cover/deezer123.jpg');
    } finally {
      await fs.rm(tmpCovers, { recursive: true, force: true });
    }
  });

  it('saves custom user cover images and cleans stale extensions', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'x360-custom-'));
    const coversDir = path.join(tmpDir, 'covers');
    const customSrc = path.join(tmpDir, 'my-art.png');
    try {
      await fs.mkdir(coversDir, { recursive: true });
      await fs.writeFile(path.join(coversDir, 'track42.jpg'), Buffer.from('old'));
      await fs.writeFile(customSrc, Buffer.from('new-png-bytes'));

      const url = await saveCustomCoverFile('track42', customSrc, coversDir);
      expect(url).toContain('local-media://cover/track42.png?v=');
      const files = await fs.readdir(coversDir);
      expect(files).toEqual(['track42.png']);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
