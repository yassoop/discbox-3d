export interface Track {
  id: string;
  filePath: string;
  fileName: string;
  folderName: string;
  rootFolder: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  mtimeMs: number;
  spotifyId?: string;
  coverUrl: string | null;
  coverStatus: 'pending' | 'ready' | 'missing';
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface TrackLyrics {
  trackId: string;
  synced: boolean;
  instrumental: boolean;
  lines: LyricLine[];
  plainText: string | null;
  source: 'lrc-file' | 'lrclib' | 'none';
}

export interface CoverProgress {
  total: number;
  completed: number;
  inFlight: number;
  running: boolean;
}

export interface LibrarySnapshot {
  tracks: Track[];
  folders: string[];
  coverProgress: CoverProgress;
}

export interface CoverUpdateEvent {
  trackId: string;
  coverUrl: string | null;
  coverStatus: 'ready' | 'missing';
  progress: CoverProgress;
}

export interface TvServerStatus {
  running: boolean;
  port: number;
  urls: string[];
}

export interface CompanionTrackEvent {
  title: string;
  artist: string;
  album: string;
  coverUrl: string | null;
  duration: number;
  isPlaying: boolean;
  playerName: string;
}

export interface ElectronAPI {
  getLibrary: () => Promise<LibrarySnapshot>;
  rescanLibrary: () => Promise<LibrarySnapshot>;
  retryMissingCovers: (trackIds?: string[]) => Promise<LibrarySnapshot>;
  setCustomCover: (trackId: string) => Promise<CoverUpdateEvent | null>;
  getLyrics: (trackId: string, forceRefresh?: boolean) => Promise<TrackLyrics>;
  getTvServerStatus: () => Promise<TvServerStatus>;
  toggleTvServer: (enable: boolean) => Promise<TvServerStatus>;
  toggleCompanionMode: (enable: boolean) => Promise<boolean>;
  companionControl: (action: 'PlayPause' | 'Next' | 'Previous') => Promise<void>;
  setMiniWidgetMode: (enable: boolean) => Promise<boolean>;
  toggleFullscreen: (enable?: boolean) => Promise<boolean>;
  getFolders: () => Promise<string[]>;
  addFolder: () => Promise<LibrarySnapshot | null>;
  removeFolder: (folderPath: string) => Promise<LibrarySnapshot>;
  onLibraryUpdated: (cb: (snapshot: LibrarySnapshot) => void) => () => void;
  onCoverUpdated: (cb: (event: CoverUpdateEvent) => void) => () => void;
  onCompanionTrack: (cb: (event: CompanionTrackEvent) => void) => () => void;
  onFullscreenChanged: (cb: (isFullscreen: boolean) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
