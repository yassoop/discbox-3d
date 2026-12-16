import fs from 'node:fs/promises';
import path from 'node:path';
import type { LyricLine, Track, TrackLyrics } from '../shared/types.ts';

export type FetchLike = typeof fetch;

function cleanForLyricsQuery(input: string): string {
  return input
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(
      /\b(feat\.?|ft\.?|mit|slowed|sped up|acoustic|single ver\.?|tiktok version|north african remix|arabic version|remastered|official audio|lyrics?)\b/gi,
      ' '
    )
    .replace(/[~–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses standard LRC format including [mm:ss.xx], [mm:ss.xxx], multi-timestamp lines,
 * and [offset:ms] tags.
 */
export function parseLrc(lrcText: string): LyricLine[] {
  let offsetSec = 0;
  const lines: LyricLine[] = [];

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const offsetMatch = /^\[offset:\s*([+-]?\d+)\s*\]$/i.exec(trimmed);
    if (offsetMatch) {
      offsetSec = Number.parseInt(offsetMatch[1], 10) / 1000;
      continue;
    }

    const timeTagRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    while ((match = timeTagRegex.exec(trimmed)) !== null) {
      const mins = Number.parseInt(match[1], 10);
      const secs = Number.parseInt(match[2], 10);
      const fracRaw = match[3] ?? '0';
      const frac =
        fracRaw.length === 3
          ? Number.parseInt(fracRaw, 10) / 1000
          : fracRaw.length === 2
            ? Number.parseInt(fracRaw, 10) / 100
            : Number.parseInt(fracRaw, 10) / 10;
      timestamps.push(Math.max(0, mins * 60 + secs + frac - offsetSec));
    }

    if (timestamps.length === 0) continue;
    const text = trimmed.replace(timeTagRegex, '').trim();
    if (!text) continue;

    for (const time of timestamps) {
      lines.push({ time, text });
    }
  }

  lines.sort((a, b) => a.time - b.time);
  return lines;
}

interface LrcLibRecord {
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  fetchImpl: FetchLike,
  timeoutMs: number
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'X360DiscPlayer/1.2 (https://github.com/local/xbox-disc-player)',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function recordToTrackLyrics(trackId: string, record: LrcLibRecord): TrackLyrics {
  if (record.instrumental) {
    return {
      trackId,
      synced: false,
      instrumental: true,
      lines: [],
      plainText: null,
      source: 'lrclib',
    };
  }
  const syncedLines = record.syncedLyrics ? parseLrc(record.syncedLyrics) : [];
  if (syncedLines.length > 0) {
    return {
      trackId,
      synced: true,
      instrumental: false,
      lines: syncedLines,
      plainText: record.plainLyrics ?? syncedLines.map((l) => l.text).join('\n'),
      source: 'lrclib',
    };
  }
  if (record.plainLyrics?.trim()) {
    return {
      trackId,
      synced: false,
      instrumental: false,
      lines: [],
      plainText: record.plainLyrics.trim(),
      source: 'lrclib',
    };
  }
  return {
    trackId,
    synced: false,
    instrumental: false,
    lines: [],
    plainText: null,
    source: 'none',
  };
}

export async function fetchAndCacheLyricsForTrack(
  track: Track,
  options: {
    lyricsDir: string;
    fetchImpl?: FetchLike;
    timeoutMs?: number;
    forceRefresh?: boolean;
  }
): Promise<TrackLyrics> {
  const { lyricsDir, fetchImpl = fetch, timeoutMs = 8000, forceRefresh = false } = options;
  const cachePath = path.join(lyricsDir, `${track.id}.json`);

  // 1. Check local disk cache first
  if (!forceRefresh) {
    try {
      const raw = await fs.readFile(cachePath, 'utf8');
      const parsed = JSON.parse(raw) as TrackLyrics;
      if (parsed && parsed.trackId === track.id) {
        return parsed;
      }
    } catch {
      // Cache miss
    }
  }

  // 2. Check sidecar .lrc file right next to the audio file
  const sidecarLrcPath = track.filePath.replace(/\.[^.]+$/, '.lrc');
  try {
    const lrcContent = await fs.readFile(sidecarLrcPath, 'utf8');
    const parsedLines = parseLrc(lrcContent);
    if (parsedLines.length > 0) {
      const result: TrackLyrics = {
        trackId: track.id,
        synced: true,
        instrumental: false,
        lines: parsedLines,
        plainText: parsedLines.map((l) => l.text).join('\n'),
        source: 'lrc-file',
      };
      await fs.mkdir(lyricsDir, { recursive: true });
      await fs.writeFile(cachePath, JSON.stringify(result), 'utf8');
      return result;
    }
  } catch {
    // No sidecar .lrc file
  }

  const primaryArtist =
    track.artist === 'Unknown Artist'
      ? ''
      : cleanForLyricsQuery(track.artist.split(',')[0] ?? track.artist);
  const cleanTitle = cleanForLyricsQuery(track.title) || track.title;

  // 3. Try LRCLIB exact /api/get first
  if (primaryArtist && cleanTitle) {
    const params = new URLSearchParams({
      artist_name: primaryArtist,
      track_name: cleanTitle,
    });
    if (track.duration > 10) {
      params.set('duration', String(Math.round(track.duration)));
    }
    const exact = await fetchJsonWithTimeout<LrcLibRecord>(
      `https://lrclib.net/api/get?${params.toString()}`,
      fetchImpl,
      timeoutMs
    );
    if (exact && (exact.syncedLyrics || exact.plainLyrics || exact.instrumental)) {
      const result = recordToTrackLyrics(track.id, exact);
      await fs.mkdir(lyricsDir, { recursive: true });
      await fs.writeFile(cachePath, JSON.stringify(result), 'utf8');
      return result;
    }
  }

  // 4. Fallback to LRCLIB fuzzy /api/search (handles remixes, featured artists, multilingual titles)
  const queries = [
    [cleanTitle, primaryArtist].filter(Boolean).join(' ').trim(),
    cleanTitle,
  ].filter(Boolean);

  for (const q of queries) {
    const candidates = await fetchJsonWithTimeout<LrcLibRecord[]>(
      `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`,
      fetchImpl,
      timeoutMs
    );
    if (!Array.isArray(candidates) || candidates.length === 0) continue;

    // Prefer synced lyrics, then closest duration, then plain lyrics
    const scored = candidates
      .filter((c) => Boolean(c.syncedLyrics || c.plainLyrics || c.instrumental))
      .sort((a, b) => {
        const syncScore = (b.syncedLyrics ? 2 : 0) - (a.syncedLyrics ? 2 : 0);
        if (syncScore !== 0) return syncScore;
        if (track.duration > 10 && a.duration && b.duration) {
          return Math.abs(a.duration - track.duration) - Math.abs(b.duration - track.duration);
        }
        return 0;
      });

    if (scored.length > 0) {
      const result = recordToTrackLyrics(track.id, scored[0]);
      await fs.mkdir(lyricsDir, { recursive: true });
      await fs.writeFile(cachePath, JSON.stringify(result), 'utf8');
      return result;
    }
  }

  // Nothing found — return clean empty result without permanently locking out retries if offline
  return {
    trackId: track.id,
    synced: false,
    instrumental: false,
    lines: [],
    plainText: null,
    source: 'none',
  };
}
