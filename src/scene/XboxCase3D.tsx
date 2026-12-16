import { useMemo, type RefObject } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type * as THREE from 'three';
import type { Track } from '../../shared/types.ts';
import { usePlayerStore } from '../store/playerStore.ts';
import { CASE_DISC_LOCAL_OFFSET } from './choreography.ts';
import { OpticalDisc3D } from './OpticalDisc3D.tsx';
import {
  getXboxBannerTexture,
  useTrackCoverTexture,
  useTrackSpineTexture,
} from './textureManager.ts';

export const CASE_W = 1.66;
export const CASE_H = 2.28;
export const CASE_D = 0.21;

interface XboxCase3DProps {
  track: Track;
  lidAngle?: number;
  lidPivotRef?: RefObject<THREE.Group>;
  showInnerDisc?: boolean;
  highlighted?: boolean;
  isFavorite?: boolean;
  onClick?: () => void;
  onContextMenu?: (e: ThreeEvent<MouseEvent>) => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
}

/**
 * Multi-theme 3D Physical Music Case with automatic Mobile/TV Ultra-Fast Lambert Path.
 * Desktop uses full physical clearcoat + printed spines + perimeter walls;
 * Mobile & Android TV use 3-draw-call Lambert geometry for silky 60 FPS!
 */
export function XboxCase3D({
  track,
  lidAngle = 0,
  lidPivotRef,
  showInnerDisc = false,
  highlighted = false,
  isFavorite = false,
  onClick,
  onContextMenu,
  onPointerOver,
  onPointerOut,
}: XboxCase3DProps) {
  const caseStyle = usePlayerStore((s) => s.caseStyle);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const liteMode = tvMode || mobileMode;

  const coverTex = useTrackCoverTexture(track, liteMode);
  const spineTex = useTrackSpineTexture(track, liteMode);
  const bannerTex = useMemo(() => getXboxBannerTexture(), []);

  const isXbox = caseStyle === 'xbox360';
  const isJewel = caseStyle === 'jewel';
  const isVinyl = caseStyle === 'vinyl';

  const w = isVinyl ? 1.96 : isJewel ? 1.88 : CASE_W;
  const h = isVinyl ? 1.96 : isJewel ? 1.76 : CASE_H;
  const d = isVinyl ? 0.12 : isJewel ? 0.18 : CASE_D;

  const halfW = w / 2;
  const halfH = h / 2;
  const halfD = d / 2;

  const shellColor = isXbox
    ? highlighted
      ? '#6ce016'
      : '#58c40d'
    : isJewel
      ? '#242b33'
      : '#f3ede2';

  const lidFrameColor = isXbox ? shellColor : isJewel ? '#dce9f5' : '#e8dfd1';

  const bannerH = isXbox ? 0.28 : 0;
  const jewelRibW = isJewel ? 0.18 : 0;
  const artW = isXbox ? w - 0.1 : isJewel ? w - jewelRibW - 0.08 : w - 0.04;
  const artH = isXbox ? h - bannerH - 0.14 : isJewel ? h - 0.08 : h - 0.04;
  const artOffsetX = isJewel ? jewelRibW / 2 : 0;

  // ULTRA-FAST ANDROID TV / PHONE PATH (3-4 draw calls, zero clearcoat PBR overhead!)
  if (liteMode) {
    return (
      <group
        onClick={(e) => {
          if (!onClick) return;
          e.stopPropagation();
          onClick();
        }}
        onContextMenu={(e) => {
          if (!onContextMenu) return;
          e.stopPropagation();
          e.nativeEvent.preventDefault();
          onContextMenu(e);
        }}
      >
        {/* Solid Back Case Body */}
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[w, h, d - 0.04]} />
          <meshLambertMaterial color={shellColor} />
        </mesh>

        {/* Inner Disc (only rendered on the active Hero opening case) */}
        {showInnerDisc && (
          <group
            position={[
              CASE_DISC_LOCAL_OFFSET.x,
              CASE_DISC_LOCAL_OFFSET.y,
              CASE_DISC_LOCAL_OFFSET.z,
            ]}
          >
            <OpticalDisc3D track={track} radius={0.66} />
          </group>
        )}

        {/* Hinged Front Lid */}
        <group
          ref={lidPivotRef}
          position={[-halfW + 0.032, 0, halfD - 0.02]}
          rotation={[0, lidAngle, 0]}
        >
          <mesh position={[halfW - 0.032, 0, 0]}>
            <boxGeometry args={[w - 0.02, h, 0.038]} />
            <meshLambertMaterial color={lidFrameColor} />
          </mesh>

          {isXbox && (
            <mesh position={[halfW - 0.032, halfH - bannerH / 2 - 0.032, 0.022]}>
              <planeGeometry args={[artW, bannerH]} />
              <meshBasicMaterial map={bannerTex} />
            </mesh>
          )}

          <mesh
            position={[
              halfW - 0.032 + artOffsetX,
              isXbox ? -bannerH / 2 - 0.01 : 0,
              0.022,
            ]}
          >
            <planeGeometry args={[artW, artH]} />
            <meshBasicMaterial map={coverTex ?? undefined} color={coverTex ? '#ffffff' : '#334455'} />
          </mesh>

          {isFavorite && (
            <mesh position={[w - 0.24, halfH - 0.18, 0.032]}>
              <circleGeometry args={[0.1, 12]} />
              <meshBasicMaterial color="#fbbf24" />
            </mesh>
          )}
        </group>
      </group>
    );
  }

  // FULL DESKTOP STUDIO PBR QUALITY PATH
  return (
    <group
      onClick={(e) => {
        if (!onClick) return;
        e.stopPropagation();
        onClick();
      }}
      onContextMenu={(e) => {
        if (!onContextMenu) return;
        e.stopPropagation();
        e.nativeEvent.preventDefault();
        onContextMenu(e);
      }}
      onPointerOver={(e) => {
        if (!onPointerOver) return;
        e.stopPropagation();
        onPointerOver();
      }}
      onPointerOut={(e) => {
        if (!onPointerOut) return;
        e.stopPropagation();
        onPointerOut();
      }}
    >
      <mesh position={[0, 0, -halfD + 0.032]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.064]} />
        <meshPhysicalMaterial
          color={shellColor}
          roughness={isVinyl ? 0.62 : 0.24}
          metalness={isJewel ? 0.15 : 0.04}
          clearcoat={isVinyl ? 0.1 : 0.85}
          clearcoatRoughness={0.14}
          emissive={isXbox ? (highlighted ? '#2c6b05' : '#0b1e02') : '#000000'}
          emissiveIntensity={isXbox ? (highlighted ? 0.35 : 0.12) : 0}
        />
      </mesh>

      <mesh position={[-halfW + 0.032, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.064, h, d]} />
        <meshPhysicalMaterial
          color={isXbox ? '#5ec912' : isJewel ? '#dce8f2' : '#d8cebe'}
          roughness={isVinyl ? 0.55 : 0.18}
          metalness={isJewel ? 0.2 : 0.05}
          clearcoat={isVinyl ? 0.1 : 0.95}
          transparent={isJewel}
          opacity={isJewel ? 0.78 : 1}
        />
      </mesh>

      <mesh position={[-halfW - 0.002, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[d - 0.014, h - 0.03]} />
        <meshPhysicalMaterial
          map={spineTex ?? undefined}
          color="#ffffff"
          roughness={isVinyl ? 0.52 : 0.22}
          clearcoat={isVinyl ? 0.12 : 0.85}
        />
      </mesh>

      <mesh position={[0, halfH - 0.025, 0]} castShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshPhysicalMaterial
          color={isJewel ? '#e8f3fc' : shellColor}
          roughness={isVinyl ? 0.58 : 0.18}
          clearcoat={isVinyl ? 0.1 : 0.9}
          transparent={isJewel}
          opacity={isJewel ? 0.62 : 1}
        />
      </mesh>
      <mesh position={[0, -halfH + 0.025, 0]} castShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshPhysicalMaterial
          color={isJewel ? '#e8f3fc' : shellColor}
          roughness={isVinyl ? 0.58 : 0.18}
          clearcoat={isVinyl ? 0.1 : 0.9}
          transparent={isJewel}
          opacity={isJewel ? 0.62 : 1}
        />
      </mesh>
      {!isVinyl && (
        <mesh position={[halfW - 0.024, 0, -0.015]} castShadow>
          <boxGeometry args={[0.048, h - 0.08, d - 0.03]} />
          <meshPhysicalMaterial
            color={isJewel ? '#e8f3fc' : shellColor}
            roughness={0.18}
            clearcoat={0.9}
            transparent={isJewel}
            opacity={isJewel ? 0.58 : 1}
          />
        </mesh>
      )}

      <group position={[CASE_DISC_LOCAL_OFFSET.x, CASE_DISC_LOCAL_OFFSET.y, -halfD + 0.068]}>
        <mesh>
          <ringGeometry args={[isVinyl ? 0.78 : 0.68, isVinyl ? 0.83 : 0.74, 48]} />
          <meshStandardMaterial
            color={isXbox ? '#3c8a08' : isJewel ? '#151a20' : '#d6c8b2'}
            roughness={0.45}
          />
        </mesh>
        {!isVinyl && (
          <mesh position={[0, 0, 0.015]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.095, 0.115, 0.045, 24]} />
            <meshStandardMaterial
              color={isXbox ? '#4ea80e' : '#3a4652'}
              roughness={0.32}
              metalness={0.2}
            />
          </mesh>
        )}
      </group>

      {showInnerDisc && (
        <group
          position={[
            CASE_DISC_LOCAL_OFFSET.x,
            CASE_DISC_LOCAL_OFFSET.y,
            CASE_DISC_LOCAL_OFFSET.z,
          ]}
        >
          <OpticalDisc3D track={track} radius={0.66} />
        </group>
      )}

      <group
        ref={lidPivotRef}
        position={[-halfW + 0.032, 0, halfD - 0.02]}
        rotation={[0, lidAngle, 0]}
      >
        <mesh position={[halfW - 0.032, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.02, h, isVinyl ? 0.028 : 0.042]} />
          <meshPhysicalMaterial
            color={lidFrameColor}
            roughness={isVinyl ? 0.52 : 0.12}
            metalness={0.05}
            clearcoat={isVinyl ? 0.15 : 1}
            clearcoatRoughness={0.06}
            transparent={isJewel}
            opacity={isJewel ? 0.42 : 1}
          />
        </mesh>

        {isJewel && (
          <group position={[jewelRibW / 2 + 0.01, 0, 0.022]}>
            <mesh>
              <planeGeometry args={[jewelRibW, h - 0.08]} />
              <meshPhysicalMaterial
                color="#414c57"
                roughness={0.35}
                metalness={0.25}
                transparent
                opacity={0.78}
              />
            </mesh>
            {Array.from({ length: 14 }).map((_, i) => (
              <mesh key={i} position={[0, -h / 2 + 0.14 + (i / 13) * (h - 0.28), 0.004]}>
                <boxGeometry args={[jewelRibW - 0.03, 0.024, 0.008]} />
                <meshStandardMaterial color="#cfdbe6" metalness={0.45} roughness={0.3} />
              </mesh>
            ))}
          </group>
        )}

        {isXbox && (
          <mesh position={[halfW - 0.032, halfH - bannerH / 2 - 0.032, 0.024]}>
            <planeGeometry args={[artW, bannerH]} />
            <meshStandardMaterial map={bannerTex} roughness={0.22} metalness={0.12} />
          </mesh>
        )}

        <mesh
          position={[
            halfW - 0.032 + artOffsetX,
            isXbox ? -bannerH / 2 - 0.01 : 0,
            isVinyl ? 0.016 : 0.024,
          ]}
        >
          <planeGeometry args={[artW, artH]} />
          <meshPhysicalMaterial
            map={coverTex ?? undefined}
            color={coverTex ? '#ffffff' : '#334455'}
            roughness={isVinyl ? 0.44 : 0.2}
            metalness={0.04}
            clearcoat={isVinyl ? 0.16 : isJewel ? 0.95 : 0.72}
            clearcoatRoughness={0.08}
          />
        </mesh>

        {isFavorite && (
          <group position={[w - 0.24, halfH - 0.18, 0.036]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.105, 0.105, 0.024, 24]} />
              <meshStandardMaterial
                color="#ffd54a"
                emissive="#f59e0b"
                emissiveIntensity={0.65}
                metalness={0.85}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[0, 0, 0.014]}>
              <circleGeometry args={[0.062, 5]} />
              <meshStandardMaterial color="#fff8d6" emissive="#fbbf24" emissiveIntensity={0.8} />
            </mesh>
          </group>
        )}

        <mesh position={[halfW - 0.032, 0, -0.024]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[artW * 0.92, h * 0.86]} />
          <meshStandardMaterial
            color={isXbox ? '#3c7d0c' : isJewel ? '#1c242c' : '#e6dccb'}
            roughness={0.58}
          />
        </mesh>
      </group>
    </group>
  );
}
