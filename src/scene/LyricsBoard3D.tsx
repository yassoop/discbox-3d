import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { ArrowLeft, Disc3, Minus, Music2, Plus, RefreshCw } from 'lucide-react';
import type { LyricLine } from '../../shared/types.ts';
import { fetchTrackLyrics } from '../platform/backend.ts';
import { getFilteredTracks, usePlayerStore } from '../store/playerStore.ts';
import { getScenePalette } from '../theme/themes.ts';

export const LYRICS_BOARD_POS: [number, number, number] = [6.0, 1.42, -0.35];
export const LYRICS_BOARD_ROT_Y = -0.44;

export function findActiveLyricIndex(lines: LyricLine[], currentTime: number): number {
  if (lines.length === 0) return -1;
  let active = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].time <= currentTime + 0.15) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

export function LyricsBoard3D() {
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
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const cameraMode = usePlayerStore((s) => s.cameraMode);
  const lyricsByTrackId = usePlayerStore((s) => s.lyricsByTrackId);
  const lyricsLoadingId = usePlayerStore((s) => s.lyricsLoadingId);
  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);
  const adaptiveAccent = usePlayerStore((s) => s.adaptiveAccent);
  const lyricsScale = usePlayerStore((s) => s.lyricsScale);

  const toggleLyricsMode = usePlayerStore((s) => s.toggleLyricsMode);
  const setLyricsScale = usePlayerStore((s) => s.setLyricsScale);
  const requestSeek = usePlayerStore((s) => s.requestSeek);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);

  const palette = useMemo(
    () => getScenePalette(backdropTheme, colorMode, adaptiveLighting ? adaptiveAccent : null),
    [backdropTheme, colorMode, adaptiveLighting, adaptiveAccent]
  );

  // Show lyrics for the playing/loading disc, or fall back to the currently focused shelf case
  const targetTrack = useMemo(() => {
    const activeId = seatedTrackId ?? incomingTrackId;
    if (activeId) {
      return tracks.find((t) => t.id === activeId) ?? null;
    }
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
    return filtered[focusedIndex] ?? null;
  }, [
    tracks,
    seatedTrackId,
    incomingTrackId,
    searchQuery,
    selectedFolder,
    selectedCrateId,
    crates,
    favoritesOnly,
    favoriteIds,
    sortBy,
    playHistory,
    focusedIndex,
  ]);

  const lyrics = targetTrack ? lyricsByTrackId[targetTrack.id] ?? null : null;
  const isLoading = Boolean(targetTrack && lyricsLoadingId === targetTrack.id);
  const isSyncedWithSeated = Boolean(
    targetTrack && seatedTrackId === targetTrack.id && lyrics?.synced
  );

  const activeLineIdx = useMemo(() => {
    if (!isSyncedWithSeated || !lyrics) return -1;
    return findActiveLyricIndex(lyrics.lines, currentTime);
  }, [isSyncedWithSeated, lyrics, currentTime]);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const manualScrollUntilRef = useRef(0);

  // Smoothly auto-center the currently sung lyric line on the 3D board
  useEffect(() => {
    if (activeLineIdx < 0 || cameraMode !== 'lyrics') return;
    if (Date.now() < manualScrollUntilRef.current) return;
    const el = lineRefs.current[activeLineIdx];
    const container = scrollContainerRef.current;
    if (!el || !container) return;

    const targetTop = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeLineIdx, cameraMode]);

  const handleRefreshLyrics = async () => {
    if (!targetTrack) return;
    usePlayerStore.getState().setLyricsLoadingId(targetTrack.id);
    const fresh = await fetchTrackLyrics(targetTrack.id, true);
    usePlayerStore.getState().setTrackLyrics(fresh);
  };

  const boardGroupRef = useRef<THREE.Group>(null);
  const revealRef = useRef(cameraMode === 'lyrics' ? 1 : 0);
  const [boardMounted, setBoardMounted] = useState(cameraMode === 'lyrics');

  useEffect(() => {
    if (cameraMode === 'lyrics') {
      setBoardMounted(true);
    }
  }, [cameraMode]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const wantVisible = usePlayerStore.getState().cameraMode === 'lyrics';
    const target = wantVisible ? 1 : 0;
    revealRef.current = THREE.MathUtils.lerp(
      revealRef.current,
      target,
      1 - Math.exp(-dt * (wantVisible ? 5.5 : 8.5))
    );

    if (boardGroupRef.current) {
      const p = revealRef.current;
      const userScale = usePlayerStore.getState().lyricsScale;
      boardGroupRef.current.visible = p > 0.015;
      boardGroupRef.current.position.set(
        LYRICS_BOARD_POS[0],
        THREE.MathUtils.lerp(LYRICS_BOARD_POS[1] - 1.6, LYRICS_BOARD_POS[1], p),
        LYRICS_BOARD_POS[2]
      );
      const s = THREE.MathUtils.lerp(0.84, 1, p) * userScale;
      boardGroupRef.current.scale.setScalar(s);
    }

    if (!wantVisible && revealRef.current < 0.02 && boardMounted) {
      setBoardMounted(false);
    }
  });

  const boardW = 3.85;
  const boardH = 2.46;
  const boardD = 0.16;

  return (
    <group
      ref={boardGroupRef}
      position={LYRICS_BOARD_POS}
      rotation={[0, LYRICS_BOARD_ROT_Y, 0]}
      visible={boardMounted}
    >
      {/* Architectural Studio Wall Panel Behind the Mounted Display (Framed in 3D Room!) */}
      <mesh position={[0, 0, -0.26]} receiveShadow>
        <boxGeometry args={[boardW + 1.35, boardH + 0.95, 0.1]} />
        <meshStandardMaterial
          color={colorMode === 'dark' ? '#16202a' : '#d8e3ec'}
          roughness={0.78}
          metalness={0.12}
        />
      </mesh>

      {/* Wall-Mount Steel Standoff Brackets Connecting Board to Wall */}
      {[
        [-1.35, 0.78],
        [1.35, 0.78],
        [-1.35, -0.78],
        [1.35, -0.78],
      ].map(([bx, by], idx) => (
        <mesh key={idx} position={[bx, by, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.065, 0.2, 16]} />
          <meshStandardMaterial color={palette.deckTrim} metalness={0.9} roughness={0.22} />
        </mesh>
      ))}

      {/* Soft Glowing Ambient LED Wall Backlight Halo */}
      <mesh position={[0, 0, -0.18]}>
        <planeGeometry args={[boardW + 0.36, boardH + 0.32]} />
        <meshBasicMaterial
          color={palette.accentBright}
          transparent
          opacity={cameraMode === 'lyrics' ? 0.24 : 0.08}
        />
      </mesh>

      {/* Main Sleek 3D Wall-Mounted Display Chassis */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[boardW, boardH, boardD]} />
        <meshPhysicalMaterial
          color={palette.deckBody}
          roughness={colorMode === 'dark' ? 0.24 : 0.16}
          metalness={colorMode === 'dark' ? 0.42 : 0.12}
          clearcoat={0.95}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* Brushed Chrome Perimeter Frame Strips */}
      <mesh position={[0, boardH / 2 + 0.025, 0]}>
        <boxGeometry args={[boardW + 0.08, 0.05, boardD + 0.03]} />
        <meshStandardMaterial color={palette.deckTrim} metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[0, -boardH / 2 - 0.025, 0]}>
        <boxGeometry args={[boardW + 0.08, 0.05, boardD + 0.03]} />
        <meshStandardMaterial color={palette.deckTrim} metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[-boardW / 2 - 0.025, 0, 0]}>
        <boxGeometry args={[0.05, boardH + 0.06, boardD + 0.03]} />
        <meshStandardMaterial color={palette.deckTrim} metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[boardW / 2 + 0.025, 0, 0]}>
        <boxGeometry args={[0.05, boardH + 0.06, boardD + 0.03]} />
        <meshStandardMaterial color={palette.deckTrim} metalness={0.92} roughness={0.18} />
      </mesh>

      {/* Glowing Accent LED Edge Bar along Top & Bottom of the 3D Board */}
      <mesh position={[0, boardH / 2 - 0.01, boardD / 2 + 0.012]}>
        <boxGeometry args={[boardW - 0.18, 0.026, 0.016]} />
        <meshStandardMaterial
          color={palette.accentBright}
          emissive={palette.accent}
          emissiveIntensity={cameraMode === 'lyrics' ? 2.0 : 0.8}
        />
      </mesh>
      <mesh position={[0, -boardH / 2 + 0.01, boardD / 2 + 0.012]}>
        <boxGeometry args={[boardW - 0.18, 0.026, 0.016]} />
        <meshStandardMaterial
          color={palette.accentBright}
          emissive={palette.accent}
          emissiveIntensity={cameraMode === 'lyrics' ? 1.8 : 0.7}
        />
      </mesh>

      {/* Recessed Dark Glass Screen Face */}
      <mesh position={[0, 0, boardD / 2 + 0.004]}>
        <planeGeometry args={[boardW - 0.14, boardH - 0.14]} />
        <meshPhysicalMaterial
          color={colorMode === 'dark' ? '#0a1016' : '#f4f8fc'}
          roughness={0.12}
          clearcoat={1}
        />
      </mesh>

      {/* Subtle Ambient Glow Around the Wall-Mounted Board */}
      <pointLight
        position={[0, 0, 1.3]}
        color={palette.accentBright}
        intensity={cameraMode === 'lyrics' ? 1.25 : 0.25}
        distance={6.2}
      />

      {/* Crisp HiDPI Interactive Lyrics Surface — sized cleanly inside the 3D wall frame */}
      {boardMounted && (
        <Html
          transform
          position={[0, 0, boardD / 2 + 0.016]}
          distanceFactor={2.65}
          style={{
            width: '540px',
            height: '340px',
            pointerEvents: cameraMode === 'lyrics' ? 'auto' : 'none',
            opacity: cameraMode === 'lyrics' ? 1 : 0,
            transition: 'opacity 0.22s ease',
          }}
        >
        <div
          className={`lyrics-board-screen ${colorMode}`}
          onWheel={(e) => {
            // Stop wheel from rotating the 3D case carousel while scrolling lyrics!
            e.stopPropagation();
            manualScrollUntilRef.current = Date.now() + 4500;
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Board Header */}
          <div className="lb-header">
            <div className="lb-track-meta">
              <div className={`lb-cover ${isPlaying && seatedTrackId === targetTrack?.id ? 'spinning' : ''}`}>
                {targetTrack?.coverUrl ? (
                  <img src={targetTrack.coverUrl} alt="" />
                ) : (
                  <Disc3 size={22} />
                )}
              </div>
              <div className="lb-titles">
                <div className="lb-title">{targetTrack ? targetTrack.title : 'No Track Selected'}</div>
                <div className="lb-artist">
                  {targetTrack ? targetTrack.artist : 'Choose a 3D case to view lyrics'}
                </div>
              </div>
            </div>

            <div className="lb-actions">
              {lyrics && lyrics.source !== 'none' && (
                <span className={`lb-badge ${lyrics.synced ? 'synced' : ''}`}>
                  {lyrics.instrumental
                    ? 'INSTRUMENTAL'
                    : lyrics.synced
                      ? 'SYNCED LYRICS'
                      : 'LYRICS'}
                </span>
              )}
              {targetTrack && seatedTrackId !== targetTrack.id && (
                <button
                  type="button"
                  className="lb-btn lb-btn-accent"
                  onClick={() => selectAndLoadTrack(targetTrack.id)}
                >
                  Play Disc
                </button>
              )}
              <div className="lb-size-group" title="Resize 3D Lyrics Card">
                <button
                  type="button"
                  className="lb-icon-btn"
                  onClick={() => setLyricsScale(lyricsScale - 0.12)}
                  disabled={lyricsScale <= 0.76}
                  aria-label="Shrink lyrics card"
                >
                  <Minus size={12} />
                </button>
                <span className="lb-size-pct">{Math.round(lyricsScale * 100)}%</span>
                <button
                  type="button"
                  className="lb-icon-btn"
                  onClick={() => setLyricsScale(lyricsScale + 0.12)}
                  disabled={lyricsScale >= 1.44}
                  aria-label="Enlarge lyrics card"
                >
                  <Plus size={12} />
                </button>
              </div>
              {targetTrack && (
                <button
                  type="button"
                  className="lb-icon-btn"
                  onClick={() => void handleRefreshLyrics()}
                  title="Refetch lyrics"
                >
                  <RefreshCw size={14} className={isLoading ? 'spin-icon' : ''} />
                </button>
              )}
              <button
                type="button"
                className="lb-btn"
                onClick={toggleLyricsMode}
                title="Glide back to 3D shelf (L)"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            </div>
          </div>

          {/* Board Body */}
          <div
            ref={scrollContainerRef}
            className="lb-body"
            onScroll={() => {
              // Keep scroll crisp
            }}
          >
            {!targetTrack ? (
              <div className="lb-state">
                <Music2 size={34} />
                <p>Select any 3D case to display its lyrics here.</p>
              </div>
            ) : isLoading ? (
              <div className="lb-state">
                <RefreshCw size={28} className="spin-icon" />
                <p>Fetching lyrics for &ldquo;{targetTrack.title}&rdquo;...</p>
              </div>
            ) : lyrics?.instrumental ? (
              <div className="lb-state">
                <Music2 size={34} />
                <strong>Instrumental Track</strong>
                <p>Sit back and watch the disc spin.</p>
              </div>
            ) : lyrics?.synced && lyrics.lines.length > 0 ? (
              <div className="lb-synced-list">
                {lyrics.lines.map((line, idx) => {
                  const isActive = idx === activeLineIdx;
                  const isPast = activeLineIdx >= 0 && idx < activeLineIdx;
                  return (
                    <button
                      key={`${line.time}-${idx}`}
                      ref={(el) => {
                        lineRefs.current[idx] = el;
                      }}
                      type="button"
                      dir="auto"
                      className={`lb-line ${isActive ? 'active' : isPast ? 'past' : 'upcoming'}`}
                      onClick={() => {
                        if (seatedTrackId === targetTrack.id) {
                          manualScrollUntilRef.current = 0;
                          requestSeek(line.time);
                        }
                      }}
                      title={
                        seatedTrackId === targetTrack.id
                          ? 'Click to jump song to this lyric'
                          : undefined
                      }
                    >
                      {line.text}
                    </button>
                  );
                })}
              </div>
            ) : lyrics?.plainText ? (
              <div className="lb-plain-text" dir="auto">
                {lyrics.plainText}
              </div>
            ) : (
              <div className="lb-state">
                <Music2 size={32} />
                <strong>Lyrics Not Found</strong>
                <p>
                  No online lyrics matched &ldquo;{targetTrack.title}&rdquo;. You can also place a{' '}
                  <code>.lrc</code> file next to the MP3.
                </p>
                <button
                  type="button"
                  className="lb-btn lb-btn-accent"
                  onClick={() => void handleRefreshLyrics()}
                >
                  <RefreshCw size={14} />
                  <span>Retry Search</span>
                </button>
              </div>
            )}
          </div>
        </div>
        </Html>
      )}
    </group>
  );
}
