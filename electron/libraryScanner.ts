import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseFile } from 'music-metadata';
import type { Track } from '../shared/types.ts';

export const SUPPORTED_AUDIO_EXTENSIONS = new Set([
  '.mp3',
  '.flac',
  '.wav',
  '.ogg',
  '.opus',
]);

export function hashTrackPath(filePath: string): string {
  return crypto.createHash('sha1').update(filePath).digest('hex').slice(0, 16);
}

export function parseFilenameMetadata(fileName: string): { title: string; artist: string } {
  const base = path.basename(fileName, path.extname(fileName)).trim();
  const dashIdx = base.lastIndexOf(' - ');
  if (dashIdx > 0 && dashIdx < base.length - 3) {
    const left = base.slice(0, dashIdx).trim();
    const right = base.slice(dashIdx + 3).trim();
    if (left && right) {
      return { title: left, artist: right };
    }
  }
  return { title: base || 'Unknown Track', artist: 'Unknown Artist' };
}

export async function readSunnifyManifest(dirPath: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const manifestPath = path.join(dirPath, '.sunnify-manifest.jsonl');
  try {
    const raw = await fs.readFile(manifestPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as { id?: string; file?: string };
        if (parsed.id && parsed.file) {
          map.set(parsed.file, parsed.id);
        }
      } catch {
        // Ignore malformed lines in manifest
      }
    }
  } catch {
    // Manifest optional
  }
  return map;
}

interface DiscoveredFile {
  filePath: string;
  fileName: string;
  folderName: string;
  rootFolder: string;
  mtimeMs: number;
  spotifyId?: string;
}

async function walkAudioFiles(
  currentDir: string,
  rootFolder: string,
  results: DiscoveredFile[]
): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  const manifestMap = await readSunnifyManifest(currentDir);

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      await walkAudioFiles(fullPath, rootFolder, results);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!SUPPORTED_AUDIO_EXTENSIONS.has(ext)) continue;
      try {
        const stat = await fs.stat(fullPath);
        results.push({
          filePath: fullPath,
          fileName: entry.name,
          folderName: path.basename(currentDir),
          rootFolder,
          mtimeMs: stat.mtimeMs,
          spotifyId: manifestMap.get(entry.name),
        });
      } catch {
        // Skip unreadable file
      }
    }
  }
}

export async function findCachedCoverFile(
  coversDir: string,
  trackId: string
): Promise<string | null> {
  for (const ext of ['jpg', 'png', 'webp']) {
    const candidate = `${trackId}.${ext}`;
    try {
      await fs.access(path.join(coversDir, candidate));
      return candidate;
    } catch {
      // keep checking
    }
  }
  return null;
}

export function buildCoverMediaUrl(fileName: string, version?: number): string {
  return `local-media://cover/${encodeURIComponent(fileName)}${version ? `?v=${version}` : ''}`;
}

interface CachedLibraryFile {
  version: number;
  tracks: Record<string, Track>;
}

const CACHE_VERSION = 1;

export async function loadLibraryCache(cacheFilePath: string): Promise<Map<string, Track>> {
  try {
    const raw = await fs.readFile(cacheFilePath, 'utf8');
    const parsed = JSON.parse(raw) as CachedLibraryFile;
    if (parsed.version !== CACHE_VERSION || !parsed.tracks) {
      return new Map();
    }
    return new Map(Object.entries(parsed.tracks));
  } catch {
    return new Map();
  }
}

export async function saveLibraryCache(cacheFilePath: string, tracks: Track[]): Promise<void> {
  const map: Record<string, Track> = {};
  for (const t of tracks) {
    map[t.filePath] = t;
  }
  await fs.mkdir(path.dirname(cacheFilePath), { recursive: true });
  await fs.writeFile(
    cacheFilePath,
    JSON.stringify({ version: CACHE_VERSION, tracks: map }, null, 2),
    'utf8'
  );
}

export async function scanMusicFolders(options: {
  folders: string[];
  coversDir: string;
  cacheFilePath: string;
}): Promise<Track[]> {
  const { folders, coversDir, cacheFilePath } = options;
  await fs.mkdir(coversDir, { recursive: true });

  const previousCache = await loadLibraryCache(cacheFilePath);
  const discovered: DiscoveredFile[] = [];

  for (const folder of folders) {
    await walkAudioFiles(folder, folder, discovered);
  }

  // Deduplicate by filePath if overlapping folders were added
  const seenPaths = new Set<string>();
  const uniqueDiscovered = discovered.filter((d) => {
    if (seenPaths.has(d.filePath)) return false;
    seenPaths.add(d.filePath);
    return true;
  });

  const tracks: Track[] = [];

  for (const item of uniqueDiscovered) {
    const id = hashTrackPath(item.filePath);
    const cached = previousCache.get(item.filePath);
    const existingCoverFile = await findCachedCoverFile(coversDir, id);

    if (cached && Math.abs(cached.mtimeMs - item.mtimeMs) < 1) {
      const updatedTrack: Track = {
        ...cached,
        id,
        folderName: item.folderName,
        rootFolder: item.rootFolder,
        spotifyId: item.spotifyId ?? cached.spotifyId,
        coverUrl: existingCoverFile ? buildCoverMediaUrl(existingCoverFile) : null,
        coverStatus: existingCoverFile
          ? 'ready'
          : cached.coverStatus === 'missing'
            ? 'missing'
            : 'pending',
      };
      tracks.push(updatedTrack);
      continue;
    }

    const fallback = parseFilenameMetadata(item.fileName);
    let title = fallback.title;
    let artist = fallback.artist;
    let album = item.folderName;
    let duration = 0;
    let coverFile = existingCoverFile;

    try {
      const metadata = await parseFile(item.filePath, {
        duration: true,
        skipCovers: Boolean(coverFile),
      });
      if (metadata.common.title?.trim()) {
        title = metadata.common.title.trim();
      }
      if (metadata.common.artist?.trim()) {
        artist = metadata.common.artist.trim();
      } else if (metadata.common.artists?.length) {
        artist = metadata.common.artists.join(', ');
      }
      if (metadata.common.album?.trim()) {
        album = metadata.common.album.trim();
      }
      if (metadata.format.duration && Number.isFinite(metadata.format.duration)) {
        duration = metadata.format.duration;
      }

      if (!coverFile && metadata.common.picture && metadata.common.picture.length > 0) {
        const pic = metadata.common.picture[0];
        const ext = pic.format?.includes('png')
          ? 'png'
          : pic.format?.includes('webp')
            ? 'webp'
            : 'jpg';
        const outName = `${id}.${ext}`;
        await fs.writeFile(path.join(coversDir, outName), Buffer.from(pic.data));
        coverFile = outName;
      }
    } catch {
      // Fallback metadata already populated from filename
    }

    tracks.push({
      id,
      filePath: item.filePath,
      fileName: item.fileName,
      folderName: item.folderName,
      rootFolder: item.rootFolder,
      title,
      artist,
      album,
      duration,
      mtimeMs: item.mtimeMs,
      spotifyId: item.spotifyId,
      coverUrl: coverFile ? buildCoverMediaUrl(coverFile) : null,
      coverStatus: coverFile ? 'ready' : 'pending',
    });
  }

  tracks.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));

  await saveLibraryCache(cacheFilePath, tracks);
  return tracks;
}
