import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioSpectrumBars, SPECTRUM_BAR_COUNT } from '../audio/spectrumBus.ts';
import { resolveGraphicsTier, usePlayerStore } from '../store/playerStore.ts';
import { getScenePalette } from '../theme/themes.ts';
import {
  DECK_LID_HINGE_LOCAL_Z,
  DECK_LID_OPEN_ANGLE,
  DECK_POS,
  FLOOR_Y,
  shouldDeckLidBeOpen,
  SPINDLE_WORLD,
} from './choreography.ts';

/**
 * 3D Disc Player Deck with:
 * - Clear curved acrylic dust cover that stays CLOSED until you choose a song (and closes once seated!)
 * - 48-bar 3D audio spectrum visualizer ring matching the active theme accent
 * - Light & Dark mode hardware materials (Pearl White vs Brushed Graphite/Obsidian)
 * - Precision chrome spindle aligned to SPINDLE_WORLD & audio-reactive Ring of Light
 */
export function DiscPlayerDeck3D() {
  const ringMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const laserMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const platterGroovesRef = useRef<THREE.Group>(null);
  const dustLidHingeRef = useRef<THREE.Group>(null);
  const spectrumMeshRef = useRef<THREE.InstancedMesh>(null);
  const spinVelRef = useRef(0);
  const smoothedBarsRef = useRef(new Float32Array(SPECTRUM_BAR_COUNT));

  const dummyObj = useMemo(() => new THREE.Object3D(), []);

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const phase = usePlayerStore((s) => s.phase);
  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);
  const adaptiveAccent = usePlayerStore((s) => s.adaptiveAccent);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const liteMode = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode) === 'performance';
  const palette = getScenePalette(backdropTheme, colorMode, adaptiveLighting ? adaptiveAccent : null);

  const deckHeight = SPINDLE_WORLD.y - FLOOR_Y;
  const deckBaseY = FLOOR_Y;
  const platterTopY = SPINDLE_WORLD.y - 0.032;
  const lidRadius = 1.07;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { isPlaying: playing, audioEnergy, seatedTrackId: seated, phase: curPhase } =
      usePlayerStore.getState();

    // 1. Platter spins in lockstep with seated disc
    const targetVel = playing && seated ? 2.4 : 0;
    spinVelRef.current = THREE.MathUtils.lerp(spinVelRef.current, targetVel, dt * 3.5);
    if (platterGroovesRef.current) {
      platterGroovesRef.current.rotation.y -= spinVelRef.current * dt;
    }

    // 2. Clear Acrylic Dust Lid: STAYS CLOSED at idle (even when empty!),
    // opens cleanly ONLY while loading/swapping/ejecting a disc, and closes right after seating!
    if (dustLidHingeRef.current) {
      const targetLidX = shouldDeckLidBeOpen(curPhase) ? DECK_LID_OPEN_ANGLE : 0;
      dustLidHingeRef.current.rotation.x = THREE.MathUtils.lerp(
        dustLidHingeRef.current.rotation.x,
        targetLidX,
        1 - Math.exp(-dt * 6.0)
      );
    }

    // 3. 48-Bar 3D Audio Spectrum Ring around platter bezel
    if (spectrumMeshRef.current) {
      const spectrumRadius = 1.155;
      const baseY = deckBaseY + 0.41;
      for (let i = 0; i < SPECTRUM_BAR_COUNT; i += 1) {
        const raw = playing && seated ? audioSpectrumBars[i] : 0;
        const prev = smoothedBarsRef.current[i];
        const nextVal = THREE.MathUtils.lerp(prev, raw, 1 - Math.exp(-dt * 16));
        smoothedBarsRef.current[i] = nextVal;

        const angle = (i / SPECTRUM_BAR_COUNT) * Math.PI * 2;
        const barH = 0.022 + nextVal * 0.34;
        dummyObj.position.set(
          Math.cos(angle) * spectrumRadius,
          baseY + barH / 2,
          Math.sin(angle) * spectrumRadius
        );
        dummyObj.rotation.set(0, -angle, 0);
        dummyObj.scale.set(1, barH, 1);
        dummyObj.updateMatrix();
        spectrumMeshRef.current.setMatrixAt(i, dummyObj.matrix);
      }
      spectrumMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Ring of Light & Optical Laser glow
    if (ringMatRef.current) {
      const active =
        Boolean(seated) ||
        curPhase === 'TRANSFERRING_DISC' ||
        curPhase === 'SEATING_AND_CLOSING';
      const baseGlow = active ? (playing ? 1.55 + audioEnergy * 1.45 : 0.7) : 0.25;
      ringMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        ringMatRef.current.emissiveIntensity,
        baseGlow,
        dt * 8
      );
    }

    if (laserMatRef.current) {
      const laserOn = playing && Boolean(seated);
      laserMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        laserMatRef.current.emissiveIntensity,
        laserOn ? 2.2 + audioEnergy * 1.5 : 0.1,
        dt * 10
      );
    }
  });

  const isActive = Boolean(seatedTrackId) || phase === 'TRANSFERRING_DISC';

  return (
    <group position={[DECK_POS.x, 0, DECK_POS.z]}>
      {/* Grounded contact shadow disc */}
      <mesh position={[0, deckBaseY + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.64, 64]} />
        <meshBasicMaterial
          color={colorMode === 'dark' ? '#000000' : '#4a6070'}
          transparent
          opacity={colorMode === 'dark' ? 0.45 : 0.22}
          depthWrite={false}
        />
      </mesh>

      {/* Dark rubberized pedestal foot */}
      <mesh position={[0, deckBaseY + 0.045, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.38, 1.44, 0.09, 64]} />
        <meshStandardMaterial color="#1b2228" roughness={0.65} metalness={0.25} />
      </mesh>

      {/* Main glossy deck chassis */}
      <mesh position={[0, deckBaseY + 0.23, 0]} castShadow={!liteMode} receiveShadow={!liteMode}>
        <cylinderGeometry args={[1.32, 1.42, 0.32, liteMode ? 32 : 64]} />
        {liteMode ? (
          <meshLambertMaterial color={palette.deckBody} />
        ) : (
          <meshPhysicalMaterial
            color={palette.deckBody}
            roughness={colorMode === 'dark' ? 0.22 : 0.14}
            metalness={colorMode === 'dark' ? 0.38 : 0.08}
            clearcoat={1}
            clearcoatRoughness={0.07}
          />
        )}
      </mesh>

      {/* Brushed-metal perimeter trim ring */}
      <mesh position={[0, deckBaseY + 0.39, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.28, 0.048, 20, 64]} />
        <meshStandardMaterial color={palette.deckTrim} metalness={0.92} roughness={0.18} />
      </mesh>

      {/* Glowing themed accent ring inside bezel */}
      <mesh position={[0, deckBaseY + 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.04, 1.09, 64]} />
        <meshStandardMaterial
          ref={ringMatRef}
          color={palette.accentBright}
          emissive={palette.accent}
          emissiveIntensity={0.4}
          roughness={0.2}
        />
      </mesh>

      {/* 48-Bar 3D Audio Spectrum Visualizer Ring */}
      <instancedMesh
        ref={spectrumMeshRef}
        args={[undefined, undefined, SPECTRUM_BAR_COUNT]}
      >
        <boxGeometry args={[0.045, 1, 0.07]} />
        <meshStandardMaterial
          color={palette.accentBright}
          emissive={palette.accent}
          emissiveIntensity={isPlaying ? 1.55 : 0.25}
          roughness={0.2}
          metalness={0.2}
        />
      </instancedMesh>

      {/* Recessed metallic platter well */}
      <mesh position={[0, deckBaseY + 0.37, 0]} receiveShadow>
        <cylinderGeometry args={[1.05, 1.05, 0.07, 64]} />
        <meshStandardMaterial color={palette.deckWell} metalness={0.72} roughness={0.28} />
      </mesh>

      {/* Spinning platter turntable surface */}
      <group ref={platterGroovesRef} position={[0, platterTopY - 0.015, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[0.92, 0.94, 0.025, 64]} />
          <meshStandardMaterial color="#2b3842" metalness={0.68} roughness={0.32} />
        </mesh>
        {[0.38, 0.62, 0.84].map((r) => (
          <mesh key={r} position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r - 0.014, r, 48]} />
            <meshStandardMaterial color="#425563" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        {!liteMode &&
          Array.from({ length: 16 }).map((_, idx) => {
            const a = (idx / 16) * Math.PI * 2;
            return (
              <mesh
                key={idx}
                position={[Math.cos(a) * 0.88, 0.015, Math.sin(a) * 0.88]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <circleGeometry args={[0.016, 12]} />
                <meshStandardMaterial color="#b9d0df" metalness={0.8} roughness={0.2} />
              </mesh>
            );
          })}
      </group>

      {/* Optical laser sled slot & glowing reading head */}
      <mesh position={[0.42, platterTopY - 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.46, 0.085]} />
        <meshStandardMaterial color="#0e1419" roughness={0.4} />
      </mesh>
      <mesh position={[0.38, platterTopY + 0.002, 0]}>
        <sphereGeometry args={[0.026, 16, 16]} />
        <meshStandardMaterial
          ref={laserMatRef}
          color={palette.accentBright}
          emissive={palette.accent}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Precision Raised Chrome Center Spindle */}
      <group position={[0, SPINDLE_WORLD.y, 0]}>
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.135, 0.16, 0.04, 32]} />
          <meshStandardMaterial color="#cdd9e3" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.025, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.092, 0.085, 32]} />
          <meshStandardMaterial color="#eef5fa" metalness={0.95} roughness={0.12} />
        </mesh>
        <mesh position={[0, 0.069, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.044, 24]} />
          <meshStandardMaterial
            color={isActive ? palette.accentBright : '#7b8c98'}
            emissive={isActive ? palette.accent : '#000000'}
            emissiveIntensity={isPlaying ? 1.8 : 0.5}
          />
        </mesh>
      </group>

      {/* Rear Chrome Hinge Mount */}
      <mesh position={[0, deckBaseY + 0.42, DECK_LID_HINGE_LOCAL_Z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.042, 0.042, 0.42, 20]} />
        <meshStandardMaterial color={palette.deckTrim} metalness={0.92} roughness={0.18} />
      </mesh>

      {/* Animated Clear Curved Acrylic Dust Lid (starts CLOSED = rotation 0, opens ONLY when selecting/swapping/ejecting!) */}
      <group
        ref={dustLidHingeRef}
        position={[0, deckBaseY + 0.425, DECK_LID_HINGE_LOCAL_Z]}
        rotation={[0, 0, 0]}
      >
        <mesh position={[0, 0.06, -DECK_LID_HINGE_LOCAL_Z]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[lidRadius, 0.022, 16, 64]} />
          <meshStandardMaterial color={palette.deckTrim} metalness={0.92} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0.068, -DECK_LID_HINGE_LOCAL_Z]}>
          <cylinderGeometry args={[lidRadius - 0.03, lidRadius, 0.035, liteMode ? 32 : 64]} />
          {liteMode ? (
            <meshBasicMaterial
              color={colorMode === 'dark' ? '#b8dcf8' : '#e6f4ff'}
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          ) : (
            <meshPhysicalMaterial
              color={colorMode === 'dark' ? '#c8e4ff' : '#eef8ff'}
              roughness={0.08}
              metalness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.05}
              transparent
              opacity={colorMode === 'dark' ? 0.18 : 0.24}
              depthWrite={false}
            />
          )}
        </mesh>
        {/* Front finger lip tab */}
        <mesh position={[0, 0.065, -DECK_LID_HINGE_LOCAL_Z + lidRadius + 0.02]}>
          <boxGeometry args={[0.26, 0.024, 0.08]} />
          <meshStandardMaterial color={palette.deckTrim} metalness={0.88} roughness={0.18} />
        </mesh>
      </group>

      {/* Front Ring of Light Power Module */}
      <group position={[0, deckBaseY + 0.23, 1.38]} rotation={[0.16, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.175, 0.06, 32]} />
          <meshStandardMaterial color={palette.deckTrim} metalness={0.9} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <ringGeometry args={[0.095, 0.135, 32]} />
          <meshStandardMaterial
            color={palette.accentBright}
            emissive={palette.accent}
            emissiveIntensity={isActive ? 2.1 : 0.45}
          />
        </mesh>
        <mesh position={[0, 0, 0.033]}>
          <circleGeometry args={[0.085, 24]} />
          <meshStandardMaterial color={palette.deckBody} metalness={0.75} roughness={0.22} />
        </mesh>
      </group>

      {/* Ambient accent glow bouncing onto reflective floor (Desktop only) */}
      {!liteMode && (
        <pointLight
          position={[0, deckBaseY + deckHeight + 0.25, 0]}
          color={palette.accentBright}
          intensity={isPlaying ? 1.5 : isActive ? 0.7 : 0.2}
          distance={4.4}
        />
      )}
    </group>
  );
}
