import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomScene, ScenePalette } from '../theme/themes.ts';
import { FLOOR_Y } from './choreography.ts';

const RAIN_DROP_COUNT = 84;

function RainyLofiDeskProps({ darkMode }: { darkMode: boolean }) {
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: RAIN_DROP_COUNT }, (_, i) => ({
        x: -4.6 + ((i * 1.43) % 9.2),
        y: 0.4 + ((i * 0.71) % 5.1),
        speed: 3.1 + (i % 5) * 0.55,
      })),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!rainMeshRef.current) return;
    for (let i = 0; i < RAIN_DROP_COUNT; i += 1) {
      const d = drops[i];
      d.y -= d.speed * dt;
      if (d.y < 0.25) d.y = 5.45;
      dummy.position.set(d.x, d.y, -5.48);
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
        <boxGeometry args={[14.5, 0.26, 7.2]} />
        <meshStandardMaterial
          color={darkMode ? '#2b1b12' : '#6b4228'}
          roughness={0.58}
          metalness={0.05}
        />
      </mesh>

      {/* Cozy Mid-Century Brass Desk Lamp Clearly Visible on Left */}
      <group position={[-3.75, FLOOR_Y, -0.35]} rotation={[0, 0.48, 0]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.38, 0.44, 0.12, 24]} />
          <meshStandardMaterial color="#b78c48" metalness={0.82} roughness={0.28} />
        </mesh>
        <mesh position={[0, 1.05, -0.08]} rotation={[0.14, 0, 0]}>
          <cylinderGeometry args={[0.042, 0.048, 2.05, 16]} />
          <meshStandardMaterial color="#c89e54" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0.2, 1.98, 0.12]} rotation={[0.35, 0, -0.48]}>
          <coneGeometry args={[0.46, 0.5, 24, 1, true]} />
          <meshStandardMaterial
            color="#22352c"
            roughness={0.38}
            metalness={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Warm glowing amber lamp bulb */}
        <mesh position={[0.2, 1.88, 0.12]}>
          <sphereGeometry args={[0.13, 16, 16]} />
          <meshStandardMaterial color="#fff3cc" emissive="#ffb84d" emissiveIntensity={2.8} />
        </mesh>
        <pointLight position={[0.35, 1.7, 0.35]} color="#ffbe6b" intensity={2.6} distance={9.5} />
      </group>

      {/* Wide Cozy Midnight Rain Window Framing the Entire Background Above & Around the Cases */}
      <group position={[0, 2.8, -5.6]}>
        {/* Deep rainy night sky pane */}
        <mesh position={[0, 0, -0.06]}>
          <planeGeometry args={[9.8, 5.2]} />
          <meshBasicMaterial color={darkMode ? '#091524' : '#243a54'} />
        </mesh>
        {/* Subtle distant glowing city bokeh lights through the rainy glass */}
        {[
          [-3.4, -0.9, '#fbbf24'],
          [-2.2, -1.2, '#38bdf8'],
          [2.6, -1.0, '#fb923c'],
          [3.6, -0.7, '#a78bfa'],
          [0.8, -1.4, '#fcd34d'],
        ].map(([bx, by, col], idx) => (
          <mesh key={idx} position={[bx as number, by as number, -0.02]}>
            <circleGeometry args={[0.22, 16]} />
            <meshBasicMaterial color={col as string} transparent opacity={0.32} />
          </mesh>
        ))}
        {/* Window outer frame & muntin bars */}
        <mesh position={[0, 2.66, 0.06]}>
          <boxGeometry args={[10.1, 0.2, 0.24]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[0, -2.66, 0.06]}>
          <boxGeometry args={[10.1, 0.22, 0.36]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[-4.96, 0, 0.06]}>
          <boxGeometry args={[0.2, 5.4, 0.24]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[4.96, 0, 0.06]}>
          <boxGeometry args={[0.2, 5.4, 0.24]} />
          <meshStandardMaterial color="#1f2730" roughness={0.6} />
        </mesh>
        <mesh position={[-1.65, 0, 0.04]}>
          <boxGeometry args={[0.1, 5.2, 0.14]} />
          <meshStandardMaterial color="#252f3a" roughness={0.6} />
        </mesh>
        <mesh position={[1.65, 0, 0.04]}>
          <boxGeometry args={[0.1, 5.2, 0.14]} />
          <meshStandardMaterial color="#252f3a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.3, 0.04]}>
          <boxGeometry args={[9.8, 0.1, 0.14]} />
          <meshStandardMaterial color="#252f3a" roughness={0.6} />
        </mesh>
      </group>

      {/* 84 Animated Falling Rain Streaks Behind the Window (1 draw call InstancedMesh) */}
      <instancedMesh ref={rainMeshRef} args={[undefined, undefined, RAIN_DROP_COUNT]}>
        <boxGeometry args={[0.018, 0.38, 0.01]} />
        <meshBasicMaterial color="#a8dcff" transparent opacity={0.58} />
      </instancedMesh>

      {/* Wooden Vinyl Record Crate Clearly Visible on Right Side */}
      <group position={[3.85, FLOOR_Y + 0.44, -0.95]} rotation={[0, -0.42, 0]}>
        <mesh>
          <boxGeometry args={[1.2, 0.88, 1.05]} />
          <meshStandardMaterial color={darkMode ? '#3a2417' : '#7a4d30'} roughness={0.7} />
        </mesh>
        {/* Peeking colorful vinyl sleeves inside crate */}
        {[-0.28, -0.08, 0.12, 0.3].map((zOff, idx) => (
          <mesh key={idx} position={[0, 0.36, zOff]} rotation={[0.06, 0, 0]}>
            <boxGeometry args={[1.04, 0.72, 0.04]} />
            <meshStandardMaterial
              color={['#f59e0b', '#38bdf8', '#22c55e', '#f43f5e'][idx]}
              roughness={0.5}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Retro2006LoungeProps({ palette }: { palette: ScenePalette }) {
  return (
    <group>
      {/* Wide Mid-2000s Dark Oak Media Console Along Back Wall */}
      <mesh position={[0, FLOOR_Y + 0.58, -4.6]} receiveShadow>
        <boxGeometry args={[12.8, 1.16, 1.7]} />
        <meshStandardMaterial color="#2e2017" roughness={0.55} />
      </mesh>

      {/* Nostalgic 2006 Silver Curved CRT TV Framing the Left Side (Unobstructed by Cases!) */}
      <group position={[-3.95, FLOOR_Y + 2.25, -4.5]} rotation={[0, 0.28, 0]}>
        {/* Outer silver CRT bezel */}
        <mesh>
          <boxGeometry args={[2.65, 2.05, 1.3]} />
          <meshStandardMaterial color="#9aa7b3" metalness={0.55} roughness={0.35} />
        </mesh>
        {/* Glowing curved CRT glass screen */}
        <mesh position={[0, 0.08, 0.67]}>
          <planeGeometry args={[2.18, 1.55]} />
          <meshStandardMaterial
            color="#1b3a4a"
            emissive={palette.accent}
            emissiveIntensity={0.62}
            roughness={0.18}
          />
        </mesh>
        {/* Classic glowing green CRT power LED */}
        <mesh position={[0.96, -0.82, 0.67]}>
          <circleGeometry args={[0.048, 12]} />
          <meshBasicMaterial color="#7ef222" />
        </mesh>
      </group>

      {/* Retro Vertical Pearl-White 2006 Console Tower Framing the Right Side (Unobstructed!) */}
      <group position={[4.15, FLOOR_Y + 2.25, -4.4]} rotation={[0, -0.32, 0]}>
        {/* Matte pearl-white vertical tower */}
        <mesh>
          <boxGeometry args={[0.62, 2.15, 1.48]} />
          <meshStandardMaterial color="#eff4f8" roughness={0.32} metalness={0.08} />
        </mesh>
        {/* Chrome optical disc tray bezel */}
        <mesh position={[0, 0.38, 0.75]}>
          <boxGeometry args={[0.15, 0.92, 0.04]} />
          <meshStandardMaterial color="#dce6ef" metalness={0.92} roughness={0.15} />
        </mesh>
        {/* Glowing green optical ring power button */}
        <mesh position={[0, -0.46, 0.75]}>
          <ringGeometry args={[0.095, 0.155, 24]} />
          <meshStandardMaterial
            color="#96f738"
            emissive="#64e614"
            emissiveIntensity={2.3}
          />
        </mesh>
        <mesh position={[0, -0.46, 0.748]}>
          <circleGeometry args={[0.09, 20]} />
          <meshStandardMaterial color="#d8e4ee" metalness={0.85} roughness={0.2} />
        </mesh>
        <pointLight position={[0, -0.4, 1.2]} color="#7ef222" intensity={1.35} distance={6} />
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
