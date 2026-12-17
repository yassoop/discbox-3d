import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Track } from '../../shared/types.ts';
import { getFilteredTracks, resolveGraphicsTier, usePlayerStore } from '../store/playerStore.ts';
import { CAROUSEL_FOCUS_POS } from './choreography.ts';
import { preloadTrackTextures } from './textureManager.ts';
import { XboxCase3D } from './XboxCase3D.tsx';

const VISIBLE_HALF_WINDOW = 5;

interface CarouselSlotProps {
  track: Track;
  index: number;
  scrollRef: React.MutableRefObject<number>;
  isFocused: boolean;
  isFavorite: boolean;
  hiddenByHero: boolean;
  onSelect: () => void;
  onContextMenu: (e: ThreeEvent<MouseEvent>) => void;
}

function computeSlotPose(
  offset: number,
  hovered: boolean,
  isFocused: boolean,
  playerFocused: boolean
) {
  if (playerFocused) {
    // Curved Collector's Wall Arc behind the player when user focuses on Player View!
    const clamped = Math.max(-5, Math.min(5, offset));
    const angle = clamped * 0.25;
    const radius = 5.1;
    const x = Math.sin(angle) * radius;
    const z = -2.25 - (radius - Math.cos(angle) * radius) * 0.55;
    const y = 1.65 + Math.cos(angle) * 0.34;
    const rotY = -angle * 0.85;
    const scale = 0.66 - Math.abs(clamped) * 0.025;
    return { x, y, z, rotY, scale };
  }

  const absOff = Math.abs(offset);
  const sign = Math.sign(offset);
  const x = offset * 1.12 + sign * Math.min(absOff, 1) * 0.34;
  const z =
    CAROUSEL_FOCUS_POS.z - Math.min(absOff, 1) * 0.86 - Math.max(0, absOff - 1) * 0.22;
  const y =
    CAROUSEL_FOCUS_POS.y - Math.min(absOff, 1) * 0.08 + (hovered && isFocused ? 0.08 : 0);
  const rotY = -sign * Math.min(absOff, 1) * 0.54 - offset * 0.04;
  const scale = Math.max(
    0.6,
    (0.9 - Math.min(absOff, 1) * 0.16 - Math.max(0, absOff - 1) * 0.03) *
      (hovered && isFocused ? 1.04 : 1)
  );
  return { x, y, z, rotY, scale };
}

function CarouselSlot({
  track,
  index,
  scrollRef,
  isFocused,
  isFavorite,
  hiddenByHero,
  onSelect,
  onContextMenu,
}: CarouselSlotProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const hoverTiltRef = useRef({ x: 0, y: 0 });

  // Spawn directly at the true shelf slot pose so entering edge cases NEVER flash through center!
  const initialPose = useMemo(
    () =>
      computeSlotPose(
        index - scrollRef.current,
        false,
        isFocused,
        usePlayerStore.getState().cameraMode === 'player'
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const { cameraMode, inspectTrackId } = usePlayerStore.getState();
    const playerFocused = cameraMode === 'player';
    const { x, y, z, rotY, scale } = computeSlotPose(
      index - scrollRef.current,
      hovered,
      isFocused,
      playerFocused
    );

    const k = 1 - Math.exp(-dt * (playerFocused ? 6.5 : 12));
    const targetZ = inspectTrackId ? z - 3.2 : z;
    const tiltX = hovered && isFocused && !playerFocused ? hoverTiltRef.current.x : 0;
    const tiltY = hovered && isFocused && !playerFocused ? hoverTiltRef.current.y : 0;

    group.position.x = THREE.MathUtils.lerp(group.position.x, x, k);
    group.position.y = THREE.MathUtils.lerp(group.position.y, y, k);
    group.position.z = THREE.MathUtils.lerp(group.position.z, targetZ, k);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, tiltX, k);
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, rotY + tiltY, k);
    const s = THREE.MathUtils.lerp(group.scale.x, scale, k);
    group.scale.setScalar(s);
  });

  return (
    <group
      ref={groupRef}
      visible={!hiddenByHero}
      position={[initialPose.x, initialPose.y, initialPose.z]}
      rotation={[0, initialPose.rotY, 0]}
      scale={initialPose.scale}
    >
      <XboxCase3D
        track={track}
        highlighted={isFocused || hovered}
        isFavorite={isFavorite}
        onClick={onSelect}
        onContextMenu={onContextMenu}
        onPointerOver={() => {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          hoverTiltRef.current.x = 0;
          hoverTiltRef.current.y = 0;
          document.body.style.cursor = 'auto';
        }}
        onPointerMove={(e) => {
          if (!isFocused || !groupRef.current) return;
          const local = groupRef.current.worldToLocal(e.point.clone());
          hoverTiltRef.current.y = THREE.MathUtils.clamp(local.x * 0.24, -0.22, 0.22);
          hoverTiltRef.current.x = THREE.MathUtils.clamp(-local.y * 0.14, -0.15, 0.15);
        }}
      />
    </group>
  );
}

export function CaseCarousel3D() {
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
  const incomingTrackId = usePlayerStore((s) => s.incomingTrackId);
  const phase = usePlayerStore((s) => s.phase);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const tier = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode);
  const halfWindow = tier === 'performance' ? 2 : tier === 'hd' ? 3 : VISIBLE_HALF_WINDOW;
  const liteMode = tier === 'performance';
  const setFocusedIndex = usePlayerStore((s) => s.setFocusedIndex);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);
  const setContextMenu = usePlayerStore((s) => s.setContextMenu);

  const filtered = useMemo(() => {
    const activeCrate = selectedCrateId
      ? crates.find((c) => c.id === selectedCrateId) ?? null
      : null;
    return getFilteredTracks(tracks, searchQuery, selectedFolder, {
      favoritesOnly,
      favoriteIds,
      crateTrackIds: activeCrate ? activeCrate.trackIds : null,
      sortBy,
      playHistory,
    });
  }, [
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

  const favSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const scrollRef = useRef(focusedIndex);

  // Proactively pre-decode cover textures ±12 slots ahead so scrolling NEVER shows a blank cover!
  useEffect(() => {
    preloadTrackTextures(filtered, focusedIndex, liteMode, 12);
  }, [filtered, focusedIndex, liteMode]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    scrollRef.current = THREE.MathUtils.lerp(
      scrollRef.current,
      focusedIndex,
      1 - Math.exp(-dt * 11)
    );
  });

  const visibleItems = useMemo(() => {
    const start = Math.max(0, focusedIndex - halfWindow);
    const end = Math.min(filtered.length - 1, focusedIndex + halfWindow);
    const items: Array<{ track: Track; index: number }> = [];
    for (let i = start; i <= end; i += 1) {
      items.push({ track: filtered[i], index: i });
    }
    return items;
  }, [filtered, focusedIndex, halfWindow]);

  const heroActive =
    Boolean(incomingTrackId) &&
    (phase === 'PRESENTING_CASE' ||
      phase === 'OPENING_CASE' ||
      phase === 'TRANSFERRING_DISC' ||
      phase === 'SEATING_AND_CLOSING');

  return (
    <group>
      {visibleItems.map(({ track, index }) => {
        const isFocused = index === focusedIndex;
        const hiddenByHero = heroActive && track.id === incomingTrackId;
        return (
          <CarouselSlot
            key={track.id}
            track={track}
            index={index}
            scrollRef={scrollRef}
            isFocused={isFocused}
            isFavorite={favSet.has(track.id)}
            hiddenByHero={hiddenByHero}
            onSelect={() => {
              if (isFocused) {
                selectAndLoadTrack(track.id);
              } else {
                setFocusedIndex(index);
              }
            }}
            onContextMenu={(e) => {
              setFocusedIndex(index);
              setContextMenu({
                trackId: track.id,
                x: e.nativeEvent.clientX,
                y: e.nativeEvent.clientY,
              });
            }}
          />
        );
      })}
    </group>
  );
}
