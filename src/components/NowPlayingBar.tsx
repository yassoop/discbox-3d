import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpFromLine,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Disc3,
  ImagePlus,
  ListMusic,
  MicVocal,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Shuffle,
  SkipBack,
  SkipForward,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getFilteredTracks,
  REMOTE_DOCK_ACTIONS,
  usePlayerStore,
} from '../store/playerStore.ts';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface NowPlayingBarProps {
  onSetCustomCover: (trackId: string) => void;
}

const INACTIVITY_HIDE_MS = 4000;

export function NowPlayingBar({ onSetCustomCover }: NowPlayingBarProps) {
  const tracks = usePlayerStore((s) => s.tracks);
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const selectedFolder = usePlayerStore((s) => s.selectedFolder);
  const selectedCrateId = usePlayerStore((s) => s.selectedCrateId);
  const crates = usePlayerStore((s) => s.crates);
  const favoritesOnly = usePlayerStore((s) => s.favoritesOnly);
  const favoriteIds = usePlayerStore((s) => s.favoriteIds);
  const sortBy = usePlayerStore((s) => s.sortBy);
  const playHistory = usePlayerStore((s) => s.playHistory);
  const focusedIndex = usePlayerStore((s) => s.focusedIndex);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const incomingTrackId = usePlayerStore((s) => s.incomingTrackId);
  const phase = usePlayerStore((s) => s.phase);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const cameraMode = usePlayerStore((s) => s.cameraMode);
  const controlsHidden = usePlayerStore((s) => s.controlsHidden);
  const autoHideControls = usePlayerStore((s) => s.autoHideControls);
  const remoteZone = usePlayerStore((s) => s.remoteZone);
  const remoteDockIndex = usePlayerStore((s) => s.remoteDockIndex);
  const playerStyle = usePlayerStore((s) => s.playerStyle);
  const upNextIds = usePlayerStore((s) => s.upNextIds);
  const queueOpen = usePlayerStore((s) => s.queueOpen);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const inspectTrackId = usePlayerStore((s) => s.inspectTrackId);

  const stepFocus = usePlayerStore((s) => s.stepFocus);
  const setFocusedIndex = usePlayerStore((s) => s.setFocusedIndex);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const ejectDisc = usePlayerStore((s) => s.ejectDisc);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const setControlsHidden = usePlayerStore((s) => s.setControlsHidden);
  const toggleLyricsMode = usePlayerStore((s) => s.toggleLyricsMode);
  const toggleQueueOpen = usePlayerStore((s) => s.toggleQueueOpen);
  const setInspectTrackId = usePlayerStore((s) => s.setInspectTrackId);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);

  const [idleHidden, setIdleHidden] = useState(false);
  const [scrubDraft, setScrubDraft] = useState<number | null>(null);
  const [hoverSeek, setHoverSeek] = useState<{ time: number; pct: number } | null>(null);
  const [sleepRemainingMin, setSleepRemainingMin] = useState<number | null>(null);

  useEffect(() => {
    if (!sleepTimerEndsAt) {
      setSleepRemainingMin(null);
      return;
    }
    const update = () => {
      const ms = sleepTimerEndsAt - Date.now();
      setSleepRemainingMin(ms > 0 ? Math.max(1, Math.ceil(ms / 60000)) : null);
    };
    update();
    const id = window.setInterval(update, 10_000);
    return () => window.clearInterval(id);
  }, [sleepTimerEndsAt]);

  const canSeek = Boolean(seatedTrackId) && duration > 0;
  const displayedTime = scrubDraft !== null ? scrubDraft : currentTime;
  const scrubPct = duration > 0 ? Math.max(0, Math.min(100, (displayedTime / duration) * 100)) : 0;
  const volumePct = muted ? 0 : Math.max(0, Math.min(100, volume * 100));

  const skipBySeconds = (delta: number) => {
    if (!canSeek) return;
    const base = scrubDraft !== null ? scrubDraft : currentTime;
    const next = Math.max(0, Math.min(duration, base + delta));
    setScrubDraft(null);
    requestSeek(next);
  };

  // Auto-hide bottom control bar after 4s of mouse/keyboard inactivity when enabled
  useEffect(() => {
    if (!autoHideControls) {
      setIdleHidden(false);
      return;
    }

    let timer: number | undefined;
    const resetTimer = () => {
      setIdleHidden(false);
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setIdleHidden(true);
      }, INACTIVITY_HIDE_MS);
    };

    resetTimer();
    window.addEventListener('pointermove', resetTimer, { passive: true });
    window.addEventListener('pointerdown', resetTimer, { passive: true });
    window.addEventListener('wheel', resetTimer, { passive: true });
    window.addEventListener('keydown', resetTimer);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('pointermove', resetTimer);
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('wheel', resetTimer);
      window.removeEventListener('keydown', resetTimer);
    };
  }, [autoHideControls]);

  const isDockHidden = controlsHidden || idleHidden;
  const activeRemoteAction =
    remoteZone === 'dock' ? REMOTE_DOCK_ACTIONS[remoteDockIndex] : null;

  const activeCrateTrackIds = useMemo(
    () =>
      selectedCrateId
        ? crates.find((c) => c.id === selectedCrateId)?.trackIds ?? null
        : null,
    [selectedCrateId, crates]
  );

  const filtered = useMemo(
    () =>
      getFilteredTracks(tracks, searchQuery, selectedFolder, {
        favoritesOnly,
        favoriteIds,
        sortBy,
        playHistory,
        crateTrackIds: activeCrateTrackIds,
      }),
    [
      tracks,
      searchQuery,
      selectedFolder,
      favoritesOnly,
      favoriteIds,
      sortBy,
      playHistory,
      activeCrateTrackIds,
    ]
  );

  const focusedTrack = filtered[focusedIndex] ?? null;
  const focusedIsFav = focusedTrack ? favoriteIds.includes(focusedTrack.id) : false;

  const activeTrack = useMemo(() => {
    const id = seatedTrackId ?? incomingTrackId;
    return id ? tracks.find((t) => t.id === id) ?? null : null;
  }, [tracks, seatedTrackId, incomingTrackId]);
  const activeIsFav = activeTrack ? favoriteIds.includes(activeTrack.id) : false;

  const statusText = useMemo(() => {
    if (phase === 'RETURNING_PREVIOUS') return 'SWAPPING DISC...';
    if (phase === 'PRESENTING_CASE' || phase === 'OPENING_CASE') return 'OPENING 3D CASE...';
    if (phase === 'TRANSFERRING_DISC') return 'PLACING DISC ON PLAYER...';
    if (phase === 'SEATING_AND_CLOSING') return 'SPINNING UP...';
    if (phase === 'EJECTING') return 'EJECTING DISC...';
    if (seatedTrackId && isPlaying) return 'PLAYING ON DISC DECK';
    if (seatedTrackId && !isPlaying) return 'PAUSED ON SPINDLE';
    return 'READY FOR DISC';
  }, [phase, seatedTrackId, isPlaying]);

  return (
    <>
      {/* Subtle peek pill when controls are hidden so user can restore with 1 click */}
      {isDockHidden && (
        <button
          type="button"
          className="nxe-restore-dock-pill"
          onClick={() => {
            setControlsHidden(false);
            setIdleHidden(false);
          }}
          title="Show control bar (H)"
        >
          <ChevronUp size={14} />
          <span>{activeTrack ? `${activeTrack.title} · Show Controls` : 'Show Controls (H)'}</span>
        </button>
      )}

      <div className={`nxe-bottom-stack ${isDockHidden ? 'dock-hidden' : ''}`}>
        {/* Focused Shelf Case Callout Banner + Fast-Jump Shelf Slider */}
        {cameraMode === 'shelf' && !inspectTrackId && focusedTrack && phase === 'IDLE_SHELF' && (
          <div className="nxe-focus-callout">
            <div className="nxe-focus-top-row">
              <button
                type="button"
                className="nxe-nav-arrow"
                onClick={() => stepFocus(-1)}
                disabled={focusedIndex <= 0}
                aria-label="Previous case"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                className={`nxe-nav-arrow ${focusedIsFav ? 'star-active' : ''}`}
                onClick={() => toggleFavorite(focusedTrack.id)}
                title={focusedIsFav ? 'Remove from Favorites' : 'Star as Favorite'}
              >
                <Star size={15} fill={focusedIsFav ? '#f59e0b' : 'none'} />
              </button>

              <button
                type="button"
                className="nxe-focus-info"
                onClick={() => selectAndLoadTrack(focusedTrack.id)}
                title="Click to open this 3D case and place disc on player"
              >
                <span className="nxe-focus-title">{focusedTrack.title}</span>
                <span className="nxe-focus-meta">
                  {focusedTrack.artist} &middot; #{focusedIndex + 1} / {filtered.length} &middot;{' '}
                  <strong>Click or Enter to play</strong> &middot; Press I to inspect 360°
                </span>
              </button>

              <button
                type="button"
                className="nxe-nav-arrow"
                onClick={() => setInspectTrackId(focusedTrack.id)}
                title="Flip & Inspect 3D Case 360° (I)"
              >
                <Box size={14} />
              </button>

              <button
                type="button"
                className="nxe-nav-arrow"
                onClick={() => onSetCustomCover(focusedTrack.id)}
                title="Set custom cover image for this case"
              >
                <ImagePlus size={14} />
              </button>

              <button
                type="button"
                className="nxe-nav-arrow"
                onClick={() => stepFocus(1)}
                disabled={focusedIndex >= filtered.length - 1}
                aria-label="Next case"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            {filtered.length > 1 && (
              <div className="nxe-shelf-scrubber-row" title="Drag or click to jump across your 3D shelf">
                <span className="nxe-shelf-edge">1</span>
                <div className="custom-range-wrap shelf-range-wrap">
                  <div className="custom-range-rail">
                    <div
                      className="custom-range-fill"
                      style={{
                        width: `${(focusedIndex / Math.max(1, filtered.length - 1)) * 100}%`,
                      }}
                    />
                  </div>
                  <div
                    className="custom-range-thumb"
                    style={{
                      left: `${(focusedIndex / Math.max(1, filtered.length - 1)) * 100}%`,
                    }}
                  />
                  <input
                    type="range"
                    className="custom-range-input"
                    min={0}
                    max={filtered.length - 1}
                    step={1}
                    value={Math.min(focusedIndex, filtered.length - 1)}
                    aria-label="Jump across 3D disc shelf"
                    onChange={(e) => setFocusedIndex(Number(e.target.value))}
                  />
                </div>
                <span className="nxe-shelf-edge">{filtered.length}</span>
              </div>
            )}
          </div>
        )}

        {/* Glossy Transport Dock */}
        <footer className="nxe-player-dock">
          {/* Left: Active Disc Info */}
          <div className="dock-now-playing">
            <div className={`dock-disc-thumb ${isPlaying && seatedTrackId ? 'spinning' : ''}`}>
              {activeTrack?.coverUrl ? (
                <img src={activeTrack.coverUrl} alt="" />
              ) : (
                <Disc3 size={22} />
              )}
              <span className="dock-disc-hole" />
            </div>
            <div className="dock-track-text">
              <div className="dock-status-pill">{statusText}</div>
              <div className="dock-track-title">
                {activeTrack ? activeTrack.title : 'Select a 3D Case'}
              </div>
              <div className="dock-track-artist">
                {activeTrack ? activeTrack.artist : 'Scroll or click any 3D case to play'}
              </div>
            </div>
            {activeTrack && (
              <button
                type="button"
                className={`dock-ctrl ${activeIsFav ? 'star-active' : ''}`}
                onClick={() => toggleFavorite(activeTrack.id)}
                title={activeIsFav ? 'Remove from Favorites' : 'Favorite this disc'}
              >
                <Star size={14} fill={activeIsFav ? '#f59e0b' : 'none'} />
              </button>
            )}
            <button
              type="button"
              className="dock-ctrl mobile-only-hide-btn"
              onClick={() => setControlsHidden(true)}
              title="Hide Control Bar"
            >
              <ChevronDown size={16} />
            </button>
          </div>

          {/* Center: Transport + Scrub */}
          <div className="dock-transport">
            <div className="dock-buttons">
              <button
                type="button"
                className={`dock-ctrl ${shuffle ? 'active' : ''}`}
                onClick={toggleShuffle}
                title="Shuffle"
              >
                <Shuffle size={15} />
              </button>
              <button
                type="button"
                className={`dock-ctrl ${activeRemoteAction === 'prev' ? 'remote-focused' : ''}`}
                onClick={prevTrack}
                title="Previous Track (P)"
              >
                <SkipBack size={17} />
              </button>
              <button
                type="button"
                className="dock-ctrl dock-skip-sec"
                onClick={() => skipBySeconds(-10)}
                disabled={!canSeek}
                title="Jump Back 10s (Shift+← or ,)"
                aria-label="Jump back 10 seconds"
              >
                <RotateCcw size={14} />
                <span>10</span>
              </button>
              <button
                type="button"
                className={`dock-play-orb ${activeRemoteAction === 'play' ? 'remote-focused' : ''}`}
                onClick={togglePlayPause}
                title="Play / Pause (Space)"
              >
                {isPlaying ? <Pause size={20} /> : <Play size={20} style={{ marginLeft: 2 }} />}
              </button>
              <button
                type="button"
                className="dock-ctrl dock-skip-sec"
                onClick={() => skipBySeconds(10)}
                disabled={!canSeek}
                title="Jump Forward 10s (Shift+→ or .)"
                aria-label="Jump forward 10 seconds"
              >
                <RotateCw size={14} />
                <span>10</span>
              </button>
              <button
                type="button"
                className={`dock-ctrl ${activeRemoteAction === 'next' ? 'remote-focused' : ''}`}
                onClick={() => nextTrack(false)}
                title="Next Track (N)"
              >
                <SkipForward size={17} />
              </button>
              <button
                type="button"
                className={`dock-ctrl ${repeat !== 'off' ? 'active' : ''}`}
                onClick={cycleRepeat}
                title={`Repeat: ${repeat.toUpperCase()}`}
              >
                {repeat === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
              </button>
              <button
                type="button"
                className="dock-ctrl"
                onClick={ejectDisc}
                disabled={!seatedTrackId && !incomingTrackId}
                title="Eject Disc"
              >
                <ArrowUpFromLine size={15} />
              </button>
            </div>

            <div className="dock-scrub-row">
              <span className="dock-time">{formatTime(displayedTime)}</span>
              <div
                className={`dock-scrub-track-wrap custom-range-wrap ${!canSeek ? 'disabled' : ''}`}
                onPointerMove={(e) => {
                  if (!canSeek) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                  setHoverSeek({ time: ratio * duration, pct: ratio * 100 });
                }}
                onPointerLeave={() => setHoverSeek(null)}
              >
                {hoverSeek && canSeek && (
                  <span className="dock-scrub-tooltip" style={{ left: `${hoverSeek.pct}%` }}>
                    {formatTime(hoverSeek.time)}
                  </span>
                )}
                <div className="custom-range-rail">
                  <div className="custom-range-fill" style={{ width: `${scrubPct}%` }} />
                </div>
                <div className="custom-range-thumb" style={{ left: `${scrubPct}%` }} />
                <input
                  type="range"
                  className="custom-range-input"
                  min={0}
                  max={duration > 0 ? duration : 1}
                  step={0.1}
                  value={Math.min(displayedTime, duration > 0 ? duration : 1)}
                  disabled={!canSeek}
                  aria-label="Seek track timeline"
                  onPointerDown={(e) => {
                    if (!canSeek) return;
                    setScrubDraft(Number(e.currentTarget.value));
                  }}
                  onChange={(e) => {
                    const nextVal = Number(e.target.value);
                    setScrubDraft(nextVal);
                    requestSeek(nextVal);
                  }}
                  onPointerUp={(e) => {
                    if (!canSeek) return;
                    const nextVal = Number(e.currentTarget.value);
                    setScrubDraft(null);
                    requestSeek(nextVal);
                  }}
                  onBlur={() => setScrubDraft(null)}
                />
              </div>
              <span className="dock-time">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right: Queue + Sleep Badge + Lyrics + Volume + Hide Control Bar */}
          <div className="dock-volume">
            {sleepRemainingMin !== null && (
              <button
                type="button"
                className="dock-sleep-pill"
                onClick={() => setSleepTimer(null)}
                title="Sleep Timer active — click to cancel"
              >
                <Moon size={11} />
                <span>{sleepRemainingMin}m</span>
              </button>
            )}
            <button
              type="button"
              className={`dock-ctrl dock-queue-btn ${queueOpen ? 'active' : ''}`}
              onClick={toggleQueueOpen}
              title="Up Next Queue Drawer (Q)"
            >
              <ListMusic size={15} />
              {upNextIds.length > 0 && (
                <span className="dock-queue-badge">{upNextIds.length}</span>
              )}
            </button>
            <button
              type="button"
              className={`dock-ctrl ${cameraMode === 'lyrics' ? 'active' : ''} ${
                activeRemoteAction === 'lyrics' ? 'remote-focused' : ''
              }`}
              onClick={toggleLyricsMode}
              title="Show 3D Lyrics Board (L)"
            >
              <MicVocal size={15} />
            </button>
            {remoteZone === 'dock' && (
              <span className="dock-remote-badge">
                {activeRemoteAction === 'camera'
                  ? `OK: ${cameraMode === 'player' ? 'Shelf View' : 'Player View'}`
                  : activeRemoteAction === 'playerStyle'
                    ? `OK: ${playerStyle === 'turntable' ? 'Orbit Deck' : 'Turntable'}`
                    : activeRemoteAction === 'themes'
                      ? 'OK: Themes'
                      : activeRemoteAction === 'hide'
                        ? 'OK: Hide Dock'
                        : '▲ Shelf'}
              </span>
            )}
            <button
              type="button"
              className="dock-ctrl"
              onClick={toggleMute}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
            <input
              type="range"
              className="nxe-slider volume-slider"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              style={{ ['--slider-pct' as string]: `${volumePct}%` }}
              aria-label="Volume"
              onChange={(e) => setVolume(Number(e.target.value))}
            />
            <button
              type="button"
              className={`dock-ctrl ${activeRemoteAction === 'hide' ? 'remote-focused' : ''}`}
              onClick={() => setControlsHidden(true)}
              title="Hide Control Bar (H)"
            >
              <ChevronDown size={16} />
            </button>
          </div>
        </footer>
      </div>
    </>
  );
}
