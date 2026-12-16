import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { Track, TrackLyrics } from '../shared/types.ts';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
};

export interface TvServerStatus {
  running: boolean;
  port: number;
  urls: string[];
}

export function getLanAddresses(): string[] {
  const nets = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(nets)) {
    if (!entries) continue;
    for (const iface of entries) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  return ips.length > 0 ? ips : ['127.0.0.1'];
}

function rewriteTrackForHttp(track: Track): Track {
  let coverUrl: string | null = null;
  if (track.coverUrl) {
    const match = /^local-media:\/\/cover\/(.+)$/.exec(track.coverUrl);
    coverUrl = match ? `/media/cover/${match[1]}` : track.coverUrl;
  }
  return {
    ...track,
    coverUrl,
  };
}

export class LanTvServer {
  private server: http.Server | null = null;
  private port = 3600;

  constructor(
    private readonly options: {
      distDir: string;
      coversDir: string;
      getTracks: () => Track[];
      getTrackById: (id: string) => Track | undefined;
      getFolders: () => string[];
      getLyrics: (trackId: string, forceRefresh?: boolean) => Promise<TrackLyrics>;
      rescan: () => Promise<void>;
    }
  ) {}

  getStatus(): TvServerStatus {
    const running = Boolean(this.server && this.server.listening);
    const urls = running
      ? getLanAddresses().map((ip) => `http://${ip}:${this.port}/?tv=1`)
      : [];
    return { running, port: this.port, urls };
  }

  async start(preferredPort = 3600): Promise<TvServerStatus> {
    if (this.server && this.server.listening) {
      return this.getStatus();
    }

    this.port = preferredPort;
    const server = http.createServer((req, res) => {
      void this.handleRequest(req, res);
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE' && preferredPort === 3600) {
          this.port = 3601;
          server.listen(this.port, '0.0.0.0', () => resolve());
        } else {
          reject(err);
        }
      });
      server.listen(this.port, '0.0.0.0', () => resolve());
    });

    this.server = server;
    return this.getStatus();
  }

  async stop(): Promise<TvServerStatus> {
    if (!this.server) return this.getStatus();
    const srv = this.server;
    this.server = null;
    await new Promise<void>((resolve) => srv.close(() => resolve()));
    return this.getStatus();
  }

  private async handleRequest(
    req: http.IncomingMessage,
    res: http.ServerResponse
  ): Promise<void> {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url ?? '/', `http://localhost:${this.port}`);
    const pathname = reqUrl.pathname;

    try {
      // 1. Library snapshot API
      if (pathname === '/api/library') {
        const tracks = this.options.getTracks().map(rewriteTrackForHttp);
        const body = JSON.stringify({
          tracks,
          folders: this.options.getFolders(),
          coverProgress: { total: 0, completed: 0, inFlight: 0, running: false },
        });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(body);
        return;
      }

      // 2. Rescan endpoint
      if (pathname === '/api/rescan' && req.method === 'POST') {
        await this.options.rescan();
        const tracks = this.options.getTracks().map(rewriteTrackForHttp);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(
          JSON.stringify({
            tracks,
            folders: this.options.getFolders(),
            coverProgress: { total: 0, completed: 0, inFlight: 0, running: false },
          })
        );
        return;
      }

      // 3. Lyrics API
      if (pathname.startsWith('/api/lyrics/')) {
        const trackId = decodeURIComponent(pathname.slice('/api/lyrics/'.length));
        const force = reqUrl.searchParams.get('refresh') === '1';
        const lyrics = await this.options.getLyrics(trackId, force);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(lyrics));
        return;
      }

      // 4. Cover Art Serving
      if (pathname.startsWith('/media/cover/')) {
        const raw = decodeURIComponent(pathname.slice('/media/cover/'.length));
        const safeName = path.basename(raw);
        if (!safeName || safeName !== raw) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        const coverPath = path.join(this.options.coversDir, safeName);
        const buf = await fsp.readFile(coverPath);
        const ext = path.extname(safeName).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] ?? 'image/jpeg',
          'Cache-Control': 'public, max-age=31536000, immutable',
        });
        res.end(buf);
        return;
      }

      // 5. Audio Streaming with Full HTTP Range (206) for Android TV Box seeking
      if (pathname.startsWith('/media/audio/')) {
        const trackId = decodeURIComponent(pathname.slice('/media/audio/'.length));
        const track = this.options.getTrackById(trackId);
        if (!track) {
          res.writeHead(404);
          res.end('Track not found');
          return;
        }
        const stat = await fsp.stat(track.filePath);
        const fileSize = stat.size;
        const ext = path.extname(track.filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] ?? 'audio/mpeg';
        const range = req.headers.range;

        if (range) {
          const match = /bytes=(\d*)-(\d*)/.exec(range);
          if (match) {
            const start = match[1] ? Number.parseInt(match[1], 10) : 0;
            const end = match[2]
              ? Math.min(Number.parseInt(match[2], 10), fileSize - 1)
              : fileSize - 1;
            if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
              res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
              res.end();
              return;
            }
            res.writeHead(206, {
              'Content-Type': contentType,
              'Content-Length': String(end - start + 1),
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Accept-Ranges': 'bytes',
            });
            fs.createReadStream(track.filePath, { start, end }).pipe(res);
            return;
          }
        }

        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': String(fileSize),
          'Accept-Ranges': 'bytes',
        });
        fs.createReadStream(track.filePath).pipe(res);
        return;
      }

      // 6. Static built dist/ frontend assets
      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolved = path.resolve(this.options.distDir, relPath);
      if (!resolved.startsWith(path.resolve(this.options.distDir))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      let fileToServe = resolved;
      try {
        const st = await fsp.stat(fileToServe);
        if (st.isDirectory()) {
          fileToServe = path.join(this.options.distDir, 'index.html');
        }
      } catch {
        fileToServe = path.join(this.options.distDir, 'index.html');
      }

      const data = await fsp.readFile(fileToServe);
      const ext = path.extname(fileToServe).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  }
}
