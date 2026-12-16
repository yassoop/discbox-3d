import * as THREE from 'three';

export type AnimationPhase =
  | 'IDLE_SHELF'
  | 'RETURNING_PREVIOUS'
  | 'PRESENTING_CASE'
  | 'OPENING_CASE'
  | 'TRANSFERRING_DISC'
  | 'SEATING_AND_CLOSING'
  | 'EJECTING';

export const PHASE_DURATIONS: Record<AnimationPhase, number> = {
  IDLE_SHELF: 0,
  RETURNING_PREVIOUS: 0.45,
  PRESENTING_CASE: 0.48,
  OPENING_CASE: 0.56,
  TRANSFERRING_DISC: 1.08,
  SEATING_AND_CLOSING: 0.92,
  EJECTING: 0.52,
};

// Shared 3D world coordinates engineered for ZERO clipping between:
// 1. Carousel Cases (z <= -0.24)
// 2. Disc Player Deck & Opening Acrylic Lid (x in [-1.09, 1.09], z in [0.27, 2.43])
// 3. Presenting / Opening Hero Case (centered at x = -2.35, right edge <= -1.52)
export const FLOOR_Y = -1.12;
export const DECK_POS = new THREE.Vector3(0, -0.82, 1.38);
export const SPINDLE_WORLD = new THREE.Vector3(0, -0.58, 1.38);
export const SPINDLE_HOVER_WORLD = new THREE.Vector3(0, 0.42, 1.38);

export const CAROUSEL_FOCUS_POS = new THREE.Vector3(0, 1.18, -0.35);
export const HERO_CASE_POS = new THREE.Vector3(-2.35, 1.06, 1.25);
export const HERO_CASE_EULER = new THREE.Euler(0.04, 0.28, 0);

export const DECK_LID_HINGE_LOCAL_Z = -1.11;
export const DECK_LID_OPEN_ANGLE = -0.88; // radians (~50 deg), clears disc arc and stays well forward of carousel

// Local offset of the disc hub inside the case's inner tray
export const CASE_DISC_LOCAL_OFFSET = new THREE.Vector3(0.04, -0.06, 0.03);
export const CASE_LID_OPEN_ANGLE = -2.18; // radians (~-125 deg, swings left away from player)

export function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function cubicBezierVec3(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  t: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  out.set(
    uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
    uuu * p0.z + 3 * uu * t * p1.z + 3 * u * tt * p2.z + ttt * p3.z
  );
  return out;
}

/**
 * Computes the exact world-space position of the disc while seated inside the Hero Case.
 */
export function getHeroCaseDiscHubWorld(out = new THREE.Vector3()): THREE.Vector3 {
  const q = new THREE.Quaternion().setFromEuler(HERO_CASE_EULER);
  return out.copy(CASE_DISC_LOCAL_OFFSET).applyQuaternion(q).add(HERO_CASE_POS);
}

/**
 * Determines whether the Disc Player's clear acrylic cover should be open or closed.
 * Stays CLOSED at idle (both when empty and while playing/paused), opening ONLY while
 * loading, swapping, or ejecting a disc!
 */
export function shouldDeckLidBeOpen(phase: AnimationPhase): boolean {
  return (
    phase === 'RETURNING_PREVIOUS' ||
    phase === 'PRESENTING_CASE' ||
    phase === 'OPENING_CASE' ||
    phase === 'TRANSFERRING_DISC' ||
    phase === 'EJECTING'
  );
}

export interface DiscTransferPose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
}

const _caseQuat = new THREE.Quaternion().setFromEuler(HERO_CASE_EULER);
const _flatQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const _normal = new THREE.Vector3(0, 0, 1).applyQuaternion(_caseQuat).normalize();
const _hubWorld = getHeroCaseDiscHubWorld(new THREE.Vector3());
const _liftPoint = _hubWorld.clone().addScaledVector(_normal, 0.66);
// High sweeping arc clears the open acrylic lid completely before dropping straight onto spindle
const _arcC1 = new THREE.Vector3(-1.15, 2.08, 2.45);
const _arcC2 = new THREE.Vector3(-0.08, 1.56, 2.05);

/**
 * Evaluates the Hero Disc's exact 3D position and orientation across TRANSFERRING_DISC (t in [0, 1]).
 */
export function evaluateDiscTransferPose(progress: number): DiscTransferPose {
  const t = clamp01(progress);
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();

  if (t <= 0.22) {
    const k = easeOutCubic(t / 0.22);
    position.lerpVectors(_hubWorld, _liftPoint, k);
    quaternion.copy(_caseQuat);
  } else if (t <= 0.8) {
    const k = easeInOutCubic((t - 0.22) / 0.58);
    cubicBezierVec3(_liftPoint, _arcC1, _arcC2, SPINDLE_HOVER_WORLD, k, position);
    quaternion.slerpQuaternions(_caseQuat, _flatQuat, k);
  } else {
    const raw = (t - 0.8) / 0.2;
    const k = easeOutCubic(raw);
    position.lerpVectors(SPINDLE_HOVER_WORLD, SPINDLE_WORLD, k);
    if (raw > 0.72 && raw < 1) {
      const bounce = Math.sin(((raw - 0.72) / 0.28) * Math.PI) * 0.018;
      position.y += bounce;
    }
    quaternion.copy(_flatQuat);
  }

  return { position, quaternion };
}

/**
 * Evaluates the outgoing disc pose during RETURNING_PREVIOUS or EJECTING (t in [0, 1]).
 */
export function evaluateDiscEjectPose(progress: number): {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  opacity: number;
} {
  const t = clamp01(progress);
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const ejectMid = new THREE.Vector3(0, 0.58, 1.52);
  const ejectEnd = new THREE.Vector3(2.6, 1.35, -0.5);
  const endQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, -0.5, 0.2));

  if (t <= 0.35) {
    const k = easeOutCubic(t / 0.35);
    position.lerpVectors(SPINDLE_WORLD, ejectMid, k);
    quaternion.copy(_flatQuat);
  } else {
    const k = easeInOutCubic((t - 0.35) / 0.65);
    position.lerpVectors(ejectMid, ejectEnd, k);
    quaternion.slerpQuaternions(_flatQuat, endQuat, k);
  }

  const opacity = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
  return { position, quaternion, opacity: clamp01(opacity) };
}

export function getNextAnimationPhase(
  current: AnimationPhase
): { next: AnimationPhase; triggersPlayback: boolean } {
  switch (current) {
    case 'RETURNING_PREVIOUS':
      return { next: 'PRESENTING_CASE', triggersPlayback: false };
    case 'PRESENTING_CASE':
      return { next: 'OPENING_CASE', triggersPlayback: false };
    case 'OPENING_CASE':
      return { next: 'TRANSFERRING_DISC', triggersPlayback: false };
    case 'TRANSFERRING_DISC':
      return { next: 'SEATING_AND_CLOSING', triggersPlayback: true };
    case 'SEATING_AND_CLOSING':
      return { next: 'IDLE_SHELF', triggersPlayback: false };
    case 'EJECTING':
      return { next: 'IDLE_SHELF', triggersPlayback: false };
    default:
      return { next: 'IDLE_SHELF', triggersPlayback: false };
  }
}
