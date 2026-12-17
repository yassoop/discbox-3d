import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePlayerStore } from '../store/playerStore.ts';
import { createCollectorBackCoverTexture } from './textureManager.ts';
import { XboxCase3D } from './XboxCase3D.tsx';

export const INSPECT_CASE_POS = new THREE.Vector3(0, 1.38, 3.1);

// Shared rotation target so the Inspect HUD's "Flip Front / Back" button can trigger a smooth 180° flip!
export const inspectRotationTarget = {
  rotY: 0.25,
  rotX: 0.04,
};

export function triggerInspectFlip(): void {
  const cur = inspectRotationTarget.rotY;
  // Flip cleanly to the opposite side (front <-> collector back cover)
  const normalized = ((cur % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const showingBack = normalized > Math.PI * 0.5 && normalized < Math.PI * 1.5;
  inspectRotationTarget.rotY = showingBack ? 0.2 : Math.PI - 0.18;
  inspectRotationTarget.rotX = 0.04;
}

/**
 * Interactive 360° Flip & Inspect 3D Case Stage.
 * Renders the chosen 3D case close to the camera with its collector back cover
 * and lets the user freely spin & tilt it with smooth pointer drag!
 */
export function InspectCase3D() {
  const inspectTrackId = usePlayerStore((s) => s.inspectTrackId);
  const tracks = usePlayerStore((s) => s.tracks);
  const favoriteIds = usePlayerStore((s) => s.favoriteIds);
  const listeningStats = usePlayerStore((s) => s.listeningStats);

  const groupRef = useRef<THREE.Group>(null);
  const dragRef = useRef<{ startX: number; startY: number; baseY: number; baseX: number } | null>(
    null
  );

  const trackIndex = useMemo(
    () => (inspectTrackId ? tracks.findIndex((t) => t.id === inspectTrackId) : -1),
    [tracks, inspectTrackId]
  );
  const track = trackIndex >= 0 ? tracks[trackIndex] : null;

  const backCoverTex = useMemo(() => {
    if (!track) return null;
    const spins = listeningStats.trackSpins[track.id] ?? 0;
    return createCollectorBackCoverTexture(track, trackIndex + 1, tracks.length, spins);
  }, [track, trackIndex, tracks.length, listeningStats.trackSpins]);

  useEffect(() => {
    return () => {
      backCoverTex?.dispose();
    };
  }, [backCoverTex]);

  useEffect(() => {
    if (!inspectTrackId) return;
    inspectRotationTarget.rotY = 0.26;
    inspectRotationTarget.rotX = 0.04;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.inspect-hud-bar') || target?.closest('.nxe-topbar')) return;
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        baseY: inspectRotationTarget.rotY,
        baseX: inspectRotationTarget.rotX,
      };
    };
    const onPointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      inspectRotationTarget.rotY = d.baseY + (e.clientX - d.startX) * 0.011;
      inspectRotationTarget.rotX = THREE.MathUtils.clamp(
        d.baseX + (e.clientY - d.startY) * 0.008,
        -0.55,
        0.55
      );
    };
    const onPointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [inspectTrackId]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-dt * 9);
    const floatY = Math.sin(state.clock.elapsedTime * 1.6) * 0.035;
    groupRef.current.position.set(INSPECT_CASE_POS.x, INSPECT_CASE_POS.y + floatY, INSPECT_CASE_POS.z);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      inspectRotationTarget.rotY,
      k
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      inspectRotationTarget.rotX,
      k
    );
  });

  if (!track) return null;

  return (
    <group ref={groupRef} position={INSPECT_CASE_POS} scale={1.08}>
      <XboxCase3D
        track={track}
        highlighted
        isFavorite={favoriteIds.includes(track.id)}
        backCoverTex={backCoverTex}
      />
    </group>
  );
}
