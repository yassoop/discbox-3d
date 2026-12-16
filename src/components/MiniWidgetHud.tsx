import { useMemo } from 'react';
import { Maximize2, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore.ts';

interface MiniWidgetHudProps {
  onExitMiniWidget: () => void;
}

/**
 * Compact translucent HUD shown ONLY in Always-on-Top Floating Desk Widget mode (340x340).
 */
export function MiniWidgetHud({ onExitMiniWidget }: MiniWidgetHudProps) {
  const tracks = usePlayerStore((s) => s.tracks);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const incomingTrackId = usePlayerStore((s) => s.incomingTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);

  const activeTrack = useMemo(() => {
    const id = seatedTrackId ?? incomingTrackId;
    return id ? tracks.find((t) => t.id === id) ?? null : null;
  }, [tracks, seatedTrackId, incomingTrackId]);

  return (
    <div className="mini-widget-hud">
      <div className="mini-widget-top">
        <span className="mini-widget-title">
          {activeTrack ? activeTrack.title : 'DiscBox Mini Deck'}
        </span>
        <button
          type="button"
          className="nxe-icon-btn"
          onClick={onExitMiniWidget}
          title="Restore full desktop window (M / Esc)"
        >
          <Maximize2 size={14} />
        </button>
      </div>

      <div className="mini-widget-controls">
        <button type="button" className="dock-ctrl" onClick={prevTrack} title="Previous">
          <SkipBack size={15} />
        </button>
        <button type="button" className="dock-play-orb" onClick={togglePlayPause} title="Play / Pause">
          {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: 2 }} />}
        </button>
        <button type="button" className="dock-ctrl" onClick={() => nextTrack(false)} title="Next">
          <SkipForward size={15} />
        </button>
      </div>
    </div>
  );
}
