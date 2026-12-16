import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Track } from '../shared/types.ts';
import { LanTvServer } from '../electron/tvServer.ts';

describe('LanTvServer', () => {
  it('serves library JSON, covers, lyrics, and HTTP 206 Range audio for Android TV Box', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'x360-tvsrv-'));
    const distDir = path.join(tmpDir, 'dist');
    const coversDir = path.join(tmpDir, 'covers');
    const audioPath = path.join(tmpDir, 'sample.mp3');

    await fs.mkdir(distDir, { recursive: true });
    await fs.mkdir(coversDir, { recursive: true });
    await fs.writeFile(path.join(distDir, 'index.html'), '<html><body>TV OK</body></html>');
    await fs.writeFile(path.join(coversDir, 't1.jpg'), Buffer.alloc(64, 0xaa));
    await fs.writeFile(audioPath, Buffer.from('0123456789abcdefghij'));

    const track: Track = {
      id: 't1',
      filePath: audioPath,
      fileName: 'sample.mp3',
      folderName: 'Sunnify',
      rootFolder: tmpDir,
      title: 'Be My Baby',
      artist: 'The Ronettes',
      album: 'Sunnify',
      duration: 120,
      mtimeMs: 1,
      coverUrl: 'local-media://cover/t1.jpg',
      coverStatus: 'ready',
    };

    const server = new LanTvServer({
      distDir,
      coversDir,
      getTracks: () => [track],
      getTrackById: (id) => (id === 't1' ? track : undefined),
      getFolders: () => [tmpDir],
      getLyrics: async (id) => ({
        trackId: id,
        synced: true,
        instrumental: false,
        lines: [{ time: 1.5, text: 'Hello TV' }],
        plainText: 'Hello TV',
        source: 'lrclib',
      }),
      rescan: async () => {},
    });

    try {
      const status = await server.start(3688);
      expect(status.running).toBe(true);
      const base = `http://127.0.0.1:${status.port}`;

      const libRes = await fetch(`${base}/api/library`);
      expect(libRes.status).toBe(200);
      const libJson = (await libRes.json()) as { tracks: Track[] };
      expect(libJson.tracks[0].coverUrl).toBe('/media/cover/t1.jpg');

      const coverRes = await fetch(`${base}/media/cover/t1.jpg`);
      expect(coverRes.status).toBe(200);

      const audioRes = await fetch(`${base}/media/audio/t1`, {
        headers: { Range: 'bytes=0-9' },
      });
      expect(audioRes.status).toBe(206);
      expect(await audioRes.text()).toBe('0123456789');

      const lyricsRes = await fetch(`${base}/api/lyrics/t1`);
      expect(lyricsRes.status).toBe(200);
      const lyricsJson = (await lyricsRes.json()) as { lines: Array<{ text: string }> };
      expect(lyricsJson.lines[0].text).toBe('Hello TV');
    } finally {
      await server.stop();
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
