import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { protocol } from 'electron';
import type { Track } from '../shared/types.ts';

const AUDIO_MIME_MAP: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
};

const IMAGE_MIME_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export function registerMediaProtocol(options: {
  getTrackById: (id: string) => Track | undefined;
  coversDir: string;
}): void {
  const { getTrackById, coversDir } = options;

  protocol.handle('local-media', async (request) => {
    try {
      const url = new URL(request.url);
      const resourceType = url.hostname;
      const rawKey = decodeURIComponent(url.pathname.replace(/^\/+/, ''));

      if (resourceType === 'cover') {
        const safeName = path.basename(rawKey);
        if (!safeName || safeName !== rawKey) {
          return new Response('Forbidden', { status: 403 });
        }
        const coverPath = path.join(coversDir, safeName);
        const data = await fsp.readFile(coverPath);
        const ext = path.extname(safeName).toLowerCase();
        return new Response(data, {
          status: 200,
          headers: {
            'Content-Type': IMAGE_MIME_MAP[ext] ?? 'image/jpeg',
            'Cache-Control': 'public, max-age=31536000, immutable',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      if (resourceType === 'audio') {
        const track = getTrackById(rawKey);
        if (!track) {
          return new Response('Track not found', { status: 404 });
        }

        const stat = await fsp.stat(track.filePath);
        const fileSize = stat.size;
        const ext = path.extname(track.filePath).toLowerCase();
        const contentType = AUDIO_MIME_MAP[ext] ?? 'application/octet-stream';
        const rangeHeader = request.headers.get('range');

        if (rangeHeader) {
          const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
          if (match) {
            const start = match[1] ? Number.parseInt(match[1], 10) : 0;
            const end = match[2]
              ? Math.min(Number.parseInt(match[2], 10), fileSize - 1)
              : fileSize - 1;

            if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
              return new Response('Range Not Satisfiable', {
                status: 416,
                headers: { 'Content-Range': `bytes */${fileSize}` },
              });
            }

            const chunkSize = end - start + 1;
            const nodeStream = fs.createReadStream(track.filePath, { start, end });
            const webStream = Readable.toWeb(nodeStream) as ReadableStream;

            return new Response(webStream, {
              status: 206,
              headers: {
                'Content-Type': contentType,
                'Content-Length': String(chunkSize),
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Access-Control-Allow-Origin': '*',
              },
            });
          }
        }

        const nodeStream = fs.createReadStream(track.filePath);
        const webStream = Readable.toWeb(nodeStream) as ReadableStream;
        return new Response(webStream, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Content-Length': String(fileSize),
            'Accept-Ranges': 'bytes',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      return new Response('Not found', { status: 404 });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}
