import { useEffect, useState } from 'react';
import {
  Box,
  Check,
  Disc3,
  FolderPlus,
  ImagePlus,
  ListEnd,
  ListPlus,
  Plus,
  RefreshCw,
  Star,
} from 'lucide-react';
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
  const crates = usePlayerStore((s) => s.crates);
  const setContextMenu = usePlayerStore((s) => s.setContextMenu);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const setInspectTrackId = usePlayerStore((s) => s.setInspectTrackId);
  const playNext = usePlayerStore((s) => s.playNext);
  const addToUpNext = usePlayerStore((s) => s.addToUpNext);
  const toggleTrackInCrate = usePlayerStore((s) => s.toggleTrackInCrate);
  const createCrate = usePlayerStore((s) => s.createCrate);

  const [newCrateName, setNewCrateName] = useState('');
  const [creatingCrate, setCreatingCrate] = useState(false);

  useEffect(() => {
    setCreatingCrate(false);
    setNewCrateName('');
  }, [contextMenu?.trackId]);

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
  const estimatedHeight = 320 + Math.min(crates.length, 4) * 30;
  const left = Math.min(contextMenu.x, Math.max(12, window.innerWidth - 260));
  const top = Math.min(contextMenu.y, Math.max(12, window.innerHeight - estimatedHeight));

  return (
    <div
      className="nxe-context-menu"
      style={{ left, top }}
      onClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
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
          setInspectTrackId(track.id);
          setContextMenu(null);
        }}
      >
        <Box size={14} />
        <span>Flip &amp; Inspect 3D Case (I)</span>
      </button>

      <button
        type="button"
        className="nxe-context-item"
        onClick={() => {
          playNext(track.id);
          setContextMenu(null);
        }}
      >
        <ListPlus size={14} />
        <span>Play Next</span>
      </button>

      <button
        type="button"
        className="nxe-context-item"
        onClick={() => {
          addToUpNext(track.id);
          setContextMenu(null);
        }}
      >
        <ListEnd size={14} />
        <span>Add to Up Next Queue</span>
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

      {/* Record Crates Quick Assign */}
      <div className="nxe-context-divider" />
      <div className="nxe-context-section-label">Record Crates</div>
      {crates.map((crate) => {
        const inCrate = crate.trackIds.includes(track.id);
        return (
          <button
            key={crate.id}
            type="button"
            className="nxe-context-item"
            onClick={() => toggleTrackInCrate(crate.id, track.id)}
          >
            {inCrate ? <Check size={14} /> : <FolderPlus size={14} />}
            <span>{crate.name}</span>
          </button>
        );
      })}
      {creatingCrate ? (
        <form
          className="nxe-context-crate-form"
          onSubmit={(e) => {
            e.preventDefault();
            const created = createCrate(newCrateName, track.id);
            if (created) {
              setNewCrateName('');
              setCreatingCrate(false);
              setContextMenu(null);
            }
          }}
        >
          <input
            type="text"
            value={newCrateName}
            onChange={(e) => setNewCrateName(e.target.value)}
            placeholder="Crate name..."
            autoFocus
          />
          <button type="submit" className="nxe-btn nxe-btn-green">
            Add
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="nxe-context-item"
          onClick={() => setCreatingCrate(true)}
        >
          <Plus size={14} />
          <span>New Record Crate...</span>
        </button>
      )}

      <div className="nxe-context-divider" />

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
