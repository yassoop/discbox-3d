import { Disc3, FolderPlus, ImageDown, RefreshCw, Trash2, X } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore.ts';

interface FolderModalProps {
  onAddFolder: () => void;
  onRemoveFolder: (folderPath: string) => void;
  onRescan: () => void;
  onRetryMissingCovers: () => void;
}

export function FolderModal({
  onAddFolder,
  onRemoveFolder,
  onRescan,
  onRetryMissingCovers,
}: FolderModalProps) {
  const open = usePlayerStore((s) => s.folderModalOpen);
  const folders = usePlayerStore((s) => s.folders);
  const tracks = usePlayerStore((s) => s.tracks);
  const setFolderModalOpen = usePlayerStore((s) => s.setFolderModalOpen);
  const loadDemoDiscs = usePlayerStore((s) => s.loadDemoDiscs);

  if (!open) return null;

  const readyCount = tracks.filter((t) => t.coverStatus === 'ready').length;
  const missingCount = tracks.filter((t) => t.coverStatus === 'missing').length;

  return (
    <div className="nxe-modal-backdrop" onClick={() => setFolderModalOpen(false)}>
      <div className="nxe-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nxe-modal-header">
          <div>
            <h2>Music Library Folders</h2>
            <p>
              {tracks.length} audio discs indexed &middot; {readyCount}/{tracks.length} HD covers
              cached
            </p>
          </div>
          <button
            type="button"
            className="nxe-icon-btn"
            onClick={() => setFolderModalOpen(false)}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="nxe-folder-list">
          {folders.length === 0 ? (
            <div className="nxe-empty-folders">
              No music folders configured yet. Add a folder to populate your 3D disc shelf.
            </div>
          ) : (
            folders.map((folder) => (
              <div key={folder} className="nxe-folder-row">
                <span className="nxe-folder-path" title={folder}>
                  {folder}
                </span>
                <button
                  type="button"
                  className="nxe-icon-btn danger"
                  onClick={() => onRemoveFolder(folder)}
                  title="Remove folder"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="nxe-modal-footer">
          <button
            type="button"
            className="nxe-btn"
            onClick={() => {
              loadDemoDiscs();
              setFolderModalOpen(false);
            }}
            title="Load 3 built-in royalty-free demo discs"
          >
            <Disc3 size={15} />
            <span>Demo Discs</span>
          </button>
          {missingCount > 0 && (
            <button type="button" className="nxe-btn" onClick={onRetryMissingCovers}>
              <ImageDown size={15} />
              <span>Retry {missingCount} Missing Covers</span>
            </button>
          )}
          <button type="button" className="nxe-btn nxe-btn-green" onClick={onAddFolder}>
            <FolderPlus size={15} />
            <span>Add Folder</span>
          </button>
          <button type="button" className="nxe-btn" onClick={onRescan}>
            <RefreshCw size={15} />
            <span>Rescan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
