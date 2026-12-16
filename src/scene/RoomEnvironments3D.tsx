import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomScene, ScenePalette } from '../theme/themes.ts';
import { FLOOR_Y } from './choreography.ts';

const RAIN_DROP_COUNT = 84;
const SAKURA_COUNT = 60;
const BOKEH_COUNT = 44;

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
      <mesh position={[0, FLOOR_Y - 0.14, 0.4]} receiveShadow>
        <boxGeometry args={[14.5, 0.26, 7.2]} />
        <meshStandardMaterial color={darkMode ? '#2b1b12' : '#6b4228'} roughness={0.58} metalness={0.05} />
      </mesh>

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
          <meshStandardMaterial color="#22352c" roughness={0.38} metalness={0.2} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.2, 1.88, 0.12]}>
          <sphereGeometry args={[0.13, 16, 16]} />
          <meshStandardMaterial color="#fff3cc" emissive="#ffb84d" emissiveIntensity={2.8} />
        </mesh>
        <pointLight position={[0.35, 1.7, 0.35]} color="#ffbe6b" intensity={2.6} distance={9.5} />
      </group>

      <group position={[0, 2.8, -5.6]}>
        <mesh position={[0, 0, -0.06]}>
          <planeGeometry args={[9.8, 5.2]} />
          <meshBasicMaterial color={darkMode ? '#091524' : '#243a54'} />
        </mesh>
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

      <instancedMesh ref={rainMeshRef} args={[undefined, undefined, RAIN_DROP_COUNT]}>
        <boxGeometry args={[0.018, 0.38, 0.01]} />
        <meshBasicMaterial color="#a8dcff" transparent opacity={0.58} />
      </instancedMesh>

      <group position={[3.85, FLOOR_Y + 0.44, -0.95]} rotation={[0, -0.42, 0]}>
        <mesh>
          <boxGeometry args={[1.2, 0.88, 1.05]} />
          <meshStandardMaterial color={darkMode ? '#3a2417' : '#7a4d30'} roughness={0.7} />
        </mesh>
        {[-0.28, -0.08, 0.12, 0.3].map((zOff, idx) => (
          <mesh key={idx} position={[0, 0.36, zOff]} rotation={[0.06, 0, 0]}>
            <boxGeometry args={[1.04, 0.72, 0.04]} />
            <meshStandardMaterial color={['#f59e0b', '#38bdf8', '#22c55e', '#f43f5e'][idx]} roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Retro2006LoungeProps({ palette }: { palette: ScenePalette }) {
  return (
    <group>
      <mesh position={[0, FLOOR_Y + 0.58, -4.6]} receiveShadow>
        <boxGeometry args={[12.8, 1.16, 1.7]} />
        <meshStandardMaterial color="#2e2017" roughness={0.55} />
      </mesh>

      <group position={[-3.95, FLOOR_Y + 2.25, -4.5]} rotation={[0, 0.28, 0]}>
        <mesh>
          <boxGeometry args={[2.65, 2.05, 1.3]} />
          <meshStandardMaterial color="#9aa7b3" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.08, 0.67]}>
          <planeGeometry args={[2.18, 1.55]} />
          <meshStandardMaterial color="#1b3a4a" emissive={palette.accent} emissiveIntensity={0.62} roughness={0.18} />
        </mesh>
        <mesh position={[0.96, -0.82, 0.67]}>
          <circleGeometry args={[0.048, 12]} />
          <meshBasicMaterial color="#7ef222" />
        </mesh>
      </group>

      <group position={[4.15, FLOOR_Y + 2.25, -4.4]} rotation={[0, -0.32, 0]}>
        <mesh>
          <boxGeometry args={[0.62, 2.15, 1.48]} />
          <meshStandardMaterial color="#eff4f8" roughness={0.32} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.38, 0.75]}>
          <boxGeometry args={[0.15, 0.92, 0.04]} />
          <meshStandardMaterial color="#dce6ef" metalness={0.92} roughness={0.15} />
        </mesh>
        <mesh position={[0, -0.46, 0.75]}>
          <ringGeometry args={[0.095, 0.155, 24]} />
          <meshStandardMaterial color="#96f738" emissive="#64e614" emissiveIntensity={2.3} />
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

/** 3. Tokyo Neon Rooftop: Glowing neon billboards, twilight skyline, railing & floating city lights */
function TokyoNeonRooftopProps() {
  const bokehRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const motes = useMemo(
    () =>
      Array.from({ length: BOKEH_COUNT }, (_, i) => ({
        x: -6.8 + ((i * 2.13) % 13.6),
        y: -0.2 + ((i * 0.91) % 5.4),
        z: -5.8 - (i % 4) * 0.8,
        speed: 0.22 + (i % 5) * 0.08,
        phase: i * 0.7,
      })),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!bokehRef.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < BOKEH_COUNT; i += 1) {
      const m = motes[i];
      m.y += m.speed * dt;
      if (m.y > 5.3) m.y = -0.2;
      const sway = Math.sin(t * 0.9 + m.phase) * 0.18;
      dummy.position.set(m.x + sway, m.y, m.z);
      dummy.scale.setScalar(0.8 + Math.sin(t * 2 + m.phase) * 0.25);
      dummy.updateMatrix();
      bokehRef.current.setMatrixAt(i, dummy.matrix);
    }
    bokehRef.current.instanceMatrix.needsUpdate = true;
  });

  const buildings = [
    [-6.6, 2.8, 1.5, '#121829'],
    [-4.8, 3.8, 1.6, '#171f36'],
    [-2.8, 2.2, 1.4, '#111626'],
    [2.9, 2.5, 1.5, '#111626'],
    [4.9, 4.1, 1.7, '#171f36'],
    [6.8, 3.1, 1.5, '#121829'],
  ] as const;

  return (
    <group>
      {/* Steel Rooftop Safety Railing */}
      <mesh position={[0, FLOOR_Y + 0.92, -4.4]}>
        <boxGeometry args={[15.5, 0.07, 0.07]} />
        <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
      </mesh>
      {[-6.4, -4.2, -2.0, 2.0, 4.2, 6.4].map((px, idx) => (
        <mesh key={idx} position={[px, FLOOR_Y + 0.46, -4.4]}>
          <boxGeometry args={[0.07, 0.92, 0.07]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.35} />
        </mesh>
      ))}

      {/* Twilight Tokyo Skyline Towers */}
      {buildings.map(([bx, bh, bw, col], idx) => (
        <group key={idx} position={[bx, FLOOR_Y + bh / 2, -6.9]}>
          <mesh>
            <boxGeometry args={[bw, bh, 1.4]} />
            <meshStandardMaterial color={col} roughness={0.75} />
          </mesh>
          {/* Glowing apartment window strips */}
          {[-0.35, 0, 0.35].map((wx, wi) => (
            <mesh key={wi} position={[wx, bh * 0.14 - wi * 0.25, 0.72]}>
              <planeGeometry args={[0.22, 0.14]} />
              <meshBasicMaterial color={wi % 2 === 0 ? '#fde68a' : '#7dd3fc'} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Tall Glowing Magenta Neon Vertical Sign on Left */}
      <group position={[-4.55, 2.2, -5.2]} rotation={[0, 0.26, 0]}>
        <mesh>
          <boxGeometry args={[0.82, 2.95, 0.14]} />
          <meshStandardMaterial color="#1e1026" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[0.66, 2.75, 0.04]} />
          <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={2.3} />
        </mesh>
        <pointLight position={[0.4, 0, 0.9]} color="#ec4899" intensity={2.2} distance={8} />
      </group>

      {/* Tall Glowing Electric Cyan & Amber Neon Signs on Right */}
      <group position={[4.75, 2.35, -5.2]} rotation={[0, -0.26, 0]}>
        <mesh>
          <boxGeometry args={[0.84, 3.1, 0.14]} />
          <meshStandardMaterial color="#0b1f2a" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.55, 0.08]}>
          <boxGeometry args={[0.66, 1.4, 0.04]} />
          <meshStandardMaterial color="#67e8f9" emissive="#06b6d4" emissiveIntensity={2.3} />
        </mesh>
        <mesh position={[0, -0.82, 0.08]}>
          <boxGeometry args={[0.66, 0.92, 0.04]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={2.1} />
        </mesh>
        <pointLight position={[-0.4, 0.3, 0.9]} color="#22d3ee" intensity={2.2} distance={8} />
      </group>

      {/* Rising Ambient City Bokeh Motes */}
      <instancedMesh ref={bokehRef} args={[undefined, undefined, BOKEH_COUNT]}>
        <circleGeometry args={[0.06, 10]} />
        <meshBasicMaterial color="#93c5fd" transparent opacity={0.45} />
      </instancedMesh>
    </group>
  );
}

/** 4. Cozy Vinyl Record Shop: Warm oak LP shelves, gently swaying Edison bulbs & glowing ON AIR sign */
function VinylRecordShopProps({ darkMode }: { darkMode: boolean }) {
  const bulbsRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (bulbsRef.current) {
      bulbsRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.85) * 0.025;
    }
  });

  const spineColors = ['#f59e0b', '#ef4444', '#38bdf8', '#22c55e', '#a855f7', '#eab308', '#fb7185', '#14b8a6'];

  return (
    <group>
      {/* Left & Right Tall Oak Vinyl Record Shelves */}
      {[-4.45, 4.45].map((sx, sideIdx) => (
        <group key={sideIdx} position={[sx, FLOOR_Y + 2.0, -4.6]} rotation={[0, sideIdx === 0 ? 0.24 : -0.24, 0]}>
          <mesh>
            <boxGeometry args={[2.6, 4.0, 0.72]} />
            <meshStandardMaterial color={darkMode ? '#3a2416' : '#6e4527'} roughness={0.65} />
          </mesh>
          {[-1.1, 0, 1.1].map((rowY, rIdx) => (
            <group key={rIdx} position={[0, rowY, 0.28]}>
              <mesh position={[0, -0.42, 0]}>
                <boxGeometry args={[2.44, 0.08, 0.56]} />
                <meshStandardMaterial color="#2a180d" roughness={0.7} />
              </mesh>
              {Array.from({ length: 12 }).map((_, cIdx) => (
                <mesh key={cIdx} position={[-1.02 + cIdx * 0.185, 0, 0]}>
                  <boxGeometry args={[0.08, 0.74, 0.34]} />
                  <meshStandardMaterial
                    color={spineColors[(cIdx + rIdx * 3 + sideIdx * 2) % spineColors.length]}
                    roughness={0.55}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Glowing Ruby-Red "ON AIR / HI-FI" Neon Plaque Centered High Above Shelf */}
      <group position={[0, 3.65, -4.9]}>
        <mesh>
          <boxGeometry args={[2.6, 0.68, 0.14]} />
          <meshStandardMaterial color="#1f1416" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[2.32, 0.42, 0.04]} />
          <meshStandardMaterial color="#fda4af" emissive="#e11d48" emissiveIntensity={2.2} />
        </mesh>
        <pointLight position={[0, 0, 0.8]} color="#fb7185" intensity={1.8} distance={7} />
      </group>

      {/* 3 Hanging Warm Edison Filament Pendant Bulbs Gently Swaying */}
      <group ref={bulbsRef} position={[0, 4.6, -2.8]}>
        {[-3.2, 0, 3.2].map((bx, idx) => (
          <group key={idx} position={[bx, 0, 0]}>
            <mesh position={[0, -0.55, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 1.1, 8]} />
              <meshBasicMaterial color="#1e1b18" />
            </mesh>
            <mesh position={[0, -1.18, 0]}>
              <sphereGeometry args={[0.14, 16, 16]} />
              <meshStandardMaterial color="#fff1c2" emissive="#ff9f2e" emissiveIntensity={2.8} />
            </mesh>
          </group>
        ))}
        <pointLight position={[0, -1.3, 0.4]} color="#ffb347" intensity={2.4} distance={11} />
      </group>
    </group>
  );
}

/** 5. Synthwave Horizon: Striped glowing retro sun, neon grid lines & floating rotating prisms */
function SynthwaveHorizonProps({ palette }: { palette: ScenePalette }) {
  const prismsRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!prismsRef.current) return;
    prismsRef.current.children.forEach((child, idx) => {
      child.rotation.y += dt * (0.45 + idx * 0.08);
      child.rotation.x += dt * 0.25;
      child.position.y += Math.sin(state.clock.elapsedTime * 1.4 + idx) * 0.0025;
    });
  });

  return (
    <group>
      {/* Giant Glowing Retro Outrun Sun High on Horizon */}
      <group position={[0, 2.75, -7.8]}>
        <mesh>
          <circleGeometry args={[2.55, 48]} />
          <meshStandardMaterial color="#fde047" emissive="#fb7185" emissiveIntensity={1.6} />
        </mesh>
        {/* Classic horizontal synthwave sun cutout stripes */}
        {[-0.3, -0.78, -1.24, -1.68].map((sy, idx) => (
          <mesh key={idx} position={[0, sy, 0.03]}>
            <planeGeometry args={[5.3, 0.14 + idx * 0.06]} />
            <meshBasicMaterial color={palette.bg} />
          </mesh>
        ))}
      </group>

      {/* Glowing Perspective Grid Lines Across Floor */}
      <group position={[0, FLOOR_Y + 0.015, -2.4]}>
        {Array.from({ length: 13 }).map((_, i) => (
          <mesh key={`v-${i}`} position={[-7.2 + i * 1.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.025, 11]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.48} />
          </mesh>
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={`h-${i}`} position={[0, 0, -4.5 + i * 1.25]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[15, 0.025]} />
            <meshBasicMaterial color="#e879f9" transparent opacity={0.44} />
          </mesh>
        ))}
      </group>

      {/* Low-Poly Neon Mountain Peaks Flanking Left & Right */}
      {[
        [-5.2, 1.8, '#2e1065'],
        [-3.4, 1.35, '#4c1d95'],
        [3.6, 1.45, '#4c1d95'],
        [5.4, 2.0, '#2e1065'],
      ].map(([mx, mh, col], idx) => (
        <mesh key={idx} position={[mx as number, FLOOR_Y + (mh as number) / 2, -6.2]}>
          <coneGeometry args={[1.65, mh as number, 4]} />
          <meshStandardMaterial color={col as string} emissive="#7e22ce" emissiveIntensity={0.45} roughness={0.4} />
        </mesh>
      ))}

      {/* Floating Rotating Glowing Prisms Framing the Sides */}
      <group ref={prismsRef}>
        {[
          [-4.2, 2.6, -2.2, '#22d3ee'],
          [-4.9, 1.1, -3.1, '#f472b6'],
          [4.3, 2.5, -2.3, '#c084fc'],
          [5.0, 1.0, -3.2, '#fbbf24'],
        ].map(([px, py, pz, col], idx) => (
          <mesh key={idx} position={[px as number, py as number, pz as number]}>
            <octahedronGeometry args={[0.32, 0]} />
            <meshStandardMaterial color={col as string} emissive={col as string} emissiveIntensity={1.2} wireframe />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 6. Zen Shoji Room: Warm Japanese shoji screens, glowing rice-paper lantern & drifting sakura petals */
function ZenShojiRoomProps({ darkMode }: { darkMode: boolean }) {
  const sakuraRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const petals = useMemo(
    () =>
      Array.from({ length: SAKURA_COUNT }, (_, i) => ({
        x: -6.2 + ((i * 1.97) % 12.4),
        y: -0.5 + ((i * 0.87) % 5.8),
        z: -4.2 + (i % 5) * 0.55,
        speedY: 0.36 + (i % 4) * 0.1,
        speedX: 0.22 + (i % 3) * 0.08,
        phase: i * 0.9,
      })),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!sakuraRef.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < SAKURA_COUNT; i += 1) {
      const p = petals[i];
      p.y -= p.speedY * dt;
      p.x += (p.speedX + Math.sin(t * 1.2 + p.phase) * 0.16) * dt;
      if (p.y < FLOOR_Y + 0.1) p.y = 5.2;
      if (p.x > 6.4) p.x = -6.4;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(t * 0.8 + p.phase, t * 1.1 + p.phase, Math.sin(t + p.phase));
      dummy.scale.set(1, 0.65, 1);
      dummy.updateMatrix();
      sakuraRef.current.setMatrixAt(i, dummy.matrix);
    }
    sakuraRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Translucent Warm Shoji Lattice Sliding Screens Along Back Wall */}
      <group position={[0, 2.0, -5.4]}>
        <mesh position={[0, 0, -0.05]}>
          <planeGeometry args={[12.4, 5.8]} />
          <meshStandardMaterial
            color={darkMode ? '#3a2b2e' : '#fff5eb'}
            emissive={darkMode ? '#f472b6' : '#fed7aa'}
            emissiveIntensity={darkMode ? 0.22 : 0.38}
          />
        </mesh>
        {/* Cedar Shoji Grid Vertical & Horizontal Bars */}
        {[-6.0, -4.0, -2.0, 0, 2.0, 4.0, 6.0].map((gx, i) => (
          <mesh key={`sv-${i}`} position={[gx, 0, 0.02]}>
            <boxGeometry args={[0.1, 5.8, 0.08]} />
            <meshStandardMaterial color="#5c3d28" roughness={0.68} />
          </mesh>
        ))}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((gy, i) => (
          <mesh key={`sh-${i}`} position={[0, gy, 0.02]}>
            <boxGeometry args={[12.4, 0.08, 0.08]} />
            <meshStandardMaterial color="#5c3d28" roughness={0.68} />
          </mesh>
        ))}
      </group>

      {/* Warm Glowing Japanese Paper Lantern on Upper Left */}
      <group position={[-4.05, 2.95, -2.6]}>
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 1.2, 8]} />
          <meshBasicMaterial color="#3b261a" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.42, 24, 18]} />
          <meshStandardMaterial color="#fff1dc" emissive="#fb923c" emissiveIntensity={1.7} roughness={0.7} />
        </mesh>
        <pointLight position={[0.2, 0, 0.4]} color="#fdba74" intensity={2.1} distance={9} />
      </group>

      {/* Minimalist Ceramic Vase + Blossom Branch Silhouette on Right */}
      <group position={[4.1, FLOOR_Y, -1.8]}>
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.22, 0.34, 0.96, 20]} />
          <meshStandardMaterial color={darkMode ? '#2b2226' : '#e2d8d0'} roughness={0.5} />
        </mesh>
        <mesh position={[0.14, 1.45, 0]} rotation={[0, 0, -0.22]}>
          <cylinderGeometry args={[0.025, 0.04, 1.35, 10]} />
          <meshStandardMaterial color="#4a3022" roughness={0.8} />
        </mesh>
        {[
          [0.24, 1.95, 0.05],
          [0.36, 1.72, -0.05],
          [0.06, 1.82, 0.08],
          [0.42, 2.1, 0],
        ].map(([cx, cy, cz], idx) => (
          <mesh key={idx} position={[cx, cy, cz]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial color="#fbcfe8" emissive="#f472b6" emissiveIntensity={0.45} />
          </mesh>
        ))}
      </group>

      {/* 60 Animated Gently Drifting 3D Sakura Petals */}
      <instancedMesh ref={sakuraRef} args={[undefined, undefined, SAKURA_COUNT]}>
        <circleGeometry args={[0.075, 6]} />
        <meshBasicMaterial color="#fbcfe8" side={THREE.DoubleSide} transparent opacity={0.82} />
      </instancedMesh>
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
  if (roomScene === 'tokyo_rooftop') return <TokyoNeonRooftopProps />;
  if (roomScene === 'record_shop') return <VinylRecordShopProps darkMode={darkMode} />;
  if (roomScene === 'synthwave_grid') return <SynthwaveHorizonProps palette={palette} />;
  if (roomScene === 'zen_shoji') return <ZenShojiRoomProps darkMode={darkMode} />;
  return null;
}
