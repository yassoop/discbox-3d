import { useEffect, useMemo } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Disc3,
  ListMusic,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore.ts';

export function QueueDrawer() {
  const queueOpen = usePlayerStore((s) => s.queueOpen);
  const tracks = usePlayerStore((s) => s.tracks);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const incomingTrackId = usePlayerStore((s) => s.incomingTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const upNextIds = usePlayerStore((s) => s.upNextIds);
  const queueIds = usePlayerStore((s) => s.queueIds);

  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);
  const removeFromUpNext = usePlayerStore((s) => s.removeFromUpNext);
  const moveUpNext = usePlayerStore((s) => s.moveUpNext);
  const clearUpNext = usePlayerStore((s) => s.clearUpNext);

  useEffect(() => {
    if (!queueOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQueueOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [queueOpen, setQueueOpen]);

  const trackById = useMemo(() => {
    const map = new Map<string, (typeof tracks)[number]>();
    for (const t of tracks) map.set(t.id, t);
    return map;
  }, [tracks]);

  const activeTrack = useMemo(() => {
    const id = seatedTrackId ?? incomingTrackId;
    return id ? trackById.get(id) ?? null : null;
  }, [seatedTrackId, incomingTrackId, trackById]);

  const upNextTracks = useMemo(
    () =>
      upNextIds
        .map((id, idx) => ({ track: trackById.get(id), index: idx }))
        .filter((item): item is { track: (typeof tracks)[number]; index: number } => Boolean(item.track)),
    [upNextIds, trackById]
  );

  const shelfNextTracks = useMemo(() => {
    const activeId = seatedTrackId ?? incomingTrackId;
    const activeIdx = activeId ? queueIds.indexOf(activeId) : -1;
    const slice =
      activeIdx >= 0
        ? queueIds.slice(activeIdx + 1, activeIdx + 13)
        : queueIds.slice(0, 12);
    return slice
      .map((id) => trackById.get(id))
      .filter((t): t is (typeof tracks)[number] => Boolean(t));
  }, [queueIds, seatedTrackId, incomingTrackId, trackById]);

  if (!queueOpen) return null;

  return (
    <aside
      className="queue-drawer"
      onClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="nxe-theme-header">
        <div className="nxe-theme-heading">
          <ListMusic size={16} />
          <span>Up Next Queue</span>
        </div>
        <button
          type="button"
          className="nxe-icon-btn"
          onClick={() => setQueueOpen(false)}
          aria-label="Close queue drawer"
        >
          <X size={14} />
        </button>
      </div>

      {/* Now Playing */}
      <div className="queue-section">
        <span className="nxe-theme-label">Now Spinning</span>
        {activeTrack ? (
          <div className="queue-item queue-item-active">
            <div className={`queue-thumb ${isPlaying && seatedTrackId ? 'spinning' : ''}`}>
              {activeTrack.coverUrl ? (
                <img src={activeTrack.coverUrl} alt="" />
              ) : (
                <Disc3 size={16} />
              )}
            </div>
            <div className="queue-meta">
              <strong>{activeTrack.title}</strong>
              <span>{activeTrack.artist}</span>
            </div>
            <span className="queue-live-tag">{isPlaying ? 'LIVE' : 'PAUSED'}</span>
          </div>
        ) : (
          <div className="queue-empty">Select any 3D case to start spinning.</div>
        )}
      </div>

      {/* Explicit Up Next Queue */}
      <div className="queue-section">
        <div className="queue-section-head">
          <span className="nxe-theme-label">
            Up Next ({upNextTracks.length})
          </span>
          {upNextTracks.length > 0 && (
            <button
              type="button"
              className="queue-clear-btn"
              onClick={clearUpNext}
              title="Clear Up Next list"
            >
              Clear
            </button>
          )}
        </div>

        {upNextTracks.length === 0 ? (
          <div className="queue-empty">
            Right-click any 3D case to choose <strong>Play Next</strong> or{' '}
            <strong>Add to Queue</strong>.
          </div>
        ) : (
          <div className="queue-list">
            {upNextTracks.map(({ track, index }) => (
              <div key={`${track.id}-${index}`} className="queue-item">
                <button
                  type="button"
                  className="queue-play-area"
                  onClick={() => {
                    removeFromUpNext(index);
                    selectAndLoadTrack(track.id);
                  }}
                  title="Spin this disc now"
                >
                  <div className="queue-thumb">
                    {track.coverUrl ? (
                      <img src={track.coverUrl} alt="" />
                    ) : (
                      <Disc3 size={15} />
                    )}
                  </div>
                  <div className="queue-meta">
                    <strong>{track.title}</strong>
                    <span>{track.artist}</span>
                  </div>
                </button>
                <div className="queue-row-actions">
                  <button
                    type="button"
                    className="queue-mini-btn"
                    onClick={() => moveUpNext(index, index - 1)}
                    disabled={index === 0}
                    title="Move up"
                    aria-label="Move up"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    className="queue-mini-btn"
                    onClick={() => moveUpNext(index, index + 1)}
                    disabled={index === upNextTracks.length - 1}
                    title="Move down"
                    aria-label="Move down"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="queue-mini-btn danger"
                    onClick={() => removeFromUpNext(index)}
                    title="Remove from queue"
                    aria-label="Remove from queue"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming from Active 3D Shelf */}
      {shelfNextTracks.length > 0 && (
        <div className="queue-section">
          <span className="nxe-theme-label">Next on Active Shelf</span>
          <div className="queue-list">
            {shelfNextTracks.map((track) => (
              <div key={track.id} className="queue-item subtle">
                <button
                  type="button"
                  className="queue-play-area"
                  onClick={() => selectAndLoadTrack(track.id)}
                  title="Spin this disc now"
                >
                  <div className="queue-thumb">
                    {track.coverUrl ? (
                      <img src={track.coverUrl} alt="" />
                    ) : (
                      <Disc3 size={15} />
                    )}
                  </div>
                  <div className="queue-meta">
                    <strong>{track.title}</strong>
                    <span>{track.artist}</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="queue-mini-btn"
                  onClick={() => selectAndLoadTrack(track.id)}
                  title="Play now"
                  aria-label="Play now"
                >
                  <Play size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
