import { useEffect } from 'react';
import { Disc3, ImagePlus, RefreshCw, Star } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore.ts';

interface CaseContextMenuProps {
  onSetCustomCover: (trackId: string) => void;
  onRetrySingleCover: (trackId: string) => void;
}

export function CaseContextMenu({
  onSetCustomCover,
  onRetrySingleCover,
}: CaseContextMenuProps) {
  const contextMenu = usePlayerStore((s) => s.contextMenu);
  const tracks = usePlayerStore((s) => s.tracks);
  const favoriteIds = usePlayerStore((s) => s.favoriteIds);
  const setContextMenu = usePlayerStore((s) => s.setContextMenu);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu, setContextMenu]);

  if (!contextMenu) return null;

  const track = tracks.find((t) => t.id === contextMenu.trackId);
  if (!track) return null;

  const isFav = favoriteIds.includes(track.id);
  const left = Math.min(contextMenu.x, window.innerWidth - 240);
  const top = Math.min(contextMenu.y, window.innerHeight - 210);

  return (
    <div
      className="nxe-context-menu"
      style={{ left, top }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="nxe-context-header">
        <div className="nxe-context-title">{track.title}</div>
        <div className="nxe-context-sub">{track.artist}</div>
      </div>

      <button
        type="button"
        className="nxe-context-item"
        onClick={() => {
          selectAndLoadTrack(track.id);
          setContextMenu(null);
        }}
      >
        <Disc3 size={14} />
        <span>Load Disc &amp; Play</span>
      </button>

      <button
        type="button"
        className="nxe-context-item"
        onClick={() => {
          toggleFavorite(track.id);
          setContextMenu(null);
        }}
      >
        <Star size={14} fill={isFav ? '#f59e0b' : 'none'} color={isFav ? '#d97706' : 'currentColor'} />
        <span>{isFav ? 'Remove from Favorites' : 'Add to Favorites'}</span>
      </button>

      <button
        type="button"
        className="nxe-context-item"
        onClick={() => {
          onSetCustomCover(track.id);
          setContextMenu(null);
        }}
      >
        <ImagePlus size={14} />
        <span>Choose Custom Cover Image...</span>
      </button>

      <button
        type="button"
        className="nxe-context-item"
        onClick={() => {
          onRetrySingleCover(track.id);
          setContextMenu(null);
        }}
      >
        <RefreshCw size={14} />
        <span>Refetch HD Cover Online</span>
      </button>
    </div>
  );
}
