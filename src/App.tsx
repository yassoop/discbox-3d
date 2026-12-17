import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { AudioEngine } from './audio/AudioEngine.tsx';
import { AchievementToast } from './components/AchievementToast.tsx';
import { CaseContextMenu } from './components/CaseContextMenu.tsx';
import { FolderModal } from './components/FolderModal.tsx';
import { InspectHud } from './components/InspectHud.tsx';
import { MiniWidgetHud } from './components/MiniWidgetHud.tsx';
import { NowPlayingBar } from './components/NowPlayingBar.tsx';
import { QueueDrawer } from './components/QueueDrawer.tsx';
import { ThemePanel } from './components/ThemePanel.tsx';
import { TopBar } from './components/TopBar.tsx';
import { TvCastModal } from './components/TvCastModal.tsx';
import { WrappedModal } from './components/WrappedModal.tsx';
import {
  fetchLibrarySnapshot,
  fetchTrackLyrics,
  isElectronRuntime,
  subscribeLibraryEvents,
  triggerLibraryRescan,
} from './platform/backend.ts';
import { NxeStage } from './scene/NxeStage.tsx';
import {
  getFilteredTracks,
  REMOTE_DOCK_ACTIONS,
  usePlayerStore,
} from './store/playerStore.ts';
import { getScenePalette } from './theme/themes.ts';

export function App() {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const loadingLibrary = usePlayerStore((s) => s.loadingLibrary);
  const tracks = usePlayerStore((s) => s.tracks);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);
  const adaptiveAccent = usePlayerStore((s) => s.adaptiveAccent);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const miniWidgetMode = usePlayerStore((s) => s.miniWidgetMode);

  // Lock crisp 1280px 16:9 widescreen TV viewport when running on Android TV Box
  // so high-DPI Android TV WebViews (often reporting 640-768px CSS width) never mimic a phone!
  useEffect(() => {
    const vp = document.querySelector('meta[name="viewport"]');
    if (!vp) return;
    if (tvMode) {
      vp.setAttribute('content', 'width=1280, user-scalable=no, viewport-fit=cover');
    } else {
      vp.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
      );
    }
  }, [tvMode]);
  const cameraMode = usePlayerStore((s) => s.cameraMode);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const incomingTrackId = usePlayerStore((s) => s.incomingTrackId);
  const focusedIndex = usePlayerStore((s) => s.focusedIndex);
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const selectedFolder = usePlayerStore((s) => s.selectedFolder);
  const selectedCrateId = usePlayerStore((s) => s.selectedCrateId);
  const crates = usePlayerStore((s) => s.crates);
  const favoritesOnly = usePlayerStore((s) => s.favoritesOnly);
  const favoriteIds = usePlayerStore((s) => s.favoriteIds);
  const sortBy = usePlayerStore((s) => s.sortBy);
  const playHistory = usePlayerStore((s) => s.playHistory);

  const loadLibrary = useCallback(async () => {
    usePlayerStore.getState().setLoadingLibrary(true);
    try {
      const snapshot = await fetchLibrarySnapshot();
      usePlayerStore.getState().setLibrarySnapshot(snapshot);
      // Zero-friction first launch: if user has 0 local tracks, automatically load 3 built-in demo discs!
      if (snapshot.tracks.length === 0 && isElectronRuntime()) {
        usePlayerStore.getState().loadDemoDiscs();
      }
    } catch {
      usePlayerStore.getState().setLoadingLibrary(false);
    }
  }, []);

  const handleToggleMiniWidget = useCallback(async (enable: boolean) => {
    const api = window.electronAPI;
    if (!api) return;
    const active = await api.setMiniWidgetMode(enable);
    usePlayerStore.getState().setMiniWidgetMode(active);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const api = window.electronAPI;
    if (api && typeof api.toggleFullscreen === 'function') {
      const next = await api.toggleFullscreen();
      usePlayerStore.getState().setIsFullscreen(next);
      return;
    }
    if (typeof document !== 'undefined') {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
          usePlayerStore.getState().setIsFullscreen(true);
        } else {
          await document.exitFullscreen();
          usePlayerStore.getState().setIsFullscreen(false);
        }
      } catch {
        // ignore unsupported browser fullscreen
      }
    }
  }, []);

  // Sync Electron & browser fullscreen events back to store
  useEffect(() => {
    const unsub = window.electronAPI?.onFullscreenChanged?.((fs) => {
      usePlayerStore.getState().setIsFullscreen(fs);
    });
    const onBrowserFs = () => {
      usePlayerStore.getState().setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onBrowserFs);
    return () => {
      unsub?.();
      document.removeEventListener('fullscreenchange', onBrowserFs);
    };
  }, []);

  // Automatically fetch & cache lyrics whenever a song plays OR when gliding to the 3D Lyrics Board
  useEffect(() => {
    let targetId = seatedTrackId ?? incomingTrackId;
    if (!targetId && cameraMode === 'lyrics') {
      const crateTrackIds = selectedCrateId
        ? crates.find((c) => c.id === selectedCrateId)?.trackIds ?? null
        : null;
      const filtered = getFilteredTracks(tracks, searchQuery, selectedFolder, {
        favoritesOnly,
        favoriteIds,
        sortBy,
        playHistory,
        crateTrackIds,
      });
      targetId = filtered[focusedIndex]?.id ?? null;
    }
    if (!targetId) return;

    const state = usePlayerStore.getState();
    if (state.lyricsByTrackId[targetId] || state.lyricsLoadingId === targetId) return;

    let cancelled = false;
    state.setLyricsLoadingId(targetId);
    void fetchTrackLyrics(targetId).then((result) => {
      if (!cancelled) {
        usePlayerStore.getState().setTrackLyrics(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    seatedTrackId,
    incomingTrackId,
    cameraMode,
    focusedIndex,
    tracks,
    searchQuery,
    selectedFolder,
    selectedCrateId,
    crates,
    favoritesOnly,
    favoriteIds,
    sortBy,
    playHistory,
  ]);

  const palette = useMemo(
    () => getScenePalette(backdropTheme, colorMode, adaptiveLighting ? adaptiveAccent : null),
    [backdropTheme, colorMode, adaptiveLighting, adaptiveAccent]
  );

  const themeVars = useMemo(
    () =>
      ({
        '--x360-green': palette.accent,
        '--x360-green-bright': palette.accentBright,
        '--x360-green-dark': palette.accentDark,
        '--x360-bg': palette.bg,
      }) as CSSProperties,
    [palette]
  );

  useEffect(() => {
    void loadLibrary();
    const unsub = subscribeLibraryEvents(
      (snapshot) => usePlayerStore.getState().setLibrarySnapshot(snapshot),
      (update) => usePlayerStore.getState().applyCoverUpdate(update)
    );
    const unsubCompanion = window.electronAPI?.onCompanionTrack((ev) => {
      usePlayerStore.getState().ingestCompanionTrack(ev);
    });
    return () => {
      unsub();
      unsubCompanion?.();
    };
  }, [loadLibrary]);

  // Global Keyboard + Full Android TV Box Remote (D-Pad & Media Keys) Controller
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (isInput) {
        if (e.key === 'Escape') {
          (target as HTMLElement).blur();
        }
        return;
      }

      const store = usePlayerStore.getState();

      // Android TV Hardware Media Keys
      if (e.key === 'MediaPlayPause') {
        e.preventDefault();
        store.togglePlayPause();
        return;
      }
      if (e.key === 'MediaPlay') {
        e.preventDefault();
        if (store.seatedTrackId) store.setIsPlaying(true);
        else store.togglePlayPause();
        return;
      }
      if (e.key === 'MediaPause') {
        e.preventDefault();
        store.setIsPlaying(false);
        return;
      }
      if (e.key === 'MediaNextTrack') {
        e.preventDefault();
        store.nextTrack(false);
        return;
      }
      if (e.key === 'MediaPreviousTrack') {
        e.preventDefault();
        store.prevTrack();
        return;
      }
      if (e.key === 'MediaStop') {
        e.preventDefault();
        store.ejectDisc();
        return;
      }

      // Android TV Remote Back / Escape button closes panels & exits lyrics cleanly
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack') {
        if (store.miniWidgetMode) {
          e.preventDefault();
          void handleToggleMiniWidget(false);
          return;
        }
        if (store.inspectTrackId) {
          e.preventDefault();
          store.setInspectTrackId(null);
          return;
        }
        if (store.contextMenu) {
          e.preventDefault();
          store.setContextMenu(null);
          return;
        }
        if (store.queueOpen) {
          e.preventDefault();
          store.setQueueOpen(false);
          return;
        }
        if (store.themePanelOpen) {
          e.preventDefault();
          store.setThemePanelOpen(false);
          return;
        }
        if (store.tvModalOpen) {
          e.preventDefault();
          store.setTvModalOpen(false);
          return;
        }
        if (store.folderModalOpen) {
          e.preventDefault();
          store.setFolderModalOpen(false);
          return;
        }
        if (store.cameraMode === 'lyrics') {
          e.preventDefault();
          store.toggleLyricsMode();
          return;
        }
        if (store.remoteZone !== 'shelf') {
          e.preventDefault();
          store.setRemoteZone('shelf');
          return;
        }
      }

      // Lyrics Mode D-Pad navigation
      if (store.cameraMode === 'lyrics') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          store.nextTrack(false);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          store.prevTrack();
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          store.togglePlayPause();
          return;
        }
      }

      // Vertical D-Pad Switching between 3D Shelf <-> Bottom Transport Dock
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (store.controlsHidden) {
          store.setControlsHidden(false);
        }
        store.setRemoteZone('dock');
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        store.setRemoteZone('shelf');
        return;
      }

      // Song timeline quick-jump shortcuts: Shift+←/→ or ,/. (±10s), 0-9 (0%..90%)
      if (
        (e.shiftKey && e.key === 'ArrowRight') ||
        e.key === '.' ||
        e.key === '>'
      ) {
        if (store.seatedTrackId && store.duration > 0) {
          e.preventDefault();
          store.requestSeek(Math.min(store.duration, store.currentTime + 10));
          return;
        }
      }
      if (
        (e.shiftKey && e.key === 'ArrowLeft') ||
        e.key === ',' ||
        e.key === '<'
      ) {
        if (store.seatedTrackId && store.duration > 0) {
          e.preventDefault();
          store.requestSeek(Math.max(0, store.currentTime - 10));
          return;
        }
      }
      if (/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (store.seatedTrackId && store.duration > 0) {
          e.preventDefault();
          store.requestSeek((Number(e.key) / 10) * store.duration);
          return;
        }
      }

      // Fast 3D shelf jumps: PageUp/PageDown (±10 cases), Home/End (first/last case)
      if (e.key === 'PageDown') {
        e.preventDefault();
        store.stepFocus(10);
        return;
      }
      if (e.key === 'PageUp') {
        e.preventDefault();
        store.stepFocus(-10);
        return;
      }
      if (e.key === 'Home') {
        e.preventDefault();
        store.setFocusedIndex(0);
        return;
      }
      if (e.key === 'End') {
        e.preventDefault();
        const crateTrackIds = store.selectedCrateId
          ? store.crates.find((c) => c.id === store.selectedCrateId)?.trackIds ?? null
          : null;
        const filtered = getFilteredTracks(
          store.tracks,
          store.searchQuery,
          store.selectedFolder,
          {
            favoritesOnly: store.favoritesOnly,
            favoriteIds: store.favoriteIds,
            sortBy: store.sortBy,
            playHistory: store.playHistory,
            crateTrackIds,
          }
        );
        store.setFocusedIndex(Math.max(0, filtered.length - 1));
        return;
      }

      // Horizontal D-Pad & OK / Enter
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (store.remoteZone === 'dock') {
          store.stepRemoteDock(1);
        } else {
          store.stepFocus(1);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (store.remoteZone === 'dock') {
          store.stepRemoteDock(-1);
        } else {
          store.stepFocus(-1);
        }
      } else if (e.key === 'Enter' || e.key === 'Select') {
        e.preventDefault();
        if (store.remoteZone === 'dock') {
          const action = REMOTE_DOCK_ACTIONS[store.remoteDockIndex];
          if (action === 'prev') store.prevTrack();
          else if (action === 'play') store.togglePlayPause();
          else if (action === 'next') store.nextTrack(false);
          else if (action === 'lyrics') store.toggleLyricsMode();
          else if (action === 'camera') store.toggleCameraMode();
          else if (action === 'playerStyle') {
            store.setPlayerStyle(store.playerStyle === 'turntable' ? 'xbox_cd' : 'turntable');
          } else if (action === 'themes') store.toggleThemePanel();
          else if (action === 'hide') {
            store.setControlsHidden(true);
            store.setRemoteZone('shelf');
          }
          return;
        }

        const crateTrackIds = store.selectedCrateId
          ? store.crates.find((c) => c.id === store.selectedCrateId)?.trackIds ?? null
          : null;
        const filtered = getFilteredTracks(
          store.tracks,
          store.searchQuery,
          store.selectedFolder,
          {
            favoritesOnly: store.favoritesOnly,
            favoriteIds: store.favoriteIds,
            sortBy: store.sortBy,
            playHistory: store.playHistory,
            crateTrackIds,
          }
        );
        const focused = filtered[store.focusedIndex];
        if (focused) store.selectAndLoadTrack(focused.id);
      } else if (e.key === ' ') {
        e.preventDefault();
        store.togglePlayPause();
      } else if (e.key === 'n' || e.key === 'N') {
        store.nextTrack(false);
      } else if (e.key === 'p' || e.key === 'P') {
        store.prevTrack();
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        store.toggleQueueOpen();
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        if (store.inspectTrackId) {
          store.setInspectTrackId(null);
        } else {
          const crateTrackIds = store.selectedCrateId
            ? store.crates.find((c) => c.id === store.selectedCrateId)?.trackIds ?? null
            : null;
          const filtered = getFilteredTracks(
            store.tracks,
            store.searchQuery,
            store.selectedFolder,
            {
              favoritesOnly: store.favoritesOnly,
              favoriteIds: store.favoriteIds,
              sortBy: store.sortBy,
              playHistory: store.playHistory,
              crateTrackIds,
            }
          );
          const candidateId =
            filtered[store.focusedIndex]?.id ?? store.seatedTrackId ?? store.tracks[0]?.id ?? null;
          if (candidateId) store.setInspectTrackId(candidateId);
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        store.toggleCameraMode();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        store.toggleControlsHidden();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        store.toggleLyricsMode();
      } else if ((e.key === 'm' || e.key === 'M') && isElectronRuntime()) {
        e.preventDefault();
        void handleToggleMiniWidget(!store.miniWidgetMode);
      } else if (e.key === 'f' || e.key === 'F' || e.key === 'F11') {
        e.preventDefault();
        void handleToggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleMiniWidget, handleToggleFullscreen]);

  const handleRescan = useCallback(async () => {
    usePlayerStore.getState().setLoadingLibrary(true);
    try {
      const snapshot = await triggerLibraryRescan();
      usePlayerStore.getState().setLibrarySnapshot(snapshot);
    } catch {
      usePlayerStore.getState().setLoadingLibrary(false);
    }
  }, []);

  const handleRetryMissingCovers = useCallback(async () => {
    const api = window.electronAPI;
    if (!api) return;
    const snapshot = await api.retryMissingCovers();
    usePlayerStore.getState().setLibrarySnapshot(snapshot);
  }, []);

  const handleRetrySingleCover = useCallback(async (trackId: string) => {
    const api = window.electronAPI;
    if (!api) return;
    const snapshot = await api.retryMissingCovers([trackId]);
    usePlayerStore.getState().setLibrarySnapshot(snapshot);
  }, []);

  const handleSetCustomCover = useCallback(async (trackId: string) => {
    const api = window.electronAPI;
    if (!api) return;
    const update = await api.setCustomCover(trackId);
    if (update) {
      usePlayerStore.getState().applyCoverUpdate(update);
    }
  }, []);

  const handleAddFolder = useCallback(async () => {
    const api = window.electronAPI;
    if (!api) return;
    const snapshot = await api.addFolder();
    if (snapshot) {
      usePlayerStore.getState().setLibrarySnapshot(snapshot);
    }
  }, []);

  const handleRemoveFolder = useCallback(async (folderPath: string) => {
    const api = window.electronAPI;
    if (!api) return;
    const snapshot = await api.removeFolder(folderPath);
    usePlayerStore.getState().setLibrarySnapshot(snapshot);
  }, []);

  return (
    <div
      className="app-shell"
      data-mode={colorMode}
      data-tv={tvMode ? 'true' : 'false'}
      data-mobile={mobileMode ? 'true' : 'false'}
      style={themeVars}
    >
      <AudioEngine />
      <NxeStage />
      {miniWidgetMode ? (
        <MiniWidgetHud onExitMiniWidget={() => void handleToggleMiniWidget(false)} />
      ) : (
        <>
          <TopBar
            onRescan={handleRescan}
            onRetryMissingCovers={handleRetryMissingCovers}
            onEnterMiniWidget={() => void handleToggleMiniWidget(true)}
            onToggleFullscreen={() => void handleToggleFullscreen()}
            searchInputRef={searchInputRef}
          />
          <AchievementToast />
          <InspectHud />
          <QueueDrawer />
          <ThemePanel />
          <WrappedModal />
          <NowPlayingBar onSetCustomCover={handleSetCustomCover} />
          <CaseContextMenu
            onSetCustomCover={handleSetCustomCover}
            onRetrySingleCover={handleRetrySingleCover}
          />
          <FolderModal
            onAddFolder={handleAddFolder}
            onRemoveFolder={handleRemoveFolder}
            onRescan={handleRescan}
            onRetryMissingCovers={handleRetryMissingCovers}
          />
          <TvCastModal onReconnectLan={() => void loadLibrary()} />
        </>
      )}

      {loadingLibrary && tracks.length === 0 && (
        <div className="nxe-center-overlay">
          <div className="nxe-overlay-card">
            <div className="nxe-orb large" />
            <h3>Scanning Music Library...</h3>
            <p>Importing your audio discs and HD covers</p>
          </div>
        </div>
      )}

      {!loadingLibrary && tracks.length === 0 && (
        <div className="nxe-center-overlay">
          <div className="nxe-overlay-card">
            <div className="nxe-orb large" />
            <h3>{isElectronRuntime() ? 'No Discs Found' : 'Connect to Your PC Library'}</h3>
            <p>
              {isElectronRuntime()
                ? 'Add a music folder to fill your 3D shelf.'
                : 'Open TV Box Settings to enter your PC server address.'}
            </p>
            <button
              type="button"
              className="nxe-btn nxe-btn-green"
              onClick={() =>
                isElectronRuntime()
                  ? void handleAddFolder()
                  : usePlayerStore.getState().setTvModalOpen(true)
              }
            >
              {isElectronRuntime() ? 'Add Music Folder' : 'Connect to PC Server'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
