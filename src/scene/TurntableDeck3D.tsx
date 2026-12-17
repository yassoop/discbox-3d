import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { resolveGraphicsTier, usePlayerStore } from '../store/playerStore.ts';
import { getScenePalette } from '../theme/themes.ts';
import {
  DECK_LID_OPEN_ANGLE,
  DECK_POS,
  FLOOR_Y,
  shouldDeckLidBeOpen,
  SPINDLE_WORLD,
} from './choreography.ts';

function createWalnutWoodTexture(darkMode: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = darkMode ? '#3b2416' : '#6c4226';
    ctx.fillRect(0, 0, 512, 256);

    for (let y = 0; y < 256; y += 2) {
      const wave = Math.sin(y * 0.11) * 14 + Math.cos(y * 0.27) * 6;
      const alpha = 0.08 + ((y * 17) % 13) * 0.012;
      ctx.strokeStyle = y % 4 === 0 ? `rgba(22, 10, 4, ${alpha + 0.08})` : `rgba(148, 96, 54, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(160, y + wave * 0.4, 340, y - wave * 0.4, 512, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Classic Cinema-Style Vintage Turntable / Record Player with Animated Tonearm & Stylus Needle.
 * - Platter center & chrome spindle align identically to SPINDLE_WORLD so every disc lands squarely!
 * - Tonearm smoothly swings over the spinning disc and drops the needle onto the grooves on Play,
 *   tracks slowly inward across the song duration, lifts gently on Pause, and parks on its cradle on Swap/Eject!
 * - Clear hinged acrylic dust cover stays CLOSED at idle and opens cleanly only while loading/swapping/ejecting.
 */
export function TurntableDeck3D() {
  const platterRef = useRef<THREE.Group>(null);
  const armYawRef = useRef<THREE.Group>(null);
  const armPitchRef = useRef<THREE.Group>(null);
  const dustLidHingeRef = useRef<THREE.Group>(null);
  const pilotLampRef = useRef<THREE.MeshStandardMaterial>(null);
  const spinVelRef = useRef(0);

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);
  const adaptiveAccent = usePlayerStore((s) => s.adaptiveAccent);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const liteMode = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode) === 'performance';
  const palette = getScenePalette(backdropTheme, colorMode, adaptiveLighting ? adaptiveAccent : null);

  const woodTex = useMemo(() => createWalnutWoodTexture(colorMode === 'dark'), [colorMode]);

  const deckBaseY = FLOOR_Y;
  const plinthTopY = deckBaseY + 0.36;
  const platterTopY = SPINDLE_WORLD.y - 0.032;

  // Plinth dimensions: wider on +X to house the iconic tonearm gimbal, cue lever, and pitch fader
  const plinthW = 3.04;
  const plinthD = 2.24;
  const plinthCenterX = 0.34;
  const hingeLocalZ = -plinthD / 2 + 0.06;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const {
      isPlaying: playing,
      seatedTrackId: seated,
      phase: curPhase,
      currentTime,
      duration,
      audioEnergy,
    } = usePlayerStore.getState();

    // 1. Heavy aluminum platter spin
    const targetVel = playing && seated ? 2.4 : 0;
    spinVelRef.current = THREE.MathUtils.lerp(spinVelRef.current, targetVel, dt * 3.2);
    if (platterRef.current) {
      platterRef.current.rotation.y -= spinVelRef.current * dt;
    }

    // 2. Classic Acrylic Dust Lid (CLOSED at idle, opens ONLY when loading/swapping/ejecting!)
    if (dustLidHingeRef.current) {
      const targetLidX = shouldDeckLidBeOpen(curPhase) ? DECK_LID_OPEN_ANGLE : 0;
      dustLidHingeRef.current.rotation.x = THREE.MathUtils.lerp(
        dustLidHingeRef.current.rotation.x,
        targetLidX,
        1 - Math.exp(-dt * 6.0)
      );
    }

    // 3. Cinematic Two-Axis Tonearm & Stylus Needle Choreography
    if (armYawRef.current && armPitchRef.current) {
      const songRatio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
      const shouldEngageGroove = Boolean(seated) && curPhase !== 'RETURNING_PREVIOUS' && curPhase !== 'EJECTING';

      // Target yaw: 0 = parked cleanly on chrome armrest; NEGATIVE -0.35..-0.64 swings INWARD onto vinyl grooves!
      const targetYaw = shouldEngageGroove ? -(0.35 + songRatio * 0.29) : 0;
      const curYaw = armYawRef.current.rotation.y;
      const yawDiff = Math.abs(targetYaw - curYaw);

      // Lift needle whenever moving laterally or paused; lower gently onto groove once over record & playing!
      let targetPitch = 0.02; // parked level on rest
      if (shouldEngageGroove) {
        if (yawDiff > 0.05) {
          targetPitch = -0.17; // lifted high while swinging over the record edge
        } else if (playing) {
          targetPitch = 0.048; // diamond needle lowered squarely onto spinning vinyl grooves!
        } else {
          targetPitch = -0.11; // cued/hovered gently above groove while paused
        }
      } else if (yawDiff > 0.03) {
        targetPitch = -0.18; // lifted clear while returning to armrest
      }

      // First lift needle before swinging horizontally so the stylus never drags sideways across grooves!
      const isClearToSwing = armPitchRef.current.rotation.x < -0.05 || !shouldEngageGroove;
      if (isClearToSwing || yawDiff < 0.08) {
        armYawRef.current.rotation.y = THREE.MathUtils.lerp(
          curYaw,
          targetYaw,
          1 - Math.exp(-dt * 5.2)
        );
      }

      armPitchRef.current.rotation.x = THREE.MathUtils.lerp(
        armPitchRef.current.rotation.x,
        targetPitch,
        1 - Math.exp(-dt * 7.5)
      );
    }

    // 4. Warm vintage strobe/power pilot lamp
    if (pilotLampRef.current) {
      const glow = seated ? (playing ? 1.8 + audioEnergy * 1.4 : 0.9) : 0.35;
      pilotLampRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        pilotLampRef.current.emissiveIntensity,
        glow,
        dt * 8
      );
    }
  });

  return (
    <group position={[DECK_POS.x, 0, DECK_POS.z]}>
      {/* Grounded contact shadow */}
      <mesh position={[plinthCenterX, deckBaseY + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[plinthW + 0.45, plinthD + 0.45]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={colorMode === 'dark' ? 0.45 : 0.18}
          depthWrite={false}
        />
      </mesh>

      {/* 4 Brushed Brass/Chrome Isolation Feet */}
      {[
        [-plinthW / 2 + 0.24, -plinthD / 2 + 0.22],
        [plinthW / 2 - 0.24, -plinthD / 2 + 0.22],
        [-plinthW / 2 + 0.24, plinthD / 2 - 0.22],
        [plinthW / 2 - 0.24, plinthD / 2 - 0.22],
      ].map(([fx, fz], i) => (
        <mesh key={i} position={[plinthCenterX + fx, deckBaseY + 0.045, fz]} castShadow>
          <cylinderGeometry args={[0.13, 0.16, 0.09, 24]} />
          <meshStandardMaterial color="#b89d6b" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Classic Walnut-Wood Turntable Cabinet Plinth */}
      <mesh position={[plinthCenterX, deckBaseY + 0.22, 0]} castShadow={!liteMode} receiveShadow={!liteMode}>
        <boxGeometry args={[plinthW, 0.28, plinthD]} />
        {liteMode ? (
          <meshLambertMaterial map={woodTex} />
        ) : (
          <meshPhysicalMaterial
            map={woodTex}
            roughness={0.34}
            metalness={0.05}
            clearcoat={0.55}
            clearcoatRoughness={0.22}
          />
        )}
      </mesh>

      {/* Recessed Brushed-Metal Top Deck Plate */}
      <mesh position={[plinthCenterX, plinthTopY + 0.012, 0]} receiveShadow>
        <boxGeometry args={[plinthW - 0.16, 0.024, plinthD - 0.16]} />
        <meshStandardMaterial
          color={colorMode === 'dark' ? '#1d2228' : '#e4e8ec'}
          metalness={0.62}
          roughness={0.28}
        />
      </mesh>

      {/* Heavy Machined Aluminum Spinning Platter (centered strictly at x=0, z=0 = SPINDLE_WORLD!) */}
      <group ref={platterRef} position={[0, platterTopY - 0.03, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.96, 1.0, 0.075, 64]} />
          <meshStandardMaterial color="#cfd8e0" metalness={0.92} roughness={0.18} />
        </mesh>
        {/* Classic dark rubber turntable slip-mat */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[0.92, 0.92, 0.012, 64]} />
          <meshStandardMaterial color="#1a1d21" roughness={0.72} metalness={0.1} />
        </mesh>
        {/* Strobe timing dots (Desktop only; saves 28 draw calls on Mobile/TV) */}
        {!liteMode &&
          Array.from({ length: 28 }).map((_, idx) => {
            const a = (idx / 28) * Math.PI * 2;
            return (
              <mesh key={idx} position={[Math.cos(a) * 0.985, 0, Math.sin(a) * 0.985]}>
                <sphereGeometry args={[0.013, 8, 8]} />
                <meshStandardMaterial color="#3c4650" metalness={0.8} roughness={0.25} />
              </mesh>
            );
          })}
      </group>

      {/* Precision Raised Chrome Center Spindle (exact SPINDLE_WORLD alignment) */}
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

      {/* Vintage Glowing Strobe / Power Pilot Lamp (front-left corner) */}
      <group position={[-0.92, plinthTopY + 0.045, 0.82]}>
        <mesh>
          <cylinderGeometry args={[0.065, 0.08, 0.06, 20]} />
          <meshStandardMaterial color="#2a3038" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.036, 0]}>
          <sphereGeometry args={[0.036, 16, 16]} />
          <meshStandardMaterial
            ref={pilotLampRef}
            color={palette.accentBright}
            emissive={palette.accent}
            emissiveIntensity={0.6}
          />
        </mesh>
      </group>

      {/* Vintage Chrome Start/Stop Button & Speed Selector (front-right) */}
      <mesh position={[1.48, plinthTopY + 0.035, 0.78]} castShadow>
        <boxGeometry args={[0.24, 0.04, 0.16]} />
        <meshStandardMaterial color="#d2dbe2" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* Brushed Pitch Fader Rail (right edge) */}
      <group position={[1.54, plinthTopY + 0.026, 0.08]}>
        <mesh>
          <boxGeometry args={[0.12, 0.012, 0.72]} />
          <meshStandardMaterial color="#181d22" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.026, 0.04]}>
          <boxGeometry args={[0.14, 0.04, 0.08]} />
          <meshStandardMaterial color="#dce4eb" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Tonearm Rest Cradle Post */}
      <group position={[1.18, plinthTopY + 0.09, 0.16]}>
        <mesh>
          <cylinderGeometry args={[0.022, 0.028, 0.16, 12]} />
          <meshStandardMaterial color="#252c34" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.085, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.035, 0.01, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#d8e0e8" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* ICONIC CLASSIC MOVIE TONEARM + COUNTERWEIGHT + HEADSHELL + NEEDLE STYLUS */}
      <group position={[1.26, plinthTopY + 0.02, -0.58]}>
        {/* Heavy Circular Gimbal Base */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.27, 0.08, 32]} />
          <meshStandardMaterial color="#262d35" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.11, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.1, 24]} />
          <meshStandardMaterial color="#d5dee6" metalness={0.92} roughness={0.18} />
        </mesh>

        {/* Horizontal Yaw Pivot (swings arm smoothly over the spinning record!) */}
        <group ref={armYawRef} position={[0, 0.21, 0]} rotation={[0, 0, 0]}>
          {/* Gimbal U-Yoke */}
          <mesh castShadow>
            <boxGeometry args={[0.16, 0.1, 0.12]} />
            <meshStandardMaterial color="#cfd8e0" metalness={0.92} roughness={0.16} />
          </mesh>

          {/* Vertical Pitch Pivot (lowers the diamond needle cleanly onto the vinyl grooves!) */}
          <group ref={armPitchRef} rotation={[0.04, 0, 0]}>
            {/* Rear Counterweight Shaft & Knurled Cylinder */}
            <mesh position={[0, 0, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.32, 16]} />
              <meshStandardMaterial color="#d8e2ea" metalness={0.94} roughness={0.14} />
            </mesh>
            <mesh position={[0, 0, -0.27]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.072, 0.072, 0.13, 24]} />
              <meshStandardMaterial color="#b4bec7" metalness={0.92} roughness={0.22} />
            </mesh>

            {/* Classic Curved S-Shaped Chrome Tonearm Tube */}
            <mesh position={[0, 0, 0.48]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.02, 0.024, 0.96, 16]} />
              <meshStandardMaterial color="#eef5fa" metalness={0.96} roughness={0.12} />
            </mesh>
            {/* Angled offset elbow toward headshell */}
            <mesh
              position={[-0.08, 0, 1.07]}
              rotation={[Math.PI / 2, 0, 0.34]}
              castShadow
            >
              <cylinderGeometry args={[0.019, 0.02, 0.28, 16]} />
              <meshStandardMaterial color="#eef5fa" metalness={0.96} roughness={0.12} />
            </mesh>

            {/* Headshell + Finger Lift + Phono Cartridge + Precision Stylus Needle */}
            <group position={[-0.15, -0.01, 1.24]} rotation={[0, -0.34, 0]}>
              {/* Matte black & gold vintage headshell */}
              <mesh castShadow>
                <boxGeometry args={[0.11, 0.042, 0.2]} />
                <meshStandardMaterial color="#181c22" metalness={0.45} roughness={0.32} />
              </mesh>
              {/* Brass finger-lift handle */}
              <mesh position={[0.085, 0.015, 0.02]} rotation={[0, 0, -0.25]}>
                <boxGeometry args={[0.09, 0.012, 0.018]} />
                <meshStandardMaterial color="#e0be70" metalness={0.9} roughness={0.2} />
              </mesh>
              {/* Cartridge body */}
              <mesh position={[0, -0.042, 0.02]}>
                <boxGeometry args={[0.075, 0.055, 0.12]} />
                <meshStandardMaterial color="#d9a441" metalness={0.72} roughness={0.25} />
              </mesh>
              {/* Precision Stylus / Needle Tip touching the spinning groove */}
              <mesh position={[0, -0.085, 0.055]} rotation={[0.25, 0, 0]}>
                <coneGeometry args={[0.012, 0.05, 12]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive={isPlaying && seatedTrackId ? palette.accentBright : '#000000'}
                  emissiveIntensity={isPlaying && seatedTrackId ? 1.4 : 0}
                  metalness={0.95}
                  roughness={0.1}
                />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* Two Rear Chrome Dust-Cover Hinges */}
      {[-0.95, 0.95].map((hx) => (
        <mesh
          key={hx}
          position={[plinthCenterX + hx, plinthTopY + 0.03, hingeLocalZ]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.032, 0.032, 0.22, 16]} />
          <meshStandardMaterial color="#d2dce4" metalness={0.92} roughness={0.18} />
        </mesh>
      ))}

      {/* Classic Hinged Clear Acrylic Turntable Dust Cover (CLOSED at idle, opens ONLY when selecting/swapping/ejecting!) */}
      <group
        ref={dustLidHingeRef}
        position={[plinthCenterX, plinthTopY + 0.03, hingeLocalZ]}
        rotation={[0, 0, 0]}
      >
        <group position={[0, 0.22, -hingeLocalZ]}>
          {/* Clear top pane */}
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[plinthW - 0.04, 0.025, plinthD - 0.04]} />
            <meshPhysicalMaterial
              color={colorMode === 'dark' ? '#c8e4ff' : '#f2f9ff'}
              roughness={0.07}
              metalness={0.05}
              clearcoat={1}
              transparent
              opacity={colorMode === 'dark' ? 0.15 : 0.22}
              depthWrite={false}
            />
          </mesh>
          {/* Clear front, left, right, back acrylic walls */}
          <mesh position={[0, -0.02, plinthD / 2 - 0.03]}>
            <boxGeometry args={[plinthW - 0.04, 0.39, 0.024]} />
            <meshPhysicalMaterial
              color="#eef7ff"
              roughness={0.08}
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, -0.02, -plinthD / 2 + 0.03]}>
            <boxGeometry args={[plinthW - 0.04, 0.39, 0.024]} />
            <meshPhysicalMaterial
              color="#eef7ff"
              roughness={0.08}
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-plinthW / 2 + 0.03, -0.02, 0]}>
            <boxGeometry args={[0.024, 0.39, plinthD - 0.06]} />
            <meshPhysicalMaterial
              color="#eef7ff"
              roughness={0.08}
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[plinthW / 2 - 0.03, -0.02, 0]}>
            <boxGeometry args={[0.024, 0.39, plinthD - 0.06]} />
            <meshPhysicalMaterial
              color="#eef7ff"
              roughness={0.08}
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
        </group>
      </group>

      {/* Subtle warm ambient highlight over the turntable (Desktop only) */}
      {!liteMode && (
        <pointLight
          position={[0.3, plinthTopY + 0.55, 0.2]}
          color={palette.accentBright}
          intensity={isPlaying && seatedTrackId ? 1.15 : 0.3}
          distance={4.2}
        />
      )}
    </group>
  );
}
