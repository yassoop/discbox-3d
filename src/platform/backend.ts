import type { CoverUpdateEvent, LibrarySnapshot, TrackLyrics } from '../../shared/types.ts';
import { getDemoLyrics, isDemoTrackId } from '../audio/demoTracks.ts';

const LS_SERVER_URL = 'x360:lanServerUrl';

export function isElectronRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.electronAPI);
}

export function getSavedLanServerUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(LS_SERVER_URL) ?? '';
  } catch {
    return '';
  }
}

export function setSavedLanServerUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) {
      window.localStorage.setItem(LS_SERVER_URL, clean);
    } else {
      window.localStorage.removeItem(LS_SERVER_URL);
    }
  } catch {
    // ignore
  }
}

function getHttpBaseUrl(): string {
  const saved = getSavedLanServerUrl();
  if (saved) return saved;
  if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    return window.location.origin;
  }
  return '';
}

export function resolveAudioUrl(trackId: string): string {
  if (isElectronRuntime()) {
    return `local-media://audio/${encodeURIComponent(trackId)}`;
  }
  const base = getHttpBaseUrl();
  return `${base}/media/audio/${encodeURIComponent(trackId)}`;
}

export function resolveCoverUrl(rawCoverUrl: string | null): string | null {
  if (!rawCoverUrl) return null;
  if (isElectronRuntime()) return rawCoverUrl;
  if (rawCoverUrl.startsWith('http://') || rawCoverUrl.startsWith('https://')) {
    return rawCoverUrl;
  }
  const base = getHttpBaseUrl();
  if (rawCoverUrl.startsWith('/')) {
    return `${base}${rawCoverUrl}`;
  }
  return rawCoverUrl;
}

export async function fetchLibrarySnapshot(): Promise<LibrarySnapshot> {
  if (window.electronAPI) {
    return window.electronAPI.getLibrary();
  }
  const base = getHttpBaseUrl();
  if (!base) {
    return {
      tracks: [],
      folders: [],
      coverProgress: { total: 0, completed: 0, inFlight: 0, running: false },
    };
  }
  const res = await fetch(`${base}/api/library`);
  if (!res.ok) throw new Error('Failed to load LAN library');
  const data = (await res.json()) as LibrarySnapshot;
  return {
    ...data,
    tracks: data.tracks.map((t) => ({
      ...t,
      coverUrl: resolveCoverUrl(t.coverUrl),
    })),
  };
}

export async function triggerLibraryRescan(): Promise<LibrarySnapshot> {
  if (window.electronAPI) {
    return window.electronAPI.rescanLibrary();
  }
  const base = getHttpBaseUrl();
  const res = await fetch(`${base}/api/rescan`, { method: 'POST' });
  if (!res.ok) throw new Error('Rescan failed');
  const data = (await res.json()) as LibrarySnapshot;
  return {
    ...data,
    tracks: data.tracks.map((t) => ({
      ...t,
      coverUrl: resolveCoverUrl(t.coverUrl),
    })),
  };
}

export async function fetchTrackLyrics(
  trackId: string,
  forceRefresh = false
): Promise<TrackLyrics> {
  if (isDemoTrackId(trackId)) {
    return getDemoLyrics(trackId);
  }
  if (window.electronAPI) {
    return window.electronAPI.getLyrics(trackId, forceRefresh);
  }
  const base = getHttpBaseUrl();
  if (!base) {
    return {
      trackId,
      synced: false,
      instrumental: false,
      lines: [],
      plainText: null,
      source: 'none',
    };
  }
  const res = await fetch(
    `${base}/api/lyrics/${encodeURIComponent(trackId)}${forceRefresh ? '?refresh=1' : ''}`
  );
  if (!res.ok) {
    return {
      trackId,
      synced: false,
      instrumental: false,
      lines: [],
      plainText: null,
      source: 'none',
    };
  }
  return (await res.json()) as TrackLyrics;
}

export function subscribeLibraryEvents(
  onLibrary: (s: LibrarySnapshot) => void,
  onCover: (e: CoverUpdateEvent) => void
): () => void {
  if (!window.electronAPI) return () => {};
  const u1 = window.electronAPI.onLibraryUpdated(onLibrary);
  const u2 = window.electronAPI.onCoverUpdated(onCover);
  return () => {
    u1();
    u2();
  };
}
