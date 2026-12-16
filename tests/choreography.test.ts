import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CAROUSEL_FOCUS_POS,
  DECK_LID_HINGE_LOCAL_Z,
  DECK_POS,
  evaluateDiscTransferPose,
  getHeroCaseDiscHubWorld,
  getNextAnimationPhase,
  HERO_CASE_POS,
  shouldDeckLidBeOpen,
  SPINDLE_WORLD,
} from '../src/scene/choreography.ts';
import { BACKDROP_OPTIONS, getScenePalette } from '../src/theme/themes.ts';

describe('choreography & geometric clearance', () => {
  it('keeps the player plastic cover closed at idle and while seating, opening only for disc swaps', () => {
    expect(shouldDeckLidBeOpen('IDLE_SHELF')).toBe(false);
    expect(shouldDeckLidBeOpen('SEATING_AND_CLOSING')).toBe(false);
    expect(shouldDeckLidBeOpen('PRESENTING_CASE')).toBe(true);
    expect(shouldDeckLidBeOpen('OPENING_CASE')).toBe(true);
    expect(shouldDeckLidBeOpen('TRANSFERRING_DISC')).toBe(true);
    expect(shouldDeckLidBeOpen('RETURNING_PREVIOUS')).toBe(true);
    expect(shouldDeckLidBeOpen('EJECTING')).toBe(true);
  });

  it('maintains guaranteed spatial clearance between Hero Case, Carousel, and open Player Lid', () => {
    // Widest possible case (Vinyl LP = 1.96 wide -> half-width = 0.98, angled at 0.28 rad -> ~0.94 X reach)
    const heroCaseRightEdgeX = HERO_CASE_POS.x + 0.98 * Math.cos(0.28);
    const deckLidLeftEdgeX = DECK_POS.x - 1.09;
    expect(heroCaseRightEdgeX).toBeLessThan(deckLidLeftEdgeX - 0.25);

    // Carousel front face stays cleanly behind the player's rear lid hinge
    const carouselFrontZ = CAROUSEL_FOCUS_POS.z + 0.12;
    const deckLidRearHingeZ = DECK_POS.z + DECK_LID_HINGE_LOCAL_Z;
    expect(carouselFrontZ).toBeLessThan(deckLidRearHingeZ - 0.3);
  });

  it('starts disc transfer at the exact Hero Case inner hub world coordinates', () => {
    const startPose = evaluateDiscTransferPose(0);
    const hub = getHeroCaseDiscHubWorld(new THREE.Vector3());
    expect(startPose.position.distanceTo(hub)).toBeLessThan(1e-5);
  });

  it('lands the disc squarely on SPINDLE_WORLD lying flat horizontal at t = 1', () => {
    const endPose = evaluateDiscTransferPose(1);
    expect(endPose.position.distanceTo(SPINDLE_WORLD)).toBeLessThan(1e-5);

    const localNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(endPose.quaternion);
    expect(localNormal.x).toBeCloseTo(0, 4);
    expect(localNormal.y).toBeCloseTo(1, 4);
    expect(localNormal.z).toBeCloseTo(0, 4);
  });

  it('clears the case tray and open acrylic lid before dropping onto spindle', () => {
    const liftPose = evaluateDiscTransferPose(0.22);
    const midPose = evaluateDiscTransferPose(0.5);
    const hoverPose = evaluateDiscTransferPose(0.8);

    expect(midPose.position.y).toBeGreaterThan(SPINDLE_WORLD.y + 1.4);
    expect(hoverPose.position.x).toBeCloseTo(SPINDLE_WORLD.x, 4);
    expect(hoverPose.position.z).toBeCloseTo(SPINDLE_WORLD.z, 4);
    expect(hoverPose.position.y).toBeGreaterThan(SPINDLE_WORLD.y + 0.8);
    expect(liftPose.position.z).toBeGreaterThan(getHeroCaseDiscHubWorld().z + 0.45);
  });

  it('triggers playback right as TRANSFERRING_DISC finishes and seats on spindle', () => {
    expect(getNextAnimationPhase('TRANSFERRING_DISC')).toEqual({
      next: 'SEATING_AND_CLOSING',
      triggersPlayback: true,
    });
  });

  it('provides valid Light and Dark palettes for every studio backdrop theme', () => {
    for (const opt of BACKDROP_OPTIONS) {
      const light = getScenePalette(opt.id, 'light');
      const dark = getScenePalette(opt.id, 'dark');
      expect(light.bg).not.toBe(dark.bg);
      expect(light.deckBody).not.toBe(dark.deckBody);
      expect(light.accent).toMatch(/^#/);
      expect(dark.accent).toMatch(/^#/);
    }
  });
});
