import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import {
  resolveGraphicsTier,
  usePlayerStore,
  type ResolvedGraphicsTier,
} from '../store/playerStore.ts';
import { getScenePalette, type ScenePalette } from '../theme/themes.ts';
import { CaseCarousel3D } from './CaseCarousel3D.tsx';
import { FLOOR_Y } from './choreography.ts';
import { DiscPlayerDeck3D } from './DiscPlayerDeck3D.tsx';
import {
  BoomboxDeck3D,
  DiscmanDeck3D,
  LinearTurntable3D,
  TubeCdDeck3D,
} from './ExtraPlayerDecks3D.tsx';
import { HeroRig3D } from './HeroRig3D.tsx';
import { INSPECT_CASE_POS, InspectCase3D } from './InspectCase3D.tsx';
import { LYRICS_BOARD_POS, LYRICS_BOARD_ROT_Y, LyricsBoard3D } from './LyricsBoard3D.tsx';
import { RoomEnvironments3D } from './RoomEnvironments3D.tsx';
import { TurntableDeck3D } from './TurntableDeck3D.tsx';

function CameraController() {
  const { camera, size } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 2.08, 6.75));
  const targetLook = useRef(new THREE.Vector3(0, 0.54, 0.3));
  const currentLook = useRef(new THREE.Vector3(0, 0.54, 0.3));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { cameraMode, phase, miniWidgetMode, inspectTrackId } = usePlayerStore.getState();
    const isPortrait = size.height > size.width;
    const portraitZoom = isPortrait ? Math.min(1.62, Math.max(1.18, (size.height / Math.max(1, size.width)) * 0.86)) : 1;

    const isTransferring =
      phase === 'PRESENTING_CASE' ||
      phase === 'OPENING_CASE' ||
      phase === 'TRANSFERRING_DISC' ||
      phase === 'SEATING_AND_CLOSING';

    // Gentle cinematic idle breathing drift (disabled in lyrics/inspect so text & inspection stay crisp)
    const t = state.clock.elapsedTime;
    const idleDriftX = Math.sin(t * 0.42) * 0.055;
    const idleDriftY = Math.cos(t * 0.34) * 0.028;

    if (miniWidgetMode) {
      // Tight centered framing on the spinning 3D turntable / disc inside the 340x340 floating desk widget
      targetPos.current.set(0.12, 1.52, 3.65);
      targetLook.current.set(0.08, -0.58, 1.38);
    } else if (inspectTrackId) {
      // Close-up centered studio inspection framing for 360° Flip & Inspect 3D Case
      targetPos.current.set(0, INSPECT_CASE_POS.y + 0.08, INSPECT_CASE_POS.z + 3.45 * portraitZoom);
      targetLook.current.set(0, INSPECT_CASE_POS.y, INSPECT_CASE_POS.z);
    } else if (cameraMode === 'lyrics') {
      // Angled 3D perspective looking at the wall-mounted Lyrics Board while the room background shows around it!
      const dist = isPortrait ? 8.2 : 6.15;
      const nx = Math.sin(LYRICS_BOARD_ROT_Y);
      const nz = Math.cos(LYRICS_BOARD_ROT_Y);
      const tx = Math.cos(LYRICS_BOARD_ROT_Y);
      const tz = -Math.sin(LYRICS_BOARD_ROT_Y);
      const sideOffset = isPortrait ? 0 : -1.05;
      targetPos.current.set(
        LYRICS_BOARD_POS[0] + nx * dist + tx * sideOffset,
        LYRICS_BOARD_POS[1] + 0.18,
        LYRICS_BOARD_POS[2] + nz * dist + tz * sideOffset
      );
      targetLook.current.set(
        LYRICS_BOARD_POS[0] - tx * 0.22,
        LYRICS_BOARD_POS[1] - 0.05,
        LYRICS_BOARD_POS[2] - tz * 0.22
      );
    } else if (isTransferring) {
      targetPos.current.set(-0.55, 1.98 * (isPortrait ? 1.08 : 1), 6.85 * portraitZoom);
      targetLook.current.set(-0.48, 0.45, 0.95);
    } else if (cameraMode === 'player') {
      targetPos.current.set(0.18 + idleDriftX * 0.5, 1.56 * (isPortrait ? 1.1 : 1) + idleDriftY * 0.5, 3.95 * portraitZoom);
      targetLook.current.set(0.18, -0.46, 1.38);
    } else {
      targetPos.current.set(idleDriftX, 2.02 * (isPortrait ? 1.06 : 1) + idleDriftY, 7.55 * portraitZoom);
      targetLook.current.set(0.0, 0.62, -0.15);
    }

    const k = 1 - Math.exp(-dt * (cameraMode === 'lyrics' ? 3.8 : 4.2));
    camera.position.lerp(targetPos.current, k);
    currentLook.current.lerp(targetLook.current, k);
    camera.lookAt(currentLook.current);
  });

  return null;
}

function StudioBackdrop({
  palette,
  tier,
}: {
  palette: ScenePalette;
  tier: ResolvedGraphicsTier;
}) {
  const isPerf = tier === 'performance';
  const isUltra = tier === 'ultra';
  return (
    <group>
      {/* Glossy studio floor:
          - Ultra: Real-time MeshReflectorMaterial mirror floor
          - HD (Android Phone & TV default): Specular PBR studio floor + soft radial stage glow pool
          - Performance: Fast specular Phong floor */}
      <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={isUltra}>
        <planeGeometry args={[48, 48]} />
        {isUltra ? (
          <MeshReflectorMaterial
            blur={[320, 90]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={0.62}
            roughness={0.32}
            depthScale={0.5}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color={palette.floor}
            metalness={0.26}
            mirror={palette.floorMirror}
          />
        ) : tier === 'hd' ? (
          <meshStandardMaterial
            color={palette.floor}
            roughness={0.26}
            metalness={0.38}
            envMapIntensity={1.25}
          />
        ) : (
          <meshPhongMaterial
            color={palette.floor}
            specular={palette.rimLightColor}
            shininess={42}
          />
        )}
      </mesh>

      {/* Subtle glowing radial spotlight pool on floor for HD/Performance (zero extra render pass!) */}
      {!isUltra && (
        <mesh position={[0, FLOOR_Y + 0.005, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.4, 48]} />
          <meshBasicMaterial
            color={palette.accentBright}
            transparent
            opacity={tier === 'hd' ? 0.14 : 0.09}
          />
        </mesh>
      )}

      {/* Glowing themed floor horizon arc */}
      <mesh position={[0, FLOOR_Y + 0.008, -1.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.4, 4.56, isPerf ? 48 : 96, 1, Math.PI * 0.12, Math.PI * 0.76]} />
        <meshBasicMaterial color={palette.horizonArc} transparent opacity={0.65} />
      </mesh>

      {/* Curved studio backdrop ribbon in the distance */}
      <mesh position={[0, 3.2, -9.5]} rotation={[0.08, 0, 0]}>
        <cylinderGeometry args={[18, 18, 11, isPerf ? 28 : 48, 1, true, Math.PI * 0.72, Math.PI * 0.56]} />
        {isPerf ? (
          <meshPhongMaterial color={palette.ribbon} side={THREE.BackSide} shininess={18} />
        ) : (
          <meshStandardMaterial
            color={palette.ribbon}
            side={THREE.BackSide}
            roughness={0.68}
            metalness={0.1}
          />
        )}
      </mesh>
    </group>
  );
}

function StudioDustMotes({ color, count = 42 }: { color: string; count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const motes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: -5.4 + ((i * 2.37) % 10.8),
        y: -0.4 + ((i * 1.13) % 4.6),
        z: -2.8 + ((i * 1.49) % 5.6),
        speed: 0.08 + (i % 5) * 0.028,
        phase: i * 0.85,
      })),
    [count]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      const m = motes[i];
      m.y += m.speed * dt;
      if (m.y > 4.2) m.y = -0.4;
      dummy.position.set(m.x + Math.sin(t * 0.6 + m.phase) * 0.14, m.y, m.z);
      dummy.scale.setScalar(0.65 + Math.sin(t * 1.4 + m.phase) * 0.3);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.018, 6, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.34} />
    </instancedMesh>
  );
}

export function NxeStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelAccumRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);
  const stepFocus = usePlayerStore((s) => s.stepFocus);
  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);
  const adaptiveAccent = usePlayerStore((s) => s.adaptiveAccent);
  const playerStyle = usePlayerStore((s) => s.playerStyle);
  const roomScene = usePlayerStore((s) => s.roomScene);
  const miniWidgetMode = usePlayerStore((s) => s.miniWidgetMode);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const tier = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode);
  const isPerf = tier === 'performance';
  const isUltra = tier === 'ultra';
  const canvasDpr: number | [number, number] = isPerf
    ? 0.9
    : isUltra
      ? [1, 2]
      : tvMode
        ? 1.15
        : [1, 1.65];

  const palette = useMemo(
    () => getScenePalette(backdropTheme, colorMode, adaptiveLighting ? adaptiveAccent : null),
    [backdropTheme, colorMode, adaptiveLighting, adaptiveAccent]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest('.lyrics-board-screen') ||
        usePlayerStore.getState().cameraMode === 'lyrics'
      ) {
        return;
      }
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      wheelAccumRef.current += delta;
      if (Math.abs(wheelAccumRef.current) >= 48) {
        const steps = Math.sign(wheelAccumRef.current);
        wheelAccumRef.current = 0;
        stepFocus(steps);
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [stepFocus]);

  return (
    <div
      ref={containerRef}
      className="stage-container"
      onPointerDown={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('.lyrics-board-screen') || usePlayerStore.getState().inspectTrackId) return;
        if (e.button === 0 || e.pointerType === 'touch') {
          dragStartXRef.current = e.clientX;
        }
      }}
      onPointerMove={(e) => {
        if (dragStartXRef.current === null) return;
        const dx = e.clientX - dragStartXRef.current;
        const threshold = e.pointerType === 'touch' ? 42 : 56;
        if (Math.abs(dx) >= threshold) {
          stepFocus(dx < 0 ? 1 : -1);
          dragStartXRef.current = e.clientX;
        }
      }}
      onPointerUp={() => {
        dragStartXRef.current = null;
      }}
      onPointerLeave={() => {
        dragStartXRef.current = null;
      }}
    >
      <Canvas
        key={`canvas-${tier}`}
        shadows={isUltra}
        dpr={canvasDpr}
        camera={{ position: [0, 2.08, 6.75], fov: 40, near: 0.1, far: 80 }}
        gl={{
          antialias: !isPerf,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: colorMode === 'dark' ? 1.14 : 1.06,
        }}
      >
        <color attach="background" args={[palette.bg]} />
        <fog attach="fog" args={[palette.fog, 11, 28]} />

        {/* Dynamic Studio Lighting: Full rich studio rig on HD (Android default) & Ultra (Desktop) */}
        <ambientLight
          intensity={isPerf ? palette.ambientIntensity + 0.3 : palette.ambientIntensity}
          color={palette.ambientColor}
        />
        <hemisphereLight
          args={[palette.hemiSky, palette.hemiGround, isPerf ? palette.hemiIntensity * 0.85 : palette.hemiIntensity]}
        />
        <directionalLight
          position={[4.5, 8.5, 6.5]}
          intensity={palette.keyLightIntensity}
          color={palette.keyLightColor}
          castShadow={isUltra}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={1}
          shadow-camera-far={24}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={6}
          shadow-camera-bottom={-4}
        />
        {!isPerf && (
          <>
            <directionalLight position={[-6, 4, 3]} intensity={0.8} color={palette.rimLightColor} />
            <pointLight
              position={[0, 3.5, -2.5]}
              intensity={colorMode === 'dark' ? 1.65 : 1.15}
              color={palette.backGlowColor}
              distance={14}
            />

            {/* Single-frame baked studio softbox reflections: 0 per-frame GPU cost on HD Android & Ultra Desktop! */}
            <Environment
              key={`${backdropTheme}-${colorMode}-${tier}`}
              resolution={isUltra ? 256 : 64}
              frames={1}
            >
              <Lightformer
                form="rect"
                intensity={colorMode === 'dark' ? 1.8 : 2.2}
                position={[0, 6, 4]}
                rotation={[Math.PI / 3, 0, 0]}
                scale={[14, 5, 1]}
                color="#ffffff"
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                position={[-7, 3, 2]}
                rotation={[0, Math.PI / 2, 0]}
                scale={[10, 6, 1]}
                color={palette.lightformerTintA}
              />
              <Lightformer
                form="rect"
                intensity={1.3}
                position={[7, 3, 2]}
                rotation={[0, -Math.PI / 2, 0]}
                scale={[10, 6, 1]}
                color={palette.lightformerTintB}
              />
              <Lightformer
                form="ring"
                intensity={1.7}
                position={[0, 5, -5]}
                scale={[8, 8, 1]}
                color={palette.horizonArc}
              />
            </Environment>
          </>
        )}

        <CameraController />
        <StudioBackdrop palette={palette} tier={tier} />
        {!isPerf && <StudioDustMotes color={palette.accentBright} count={isUltra ? 42 : 24} />}
        <RoomEnvironments3D
          roomScene={roomScene}
          palette={palette}
          darkMode={colorMode === 'dark'}
          liteMode={isPerf}
        />
        {!miniWidgetMode && <CaseCarousel3D />}
        {playerStyle === 'turntable' ? (
          <TurntableDeck3D />
        ) : playerStyle === 'tube_cd' ? (
          <TubeCdDeck3D />
        ) : playerStyle === 'boombox' ? (
          <BoomboxDeck3D />
        ) : playerStyle === 'linear_turntable' ? (
          <LinearTurntable3D />
        ) : playerStyle === 'discman' ? (
          <DiscmanDeck3D />
        ) : (
          <DiscPlayerDeck3D />
        )}
        <HeroRig3D />
        {!miniWidgetMode && <InspectCase3D />}
        {!miniWidgetMode && <LyricsBoard3D />}
      </Canvas>
    </div>
  );
}
