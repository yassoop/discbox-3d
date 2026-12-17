import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { nxeSfx } from '../audio/nxeSfx.ts';
import { usePlayerStore } from '../store/playerStore.ts';
import {
  CAROUSEL_FOCUS_POS,
  CASE_LID_OPEN_ANGLE,
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  evaluateDiscEjectPose,
  evaluateDiscTransferPose,
  HERO_CASE_EULER,
  HERO_CASE_POS,
  PHASE_DURATIONS,
  SPINDLE_WORLD,
} from './choreography.ts';
import { OpticalDisc3D } from './OpticalDisc3D.tsx';
import { XboxCase3D } from './XboxCase3D.tsx';

const FLAT_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const ZERO_QUAT = new THREE.Quaternion();
const HERO_QUAT = new THREE.Quaternion().setFromEuler(HERO_CASE_EULER);
const PLAYER_ARC_CENTER_POS = new THREE.Vector3(0, 1.99, -2.25);
const RETURN_MID_POS = new THREE.Vector3();
const SHELF_FOCUSED_SCALE = 0.9;
const HERO_PRESENT_SCALE = 0.96;
const PLAYER_ARC_SCALE = 0.66;

/**
 * Decoupled 3D Hero Case + Disc Choreography Rig.
 * Zero React setState calls inside useFrame — mutates Three.js transforms directly
 * for buttery 60 FPS case opening, disc flight, lid closing, and spinning!
 */
export function HeroRig3D() {
  const tracks = usePlayerStore((s) => s.tracks);
  const phase = usePlayerStore((s) => s.phase);
  const incomingTrackId = usePlayerStore((s) => s.incomingTrackId);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const outgoingTrackId = usePlayerStore((s) => s.outgoingTrackId);
  const favoriteIds = usePlayerStore((s) => s.favoriteIds);

  const heroCaseGroupRef = useRef<THREE.Group>(null);
  const heroLidPivotRef = useRef<THREE.Group>(null);
  const transferDiscRef = useRef<THREE.Group>(null);
  const seatedDiscRef = useRef<THREE.Group>(null);
  const outgoingDiscRef = useRef<THREE.Group>(null);

  const spinVelocityRef = useRef(0);
  const spinAngleRef = useRef(0);
  const discScrubRef = useRef<{ startX: number; startTime: number } | null>(null);

  useEffect(() => {
    if (phase === 'OPENING_CASE') {
      nxeSfx.playCaseOpen();
    } else if (phase === 'SEATING_AND_CLOSING') {
      nxeSfx.playDiscSeat();
    } else if (phase === 'RETURNING_PREVIOUS' || phase === 'EJECTING') {
      nxeSfx.playEject();
    }
  }, [phase]);

  const incomingTrack = useMemo(
    () => tracks.find((t) => t.id === incomingTrackId) ?? null,
    [tracks, incomingTrackId]
  );
  const seatedTrack = useMemo(
    () => tracks.find((t) => t.id === seatedTrackId) ?? null,
    [tracks, seatedTrackId]
  );
  const outgoingTrack = useMemo(
    () => tracks.find((t) => t.id === outgoingTrackId) ?? null,
    [tracks, outgoingTrackId]
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = usePlayerStore.getState();
    store.tickAnimation(dt);

    const { phase: curPhase, phaseElapsed, isPlaying, seatedTrackId: curSeated } =
      usePlayerStore.getState();

    const duration = PHASE_DURATIONS[curPhase] || 1;
    const progress = clamp01(phaseElapsed / duration);

    // 1. Hero Case Transform & Direct Lid Hinge Mutation (zero React re-renders!)
    if (heroCaseGroupRef.current) {
      const inPlayerView = store.cameraMode === 'player';
      const shelfPos = inPlayerView ? PLAYER_ARC_CENTER_POS : CAROUSEL_FOCUS_POS;
      const shelfScale = inPlayerView ? PLAYER_ARC_SCALE : SHELF_FOCUSED_SCALE;

      if (curPhase === 'PRESENTING_CASE') {
        const k = easeInOutCubic(progress);
        heroCaseGroupRef.current.position.lerpVectors(shelfPos, HERO_CASE_POS, k);
        heroCaseGroupRef.current.quaternion.slerpQuaternions(ZERO_QUAT, HERO_QUAT, k);
        heroCaseGroupRef.current.scale.setScalar(
          THREE.MathUtils.lerp(shelfScale, HERO_PRESENT_SCALE, k)
        );
        if (heroLidPivotRef.current) heroLidPivotRef.current.rotation.y = 0;
      } else if (curPhase === 'OPENING_CASE') {
        heroCaseGroupRef.current.position.copy(HERO_CASE_POS);
        heroCaseGroupRef.current.quaternion.copy(HERO_QUAT);
        heroCaseGroupRef.current.scale.setScalar(HERO_PRESENT_SCALE);
        if (heroLidPivotRef.current) {
          heroLidPivotRef.current.rotation.y = CASE_LID_OPEN_ANGLE * easeOutCubic(progress);
        }
      } else if (curPhase === 'TRANSFERRING_DISC') {
        heroCaseGroupRef.current.position.copy(HERO_CASE_POS);
        heroCaseGroupRef.current.quaternion.copy(HERO_QUAT);
        heroCaseGroupRef.current.scale.setScalar(HERO_PRESENT_SCALE);
        if (heroLidPivotRef.current) {
          heroLidPivotRef.current.rotation.y = CASE_LID_OPEN_ANGLE;
        }
      } else if (curPhase === 'SEATING_AND_CLOSING') {
        // First 42%: smoothly close the hinged case lid; 20%..100%: unhurried velvet glide back onto shelf
        const lidClose = clamp01(progress / 0.42);
        const glideBack = easeInOutCubic(clamp01((progress - 0.18) / 0.82));
        if (heroLidPivotRef.current) {
          heroLidPivotRef.current.rotation.y =
            CASE_LID_OPEN_ANGLE * (1 - easeInOutCubic(lidClose));
        }
        RETURN_MID_POS.lerpVectors(HERO_CASE_POS, shelfPos, glideBack);
        // Gentle subtle lift arc so the case glides cleanly back without snapping flat
        RETURN_MID_POS.y += Math.sin(glideBack * Math.PI) * 0.14;
        heroCaseGroupRef.current.position.copy(RETURN_MID_POS);
        heroCaseGroupRef.current.quaternion.slerpQuaternions(HERO_QUAT, ZERO_QUAT, glideBack);
        heroCaseGroupRef.current.scale.setScalar(
          THREE.MathUtils.lerp(HERO_PRESENT_SCALE, shelfScale, glideBack)
        );
      }
    }

    // 2. Flying Disc Transfer (Case Hub -> Player Center Spindle)
    if (curPhase === 'TRANSFERRING_DISC' && transferDiscRef.current) {
      const pose = evaluateDiscTransferPose(progress);
      transferDiscRef.current.position.copy(pose.position);
      transferDiscRef.current.quaternion.copy(pose.quaternion);
    }

    // 3. Outgoing Disc (Returning / Ejecting from Spindle) — scale smoothly down at end instead of React setState
    if (
      (curPhase === 'RETURNING_PREVIOUS' || curPhase === 'EJECTING') &&
      outgoingDiscRef.current
    ) {
      const pose = evaluateDiscEjectPose(progress);
      outgoingDiscRef.current.position.copy(pose.position);
      outgoingDiscRef.current.quaternion.copy(pose.quaternion);
      outgoingDiscRef.current.scale.setScalar(Math.max(0.01, pose.opacity));
    }

    // 4. Seated Disc Spinning on Player Spindle
    const targetSpeed = isPlaying && curSeated ? 3.2 : 0;
    spinVelocityRef.current = THREE.MathUtils.lerp(
      spinVelocityRef.current,
      targetSpeed,
      1 - Math.exp(-dt * (isPlaying ? 3.4 : 2.6))
    );
    spinAngleRef.current += spinVelocityRef.current * dt;

    if (seatedDiscRef.current && curSeated) {
      seatedDiscRef.current.position.copy(SPINDLE_WORLD);
      seatedDiscRef.current.rotation.set(-Math.PI / 2, 0, -spinAngleRef.current, 'YXZ');
    }
  });

  const showHeroCase =
    Boolean(incomingTrack) &&
    (phase === 'PRESENTING_CASE' ||
      phase === 'OPENING_CASE' ||
      phase === 'TRANSFERRING_DISC' ||
      phase === 'SEATING_AND_CLOSING');

  const showInnerCaseDisc = phase === 'PRESENTING_CASE' || phase === 'OPENING_CASE';
  const showTransferDisc = Boolean(incomingTrack) && phase === 'TRANSFERRING_DISC';
  const showOutgoingDisc =
    Boolean(outgoingTrack) && (phase === 'RETURNING_PREVIOUS' || phase === 'EJECTING');

  return (
    <group>
      {/* Animated Hero 3D Case */}
      {showHeroCase && incomingTrack && (
        <group ref={heroCaseGroupRef} position={CAROUSEL_FOCUS_POS} scale={SHELF_FOCUSED_SCALE}>
          <XboxCase3D
            track={incomingTrack}
            lidPivotRef={heroLidPivotRef}
            showInnerDisc={showInnerCaseDisc}
            highlighted
            isFavorite={favoriteIds.includes(incomingTrack.id)}
          />
        </group>
      )}

      {/* Flying Disc in Mid-Transfer from Case to Player Spindle */}
      {showTransferDisc && incomingTrack && (
        <group ref={transferDiscRef}>
          <OpticalDisc3D track={incomingTrack} radius={0.68} />
        </group>
      )}

      {/* Seated Disc Spinning Squarely on the Disc Player Spindle — Drag left/right on the 3D disc to scrub! */}
      {seatedTrack && (
        <group
          ref={seatedDiscRef}
          position={SPINDLE_WORLD}
          quaternion={FLAT_QUAT}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'grab';
          }}
          onPointerOut={() => {
            if (!discScrubRef.current) document.body.style.cursor = 'auto';
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            const st = usePlayerStore.getState();
            if (st.duration <= 0) return;
            discScrubRef.current = { startX: e.clientX, startTime: st.currentTime };
            document.body.style.cursor = 'grabbing';
            const onMove = (ev: PointerEvent) => {
              const drag = discScrubRef.current;
              if (!drag) return;
              const dx = ev.clientX - drag.startX;
              const cur = usePlayerStore.getState();
              const nextTime = Math.max(0, Math.min(cur.duration, drag.startTime + dx * 0.25));
              spinAngleRef.current += dx * 0.002;
              cur.requestSeek(nextTime);
            };
            const onUp = () => {
              discScrubRef.current = null;
              document.body.style.cursor = 'auto';
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
          }}
        >
          <OpticalDisc3D track={seatedTrack} radius={0.68} />
        </group>
      )}

      {/* Outgoing Disc Lifting off Player during Swap or Eject */}
      {showOutgoingDisc && outgoingTrack && (
        <group ref={outgoingDiscRef} position={SPINDLE_WORLD} quaternion={FLAT_QUAT}>
          <OpticalDisc3D track={outgoingTrack} radius={0.68} />
        </group>
      )}
    </group>
  );
}
