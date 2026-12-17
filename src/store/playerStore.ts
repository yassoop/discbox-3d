import { create } from 'zustand';
import type {
  CompanionTrackEvent,
  CoverProgress,
  CoverUpdateEvent,
  LibrarySnapshot,
  Track,
  TrackLyrics,
} from '../../shared/types.ts';
import { DEMO_TRACKS } from '../audio/demoTracks.ts';
import {
  EQ_PRESETS,
  type EqBands,
  type EqPresetId,
  type RecordCrate,
} from '../audio/eqPresets.ts';
import { nxeSfx } from '../audio/nxeSfx.ts';
import type { AdaptiveAccentColors } from '../theme/albumColorExtractor.ts';
import {
  getNextAnimationPhase,
  PHASE_DURATIONS,
  type AnimationPhase,
} from '../scene/choreography.ts';
import type {
  BackdropTheme,
  CaseStyle,
  ColorMode,
  PlayerStyle,
  RoomScene,
} from '../theme/themes.ts';
import {
  loadListeningStats,
  recordListeningDelta,
  recordTrackSpin,
  saveListeningStats,
  type ListeningStats,
} from '../wrapped/wrappedStats.ts';

export type RepeatMode = 'off' | 'all' | 'one';
export type CameraMode = 'shelf' | 'player' | 'lyrics';
export type SortMode = 'title' | 'artist' | 'recent';
export type RemoteZone = 'shelf' | 'dock' | 'topbar';

export const REMOTE_DOCK_ACTIONS = [
  'prev',
  'play',
  'next',
  'lyrics',
  'camera',
  'playerStyle',
  'themes',
  'hide',
] as const;

function detectInitialTvMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tv') === '1') return true;
    if (params.get('mobile') === '1') return false;
    const ua = navigator.userAgent || '';
    if (/Android.*(TV|AFT|MIBOX|SHIELD|BRAVIA|SmartTV|Leanback)/i.test(ua)) {
      return true;
    }
    const saved = window.localStorage.getItem('x360:tvMode');
    return saved === 'true';
  } catch {
    return false;
  }
}

function detectInitialMobileMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mobile') === '1') return true;
    if (params.get('tv') === '1') return false;
    return window.innerWidth <= 860 && 'ontouchstart' in window;
  } catch {
    return false;
  }
}

export type GraphicsQuality = 'auto' | 'performance' | 'hd' | 'ultra';
export type ResolvedGraphicsTier = 'performance' | 'hd' | 'ultra';

export function resolveGraphicsTier(
  quality: GraphicsQuality,
  tvMode: boolean,
  mobileMode: boolean
): ResolvedGraphicsTier {
  if (quality !== 'auto') return quality;
  if (tvMode || mobileMode) return 'hd';
  return 'ultra';
}

export interface CaseContextMenuState {
  trackId: string;
  x: number;
  y: number;
}

const LS_FAVORITES = 'x360:favorites';
const LS_HISTORY = 'x360:history';
const LS_SFX = 'x360:sfx';
const LS_SORT = 'x360:sort';
const LS_CASE_STYLE = 'x360:caseStyle';
const LS_PLAYER_STYLE = 'x360:playerStyle';
const LS_COLOR_MODE = 'x360:colorMode';
const LS_BACKDROP = 'x360:backdrop';
const LS_ROOM_SCENE = 'x360:roomScene';
const LS_AUTO_HIDE = 'x360:autoHideControls';
const LS_LYRICS_SCALE = 'x360:lyricsScale';
const LS_GRAPHICS_QUALITY = 'x360:graphicsQuality';
const LS_ADAPTIVE_LIGHTING = 'x360:adaptiveLighting';
const LS_RAIN_VOL = 'x360:rainVolume';
const LS_CRACKLE_VOL = 'x360:vinylCrackleVolume';
const LS_EQ_PRESET = 'x360:eqPreset';
const LS_EQ_BANDS = 'x360:eqBands';
const LS_CRATES = 'x360:crates';

function readStorageJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

const initialSfx = readStorageJson<boolean>(LS_SFX, true);
nxeSfx.setEnabled(initialSfx);

interface PlayerState {
  // Library state
  tracks: Track[];
  folders: string[];
  loadingLibrary: boolean;
  coverProgress: CoverProgress;

  // Browsing / filtering / sorting / favorites / crates / queue / inspect
  searchQuery: string;
  selectedFolder: string | null;
  selectedCrateId: string | null;
  crates: RecordCrate[];
  upNextIds: string[];
  queueOpen: boolean;
  inspectTrackId: string | null;
  favoritesOnly: boolean;
  sortBy: SortMode;
  favoriteIds: string[];
  playHistory: Record<string, number>;
  focusedIndex: number;
  cameraMode: CameraMode;
  previousCameraMode: 'shelf' | 'player';
  lyricsByTrackId: Record<string, TrackLyrics>;
  lyricsLoadingId: string | null;
  folderModalOpen: boolean;
  themePanelOpen: boolean;
  tvModalOpen: boolean;
  wrappedOpen: boolean;
  companionMode: boolean;
  listeningStats: ListeningStats;
  tvMode: boolean;
  mobileMode: boolean;
  graphicsQuality: GraphicsQuality;
  remoteZone: RemoteZone;
  remoteDockIndex: number;
  caseStyle: CaseStyle;
  playerStyle: PlayerStyle;
  roomScene: RoomScene;
  colorMode: ColorMode;
  backdropTheme: BackdropTheme;
  miniWidgetMode: boolean;
  isFullscreen: boolean;
  lyricsScale: number;
  adaptiveLighting: boolean;
  adaptiveAccent: AdaptiveAccentColors | null;
  rainVolume: number;
  vinylCrackleVolume: number;
  eqPreset: EqPresetId;
  eqBands: EqBands;
  sleepTimerEndsAt: number | null;
  controlsHidden: boolean;
  autoHideControls: boolean;
  sfxEnabled: boolean;
  contextMenu: CaseContextMenuState | null;

  // Playback & Queue state
  queueIds: string[];
  seatedTrackId: string | null;
  outgoingTrackId: string | null;
  incomingTrackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  seekRequest: number | null;
  replayNonce: number;

  // 3D Animation State Machine
  phase: AnimationPhase;
  phaseElapsed: number;

  // Audio-reactive glow (0..1)
  audioEnergy: number;

  // Actions
  setLibrarySnapshot: (snapshot: LibrarySnapshot) => void;
  applyCoverUpdate: (update: CoverUpdateEvent) => void;
  setLoadingLibrary: (loading: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSelectedFolder: (folder: string | null) => void;
  toggleFavoritesOnly: () => void;
  setSortBy: (sort: SortMode) => void;
  toggleFavorite: (trackId: string) => void;
  toggleSfx: () => void;
  setContextMenu: (menu: CaseContextMenuState | null) => void;
  setFocusedIndex: (index: number) => void;
  stepFocus: (delta: number) => void;
  setCameraMode: (mode: CameraMode) => void;
  toggleCameraMode: () => void;
  toggleLyricsMode: () => void;
  setTrackLyrics: (lyrics: TrackLyrics) => void;
  setLyricsLoadingId: (trackId: string | null) => void;
  setFolderModalOpen: (open: boolean) => void;
  setThemePanelOpen: (open: boolean) => void;
  toggleThemePanel: () => void;
  setTvModalOpen: (open: boolean) => void;
  setWrappedOpen: (open: boolean) => void;
  setCompanionMode: (on: boolean) => void;
  ingestCompanionTrack: (event: CompanionTrackEvent) => void;
  addListeningSeconds: (trackId: string, deltaSeconds: number) => void;
  toggleTvMode: () => void;
  setRemoteZone: (zone: RemoteZone) => void;
  setRemoteDockIndex: (index: number) => void;
  stepRemoteDock: (delta: number) => void;
  setCaseStyle: (style: CaseStyle) => void;
  setPlayerStyle: (style: PlayerStyle) => void;
  setRoomScene: (scene: RoomScene) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setMiniWidgetMode: (on: boolean) => void;
  setIsFullscreen: (on: boolean) => void;
  setLyricsScale: (scale: number) => void;
  toggleAdaptiveLighting: () => void;
  setAdaptiveAccent: (accent: AdaptiveAccentColors | null) => void;
  setRainVolume: (vol: number) => void;
  setVinylCrackleVolume: (vol: number) => void;
  setEqPreset: (preset: Exclude<EqPresetId, 'custom'>) => void;
  setEqBand: (index: number, db: number) => void;
  setSleepTimer: (minutes: number | null) => void;
  setSelectedCrateId: (crateId: string | null) => void;
  createCrate: (name: string, initialTrackId?: string) => string | null;
  deleteCrate: (crateId: string) => void;
  toggleTrackInCrate: (crateId: string, trackId: string) => void;
  setQueueOpen: (open: boolean) => void;
  toggleQueueOpen: () => void;
  playNext: (trackId: string) => void;
  addToUpNext: (trackId: string) => void;
  removeFromUpNext: (index: number) => void;
  moveUpNext: (fromIndex: number, toIndex: number) => void;
  clearUpNext: () => void;
  setInspectTrackId: (trackId: string | null) => void;
  loadDemoDiscs: () => void;
  setColorMode: (mode: ColorMode) => void;
  toggleColorMode: () => void;
  setBackdropTheme: (backdrop: BackdropTheme) => void;
  applyThemePreset: (preset: {
    caseStyle: CaseStyle;
    playerStyle: PlayerStyle;
    colorMode: ColorMode;
    backdropTheme: BackdropTheme;
    roomScene?: RoomScene;
  }) => void;
  setControlsHidden: (hidden: boolean) => void;
  toggleControlsHidden: () => void;
  toggleAutoHideControls: () => void;

  // Playback + Choreography actions
  selectAndLoadTrack: (trackId: string, options?: { syncCarousel?: boolean }) => void;
  togglePlayPause: () => void;
  setIsPlaying: (playing: boolean) => void;
  ejectDisc: () => void;
  nextTrack: (fromAutoAdvance?: boolean) => void;
  prevTrack: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  requestSeek: (time: number) => void;
  clearSeekRequest: () => void;
  setPlaybackClock: (currentTime: number, duration?: number) => void;
  setAudioEnergy: (energy: number) => void;

  // Tick called from R3F useFrame
  tickAnimation: (delta: number) => void;
}

export function getFilteredTracks(
  tracks: Track[],
  searchQuery: string,
  selectedFolder: string | null,
  options?: {
    favoritesOnly?: boolean;
    favoriteIds?: string[];
    crateTrackIds?: string[] | null;
    sortBy?: SortMode;
    playHistory?: Record<string, number>;
  }
): Track[] {
  const q = searchQuery.trim().toLowerCase();
  const favSet = options?.favoritesOnly ? new Set(options.favoriteIds ?? []) : null;
  const crateSet = options?.crateTrackIds ? new Set(options.crateTrackIds) : null;

  const filtered = tracks.filter((t) => {
    if (selectedFolder && t.folderName !== selectedFolder) return false;
    if (favSet && !favSet.has(t.id)) return false;
    if (crateSet && !crateSet.has(t.id)) return false;
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      t.album.toLowerCase().includes(q)
    );
  });

  const sortBy = options?.sortBy ?? 'title';
  const history = options?.playHistory ?? {};

  return [...filtered].sort((a, b) => {
    if (sortBy === 'artist') {
      const byArtist = a.artist.localeCompare(b.artist, undefined, { sensitivity: 'base' });
      if (byArtist !== 0) return byArtist;
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    }
    if (sortBy === 'recent') {
      const ta = history[a.id] ?? 0;
      const tb = history[b.id] ?? 0;
      if (ta !== tb) return tb - ta;
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    }
    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
  });
}

function getVisibleFromState(state: PlayerState): Track[] {
  const activeCrate = state.selectedCrateId
    ? state.crates.find((c) => c.id === state.selectedCrateId) ?? null
    : null;
  return getFilteredTracks(state.tracks, state.searchQuery, state.selectedFolder, {
    favoritesOnly: state.favoritesOnly,
    favoriteIds: state.favoriteIds,
    crateTrackIds: activeCrate ? activeCrate.trackIds : null,
    sortBy: state.sortBy,
    playHistory: state.playHistory,
  });
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  tracks: [],
  folders: [],
  loadingLibrary: true,
  coverProgress: { total: 0, completed: 0, inFlight: 0, running: false },

  searchQuery: '',
  selectedFolder: null,
  selectedCrateId: null,
  crates: readStorageJson<RecordCrate[]>(LS_CRATES, []),
  upNextIds: [],
  queueOpen: false,
  inspectTrackId: null,
  favoritesOnly: false,
  sortBy: readStorageJson<SortMode>(LS_SORT, 'title'),
  favoriteIds: readStorageJson<string[]>(LS_FAVORITES, []),
  playHistory: readStorageJson<Record<string, number>>(LS_HISTORY, {}),
  focusedIndex: 0,
  cameraMode: 'shelf',
  previousCameraMode: 'shelf',
  lyricsByTrackId: {},
  lyricsLoadingId: null,
  folderModalOpen: false,
  themePanelOpen: false,
  tvModalOpen: false,
  wrappedOpen: false,
  companionMode: false,
  listeningStats: loadListeningStats(),
  tvMode: detectInitialTvMode(),
  mobileMode: detectInitialMobileMode(),
  graphicsQuality: readStorageJson<GraphicsQuality>(LS_GRAPHICS_QUALITY, 'auto'),
  remoteZone: 'shelf',
  remoteDockIndex: 1, // Play/Pause centered
  caseStyle: readStorageJson<CaseStyle>(LS_CASE_STYLE, 'xbox360'),
  playerStyle: readStorageJson<PlayerStyle>(LS_PLAYER_STYLE, 'xbox_cd'),
  roomScene: readStorageJson<RoomScene>(LS_ROOM_SCENE, 'studio'),
  colorMode: readStorageJson<ColorMode>(LS_COLOR_MODE, 'light'),
  backdropTheme: readStorageJson<BackdropTheme>(LS_BACKDROP, 'nxe'),
  miniWidgetMode: false,
  isFullscreen: false,
  lyricsScale: Math.max(0.75, Math.min(1.45, readStorageJson<number>(LS_LYRICS_SCALE, 1))),
  adaptiveLighting: readStorageJson<boolean>(LS_ADAPTIVE_LIGHTING, true),
  adaptiveAccent: null,
  rainVolume: Math.max(0, Math.min(1, readStorageJson<number>(LS_RAIN_VOL, 0))),
  vinylCrackleVolume: Math.max(0, Math.min(1, readStorageJson<number>(LS_CRACKLE_VOL, 0))),
  eqPreset: readStorageJson<EqPresetId>(LS_EQ_PRESET, 'flat'),
  eqBands: readStorageJson<EqBands>(LS_EQ_BANDS, [0, 0, 0, 0, 0]),
  sleepTimerEndsAt: null,
  controlsHidden: false,
  autoHideControls: readStorageJson<boolean>(LS_AUTO_HIDE, false),
  sfxEnabled: initialSfx,
  contextMenu: null,

  queueIds: [],
  seatedTrackId: null,
  outgoingTrackId: null,
  incomingTrackId: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.85,
  muted: false,
  shuffle: false,
  repeat: 'off',
  seekRequest: null,
  replayNonce: 0,

  phase: 'IDLE_SHELF',
  phaseElapsed: 0,
  audioEnergy: 0,

  setLibrarySnapshot: (snapshot) =>
    set((state) => {
      const tracks = snapshot.tracks;
      const trackIds = new Set(tracks.map((t) => t.id));
      const nextQueue =
        state.queueIds.length > 0
          ? state.queueIds.filter((id) => trackIds.has(id))
          : tracks.map((t) => t.id);

      const queueSet = new Set(nextQueue);
      for (const t of tracks) {
        if (!queueSet.has(t.id)) nextQueue.push(t.id);
      }

      const filtered = getFilteredTracks(tracks, state.searchQuery, state.selectedFolder, {
        favoritesOnly: state.favoritesOnly,
        favoriteIds: state.favoriteIds,
        sortBy: state.sortBy,
        playHistory: state.playHistory,
      });
      const clampedFocus = Math.max(0, Math.min(state.focusedIndex, Math.max(0, filtered.length - 1)));
      const seatedStillExists = state.seatedTrackId && trackIds.has(state.seatedTrackId);

      return {
        tracks,
        folders: snapshot.folders,
        coverProgress: snapshot.coverProgress,
        loadingLibrary: false,
        queueIds: nextQueue,
        focusedIndex: clampedFocus,
        seatedTrackId: seatedStillExists ? state.seatedTrackId : null,
        isPlaying: seatedStillExists ? state.isPlaying : false,
      };
    }),

  applyCoverUpdate: (update) =>
    set((state) => ({
      coverProgress: update.progress,
      tracks: state.tracks.map((t) =>
        t.id === update.trackId
          ? { ...t, coverUrl: update.coverUrl, coverStatus: update.coverStatus }
          : t
      ),
    })),

  setLoadingLibrary: (loading) => set({ loadingLibrary: loading }),

  setSearchQuery: (query) =>
    set((state) => {
      const filtered = getFilteredTracks(state.tracks, query, state.selectedFolder, {
        favoritesOnly: state.favoritesOnly,
        favoriteIds: state.favoriteIds,
        sortBy: state.sortBy,
        playHistory: state.playHistory,
      });
      return {
        searchQuery: query,
        focusedIndex: Math.min(state.focusedIndex, Math.max(0, filtered.length - 1)),
      };
    }),

  setSelectedFolder: (folder) =>
    set({
      selectedFolder: folder,
      selectedCrateId: null,
      focusedIndex: 0,
    }),

  toggleFavoritesOnly: () =>
    set((state) => ({
      favoritesOnly: !state.favoritesOnly,
      selectedCrateId: null,
      focusedIndex: 0,
    })),

  setSortBy: (sortBy) => {
    writeStorageJson(LS_SORT, sortBy);
    set({ sortBy, focusedIndex: 0 });
  },

  toggleFavorite: (trackId) =>
    set((state) => {
      const exists = state.favoriteIds.includes(trackId);
      const next = exists
        ? state.favoriteIds.filter((id) => id !== trackId)
        : [...state.favoriteIds, trackId];
      writeStorageJson(LS_FAVORITES, next);
      return { favoriteIds: next };
    }),

  toggleSfx: () =>
    set((state) => {
      const next = !state.sfxEnabled;
      nxeSfx.setEnabled(next);
      writeStorageJson(LS_SFX, next);
      if (next) nxeSfx.playFlipTick();
      return { sfxEnabled: next };
    }),

  setContextMenu: (contextMenu) => set({ contextMenu }),

  setFocusedIndex: (index) =>
    set((state) => {
      const filtered = getVisibleFromState(state);
      if (filtered.length === 0) return { focusedIndex: 0 };
      const clamped = Math.max(0, Math.min(index, filtered.length - 1));
      if (clamped !== state.focusedIndex) {
        nxeSfx.playFlipTick();
      }
      return { focusedIndex: clamped, contextMenu: null };
    }),

  stepFocus: (delta) => {
    const state = get();
    const filtered = getVisibleFromState(state);
    if (filtered.length === 0) return;
    const next = Math.max(0, Math.min(state.focusedIndex + delta, filtered.length - 1));
    if (next !== state.focusedIndex) {
      nxeSfx.playFlipTick();
      set({ focusedIndex: next, contextMenu: null });
    }
  },

  setCameraMode: (mode) =>
    set((state) => ({
      cameraMode: mode,
      previousCameraMode: mode === 'lyrics' ? state.previousCameraMode : mode,
    })),
  toggleCameraMode: () =>
    set((state) => {
      const next: 'shelf' | 'player' = state.cameraMode === 'player' ? 'shelf' : 'player';
      return { cameraMode: next, previousCameraMode: next };
    }),
  toggleLyricsMode: () =>
    set((state) => {
      nxeSfx.playFlipTick();
      if (state.cameraMode === 'lyrics') {
        return { cameraMode: state.previousCameraMode };
      }
      const prev: 'shelf' | 'player' =
        state.cameraMode === 'player' ? 'player' : 'shelf';
      return { cameraMode: 'lyrics', previousCameraMode: prev };
    }),
  setTrackLyrics: (lyrics) =>
    set((state) => ({
      lyricsByTrackId: { ...state.lyricsByTrackId, [lyrics.trackId]: lyrics },
      lyricsLoadingId:
        state.lyricsLoadingId === lyrics.trackId ? null : state.lyricsLoadingId,
    })),
  setLyricsLoadingId: (lyricsLoadingId) => set({ lyricsLoadingId }),
  setFolderModalOpen: (open) => set({ folderModalOpen: open }),
  setThemePanelOpen: (open) => set({ themePanelOpen: open }),
  toggleThemePanel: () => set((state) => ({ themePanelOpen: !state.themePanelOpen })),
  setTvModalOpen: (tvModalOpen) => set({ tvModalOpen }),
  setWrappedOpen: (wrappedOpen) => {
    if (wrappedOpen) nxeSfx.playFlipTick();
    set({ wrappedOpen });
  },
  setCompanionMode: (companionMode) => set({ companionMode }),
  addListeningSeconds: (trackId, deltaSeconds) =>
    set((state) => {
      const next = recordListeningDelta(state.listeningStats, trackId, deltaSeconds);
      saveListeningStats(next);
      return { listeningStats: next };
    }),
  ingestCompanionTrack: (event) => {
    const state = get();
    const id = `companion:${event.title.toLowerCase().replace(/\s+/g, '-')}-${event.artist
      .toLowerCase()
      .replace(/\s+/g, '-')}`.slice(0, 64);

    const existing = state.tracks.find((t) => t.id === id);
    const companionTrack: Track = {
      id,
      filePath: '',
      fileName: `${event.title} - ${event.artist}`,
      folderName: `${event.playerName} Companion`,
      rootFolder: 'Companion',
      title: event.title,
      artist: event.artist,
      album: event.album || event.playerName,
      duration: event.duration || 180,
      mtimeMs: Date.now(),
      coverUrl: event.coverUrl,
      coverStatus: event.coverUrl ? 'ready' : 'missing',
    };

    const nextTracks = existing
      ? state.tracks.map((t) => (t.id === id ? companionTrack : t))
      : [companionTrack, ...state.tracks];

    if (state.seatedTrackId === id || state.incomingTrackId === id) {
      set({
        tracks: nextTracks,
        isPlaying: event.isPlaying,
      });
      return;
    }

    const nextStats = recordTrackSpin(state.listeningStats, companionTrack, {
      isCompanion: true,
    });
    saveListeningStats(nextStats);

    const hasSeated = Boolean(state.seatedTrackId);
    set({
      tracks: nextTracks,
      listeningStats: nextStats,
      focusedIndex: 0,
      outgoingTrackId: hasSeated ? state.seatedTrackId : null,
      seatedTrackId: null,
      incomingTrackId: id,
      isPlaying: event.isPlaying,
      currentTime: 0,
      duration: companionTrack.duration,
      phase: hasSeated ? 'RETURNING_PREVIOUS' : 'PRESENTING_CASE',
      phaseElapsed: 0,
    });
  },
  toggleTvMode: () =>
    set((state) => {
      const next = !state.tvMode;
      writeStorageJson('x360:tvMode', next);
      nxeSfx.playFlipTick();
      return { tvMode: next, remoteZone: 'shelf' };
    }),
  setRemoteZone: (remoteZone) => {
    nxeSfx.playFlipTick();
    set({ remoteZone });
  },
  setRemoteDockIndex: (remoteDockIndex) => set({ remoteDockIndex }),
  stepRemoteDock: (delta) =>
    set((state) => {
      const max = REMOTE_DOCK_ACTIONS.length - 1;
      const next = Math.max(0, Math.min(max, state.remoteDockIndex + delta));
      if (next !== state.remoteDockIndex) nxeSfx.playFlipTick();
      return { remoteDockIndex: next };
    }),
  setCaseStyle: (caseStyle) => {
    writeStorageJson(LS_CASE_STYLE, caseStyle);
    nxeSfx.playFlipTick();
    set({ caseStyle });
  },
  setPlayerStyle: (playerStyle) => {
    writeStorageJson(LS_PLAYER_STYLE, playerStyle);
    nxeSfx.playFlipTick();
    set({ playerStyle });
  },
  setRoomScene: (roomScene) => {
    writeStorageJson(LS_ROOM_SCENE, roomScene);
    nxeSfx.playFlipTick();
    set({ roomScene });
  },
  setGraphicsQuality: (graphicsQuality) => {
    writeStorageJson(LS_GRAPHICS_QUALITY, graphicsQuality);
    nxeSfx.playFlipTick();
    set({ graphicsQuality });
  },
  setMiniWidgetMode: (miniWidgetMode) =>
    set((state) => ({
      miniWidgetMode,
      cameraMode: miniWidgetMode ? 'player' : state.previousCameraMode,
      themePanelOpen: false,
      folderModalOpen: false,
      tvModalOpen: false,
      wrappedOpen: false,
    })),
  setIsFullscreen: (isFullscreen) => set({ isFullscreen }),
  setLyricsScale: (scale) => {
    const clamped = Math.round(Math.max(0.75, Math.min(1.45, scale)) * 100) / 100;
    writeStorageJson(LS_LYRICS_SCALE, clamped);
    set({ lyricsScale: clamped });
  },
  toggleAdaptiveLighting: () =>
    set((state) => {
      const next = !state.adaptiveLighting;
      writeStorageJson(LS_ADAPTIVE_LIGHTING, next);
      return { adaptiveLighting: next, adaptiveAccent: next ? state.adaptiveAccent : null };
    }),
  setAdaptiveAccent: (adaptiveAccent) => set({ adaptiveAccent }),
  setRainVolume: (vol) => {
    const clamped = Math.max(0, Math.min(1, vol));
    writeStorageJson(LS_RAIN_VOL, clamped);
    set({ rainVolume: clamped });
  },
  setVinylCrackleVolume: (vol) => {
    const clamped = Math.max(0, Math.min(1, vol));
    writeStorageJson(LS_CRACKLE_VOL, clamped);
    set({ vinylCrackleVolume: clamped });
  },
  setEqPreset: (preset) => {
    const bands: EqBands = [...EQ_PRESETS[preset].bands];
    writeStorageJson(LS_EQ_PRESET, preset);
    writeStorageJson(LS_EQ_BANDS, bands);
    set({ eqPreset: preset, eqBands: bands });
  },
  setEqBand: (index, db) =>
    set((state) => {
      if (index < 0 || index > 4) return state;
      const next: EqBands = [...state.eqBands];
      next[index] = Math.max(-12, Math.min(12, Math.round(db * 2) / 2));
      writeStorageJson(LS_EQ_PRESET, 'custom');
      writeStorageJson(LS_EQ_BANDS, next);
      return { eqPreset: 'custom', eqBands: next };
    }),
  setSleepTimer: (minutes) =>
    set({
      sleepTimerEndsAt: minutes && minutes > 0 ? Date.now() + minutes * 60_000 : null,
    }),
  setSelectedCrateId: (selectedCrateId) =>
    set({
      selectedCrateId,
      selectedFolder: null,
      favoritesOnly: false,
      focusedIndex: 0,
    }),
  createCrate: (name, initialTrackId) => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const id = `crate:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newCrate: RecordCrate = {
      id,
      name: trimmed.slice(0, 26),
      trackIds: initialTrackId ? [initialTrackId] : [],
    };
    set((state) => {
      const next = [...state.crates, newCrate];
      writeStorageJson(LS_CRATES, next);
      return { crates: next };
    });
    return id;
  },
  deleteCrate: (crateId) =>
    set((state) => {
      const next = state.crates.filter((c) => c.id !== crateId);
      writeStorageJson(LS_CRATES, next);
      return {
        crates: next,
        selectedCrateId: state.selectedCrateId === crateId ? null : state.selectedCrateId,
        focusedIndex: 0,
      };
    }),
  toggleTrackInCrate: (crateId, trackId) =>
    set((state) => {
      const next = state.crates.map((c) => {
        if (c.id !== crateId) return c;
        const exists = c.trackIds.includes(trackId);
        return {
          ...c,
          trackIds: exists ? c.trackIds.filter((id) => id !== trackId) : [...c.trackIds, trackId],
        };
      });
      writeStorageJson(LS_CRATES, next);
      return { crates: next };
    }),
  setQueueOpen: (queueOpen) => set({ queueOpen, themePanelOpen: false }),
  toggleQueueOpen: () =>
    set((state) => ({ queueOpen: !state.queueOpen, themePanelOpen: false })),
  playNext: (trackId) =>
    set((state) => ({
      upNextIds: [trackId, ...state.upNextIds.filter((id) => id !== trackId)],
    })),
  addToUpNext: (trackId) =>
    set((state) => ({
      upNextIds: [...state.upNextIds, trackId],
    })),
  removeFromUpNext: (index) =>
    set((state) => ({
      upNextIds: state.upNextIds.filter((_, i) => i !== index),
    })),
  moveUpNext: (fromIndex, toIndex) =>
    set((state) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= state.upNextIds.length ||
        toIndex >= state.upNextIds.length
      ) {
        return state;
      }
      const next = [...state.upNextIds];
      const [item] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, item);
      return { upNextIds: next };
    }),
  clearUpNext: () => set({ upNextIds: [] }),
  setInspectTrackId: (inspectTrackId) =>
    set({
      inspectTrackId,
      contextMenu: null,
      themePanelOpen: false,
    }),
  loadDemoDiscs: () =>
    set((state) => {
      const existingIds = new Set(state.tracks.map((t) => t.id));
      const toAdd = DEMO_TRACKS.filter((d) => !existingIds.has(d.id));
      const merged = [...toAdd, ...state.tracks];
      return {
        tracks: merged,
        queueIds: merged.map((t) => t.id),
        focusedIndex: 0,
        loadingLibrary: false,
      };
    }),
  setColorMode: (colorMode) => {
    writeStorageJson(LS_COLOR_MODE, colorMode);
    nxeSfx.playFlipTick();
    set({ colorMode });
  },
  toggleColorMode: () =>
    set((state) => {
      const next: ColorMode = state.colorMode === 'light' ? 'dark' : 'light';
      writeStorageJson(LS_COLOR_MODE, next);
      nxeSfx.playFlipTick();
      return { colorMode: next };
    }),
  setBackdropTheme: (backdropTheme) => {
    writeStorageJson(LS_BACKDROP, backdropTheme);
    nxeSfx.playFlipTick();
    set({ backdropTheme });
  },
  applyThemePreset: (preset) => {
    writeStorageJson(LS_CASE_STYLE, preset.caseStyle);
    writeStorageJson(LS_PLAYER_STYLE, preset.playerStyle);
    writeStorageJson(LS_COLOR_MODE, preset.colorMode);
    writeStorageJson(LS_BACKDROP, preset.backdropTheme);
    if (preset.roomScene) {
      writeStorageJson(LS_ROOM_SCENE, preset.roomScene);
    }
    nxeSfx.playFlipTick();
    set((state) => ({
      caseStyle: preset.caseStyle,
      playerStyle: preset.playerStyle,
      colorMode: preset.colorMode,
      backdropTheme: preset.backdropTheme,
      roomScene: preset.roomScene ?? state.roomScene,
    }));
  },
  setControlsHidden: (controlsHidden) => set({ controlsHidden }),
  toggleControlsHidden: () =>
    set((state) => ({ controlsHidden: !state.controlsHidden })),
  toggleAutoHideControls: () =>
    set((state) => {
      const next = !state.autoHideControls;
      writeStorageJson(LS_AUTO_HIDE, next);
      return { autoHideControls: next };
    }),

  selectAndLoadTrack: (trackId, options) => {
    const state = get();
    const targetTrack = state.tracks.find((t) => t.id === trackId);
    if (!targetTrack) return;

    if (state.seatedTrackId === trackId && state.phase === 'IDLE_SHELF') {
      set({ isPlaying: !state.isPlaying, contextMenu: null });
      return;
    }

    if (state.incomingTrackId === trackId && state.phase !== 'IDLE_SHELF') {
      return;
    }

    const filtered = getVisibleFromState(state);
    const filteredIdx = filtered.findIndex((t) => t.id === trackId);
    const shouldSyncFocus = options?.syncCarousel !== false && filteredIdx >= 0;

    const nextQueue =
      filtered.length > 0 && filteredIdx >= 0
        ? filtered.map((t) => t.id)
        : state.queueIds.length > 0
          ? state.queueIds
          : state.tracks.map((t) => t.id);

    const hasSeatedDisc = Boolean(state.seatedTrackId);
    const nextHistory = { ...state.playHistory, [trackId]: Date.now() };
    writeStorageJson(LS_HISTORY, nextHistory);
    const nextStats = recordTrackSpin(state.listeningStats, targetTrack);
    saveListeningStats(nextStats);

    set({
      queueIds: nextQueue,
      playHistory: nextHistory,
      listeningStats: nextStats,
      contextMenu: null,
      focusedIndex: shouldSyncFocus ? filteredIdx : state.focusedIndex,
      outgoingTrackId: hasSeatedDisc ? state.seatedTrackId : null,
      seatedTrackId: null,
      incomingTrackId: trackId,
      isPlaying: false,
      currentTime: 0,
      duration: targetTrack.duration || 0,
      phase: hasSeatedDisc ? 'RETURNING_PREVIOUS' : 'PRESENTING_CASE',
      phaseElapsed: 0,
    });
  },

  togglePlayPause: () => {
    const state = get();
    if (state.seatedTrackId) {
      set({ isPlaying: !state.isPlaying });
      return;
    }
    const filtered = getVisibleFromState(state);
    const focused = filtered[state.focusedIndex];
    if (focused) {
      state.selectAndLoadTrack(focused.id);
    }
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),

  ejectDisc: () => {
    const state = get();
    if (!state.seatedTrackId && !state.incomingTrackId) return;
    const discToEject = state.seatedTrackId ?? state.incomingTrackId;
    set({
      isPlaying: false,
      outgoingTrackId: discToEject,
      seatedTrackId: null,
      incomingTrackId: null,
      currentTime: 0,
      duration: 0,
      phase: 'EJECTING',
      phaseElapsed: 0,
    });
  },

  nextTrack: (fromAutoAdvance = false) => {
    const state = get();
    const activeId = state.incomingTrackId ?? state.seatedTrackId;

    if (fromAutoAdvance && state.repeat === 'one' && state.seatedTrackId) {
      set((s) => ({
        currentTime: 0,
        seekRequest: 0,
        isPlaying: true,
        replayNonce: s.replayNonce + 1,
      }));
      return;
    }

    // Prioritize explicit "Up Next" queue before regular shelf order!
    if (state.upNextIds.length > 0) {
      const [nextQueuedId, ...rest] = state.upNextIds;
      set({ upNextIds: rest });
      if (nextQueuedId && state.tracks.some((t) => t.id === nextQueuedId)) {
        state.selectAndLoadTrack(nextQueuedId, { syncCarousel: true });
        return;
      }
    }

    const queue = state.queueIds.length > 0 ? state.queueIds : state.tracks.map((t) => t.id);
    if (queue.length === 0) return;

    if (state.shuffle && queue.length > 1) {
      const candidates = queue.filter((id) => id !== activeId);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      if (chosen) {
        state.selectAndLoadTrack(chosen, { syncCarousel: true });
      }
      return;
    }

    const currentIdx = activeId ? queue.indexOf(activeId) : -1;
    const nextIdx = currentIdx + 1;

    if (nextIdx >= queue.length) {
      if (state.repeat === 'all' || !fromAutoAdvance) {
        state.selectAndLoadTrack(queue[0], { syncCarousel: true });
      } else {
        set({ isPlaying: false });
      }
      return;
    }

    state.selectAndLoadTrack(queue[nextIdx], { syncCarousel: true });
  },

  prevTrack: () => {
    const state = get();
    if (state.seatedTrackId && state.currentTime > 3) {
      set({ seekRequest: 0, currentTime: 0 });
      return;
    }
    const queue = state.queueIds.length > 0 ? state.queueIds : state.tracks.map((t) => t.id);
    if (queue.length === 0) return;
    const activeId = state.incomingTrackId ?? state.seatedTrackId;
    const currentIdx = activeId ? queue.indexOf(activeId) : 0;
    const prevIdx = currentIdx <= 0 ? queue.length - 1 : currentIdx - 1;
    state.selectAndLoadTrack(queue[prevIdx], { syncCarousel: true });
  },

  toggleShuffle: () => set((state) => ({ shuffle: !state.shuffle })),

  cycleRepeat: () =>
    set((state) => ({
      repeat: state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off',
    })),

  setVolume: (vol) => set({ volume: Math.max(0, Math.min(1, vol)), muted: false }),
  toggleMute: () => set((state) => ({ muted: !state.muted })),
  requestSeek: (time) => set({ seekRequest: Math.max(0, time), currentTime: Math.max(0, time) }),
  clearSeekRequest: () => set({ seekRequest: null }),
  setPlaybackClock: (currentTime, duration) =>
    set((state) => ({
      currentTime,
      duration: duration && Number.isFinite(duration) ? duration : state.duration,
    })),
  setAudioEnergy: (audioEnergy) => set({ audioEnergy }),

  tickAnimation: (delta) => {
    const state = get();
    if (state.phase === 'IDLE_SHELF') return;

    const clampedDelta = Math.min(delta, 0.08);
    const duration = PHASE_DURATIONS[state.phase];
    const nextElapsed = state.phaseElapsed + clampedDelta;

    if (nextElapsed < duration) {
      set({ phaseElapsed: nextElapsed });
      return;
    }

    const { next, triggersPlayback } = getNextAnimationPhase(state.phase);

    if (state.phase === 'RETURNING_PREVIOUS') {
      set({
        outgoingTrackId: null,
        phase: next,
        phaseElapsed: 0,
      });
      return;
    }

    if (state.phase === 'EJECTING') {
      set({
        outgoingTrackId: null,
        phase: 'IDLE_SHELF',
        phaseElapsed: 0,
      });
      return;
    }

    if (triggersPlayback) {
      set({
        seatedTrackId: state.incomingTrackId,
        isPlaying: true,
        phase: next,
        phaseElapsed: 0,
      });
      return;
    }

    if (state.phase === 'SEATING_AND_CLOSING') {
      set({
        incomingTrackId: null,
        phase: 'IDLE_SHELF',
        phaseElapsed: 0,
      });
      return;
    }

    set({
      phase: next,
      phaseElapsed: 0,
    });
  },
}));
