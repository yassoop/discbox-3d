import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomScene, ScenePalette } from '../theme/themes.ts';
import { FLOOR_Y } from './choreography.ts';

const RAIN_DROP_COUNT = 56;

function RainyLofiDeskProps({ darkMode }: { darkMode: boolean }) {
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: RAIN_DROP_COUNT }, (_, i) => ({
        x: -3.2 + ((i * 1.37) % 6.4),
        y: 0.6 + ((i * 0.73) % 4.6),
        speed: 2.8 + (i % 5) * 0.55,
      })),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!rainMeshRef.current) return;
    for (let i = 0; i < RAIN_DROP_COUNT; i += 1) {
      const d = drops[i];
      d.y -= d.speed * dt;
      if (d.y < 0.25) d.y = 5.15;
      dummy.position.set(d.x, d.y, -6.28);
      dummy.rotation.set(0, 0, -0.09);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rainMeshRef.current.setMatrixAt(i, dummy.matrix);
    }
    rainMeshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Warm Solid Walnut Tabletop Slab Resting Beneath the Deck */}
      <mesh position={[0, FLOOR_Y - 0.14, 0.4]} receiveShadow>
        <boxGeometry args={[12.5, 0.26, 6.4]} />
        <meshStandardMaterial
          color={darkMode ? '#2b1b12' : '#6b4228'}
          roughness={0.58}
          metalness={0.05}
        />
      </mesh>

      {/* Cozy Mid-Century Brass Desk Lamp on Far Left */}
      <group position={[-4.2, FLOOR_Y, -0.45]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.36, 0.42, 0.12, 24]} />
          <meshStandardMaterial color="#b78c48" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.92, -0.08]} rotation={[0.14, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.045, 1.75, 16]} />
          <meshStandardMaterial color="#c89e54" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0.18, 1.72, 0.1]} rotation={[0.35, 0, -0.48]}>
          <coneGeometry args={[0.42, 0.46, 24, 1, true]} />
          <meshStandardMaterial
            color="#22352c"
            roughness={0.38}
            metalness={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Warm glowing amber lamp bulb */}
        <mesh position={[0.18, 1.62, 0.1]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial color="#fff3cc" emissive="#ffb84d" emissiveIntensity={2.6} />
        </mesh>
        <pointLight position={[0.35, 1.5, 0.25]} color="#ffbe6b" intensity={2.4} distance={8.5} />
      </group>

      {/* Cozy Midnight Rain Window Frame in the Background */}
      <group position={[0, 2.7, -6.4]}>
        {/* Dark night sky pane */}
        <mesh position={[0, 0, -0.06]}>
          <planeGeometry args={[7.2, 4.9]} />
          <meshBasicMaterial color={darkMode ? '#09111c' : '#26384d'} />
        </mesh>
        {/* Window outer frame & muntin bars */}
        <mesh position={[0, 2.48, 0.06]}>
          <boxGeometry args={[7.5, 0.18, 0.24]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[0, -2.48, 0.06]}>
          <boxGeometry args={[7.5, 0.2, 0.34]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[-3.68, 0, 0.06]}>
          <boxGeometry args={[0.18, 5.1, 0.24]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[3.68, 0, 0.06]}>
          <boxGeometry args={[0.18, 5.1, 0.24]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[0.1, 4.9, 0.14]} />
          <meshStandardMaterial color="#252f3a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.15, 0.04]}>
          <boxGeometry args={[7.2, 0.1, 0.14]} />
          <meshStandardMaterial color="#252f3a" roughness={0.6} />
        </mesh>
      </group>

      {/* 56 Animated Falling Rain Streaks Behind the Window (1 draw call InstancedMesh) */}
      <instancedMesh ref={rainMeshRef} args={[undefined, undefined, RAIN_DROP_COUNT]}>
        <boxGeometry args={[0.014, 0.34, 0.01]} />
        <meshBasicMaterial color="#9ad4ff" transparent opacity={0.48} />
      </instancedMesh>

      {/* Stacked Vinyl Crate Silhouette on Far Right */}
      <group position={[4.1, FLOOR_Y + 0.42, -1.65]} rotation={[0, -0.35, 0]}>
        <mesh>
          <boxGeometry args={[1.15, 0.84, 1.05]} />
          <meshStandardMaterial color={darkMode ? '#3a2417' : '#7a4d30'} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function Retro2006LoungeProps({ palette }: { palette: ScenePalette }) {
  return (
    <group>
      {/* Mid-2000s Dark Oak Media Console Along Back Wall */}
      <mesh position={[0, FLOOR_Y + 0.55, -5.2]} receiveShadow>
        <boxGeometry args={[10.8, 1.1, 1.65]} />
        <meshStandardMaterial color="#2e2017" roughness={0.55} />
      </mesh>

      {/* Nostalgic 2006 Silver Curved CRT TV on Left Console */}
      <group position={[-2.9, FLOOR_Y + 2.05, -5.15]} rotation={[0, 0.18, 0]}>
        {/* Outer silver CRT bezel */}
        <mesh>
          <boxGeometry args={[2.55, 1.95, 1.25]} />
          <meshStandardMaterial color="#9aa7b3" metalness={0.55} roughness={0.35} />
        </mesh>
        {/* Glowing curved CRT glass screen */}
        <mesh position={[0, 0.08, 0.64]}>
          <planeGeometry args={[2.08, 1.48]} />
          <meshStandardMaterial
            color="#1b3a4a"
            emissive={palette.accent}
            emissiveIntensity={0.48}
            roughness={0.18}
          />
        </mesh>
        {/* Classic glowing green CRT power LED */}
        <mesh position={[0.92, -0.78, 0.64]}>
          <circleGeometry args={[0.045, 12]} />
          <meshBasicMaterial color="#7ef222" />
        </mesh>
      </group>

      {/* Iconic Vertical White Xbox 360 Console Standing on Right Console! */}
      <group position={[3.35, FLOOR_Y + 2.1, -5.05]} rotation={[0, -0.26, 0]}>
        {/* Iconic matte pearl-white vertical tower */}
        <mesh>
          <boxGeometry args={[0.56, 2.0, 1.42]} />
          <meshStandardMaterial color="#eff4f8" roughness={0.32} metalness={0.08} />
        </mesh>
        {/* Chrome optical disc tray bezel */}
        <mesh position={[0, 0.34, 0.72]}>
          <boxGeometry args={[0.14, 0.88, 0.04]} />
          <meshStandardMaterial color="#dce6ef" metalness={0.92} roughness={0.15} />
        </mesh>
        {/* Iconic glowing green Ring of Light power button */}
        <mesh position={[0, -0.45, 0.72]}>
          <ringGeometry args={[0.09, 0.145, 24]} />
          <meshStandardMaterial
            color="#96f738"
            emissive="#64e614"
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh position={[0, -0.45, 0.718]}>
          <circleGeometry args={[0.085, 20]} />
          <meshStandardMaterial color="#d8e4ee" metalness={0.85} roughness={0.2} />
        </mesh>
        <pointLight position={[0, -0.4, 1.1]} color="#7ef222" intensity={1.2} distance={5} />
      </group>
    </group>
  );
}

export function RoomEnvironments3D({
  roomScene,
  palette,
  darkMode,
  liteMode,
}: {
  roomScene: RoomScene;
  palette: ScenePalette;
  darkMode: boolean;
  liteMode: boolean;
}) {
  if (liteMode || roomScene === 'studio') return null;
  if (roomScene === 'lofi_desk') return <RainyLofiDeskProps darkMode={darkMode} />;
  if (roomScene === 'retro_2006') return <Retro2006LoungeProps palette={palette} />;
  return null;
}
