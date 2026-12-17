import { useMemo, type RefObject } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type * as THREE from 'three';
import type { Track } from '../../shared/types.ts';
import { resolveGraphicsTier, usePlayerStore } from '../store/playerStore.ts';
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
  onPointerMove?: (e: ThreeEvent<PointerEvent>) => void;
  backCoverTex?: THREE.Texture | null;
}

/**
 * Multi-theme 3D Physical Music Case supporting 7 tactile collector formats:
 * 2006 Lime Box, Classic Clear CD Jewel, 12" Vinyl LP, Collector's SteelBook,
 * Cyber MiniDisc (MD) Cartridge, 90s Cassette Norelco Case, and Deluxe Cardboard Digipak.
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
  onPointerMove,
  backCoverTex,
}: XboxCase3DProps) {
  const caseStyle = usePlayerStore((s) => s.caseStyle);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const tier = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode);
  const liteMode = tier === 'performance';

  const coverTex = useTrackCoverTexture(track, liteMode);
  const spineTex = useTrackSpineTexture(track, liteMode);
  const bannerTex = useMemo(() => getXboxBannerTexture(), []);

  const isXbox = caseStyle === 'xbox360';
  const isJewel = caseStyle === 'jewel';
  const isVinyl = caseStyle === 'vinyl';
  const isSteelbook = caseStyle === 'steelbook';
  const isMinidisc = caseStyle === 'minidisc';
  const isCassette = caseStyle === 'cassette';
  const isDigipak = caseStyle === 'digipak';

  const w = isVinyl
    ? 1.96
    : isJewel || isDigipak
      ? 1.88
      : isMinidisc
        ? 1.76
        : isCassette
          ? 1.44
          : CASE_W;
  const h = isVinyl
    ? 1.96
    : isJewel
      ? 1.76
      : isDigipak
        ? 1.82
        : isMinidisc
          ? 1.76
          : isCassette
            ? 2.18
            : CASE_H;
  const d = isVinyl
    ? 0.12
    : isMinidisc || isDigipak
      ? 0.16
      : isCassette
        ? 0.25
        : isJewel
          ? 0.18
          : CASE_D;

  const halfW = w / 2;
  const halfH = h / 2;
  const halfD = d / 2;

  const shellColor = isXbox
    ? highlighted
      ? '#6ce016'
      : '#58c40d'
    : isJewel
      ? '#242b33'
      : isSteelbook
        ? highlighted
          ? '#64748b'
          : '#475569'
        : isMinidisc
          ? highlighted
            ? '#38bdf8'
            : '#1d5b7a'
          : isCassette
            ? '#1e252e'
            : isDigipak
              ? '#2e2925'
              : '#f3ede2';

  const lidFrameColor = isXbox
    ? shellColor
    : isJewel || isCassette
      ? '#dce9f5'
      : isSteelbook
        ? '#94a3b8'
        : isMinidisc
          ? '#38bdf8'
          : isDigipak
            ? '#3d3630'
            : '#e8dfd1';

  const isTranslucentLid = isJewel || isCassette || isMinidisc;
  const isMattePaper = isVinyl || isDigipak;

  const bannerH = isXbox ? 0.28 : 0;
  const jewelRibW = isJewel ? 0.18 : 0;
  const mdShutterW = isMinidisc ? 0.34 : 0;
  const cassetteWindowH = isCassette ? 0.44 : 0;

  const artW = isXbox
    ? w - 0.1
    : isJewel
      ? w - jewelRibW - 0.08
      : isMinidisc
        ? w - mdShutterW - 0.14
        : isSteelbook
          ? w - 0.12
          : isCassette
            ? w - 0.1
            : w - 0.06;
  const artH = isXbox
    ? h - bannerH - 0.14
    : isCassette
      ? h - cassetteWindowH - 0.14
      : isMinidisc
        ? h - 0.16
        : isSteelbook
          ? h - 0.14
          : h - 0.08;
  const artOffsetX = isJewel ? jewelRibW / 2 : isMinidisc ? -mdShutterW / 2 + 0.02 : 0;
  const artOffsetY = isXbox ? -bannerH / 2 - 0.01 : isCassette ? cassetteWindowH / 2 - 0.01 : 0;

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
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[w, h, d - 0.04]} />
          <meshPhongMaterial color={shellColor} shininess={48} specular="#a8c2d8" />
        </mesh>

        {/* Collector's Back Cover Texture (so 360° Flip & Inspect works in Performance mode too!) */}
        {backCoverTex && (
          <mesh position={[0, 0, -halfD - 0.004]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[w - 0.08, h - 0.08]} />
            <meshBasicMaterial map={backCoverTex} />
          </mesh>
        )}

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

          <mesh position={[halfW - 0.032 + artOffsetX, artOffsetY, 0.022]}>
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
      onPointerMove={(e) => {
        if (!onPointerMove) return;
        e.stopPropagation();
        onPointerMove(e);
      }}
    >
      {/* Collector's Printed Back Cover (visible when flipping 3D case in Inspect Mode!) */}
      {backCoverTex && (
        <mesh position={[0, 0, -halfD - 0.004]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[w - 0.06, h - 0.06]} />
          <meshPhysicalMaterial
            map={backCoverTex}
            color="#ffffff"
            roughness={isMattePaper ? 0.56 : 0.22}
            clearcoat={isMattePaper ? 0.12 : 0.8}
          />
        </mesh>
      )}
      {/* Back Case Chassis */}
      <mesh position={[0, 0, -halfD + 0.032]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.064]} />
        <meshPhysicalMaterial
          color={shellColor}
          roughness={isMattePaper ? 0.72 : isSteelbook ? 0.22 : 0.24}
          metalness={isSteelbook ? 0.86 : isJewel ? 0.15 : 0.05}
          clearcoat={isMattePaper ? 0.08 : 0.88}
          clearcoatRoughness={0.14}
          transparent={isMinidisc}
          opacity={isMinidisc ? 0.78 : 1}
          emissive={isXbox ? (highlighted ? '#2c6b05' : '#0b1e02') : '#000000'}
          emissiveIntensity={isXbox ? (highlighted ? 0.35 : 0.12) : 0}
        />
      </mesh>

      {/* Left Spine Edge */}
      <mesh position={[-halfW + 0.032, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.064, h, d]} />
        <meshPhysicalMaterial
          color={
            isXbox
              ? '#5ec912'
              : isSteelbook
                ? '#cbd5e1'
                : isMinidisc
                  ? '#38bdf8'
                  : isJewel || isCassette
                    ? '#dce8f2'
                    : isDigipak
                      ? '#3b342e'
                      : '#d8cebe'
          }
          roughness={isMattePaper ? 0.64 : isSteelbook ? 0.18 : 0.18}
          metalness={isSteelbook ? 0.92 : isJewel ? 0.2 : 0.08}
          clearcoat={isMattePaper ? 0.1 : 0.95}
          transparent={isTranslucentLid}
          opacity={isTranslucentLid ? 0.76 : 1}
        />
      </mesh>

      {/* Printed Spine Texture */}
      <mesh position={[-halfW - 0.002, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[d - 0.014, h - 0.03]} />
        <meshPhysicalMaterial
          map={spineTex ?? undefined}
          color="#ffffff"
          roughness={isMattePaper ? 0.6 : 0.22}
          metalness={isSteelbook ? 0.45 : 0.04}
          clearcoat={isMattePaper ? 0.1 : 0.85}
        />
      </mesh>

      {/* Top, Bottom, and Right Rim Walls */}
      <mesh position={[0, halfH - 0.025, 0]} castShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshPhysicalMaterial
          color={isSteelbook ? '#cbd5e1' : isTranslucentLid ? '#e8f3fc' : shellColor}
          roughness={isMattePaper ? 0.65 : 0.18}
          metalness={isSteelbook ? 0.9 : 0.05}
          clearcoat={isMattePaper ? 0.1 : 0.9}
          transparent={isTranslucentLid}
          opacity={isTranslucentLid ? 0.62 : 1}
        />
      </mesh>
      <mesh position={[0, -halfH + 0.025, 0]} castShadow>
        <boxGeometry args={[w, 0.05, d]} />
        <meshPhysicalMaterial
          color={isSteelbook ? '#cbd5e1' : isTranslucentLid ? '#e8f3fc' : shellColor}
          roughness={isMattePaper ? 0.65 : 0.18}
          metalness={isSteelbook ? 0.9 : 0.05}
          clearcoat={isMattePaper ? 0.1 : 0.9}
          transparent={isTranslucentLid}
          opacity={isTranslucentLid ? 0.62 : 1}
        />
      </mesh>
      {!isVinyl && (
        <mesh position={[halfW - 0.024, 0, -0.015]} castShadow>
          <boxGeometry args={[0.048, h - 0.08, d - 0.03]} />
          <meshPhysicalMaterial
            color={isSteelbook ? '#cbd5e1' : isTranslucentLid ? '#e8f3fc' : shellColor}
            roughness={isDigipak ? 0.65 : 0.18}
            metalness={isSteelbook ? 0.9 : 0.05}
            clearcoat={isDigipak ? 0.1 : 0.9}
            transparent={isTranslucentLid}
            opacity={isTranslucentLid ? 0.58 : 1}
          />
        </mesh>
      )}

      {/* Inner Disc Tray Hub */}
      <group position={[CASE_DISC_LOCAL_OFFSET.x, CASE_DISC_LOCAL_OFFSET.y, -halfD + 0.068]}>
        <mesh>
          <ringGeometry args={[isVinyl ? 0.78 : 0.64, isVinyl ? 0.83 : 0.7, 48]} />
          <meshStandardMaterial
            color={isXbox ? '#3c8a08' : isSteelbook ? '#64748b' : isJewel || isDigipak ? '#151a20' : '#d6c8b2'}
            roughness={0.45}
          />
        </mesh>
        {!isVinyl && (
          <mesh position={[0, 0, 0.015]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.095, 0.115, 0.045, 24]} />
            <meshStandardMaterial
              color={isXbox ? '#4ea80e' : isSteelbook ? '#94a3b8' : '#3a4652'}
              roughness={0.32}
              metalness={isSteelbook ? 0.85 : 0.2}
            />
          </mesh>
        )}
      </group>

      {/* Inner Optical Disc (shown when opening Hero Case) */}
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
        {/* Main Front Lid Slab */}
        <mesh position={[halfW - 0.032, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 0.02, h, isVinyl ? 0.028 : 0.042]} />
          <meshPhysicalMaterial
            color={lidFrameColor}
            roughness={isMattePaper ? 0.62 : isSteelbook ? 0.2 : 0.12}
            metalness={isSteelbook ? 0.88 : 0.05}
            clearcoat={isMattePaper ? 0.12 : 1}
            clearcoatRoughness={0.06}
            transparent={isTranslucentLid}
            opacity={isMinidisc ? 0.62 : isTranslucentLid ? 0.44 : 1}
          />
        </mesh>

        {/* Classic Clear CD Jewel Case Left Ribbed Tray */}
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

        {/* Cyber MiniDisc (MD) Brushed Silver Sliding Metal Shutter */}
        {isMinidisc && (
          <group position={[w - mdShutterW / 2 - 0.05, 0, 0.026]}>
            <mesh>
              <boxGeometry args={[mdShutterW, h - 0.1, 0.018]} />
              <meshStandardMaterial color="#dce6ef" metalness={0.95} roughness={0.16} />
            </mesh>
            {/* Precision shutter grip notches */}
            {[-0.45, -0.35, -0.25, 0.25, 0.35, 0.45].map((ny, idx) => (
              <mesh key={idx} position={[0.04, ny, 0.011]}>
                <boxGeometry args={[0.16, 0.024, 0.006]} />
                <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
              </mesh>
            ))}
          </group>
        )}

        {/* 90s Cassette Norelco Visible Twin-Reel Tape Silhouette Window at Bottom */}
        {isCassette && (
          <group position={[halfW - 0.032, -halfH + cassetteWindowH / 2 + 0.06, 0.024]}>
            <mesh>
              <boxGeometry args={[w - 0.14, cassetteWindowH - 0.04, 0.014]} />
              <meshStandardMaterial color="#181f27" roughness={0.4} metalness={0.2} />
            </mesh>
            {/* Left & Right Magnetic Tape Spool Hubs */}
            {[-0.32, 0.32].map((rx, idx) => (
              <group key={idx} position={[rx, 0, 0.01]}>
                <mesh>
                  <ringGeometry args={[0.06, 0.13, 20]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.3} />
                </mesh>
                <mesh position={[0, 0, -0.002]}>
                  <circleGeometry args={[0.055, 16]} />
                  <meshBasicMaterial color="#0b1016" />
                </mesh>
              </group>
            ))}
            {/* Magnetic ribbon bridge bar */}
            <mesh position={[0, 0, 0.009]}>
              <boxGeometry args={[0.38, 0.11, 0.006]} />
              <meshStandardMaterial color="#2a221c" roughness={0.6} />
            </mesh>
          </group>
        )}

        {/* Collector's SteelBook Embossed Metallic Rim Frame */}
        {isSteelbook && (
          <group position={[halfW - 0.032, 0, 0.023]}>
            <mesh position={[0, halfH - 0.045, 0]}>
              <boxGeometry args={[w - 0.05, 0.036, 0.012]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.96} roughness={0.14} />
            </mesh>
            <mesh position={[0, -halfH + 0.045, 0]}>
              <boxGeometry args={[w - 0.05, 0.036, 0.012]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.96} roughness={0.14} />
            </mesh>
            <mesh position={[-halfW + 0.05, 0, 0]}>
              <boxGeometry args={[0.036, h - 0.08, 0.012]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.96} roughness={0.14} />
            </mesh>
            <mesh position={[halfW - 0.05, 0, 0]}>
              <boxGeometry args={[0.036, h - 0.08, 0.012]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.96} roughness={0.14} />
            </mesh>
          </group>
        )}

        {/* 2006 Lime Case Top Banner */}
        {isXbox && (
          <mesh position={[halfW - 0.032, halfH - bannerH / 2 - 0.032, 0.024]}>
            <planeGeometry args={[artW, bannerH]} />
            <meshStandardMaterial map={bannerTex} roughness={0.22} metalness={0.12} />
          </mesh>
        )}

        {/* Main Front Album Artwork */}
        <mesh position={[halfW - 0.032 + artOffsetX, artOffsetY, isVinyl ? 0.016 : 0.025]}>
          <planeGeometry args={[artW, artH]} />
          <meshPhysicalMaterial
            map={coverTex ?? undefined}
            color={coverTex ? '#ffffff' : '#334455'}
            roughness={isMattePaper ? 0.56 : isSteelbook ? 0.16 : 0.2}
            metalness={isSteelbook ? 0.28 : 0.04}
            clearcoat={isMattePaper ? 0.12 : isJewel || isSteelbook ? 0.95 : 0.72}
            clearcoatRoughness={0.08}
          />
        </mesh>

        {/* Golden Favorite Badge */}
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

        {/* Inside Front Cover Liner */}
        <mesh position={[halfW - 0.032, 0, -0.024]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[artW * 0.92, h * 0.86]} />
          <meshStandardMaterial
            color={
              isXbox
                ? '#3c7d0c'
                : isSteelbook
                  ? '#334155'
                  : isJewel || isCassette || isDigipak
                    ? '#1c242c'
                    : '#e6dccb'
            }
            roughness={0.58}
          />
        </mesh>
      </group>
    </group>
  );
}
