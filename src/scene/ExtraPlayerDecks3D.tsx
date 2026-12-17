import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioSpectrumBars, SPECTRUM_BAR_COUNT } from '../audio/spectrumBus.ts';
import { resolveGraphicsTier, usePlayerStore } from '../store/playerStore.ts';
import { getScenePalette } from '../theme/themes.ts';
import {
  DECK_LID_OPEN_ANGLE,
  DECK_POS,
  FLOOR_Y,
  shouldDeckLidBeOpen,
  SPINDLE_WORLD,
} from './choreography.ts';

/** Shared chrome platter + raised center spindle strictly aligned to SPINDLE_WORLD */
function StandardPlatterAndSpindle({
  platterRef,
  radius = 0.94,
  matColor = '#171c22',
}: {
  platterRef: React.RefObject<THREE.Group>;
  radius?: number;
  matColor?: string;
}) {
  const platterTopY = SPINDLE_WORLD.y - 0.032;
  return (
    <>
      <group ref={platterRef} position={[0, platterTopY - 0.03, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius + 0.04, 0.07, 48]} />
          <meshStandardMaterial color="#cfd8e0" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.038, 0]} receiveShadow>
          <cylinderGeometry args={[radius - 0.04, radius - 0.04, 0.012, 48]} />
          <meshStandardMaterial color={matColor} roughness={0.7} metalness={0.12} />
        </mesh>
      </group>
      <group position={[0, SPINDLE_WORLD.y, 0]}>
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.04, 24]} />
          <meshStandardMaterial color="#d4dee6" metalness={0.92} roughness={0.15} />
        </mesh>
        <mesh position={[0, 0.028, 0]} castShadow>
          <cylinderGeometry args={[0.052, 0.068, 0.095, 24]} />
          <meshStandardMaterial color="#f2f7fb" metalness={0.96} roughness={0.1} />
        </mesh>
      </group>
    </>
  );
}

/**
 * 1. Retro-Futuristic Vacuum Tube Audiophile CD Deck
 * Brushed aluminum chassis, 4 warm glowing glass vacuum tubes, 2 dancing analog VU needles.
 */
export function TubeCdDeck3D() {
  const platterRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const vuLeftRef = useRef<THREE.Mesh>(null);
  const vuRightRef = useRef<THREE.Mesh>(null);
  const tubeMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const spinVelRef = useRef(0);

  const colorMode = usePlayerStore((s) => s.colorMode);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const liteMode = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode) === 'performance';

  const plinthY = FLOOR_Y + 0.22;
  const plinthTopY = FLOOR_Y + 0.37;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { isPlaying, seatedTrackId, phase, audioEnergy } = usePlayerStore.getState();

    const targetVel = isPlaying && seatedTrackId ? 2.6 : 0;
    spinVelRef.current = THREE.MathUtils.lerp(spinVelRef.current, targetVel, dt * 3.5);
    if (platterRef.current) platterRef.current.rotation.y -= spinVelRef.current * dt;

    if (lidRef.current) {
      const targetLid = shouldDeckLidBeOpen(phase) ? DECK_LID_OPEN_ANGLE : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(
        lidRef.current.rotation.x,
        targetLid,
        1 - Math.exp(-dt * 6)
      );
    }

    const activeEnergy = isPlaying && seatedTrackId ? 0.2 + audioEnergy * 0.85 : 0.04;
    if (vuLeftRef.current) {
      const targetZ = 0.52 - activeEnergy * 0.96;
      vuLeftRef.current.rotation.z = THREE.MathUtils.lerp(vuLeftRef.current.rotation.z, targetZ, dt * 12);
    }
    if (vuRightRef.current) {
      const targetZ = 0.52 - Math.min(1, activeEnergy * 1.08) * 0.96;
      vuRightRef.current.rotation.z = THREE.MathUtils.lerp(vuRightRef.current.rotation.z, targetZ, dt * 11);
    }

    const tubeGlow = isPlaying && seatedTrackId ? 2.1 + audioEnergy * 1.6 : 0.95;
    for (let i = 0; i < tubeMatRefs.current.length; i += 1) {
      const m = tubeMatRefs.current[i];
      if (m) m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, tubeGlow, dt * 6);
    }
  });

  return (
    <group position={[DECK_POS.x, 0, DECK_POS.z]}>
      {/* Main Brushed Aluminum Audiophile Chassis */}
      <mesh position={[0, plinthY, -0.04]} castShadow={!liteMode} receiveShadow={!liteMode}>
        <boxGeometry args={[3.28, 0.3, 2.34]} />
        <meshStandardMaterial
          color={colorMode === 'dark' ? '#252c34' : '#d5dfe8'}
          metalness={0.82}
          roughness={0.26}
        />
      </mesh>
      {/* Brushed Champagne Gold Front Fascia Trim */}
      <mesh position={[0, plinthY, 1.14]}>
        <boxGeometry args={[3.24, 0.26, 0.04]} />
        <meshStandardMaterial color="#d4b37a" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* 2 Illuminated Vintage Analog VU Meters on Left & Right Front Fascia */}
      {[-1.12, 1.12].map((vx, i) => (
        <group key={i} position={[vx, plinthY + 0.01, 1.165]}>
          <mesh>
            <boxGeometry args={[0.54, 0.18, 0.015]} />
            <meshStandardMaterial color="#fff3d0" emissive="#ffb74d" emissiveIntensity={0.85} />
          </mesh>
          <mesh
            ref={i === 0 ? vuLeftRef : vuRightRef}
            position={[0, -0.055, 0.012]}
            rotation={[0, 0, 0.5]}
          >
            <boxGeometry args={[0.014, 0.13, 0.008]} />
            <meshBasicMaterial color="#1f1610" />
          </mesh>
        </group>
      ))}

      {/* 4 Glowing Warm Glass Vacuum Tubes on Rear Corners */}
      {[-1.34, -1.04, 1.04, 1.34].map((tx, idx) => (
        <group key={idx} position={[tx, plinthTopY, -0.72]}>
          {/* Brass tube socket */}
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.11, 0.125, 0.08, 20]} />
            <meshStandardMaterial color="#c89f5c" metalness={0.9} roughness={0.22} />
          </mesh>
          {/* Glowing orange heater filament core */}
          <mesh position={[0, 0.24, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 0.3, 14]} />
            <meshStandardMaterial
              ref={(el) => {
                tubeMatRefs.current[idx] = el;
              }}
              color="#ffcf75"
              emissive="#ff6a14"
              emissiveIntensity={1.6}
            />
          </mesh>
          {/* Clear cylindrical glass envelope */}
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.092, 0.092, 0.42, 20]} />
            <meshPhysicalMaterial
              color="#ffe8cc"
              roughness={0.05}
              transparent
              opacity={0.32}
              clearcoat={1}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      <StandardPlatterAndSpindle platterRef={platterRef} radius={0.94} matColor="#14181e" />

      {/* Hinged Clear Acrylic Center Cover */}
      <group ref={lidRef} position={[0, plinthTopY + 0.03, -1.11]}>
        <mesh position={[0, 0.06, 1.11]}>
          <cylinderGeometry args={[1.04, 1.06, 0.04, 48]} />
          <meshPhysicalMaterial
            color="#f0f8ff"
            roughness={0.08}
            clearcoat={1}
            transparent
            opacity={0.2}
            depthWrite={false}
          />
        </mesh>
      </group>

      {!liteMode && (
        <pointLight position={[0, plinthTopY + 0.55, -0.65]} color="#ff9238" intensity={1.8} distance={5.2} />
      )}
    </group>
  );
}

/**
 * 2. Classic 80s Hi-Fi Stereo Boombox Deck
 * Dual bass-pulsing chrome speakers, 12-bar live LED equalizer, rear carry handle & top disc bay.
 */
export function BoomboxDeck3D() {
  const platterRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const leftWooferRef = useRef<THREE.Group>(null);
  const rightWooferRef = useRef<THREE.Group>(null);
  const eqRefs = useRef<Array<THREE.Mesh | null>>([]);
  const spinVelRef = useRef(0);

  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const liteMode = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode) === 'performance';
  const palette = getScenePalette(backdropTheme, colorMode);

  const plinthY = FLOOR_Y + 0.24;
  const plinthTopY = FLOOR_Y + 0.42;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { isPlaying, seatedTrackId, phase, audioEnergy } = usePlayerStore.getState();

    const targetVel = isPlaying && seatedTrackId ? 2.7 : 0;
    spinVelRef.current = THREE.MathUtils.lerp(spinVelRef.current, targetVel, dt * 3.5);
    if (platterRef.current) platterRef.current.rotation.y -= spinVelRef.current * dt;

    if (lidRef.current) {
      const targetLid = shouldDeckLidBeOpen(phase) ? DECK_LID_OPEN_ANGLE : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(
        lidRef.current.rotation.x,
        targetLid,
        1 - Math.exp(-dt * 6)
      );
    }

    // Bass-pulsing dual woofer cones
    const pump = isPlaying && seatedTrackId ? 1 + audioEnergy * 0.14 : 1;
    if (leftWooferRef.current) leftWooferRef.current.scale.set(pump, pump, pump);
    if (rightWooferRef.current) rightWooferRef.current.scale.set(pump, pump, pump);

    // 12-column live LED equalizer along the front bezel
    for (let i = 0; i < 12; i += 1) {
      const m = eqRefs.current[i];
      if (!m) continue;
      const barIdx = Math.floor((i / 12) * (SPECTRUM_BAR_COUNT / 2));
      const v = isPlaying && seatedTrackId ? Math.max(0.12, audioSpectrumBars[barIdx] ?? 0) : 0.1;
      m.scale.y = THREE.MathUtils.lerp(m.scale.y, 0.18 + v * 1.4, dt * 16);
    }
  });

  return (
    <group position={[DECK_POS.x, 0, DECK_POS.z]}>
      {/* Wide 80s Boombox Metallic Cabinet */}
      <mesh position={[0, plinthY, -0.02]} castShadow={!liteMode} receiveShadow={!liteMode}>
        <boxGeometry args={[3.95, 0.36, 2.08]} />
        <meshStandardMaterial
          color={colorMode === 'dark' ? '#1f252c' : '#cbd5df'}
          metalness={0.72}
          roughness={0.3}
        />
      </mesh>
      {/* Top Brushed Chrome Carry Handle */}
      <group position={[0, plinthTopY + 0.18, -0.96]}>
        <mesh position={[-1.45, -0.1, 0]}>
          <boxGeometry args={[0.1, 0.24, 0.08]} />
          <meshStandardMaterial color="#dce6ef" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh position={[1.45, -0.1, 0]}>
          <boxGeometry args={[0.1, 0.24, 0.08]} />
          <meshStandardMaterial color="#dce6ef" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.042, 0.042, 3.0, 16]} />
          <meshStandardMaterial color="#eef5fb" metalness={0.95} roughness={0.14} />
        </mesh>
      </group>

      {/* Dual Bass-Pulsing Stereo Woofer Cones on Left & Right Decks */}
      {[-1.44, 1.44].map((sx, idx) => (
        <group key={idx} position={[sx, plinthTopY + 0.01, 0.08]}>
          {/* Chrome speaker bezel ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.045, 12, 32]} />
            <meshStandardMaterial color="#e2ebf2" metalness={0.95} roughness={0.14} />
          </mesh>
          {/* Pulsing woofer cone */}
          <group ref={idx === 0 ? leftWooferRef : rightWooferRef}>
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.38, 0.18, 0.08, 28]} />
              <meshStandardMaterial color="#161b20" roughness={0.55} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <sphereGeometry args={[0.11, 18, 12]} />
              <meshStandardMaterial color="#c8d4de" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
        </group>
      ))}

      {/* 12-Column Live LED Equalizer Strip on Front Bezel */}
      <group position={[0, plinthY - 0.02, 1.04]}>
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[1.65, 0.22, 0.02]} />
          <meshBasicMaterial color="#090e14" />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh
            key={i}
            ref={(el) => {
              eqRefs.current[i] = el;
            }}
            position={[-0.66 + i * 0.12, -0.06, 0.01]}
          >
            <boxGeometry args={[0.075, 0.11, 0.016]} />
            <meshStandardMaterial
              color={palette.accentBright}
              emissive={palette.accent}
              emissiveIntensity={1.9}
            />
          </mesh>
        ))}
      </group>

      <StandardPlatterAndSpindle platterRef={platterRef} radius={0.86} matColor="#10151b" />

      {/* Smoked-Clear Hinged Central Disc Door */}
      <group ref={lidRef} position={[0, plinthTopY + 0.01, -0.92]}>
        <mesh position={[0, 0.04, 0.92]}>
          <boxGeometry args={[1.82, 0.03, 1.82]} />
          <meshPhysicalMaterial
            color="#d8eeff"
            roughness={0.08}
            clearcoat={1}
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 3. Minimalist Linear-Tracking Turntable (B&O Beogram 4000-Inspired)
 * Brushed silver aluminum + Scandinavian teak wood trim + straight-line gliding tangential carriage.
 */
export function LinearTurntable3D() {
  const platterRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const carriageRef = useRef<THREE.Group>(null);
  const laserMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const spinVelRef = useRef(0);

  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const liteMode = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode) === 'performance';
  const palette = getScenePalette(backdropTheme, colorMode);

  const plinthY = FLOOR_Y + 0.18;
  const plinthTopY = FLOOR_Y + 0.31;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { isPlaying, seatedTrackId, phase, currentTime, duration } = usePlayerStore.getState();

    const targetVel = isPlaying && seatedTrackId ? 2.3 : 0;
    spinVelRef.current = THREE.MathUtils.lerp(spinVelRef.current, targetVel, dt * 3.2);
    if (platterRef.current) platterRef.current.rotation.y -= spinVelRef.current * dt;

    if (lidRef.current) {
      const targetLid = shouldDeckLidBeOpen(phase) ? DECK_LID_OPEN_ANGLE : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(
        lidRef.current.rotation.x,
        targetLid,
        1 - Math.exp(-dt * 6)
      );
    }

    // Linear-tracking carriage slides straight horizontally across the record grooves!
    if (carriageRef.current) {
      const ratio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
      const engaged = Boolean(seatedTrackId) && phase !== 'RETURNING_PREVIOUS' && phase !== 'EJECTING';
      const targetX = engaged ? 0.86 - ratio * 0.44 : 1.24;
      carriageRef.current.position.x = THREE.MathUtils.lerp(
        carriageRef.current.position.x,
        targetX,
        1 - Math.exp(-dt * 5.2)
      );
    }

    if (laserMatRef.current) {
      const intensity = isPlaying && seatedTrackId ? 2.4 : 0.2;
      laserMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        laserMatRef.current.emissiveIntensity,
        intensity,
        dt * 8
      );
    }
  });

  return (
    <group position={[DECK_POS.x, 0, DECK_POS.z]}>
      {/* Ultra-Minimalist Low-Profile Brushed Aluminum Deck */}
      <mesh position={[0.22, plinthY, 0]} castShadow={!liteMode} receiveShadow={!liteMode}>
        <boxGeometry args={[3.15, 0.24, 2.22]} />
        <meshStandardMaterial
          color={colorMode === 'dark' ? '#2c333b' : '#e4ebf1'}
          metalness={0.86}
          roughness={0.22}
        />
      </mesh>
      {/* Warm Scandinavian Teak Wood Side Cheeks */}
      {[-1.38, 1.82].map((tx, idx) => (
        <mesh key={idx} position={[tx, plinthY, 0]}>
          <boxGeometry args={[0.1, 0.25, 2.24]} />
          <meshStandardMaterial color="#8c5830" roughness={0.5} metalness={0.05} />
        </mesh>
      ))}
      {/* Minimalist Silver Touch-Strip Panel on Front-Right */}
      <mesh position={[1.28, plinthTopY + 0.008, 0.72]}>
        <boxGeometry args={[0.72, 0.016, 0.46]} />
        <meshStandardMaterial color="#1c2229" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* Twin Parallel Chrome Linear-Tracking Bridge Rails */}
      <mesh position={[0.25, plinthTopY + 0.14, -0.82]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 2.55, 16]} />
        <meshStandardMaterial color="#f0f6fb" metalness={0.96} roughness={0.12} />
      </mesh>
      <mesh position={[0.25, plinthTopY + 0.22, -0.92]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 2.55, 16]} />
        <meshStandardMaterial color="#f0f6fb" metalness={0.96} roughness={0.12} />
      </mesh>

      {/* Gliding Tangential Linear Arm + Optical Tracking Stylus */}
      <group ref={carriageRef} position={[1.24, plinthTopY + 0.18, -0.86]}>
        <mesh>
          <boxGeometry args={[0.24, 0.14, 0.2]} />
          <meshStandardMaterial color="#242b33" metalness={0.7} roughness={0.25} />
        </mesh>
        {/* Straight parallel twin carbon/aluminum tracking arms extending over platter */}
        <mesh position={[-0.04, -0.02, 0.45]}>
          <boxGeometry args={[0.026, 0.022, 0.92]} />
          <meshStandardMaterial color="#eef5fb" metalness={0.95} roughness={0.14} />
        </mesh>
        <mesh position={[0.04, -0.02, 0.45]}>
          <boxGeometry args={[0.022, 0.018, 0.92]} />
          <meshStandardMaterial color="#cfdbe5" metalness={0.95} roughness={0.14} />
        </mesh>
        {/* Tracking head + subtle glowing optical laser dot */}
        <mesh position={[0, -0.045, 0.88]}>
          <boxGeometry args={[0.11, 0.05, 0.12]} />
          <meshStandardMaterial color="#181e24" metalness={0.6} roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.08, 0.88]}>
          <sphereGeometry args={[0.016, 12, 12]} />
          <meshStandardMaterial
            ref={laserMatRef}
            color={palette.accentBright}
            emissive={palette.accent}
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>

      <StandardPlatterAndSpindle platterRef={platterRef} radius={0.96} matColor="#181c20" />

      {/* Hinged Smoked Acrylic Cover */}
      <group ref={lidRef} position={[0.22, plinthTopY + 0.02, -1.08]}>
        <mesh position={[0, 0.16, 1.08]}>
          <boxGeometry args={[3.1, 0.026, 2.18]} />
          <meshPhysicalMaterial
            color="#eef6ff"
            roughness={0.07}
            clearcoat={1}
            transparent
            opacity={0.18}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * 4. Y2K Translucent Smoked-Clear Portable Discman Deck
 * Circular clamshell portable CD player with backlit cyan-green LCD & chrome controls.
 */
export function DiscmanDeck3D() {
  const platterRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const spinVelRef = useRef(0);

  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const liteMode = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode) === 'performance';
  const palette = getScenePalette(backdropTheme, colorMode);

  const bodyY = FLOOR_Y + 0.24;
  const topY = FLOOR_Y + 0.36;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { isPlaying, seatedTrackId, phase } = usePlayerStore.getState();

    const targetVel = isPlaying && seatedTrackId ? 3.0 : 0;
    spinVelRef.current = THREE.MathUtils.lerp(spinVelRef.current, targetVel, dt * 3.8);
    if (platterRef.current) platterRef.current.rotation.y -= spinVelRef.current * dt;

    if (lidRef.current) {
      const targetLid = shouldDeckLidBeOpen(phase) ? DECK_LID_OPEN_ANGLE : 0;
      lidRef.current.rotation.x = THREE.MathUtils.lerp(
        lidRef.current.rotation.x,
        targetLid,
        1 - Math.exp(-dt * 6)
      );
    }
  });

  return (
    <group position={[DECK_POS.x, 0, DECK_POS.z]}>
      {/* Circular Brushed Titanium Base Charging Cradle */}
      <mesh position={[0, FLOOR_Y + 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[1.38, 1.46, 0.12, 48]} />
        <meshStandardMaterial color={colorMode === 'dark' ? '#1c242d' : '#c9d5e0'} metalness={0.8} roughness={0.28} />
      </mesh>

      {/* Main Circular Y2K Translucent Smoked-Clear Discman Body */}
      <mesh position={[0, bodyY, 0]} castShadow={!liteMode} receiveShadow={!liteMode}>
        <cylinderGeometry args={[1.26, 1.22, 0.24, 56]} />
        <meshPhysicalMaterial
          color={colorMode === 'dark' ? '#2c4154' : '#b8d4e8'}
          roughness={0.14}
          metalness={0.22}
          clearcoat={1}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Iconic Metallic Outer Perimeter Trim Ring */}
      <mesh position={[0, topY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.24, 0.045, 14, 56]} />
        <meshStandardMaterial color="#e6eff6" metalness={0.94} roughness={0.15} />
      </mesh>

      {/* Glowing Backlit Y2K LCD Screen Pill on Front Lip */}
      <group position={[0, topY + 0.02, 1.08]} rotation={[-0.25, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.68, 0.04, 0.22]} />
          <meshStandardMaterial color="#1a222b" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.58, 0.14]} />
          <meshStandardMaterial
            color="#a7f3d0"
            emissive={palette.accentBright}
            emissiveIntensity={1.55}
          />
        </mesh>
      </group>

      {/* Tactile Silver Y2K Control Buttons Flanking Front Edge */}
      {[-0.64, -0.48, 0.48, 0.64].map((bx, idx) => (
        <mesh key={idx} position={[bx, topY + 0.025, 0.96]}>
          <cylinderGeometry args={[0.055, 0.06, 0.035, 18]} />
          <meshStandardMaterial color="#eef5fb" metalness={0.94} roughness={0.14} />
        </mesh>
      ))}

      <StandardPlatterAndSpindle platterRef={platterRef} radius={0.92} matColor="#141e27" />

      {/* Circular Smoked-Clear Clamshell Hinged Lid */}
      <group ref={lidRef} position={[0, topY + 0.02, -1.16]}>
        <mesh position={[0, 0.04, 1.16]}>
          <cylinderGeometry args={[1.18, 1.22, 0.036, 56]} />
          <meshPhysicalMaterial
            color="#d8f0ff"
            roughness={0.07}
            clearcoat={1}
            transparent
            opacity={0.28}
            depthWrite={false}
          />
        </mesh>
        {/* Center metallic viewing hub ring on the clamshell lid */}
        <mesh position={[0, 0.06, 1.16]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.024, 10, 36]} />
          <meshStandardMaterial color="#e2ecf4" metalness={0.95} roughness={0.14} />
        </mesh>
      </group>
    </group>
  );
}
