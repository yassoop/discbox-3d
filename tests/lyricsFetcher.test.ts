import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Track } from '../shared/types.ts';
import {
  fetchAndCacheLyricsForTrack,
  parseLrc,
  type FetchLike,
} from '../electron/lyricsFetcher.ts';
import { findActiveLyricIndex } from '../src/scene/LyricsBoard3D.tsx';

function makeTrack(overrides?: Partial<Track>): Track {
  return {
    id: 'lyric-test-1',
    filePath: '/tmp/nonexistent/Be My Baby - The Ronettes.mp3',
    fileName: 'Be My Baby - The Ronettes.mp3',
    folderName: 'Sunnify',
    rootFolder: '/tmp/nonexistent',
    title: 'Be My Baby',
    artist: 'The Ronettes',
    album: 'Sunnify',
    duration: 160,
    mtimeMs: 1000,
    coverUrl: null,
    coverStatus: 'ready',
    ...overrides,
  };
}

describe('lyricsFetcher & LRC sync', () => {
  it('parses LRC timestamps, multi-timestamps, and [offset:ms]', () => {
    const lrc = [
      '[offset:1000]',
      '[00:10.50]First line',
      '[00:20.00][01:05.25]Chorus line',
    ].join('\n');

    const lines = parseLrc(lrc);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toEqual({ time: 9.5, text: 'First line' });
    expect(lines[1]).toEqual({ time: 19, text: 'Chorus line' });
    expect(lines[2]).toEqual({ time: 64.25, text: 'Chorus line' });

    expect(findActiveLyricIndex(lines, 5)).toBe(-1);
    expect(findActiveLyricIndex(lines, 10)).toBe(0);
    expect(findActiveLyricIndex(lines, 25)).toBe(1);
    expect(findActiveLyricIndex(lines, 70)).toBe(2);
  });

  it('fetches synced lyrics from LRCLIB and caches to disk for offline instant reuse', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'x360-lyrics-'));
    let calls = 0;

    const mockFetch: FetchLike = async (input) => {
      calls += 1;
      const url = String(input);
      if (url.includes('lrclib.net/api/get')) {
        return new Response(
          JSON.stringify({
            syncedLyrics: '[00:09.26]The night we met\n[00:13.40]I knew I needed you so',
            plainLyrics: 'The night we met\nI knew I needed you so',
            instrumental: false,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response('Not found', { status: 404 });
    };

    try {
      const track = makeTrack();
      const first = await fetchAndCacheLyricsForTrack(track, {
        lyricsDir: tmpDir,
        fetchImpl: mockFetch,
      });

      expect(first.synced).toBe(true);
      expect(first.source).toBe('lrclib');
      expect(first.lines).toHaveLength(2);
      expect(calls).toBe(1);

      // Second lookup reads straight from local disk cache without network
      const second = await fetchAndCacheLyricsForTrack(track, {
        lyricsDir: tmpDir,
        fetchImpl: mockFetch,
      });
      expect(second.lines).toHaveLength(2);
      expect(calls).toBe(1);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
