import { useEffect } from 'react';
import { ListPlus, Play, RotateCw, X } from 'lucide-react';
import { triggerInspectFlip } from '../scene/InspectCase3D.tsx';
import { usePlayerStore } from '../store/playerStore.ts';

export function InspectHud() {
  const inspectTrackId = usePlayerStore((s) => s.inspectTrackId);
  const tracks = usePlayerStore((s) => s.tracks);
  const setInspectTrackId = usePlayerStore((s) => s.setInspectTrackId);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);
  const playNext = usePlayerStore((s) => s.playNext);

  useEffect(() => {
    if (!inspectTrackId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setInspectTrackId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectTrackId, setInspectTrackId]);

  if (!inspectTrackId) return null;
  const track = tracks.find((t) => t.id === inspectTrackId);
  if (!track) return null;

  return (
    <div className="inspect-hud-bar" onClick={(e) => e.stopPropagation()}>
      <div className="inspect-hud-info">
        <strong>{track.title}</strong>
        <span>{track.artist} · Drag anywhere to spin 360°</span>
      </div>
      <div className="inspect-hud-actions">
        <button type="button" className="nxe-btn" onClick={triggerInspectFlip}>
          <RotateCw size={14} />
          <span>Flip Front / Back</span>
        </button>
        <button
          type="button"
          className="nxe-btn"
          onClick={() => {
            playNext(track.id);
            setInspectTrackId(null);
          }}
        >
          <ListPlus size={14} />
          <span>Play Next</span>
        </button>
        <button
          type="button"
          className="nxe-btn nxe-btn-green"
          onClick={() => {
            setInspectTrackId(null);
            selectAndLoadTrack(track.id);
          }}
        >
          <Play size={14} />
          <span>Spin Disc</span>
        </button>
        <button
          type="button"
          className="nxe-icon-btn"
          onClick={() => setInspectTrackId(null)}
          title="Close 3D Inspection (Esc)"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
