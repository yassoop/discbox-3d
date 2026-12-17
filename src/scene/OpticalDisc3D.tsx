import { useMemo } from 'react';
import * as THREE from 'three';
import type { Track } from '../../shared/types.ts';
import { resolveGraphicsTier, usePlayerStore } from '../store/playerStore.ts';
import { getScenePalette, type CaseStyle } from '../theme/themes.ts';
import { useTrackCoverTexture } from './textureManager.ts';

interface OpticalDisc3DProps {
  track: Track | null | undefined;
  radius?: number;
  opacity?: number;
  styleOverride?: CaseStyle;
}

interface SharedDiscGeometries {
  labelGeo: THREE.RingGeometry;
  vinylGrooveGeo: THREE.RingGeometry;
  innerRingGeo: THREE.RingGeometry;
  outerEdgeGeo: THREE.CylinderGeometry;
  dataFaceGeo: THREE.RingGeometry;
  holeLipGeo: THREE.RingGeometry;
  accentRimGeo: THREE.RingGeometry;
  vinylGrooveRings: THREE.RingGeometry[];
}

// Module-level geometry cache so mounting a seated/flying disc NEVER triggers CPU geometry allocation spikes!
const discGeometryCache = new Map<string, SharedDiscGeometries>();

function getSharedDiscGeometries(
  effectiveRadius: number,
  isVinyl: boolean,
  isJewel: boolean
): SharedDiscGeometries {
  const key = `${effectiveRadius.toFixed(3)}|${isVinyl ? 'v' : isJewel ? 'j' : 'x'}`;
  const cached = discGeometryCache.get(key);
  if (cached) return cached;

  const holeR = isVinyl ? effectiveRadius * 0.085 : effectiveRadius * 0.145;
  const innerLabelR = isVinyl ? holeR * 1.15 : effectiveRadius * 0.31;
  const outerLabelR = isVinyl
    ? effectiveRadius * 0.42
    : effectiveRadius * (isJewel ? 0.94 : 0.985);

  const labelGeo = new THREE.RingGeometry(innerLabelR, outerLabelR, 64, 1);
  const pos = labelGeo.attributes.position;
  const uv = labelGeo.attributes.uv;
  const uvSpan = outerLabelR * 2;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, x / uvSpan + 0.5, y / uvSpan + 0.5);
  }
  uv.needsUpdate = true;

  const vinylGrooveGeo = new THREE.RingGeometry(outerLabelR * 0.99, effectiveRadius * 0.99, 72, 1);
  const innerRingGeo = new THREE.RingGeometry(holeR, innerLabelR, 48, 1);

  const outerEdgeGeo = new THREE.CylinderGeometry(effectiveRadius, effectiveRadius, 0.022, 64, 1, true);
  outerEdgeGeo.rotateX(Math.PI / 2);

  const dataFaceGeo = new THREE.RingGeometry(holeR, effectiveRadius * 0.99, 64, 1);
  dataFaceGeo.rotateY(Math.PI);

  const holeLipGeo = new THREE.RingGeometry(effectiveRadius * 0.142, effectiveRadius * 0.175, 48);
  const accentRimGeo = new THREE.RingGeometry(
    effectiveRadius * (isJewel ? 0.935 : 0.96),
    effectiveRadius * 0.992,
    64
  );
  const vinylGrooveRings = [0.52, 0.64, 0.76, 0.88, 0.95].map(
    (frac) => new THREE.RingGeometry(effectiveRadius * (frac - 0.008), effectiveRadius * frac, 64)
  );

  const bundle: SharedDiscGeometries = {
    labelGeo,
    vinylGrooveGeo,
    innerRingGeo,
    outerEdgeGeo,
    dataFaceGeo,
    holeLipGeo,
    accentRimGeo,
    vinylGrooveRings,
  };
  discGeometryCache.set(key, bundle);
  return bundle;
}

/**
 * 3D Media Disc with cached shared geometries for zero-stutter transitions.
 */
export function OpticalDisc3D({
  track,
  radius = 0.68,
  opacity = 1,
  styleOverride,
}: OpticalDisc3DProps) {
  const storeStyle = usePlayerStore((s) => s.caseStyle);
  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);
  const adaptiveAccent = usePlayerStore((s) => s.adaptiveAccent);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const liteMode = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode) === 'performance';
  const style = styleOverride ?? storeStyle;
  const palette = getScenePalette(backdropTheme, colorMode, adaptiveLighting ? adaptiveAccent : null);

  const coverTex = useTrackCoverTexture(track, liteMode);
  const transparent = opacity < 0.99;
  const isVinyl = style === 'vinyl';
  const isJewel = style === 'jewel';
  const effectiveRadius = isVinyl ? radius * 1.16 : radius;

  const geos = useMemo(
    () => getSharedDiscGeometries(effectiveRadius, isVinyl, isJewel),
    [effectiveRadius, isVinyl, isJewel]
  );

  if (liteMode) {
    return (
      <group>
        <mesh geometry={geos.labelGeo} position={[0, 0, 0.013]}>
          <meshBasicMaterial
            map={coverTex ?? undefined}
            color={coverTex ? '#ffffff' : palette.accent}
            transparent={transparent}
            opacity={opacity}
          />
        </mesh>
        {isVinyl ? (
          <mesh geometry={geos.vinylGrooveGeo} position={[0, 0, 0.011]}>
            <meshLambertMaterial color="#161920" transparent={transparent} opacity={opacity} />
          </mesh>
        ) : (
          <>
            <mesh geometry={geos.innerRingGeo} position={[0, 0, 0.011]}>
              <meshBasicMaterial color="#d2e2ee" transparent opacity={0.82 * opacity} />
            </mesh>
            <mesh geometry={geos.accentRimGeo} position={[0, 0, 0.0135]}>
              <meshBasicMaterial color={isJewel ? '#dfe9f2' : palette.accentBright} />
            </mesh>
          </>
        )}
        <mesh geometry={geos.dataFaceGeo} position={[0, 0, -0.012]}>
          <meshLambertMaterial color={isVinyl ? '#14171c' : '#c6d6e2'} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {/* Top printed cover art label */}
      <mesh geometry={geos.labelGeo} position={[0, 0, 0.013]} castShadow>
        <meshPhysicalMaterial
          map={coverTex ?? undefined}
          color={coverTex ? '#ffffff' : palette.accent}
          roughness={isVinyl ? 0.42 : 0.2}
          metalness={isJewel ? 0.16 : 0.06}
          clearcoat={isVinyl ? 0.25 : 0.78}
          clearcoatRoughness={0.14}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      {isVinyl ? (
        <>
          {/* Glossy black micro-grooved Vinyl LP surface */}
          <mesh geometry={geos.vinylGrooveGeo} position={[0, 0, 0.011]} castShadow>
            <meshPhysicalMaterial
              color="#111317"
              roughness={0.18}
              metalness={0.32}
              clearcoat={1}
              clearcoatRoughness={0.08}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>
          {geos.vinylGrooveRings.map((ringGeo, idx) => (
            <mesh key={idx} geometry={ringGeo} position={[0, 0, 0.0135]}>
              <meshStandardMaterial
                color="#2c313b"
                metalness={0.7}
                roughness={0.22}
                transparent
                opacity={0.55 * opacity}
              />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh geometry={geos.innerRingGeo} position={[0, 0, 0.011]}>
            <meshPhysicalMaterial
              color="#dce8f0"
              roughness={0.1}
              metalness={0.68}
              clearcoat={1}
              iridescence={isJewel ? 0.75 : 0.25}
              transparent
              opacity={0.82 * opacity}
            />
          </mesh>

          <mesh geometry={geos.holeLipGeo} position={[0, 0, 0.0135]}>
            <meshStandardMaterial
              color="#eef5fa"
              metalness={0.88}
              roughness={0.16}
              transparent={transparent}
              opacity={opacity}
            />
          </mesh>

          <mesh geometry={geos.accentRimGeo} position={[0, 0, 0.0135]}>
            <meshPhysicalMaterial
              color={isJewel ? '#dfe9f2' : palette.accentBright}
              roughness={0.15}
              metalness={isJewel ? 0.92 : 0.35}
              iridescence={isJewel ? 0.95 : 0}
              transparent={transparent}
              opacity={0.94 * opacity}
            />
          </mesh>
        </>
      )}

      <mesh geometry={geos.outerEdgeGeo}>
        <meshPhysicalMaterial
          color={isVinyl ? '#181b20' : '#d8e7f2'}
          metalness={isVinyl ? 0.25 : 0.58}
          roughness={0.16}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>

      <mesh geometry={geos.dataFaceGeo} position={[0, 0, -0.012]}>
        <meshPhysicalMaterial
          color={isVinyl ? '#121519' : '#cfdbe6'}
          metalness={isVinyl ? 0.25 : 0.92}
          roughness={isVinyl ? 0.22 : 0.14}
          iridescence={isVinyl ? 0.1 : 0.88}
          iridescenceIOR={1.35}
          transparent={transparent}
          opacity={opacity}
        />
      </mesh>
    </group>
  );
}
