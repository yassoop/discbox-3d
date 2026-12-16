import fs from 'node:fs/promises';
import path from 'node:path';
import type { CoverProgress, CoverUpdateEvent, Track } from '../shared/types.ts';
import { buildCoverMediaUrl, findCachedCoverFile } from './libraryScanner.ts';

export type FetchLike = typeof fetch;

interface FetchCoverOptions {
  coversDir: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  forceRefetch?: boolean;
}

function cleanQuery(input: string): string {
  return input
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/feat\.|ft\.|slowed|sped up|acoustic|single ver|tiktok version|north african remix/gi, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
  url: string,
  fetchImpl: FetchLike,
  timeoutMs: number,
  retries = 2
): Promise<Response | null> {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'X360DiscPlayer/1.1',
        },
      });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) {
          await sleep(350 * Math.pow(2, attempt) + Math.random() * 200);
          continue;
        }
      }
      return res;
    } catch {
      clearTimeout(timer);
      if (attempt < retries) {
        await sleep(300 * Math.pow(2, attempt));
      }
    }
  }
  return null;
}

export function upgradeSpotifyThumbnailToHD(url: string): string[] {
  // Spotify oEmbed returns 300x300 (ab67616d00001e02); b273 is the crisp 640x640 HD master
  if (url.includes('ab67616d00001e02')) {
    return [url.replace('ab67616d00001e02', 'ab67616d0000b273'), url];
  }
  return [url];
}

export async function lookupSpotifyCoverUrls(
  spotifyId: string,
  fetchImpl: FetchLike,
  timeoutMs: number
): Promise<string[]> {
  const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
    `https://open.spotify.com/track/${spotifyId}`
  )}`;
  const res = await fetchWithRetry(oembedUrl, fetchImpl, timeoutMs, 2);
  if (!res || !res.ok) return [];
  try {
    const data = (await res.json()) as { thumbnail_url?: string };
    return data.thumbnail_url ? upgradeSpotifyThumbnailToHD(data.thumbnail_url) : [];
  } catch {
    return [];
  }
}

export async function lookupItunesCoverUrl(
  title: string,
  artist: string,
  fetchImpl: FetchLike,
  timeoutMs: number
): Promise<string | null> {
  const cleanTitle = cleanQuery(title);
  const cleanArtist = artist === 'Unknown Artist' ? '' : cleanQuery(artist.split(',')[0] ?? artist);
  const term = [cleanTitle, cleanArtist].filter(Boolean).join(' ').trim();
  if (!term) return null;

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    term
  )}&entity=song&limit=3`;
  const res = await fetchWithRetry(url, fetchImpl, timeoutMs, 1);
  if (!res || !res.ok) return null;
  try {
    const data = (await res.json()) as {
      results?: Array<{ artworkUrl100?: string; artworkUrl60?: string }>;
    };
    const raw = data.results?.[0]?.artworkUrl100 ?? data.results?.[0]?.artworkUrl60;
    if (!raw) return null;
    return raw.replace(/100x100bb|60x60bb/g, '600x600bb');
  } catch {
    return null;
  }
}

export async function lookupDeezerCoverUrl(
  title: string,
  artist: string,
  fetchImpl: FetchLike,
  timeoutMs: number
): Promise<string | null> {
  const cleanTitle = cleanQuery(title);
  const cleanArtist = artist === 'Unknown Artist' ? '' : cleanQuery(artist.split(',')[0] ?? artist);
  const query = [cleanTitle, cleanArtist].filter(Boolean).join(' ').trim();
  if (!query) return null;

  const url = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=3`;
  const res = await fetchWithRetry(url, fetchImpl, timeoutMs, 1);
  if (!res || !res.ok) return null;
  try {
    const data = (await res.json()) as {
      data?: Array<{
        album?: { cover_xl?: string; cover_big?: string; cover_medium?: string };
      }>;
    };
    const album = data.data?.[0]?.album;
    return album?.cover_xl ?? album?.cover_big ?? album?.cover_medium ?? null;
  } catch {
    return null;
  }
}

async function downloadFirstValidImage(
  candidateUrls: string[],
  trackId: string,
  coversDir: string,
  fetchImpl: FetchLike,
  timeoutMs: number
): Promise<string | null> {
  for (const remoteUrl of candidateUrls) {
    const imgRes = await fetchWithRetry(remoteUrl, fetchImpl, timeoutMs, 1);
    if (!imgRes || !imgRes.ok) continue;
    try {
      const contentType = imgRes.headers.get('content-type') ?? '';
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length < 512) continue;

      const ext = contentType.includes('png')
        ? 'png'
        : contentType.includes('webp')
          ? 'webp'
          : 'jpg';
      const fileName = `${trackId}.${ext}`;
      await fs.mkdir(coversDir, { recursive: true });
      // Remove any stale cover extension for this trackId
      for (const oldExt of ['jpg', 'png', 'webp']) {
        if (oldExt !== ext) {
          await fs.rm(path.join(coversDir, `${trackId}.${oldExt}`), { force: true });
        }
      }
      await fs.writeFile(path.join(coversDir, fileName), buf);
      return buildCoverMediaUrl(fileName, Date.now());
    } catch {
      // try next candidate
    }
  }
  return null;
}

export async function fetchAndCacheCoverForTrack(
  track: Track,
  options: FetchCoverOptions
): Promise<string | null> {
  const { coversDir, fetchImpl = fetch, timeoutMs = 7000, forceRefetch = false } = options;

  if (!forceRefetch) {
    const alreadyCached = await findCachedCoverFile(coversDir, track.id);
    if (alreadyCached) {
      return buildCoverMediaUrl(alreadyCached);
    }
  }

  // 1. Spotify oEmbed (HD 640x640 preferred -> 300x300 fallback)
  if (track.spotifyId) {
    const spotifyUrls = await lookupSpotifyCoverUrls(track.spotifyId, fetchImpl, timeoutMs);
    if (spotifyUrls.length > 0) {
      const saved = await downloadFirstValidImage(
        spotifyUrls,
        track.id,
        coversDir,
        fetchImpl,
        timeoutMs
      );
      if (saved) return saved;
    }
  }

  // 2. iTunes 600x600 fallback
  const itunesUrl = await lookupItunesCoverUrl(track.title, track.artist, fetchImpl, timeoutMs);
  if (itunesUrl) {
    const saved = await downloadFirstValidImage(
      [itunesUrl],
      track.id,
      coversDir,
      fetchImpl,
      timeoutMs
    );
    if (saved) return saved;
  }

  // 3. Deezer XL/Big fallback (great for phonk/remixes/international tracks)
  const deezerUrl = await lookupDeezerCoverUrl(track.title, track.artist, fetchImpl, timeoutMs);
  if (deezerUrl) {
    const saved = await downloadFirstValidImage(
      [deezerUrl],
      track.id,
      coversDir,
      fetchImpl,
      timeoutMs
    );
    if (saved) return saved;
  }

  return null;
}

export async function saveCustomCoverFile(
  trackId: string,
  sourceImagePath: string,
  coversDir: string
): Promise<string> {
  const raw = await fs.readFile(sourceImagePath);
  const extRaw = path.extname(sourceImagePath).toLowerCase().replace('.', '');
  const ext = extRaw === 'png' ? 'png' : extRaw === 'webp' ? 'webp' : 'jpg';
  await fs.mkdir(coversDir, { recursive: true });
  for (const oldExt of ['jpg', 'png', 'webp']) {
    if (oldExt !== ext) {
      await fs.rm(path.join(coversDir, `${trackId}.${oldExt}`), { force: true });
    }
  }
  const fileName = `${trackId}.${ext}`;
  await fs.writeFile(path.join(coversDir, fileName), raw);
  return buildCoverMediaUrl(fileName, Date.now());
}

export class CoverFetchQueue {
  private generation = 0;
  private progress: CoverProgress = {
    total: 0,
    completed: 0,
    inFlight: 0,
    running: false,
  };

  constructor(
    private readonly coversDir: string,
    private readonly concurrency = 3
  ) {}

  getProgress(): CoverProgress {
    return { ...this.progress };
  }

  cancel(): void {
    this.generation += 1;
    this.progress = {
      total: 0,
      completed: 0,
      inFlight: 0,
      running: false,
    };
  }

  start(
    tracks: Track[],
    onUpdate: (event: CoverUpdateEvent) => void,
    onDone?: () => void,
    options?: { forceRefetch?: boolean }
  ): CoverProgress {
    this.generation += 1;
    const currentGen = this.generation;
    const pending = options?.forceRefetch
      ? [...tracks]
      : tracks.filter((t) => t.coverStatus === 'pending');

    this.progress = {
      total: pending.length,
      completed: 0,
      inFlight: 0,
      running: pending.length > 0,
    };

    if (pending.length === 0) {
      onDone?.();
      return this.getProgress();
    }

    let cursor = 0;

    const worker = async (): Promise<void> => {
      while (currentGen === this.generation) {
        const idx = cursor;
        cursor += 1;
        if (idx >= pending.length) break;

        const track = pending[idx];
        this.progress.inFlight += 1;

        const coverUrl = await fetchAndCacheCoverForTrack(track, {
          coversDir: this.coversDir,
          forceRefetch: options?.forceRefetch,
        });

        if (currentGen !== this.generation) return;

        this.progress.inFlight -= 1;
        this.progress.completed += 1;
        this.progress.running = this.progress.completed < this.progress.total;

        track.coverUrl = coverUrl;
        track.coverStatus = coverUrl ? 'ready' : 'missing';

        onUpdate({
          trackId: track.id,
          coverUrl,
          coverStatus: track.coverStatus,
          progress: this.getProgress(),
        });
      }
    };

    const workers = Array.from(
      { length: Math.min(this.concurrency, pending.length) },
      () => worker()
    );

    void Promise.all(workers).then(() => {
      if (currentGen === this.generation) {
        this.progress.running = false;
        onDone?.();
      }
    });

    return this.getProgress();
  }
}
