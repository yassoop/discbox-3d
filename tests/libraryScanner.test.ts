import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  parseFilenameMetadata,
  readSunnifyManifest,
  scanMusicFolders,
} from '../electron/libraryScanner.ts';

describe('libraryScanner', () => {
  it('parses Title - Artist filenames cleanly', () => {
    expect(parseFilenameMetadata('Be My Baby - The Ronettes.mp3')).toEqual({
      title: 'Be My Baby',
      artist: 'The Ronettes',
    });
    expect(parseFilenameMetadata('Feel Good Inc - Gorillaz, De La Soul.mp3')).toEqual({
      title: 'Feel Good Inc',
      artist: 'Gorillaz, De La Soul',
    });
    expect(parseFilenameMetadata('SoloTrack.mp3')).toEqual({
      title: 'SoloTrack',
      artist: 'Unknown Artist',
    });
  });

  it('reads .sunnify-manifest.jsonl and skips malformed lines', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'x360-manifest-'));
    try {
      await fs.writeFile(
        path.join(tmpDir, '.sunnify-manifest.jsonl'),
        [
          '{"id": "6OIC1huIZ1u93ymLNR4got", "file": "Yo Te Quiero Dar - La Mosca.mp3"}',
          'not-valid-json',
          '{"id": "36in1jDriTe1PQhU4iTKkv", "file": "Cha Cha Cha - La Mosca.mp3"}',
        ].join('\n'),
        'utf8'
      );

      const map = await readSunnifyManifest(tmpDir);
      expect(map.size).toBe(2);
      expect(map.get('Yo Te Quiero Dar - La Mosca.mp3')).toBe('6OIC1huIZ1u93ymLNR4got');
      expect(map.get('Cha Cha Cha - La Mosca.mp3')).toBe('36in1jDriTe1PQhU4iTKkv');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('scans folders, ignores unsupported formats, and attaches manifest Spotify IDs', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'x360-scan-'));
    const musicDir = path.join(tmpDir, 'PlaylistA');
    const coversDir = path.join(tmpDir, 'covers');
    const cacheFile = path.join(tmpDir, 'cache.json');
    try {
      await fs.mkdir(musicDir, { recursive: true });
      await fs.writeFile(path.join(musicDir, 'Dark Red - Steve Lacy.mp3'), Buffer.alloc(128));
      await fs.writeFile(path.join(musicDir, 'Unsupported.m4a'), Buffer.alloc(128));
      await fs.writeFile(
        path.join(musicDir, '.sunnify-manifest.jsonl'),
        '{"id": "3EaJDYha0KnX88JvDhL9oa", "file": "Dark Red - Steve Lacy.mp3"}\n',
        'utf8'
      );

      const tracks = await scanMusicFolders({
        folders: [tmpDir],
        coversDir,
        cacheFilePath: cacheFile,
      });

      expect(tracks).toHaveLength(1);
      expect(tracks[0].title).toBe('Dark Red');
      expect(tracks[0].artist).toBe('Steve Lacy');
      expect(tracks[0].spotifyId).toBe('3EaJDYha0KnX88JvDhL9oa');
      expect(tracks[0].coverStatus).toBe('pending');
      expect(tracks[0].folderName).toBe('PlaylistA');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
