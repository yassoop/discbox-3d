import { useMemo, useRef } from 'react';
import {
  ArrowUpDown,
  Disc3,
  FolderOpen,
  ImageDown,
  Layers,
  Maximize2,
  MicVocal,
  Minimize2,
  Moon,
  Package,
  PictureInPicture2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  VolumeX,
  X,
} from 'lucide-react';
import { getFilteredTracks, usePlayerStore, type SortMode } from '../store/playerStore.ts';

interface TopBarProps {
  onRescan: () => void;
  onRetryMissingCovers: () => void;
  onEnterMiniWidget: () => void;
  onToggleFullscreen: () => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
}

export function TopBar({
  onRescan,
  onRetryMissingCovers,
  onEnterMiniWidget,
  onToggleFullscreen,
  searchInputRef,
}: TopBarProps) {
  const tracks = usePlayerStore((s) => s.tracks);
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const selectedFolder = usePlayerStore((s) => s.selectedFolder);
  const selectedCrateId = usePlayerStore((s) => s.selectedCrateId);
  const crates = usePlayerStore((s) => s.crates);
  const favoritesOnly = usePlayerStore((s) => s.favoritesOnly);
  const favoriteIds = usePlayerStore((s) => s.favoriteIds);
  const sortBy = usePlayerStore((s) => s.sortBy);
  const playHistory = usePlayerStore((s) => s.playHistory);
  const cameraMode = usePlayerStore((s) => s.cameraMode);
  const coverProgress = usePlayerStore((s) => s.coverProgress);
  const sfxEnabled = usePlayerStore((s) => s.sfxEnabled);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const themePanelOpen = usePlayerStore((s) => s.themePanelOpen);
  const caseStyle = usePlayerStore((s) => s.caseStyle);
  const isFullscreen = usePlayerStore((s) => s.isFullscreen);

  const setSearchQuery = usePlayerStore((s) => s.setSearchQuery);
  const setSelectedFolder = usePlayerStore((s) => s.setSelectedFolder);
  const setSelectedCrateId = usePlayerStore((s) => s.setSelectedCrateId);
  const toggleFavoritesOnly = usePlayerStore((s) => s.toggleFavoritesOnly);
  const setSortBy = usePlayerStore((s) => s.setSortBy);
  const toggleCameraMode = usePlayerStore((s) => s.toggleCameraMode);
  const toggleLyricsMode = usePlayerStore((s) => s.toggleLyricsMode);
  const setFolderModalOpen = usePlayerStore((s) => s.setFolderModalOpen);
  const toggleThemePanel = usePlayerStore((s) => s.toggleThemePanel);
  const toggleColorMode = usePlayerStore((s) => s.toggleColorMode);
  const toggleSfx = usePlayerStore((s) => s.toggleSfx);

  const folderNames = useMemo(() => {
    const set = new Set<string>();
    for (const t of tracks) set.add(t.folderName);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tracks]);

  const activeCrateTrackIds = useMemo(
    () =>
      selectedCrateId
        ? crates.find((c) => c.id === selectedCrateId)?.trackIds ?? null
        : null,
    [selectedCrateId, crates]
  );

  const filteredCount = useMemo(
    () =>
      getFilteredTracks(tracks, searchQuery, selectedFolder, {
        favoritesOnly,
        favoriteIds,
        sortBy,
        playHistory,
        crateTrackIds: activeCrateTrackIds,
      }).length,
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

  const missingCoverCount = useMemo(
    () => tracks.filter((t) => t.coverStatus === 'missing').length,
    [tracks]
  );

  const localRef = useRef<HTMLInputElement>(null);
  const inputRef = searchInputRef ?? localRef;

  const brandHeading =
    caseStyle === 'vinyl'
      ? 'VINYL BOX'
      : caseStyle === 'jewel'
        ? 'JEWEL CD'
        : caseStyle === 'steelbook'
          ? 'STEELBOOK'
          : caseStyle === 'minidisc'
            ? 'MINIDISC'
            : caseStyle === 'cassette'
              ? 'CASSETTE'
              : caseStyle === 'digipak'
                ? 'DIGIPAK'
                : 'DISCBOX 3D';

  return (
    <header className="nxe-topbar">
      <div className="nxe-brand">
        <div className="nxe-orb" aria-hidden="true">
          <div className="nxe-orb-x" />
        </div>
        <div className="nxe-brand-text">
          <span className="nxe-title">{brandHeading}</span>
          <span className="nxe-subtitle">
            {filteredCount} {filteredCount === 1 ? 'DISC' : 'DISCS'}
          </span>
        </div>
      </div>

      {/* Folder + Favorites + Custom Record Crate Filter Pills */}
      <div className="nxe-folder-pills">
        <button
          type="button"
          className={`nxe-pill ${selectedFolder === null && !favoritesOnly && !selectedCrateId ? 'active' : ''}`}
          onClick={() => {
            setSelectedFolder(null);
            setSelectedCrateId(null);
            if (favoritesOnly) toggleFavoritesOnly();
          }}
        >
          All
        </button>
        <button
          type="button"
          className={`nxe-pill nxe-pill-star ${favoritesOnly ? 'active' : ''}`}
          onClick={toggleFavoritesOnly}
          title="Filter favorite discs"
        >
          <Star size={12} fill={favoritesOnly ? '#92400e' : 'none'} />
          <span>Favs{favoriteIds.length > 0 ? ` (${favoriteIds.length})` : ''}</span>
        </button>
        {crates.map((crate) => (
          <button
            key={crate.id}
            type="button"
            className={`nxe-pill nxe-pill-crate ${selectedCrateId === crate.id ? 'active' : ''}`}
            onClick={() =>
              setSelectedCrateId(selectedCrateId === crate.id ? null : crate.id)
            }
            title={`Custom 3D Record Crate: ${crate.name}`}
          >
            <Package size={12} />
            <span>
              {crate.name}
              {crate.trackIds.length > 0 ? ` (${crate.trackIds.length})` : ''}
            </span>
          </button>
        ))}
        {folderNames.map((name) => (
          <button
            key={name}
            type="button"
            className={`nxe-pill ${selectedFolder === name ? 'active' : ''}`}
            onClick={() => setSelectedFolder(selectedFolder === name ? null : name)}
            title={`Filter by folder: ${name}`}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Right controls */}
      <div className="nxe-top-actions">
        {coverProgress.running && coverProgress.total > 0 ? (
          <div className="nxe-cover-pill" title="Fetching HD album covers in background">
            <RefreshCw size={13} className="spin-icon" />
            <span>
              {coverProgress.completed}/{coverProgress.total}
            </span>
          </div>
        ) : missingCoverCount > 0 ? (
          <button
            type="button"
            className="nxe-cover-retry-btn"
            onClick={onRetryMissingCovers}
            title={`Retry fetching ${missingCoverCount} missing cover(s)`}
          >
            <ImageDown size={13} />
            <span>Retry {missingCoverCount}</span>
          </button>
        ) : null}

        <div className="nxe-search">
          <Search size={14} className="nxe-search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search... (/)"
          />
          {searchQuery && (
            <button
              type="button"
              className="nxe-search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <label className="nxe-sort-wrap" title="Sort 3D cases">
          <ArrowUpDown size={13} />
          <select
            className="nxe-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
          >
            <option value="title">Title</option>
            <option value="artist">Artist</option>
            <option value="recent">Recent</option>
          </select>
        </label>

        <button
          type="button"
          className={`nxe-btn ${themePanelOpen ? 'nxe-btn-green' : ''}`}
          onClick={toggleThemePanel}
          title="Settings: Themes, Players, Rooms, Wrapped, Spotify & TV Box"
        >
          <SlidersHorizontal size={15} />
          <span>Settings</span>
        </button>

        <button
          type="button"
          className="nxe-icon-btn"
          onClick={toggleColorMode}
          title={colorMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {colorMode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          className={`nxe-btn ${cameraMode === 'lyrics' ? 'nxe-btn-green' : ''}`}
          onClick={toggleLyricsMode}
          title="Glide camera to 3D Lyrics Board (L)"
        >
          <MicVocal size={15} />
          <span>Lyrics</span>
        </button>

        <button
          type="button"
          className={`nxe-btn ${cameraMode === 'player' ? 'nxe-btn-green' : ''}`}
          onClick={toggleCameraMode}
          title="Toggle Shelf / Close-Up Disc Player view (Tab)"
        >
          {cameraMode === 'player' ? <Layers size={15} /> : <Disc3 size={15} />}
          <span>{cameraMode === 'player' ? 'Shelf' : 'Player'}</span>
        </button>

        <button
          type="button"
          className={`nxe-icon-btn ${isFullscreen ? 'nxe-sfx-on' : ''}`}
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen (F / F11)' : 'Game-Style Fullscreen Mode (F / F11)'}
        >
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>

        {typeof window !== 'undefined' && window.electronAPI && (
          <button
            type="button"
            className="nxe-icon-btn"
            onClick={onEnterMiniWidget}
            title="Floating Always-on-Top Mini Desk Widget (M)"
          >
            <PictureInPicture2 size={15} />
          </button>
        )}

        <button
          type="button"
          className={`nxe-icon-btn ${sfxEnabled ? 'nxe-sfx-on' : ''}`}
          onClick={toggleSfx}
          title={sfxEnabled ? 'UI Sound Effects: ON' : 'UI Sound Effects: OFF'}
        >
          {sfxEnabled ? <Sparkles size={15} /> : <VolumeX size={15} />}
        </button>

        <button
          type="button"
          className="nxe-icon-btn"
          onClick={() => setFolderModalOpen(true)}
          title="Manage Music Folders"
        >
          <FolderOpen size={15} />
        </button>

        <button
          type="button"
          className="nxe-icon-btn"
          onClick={onRescan}
          title="Rescan Music Library"
        >
          <RefreshCw size={15} />
        </button>
      </div>
    </header>
  );
}
