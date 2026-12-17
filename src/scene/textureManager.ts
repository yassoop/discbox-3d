import { useEffect, useState } from 'react';
import * as THREE from 'three';
import type { Track } from '../../shared/types.ts';

const PALETTES: Array<[string, string, string]> = [
  ['#ff512f', '#dd2476', '#240b36'],
  ['#1d976c', '#93f9b9', '#0f2027'],
  ['#2193b0', '#6dd5ed', '#102542'],
  ['#834d9b', '#d04ed6', '#1e1030'],
  ['#f7971e', '#ffd200', '#3a1c02'],
  ['#00b4db', '#0083b0', '#0b1d2e'],
  ['#ec008c', '#fc6767', '#2c0b1e'],
  ['#4e54c8', '#8f94fb', '#141738'],
  ['#11998e', '#38ef7d', '#092422'],
  ['#f857a6', '#ff5858', '#2a0f18'],
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.map((line, i) => {
    if (i === maxLines - 1 && ctx.measureText(line).width > maxWidth) {
      let trimmed = line;
      while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      return `${trimmed}…`;
    }
    return line;
  });
}

function createProceduralCoverTexture(track: Track, liteMode = false): THREE.CanvasTexture {
  const size = liteMode ? 256 : 512;
  const scale = size / 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.scale(scale, scale);
    const vSize = 512;
    const h = hashString(`${track.title}|${track.artist}`);
    const [c1, c2, c3] = PALETTES[h % PALETTES.length];

    const grad = ctx.createLinearGradient(0, 0, vSize, vSize);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.55, c2);
    grad.addColorStop(1, c3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vSize, vSize);

    ctx.save();
    ctx.translate(vSize * 0.65, vSize * 0.34);
    for (let r = 45; r <= 230; r += 34) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.13)';
      ctx.lineWidth = r % 68 === 0 ? 3 : 1.5;
      ctx.stroke();
    }
    ctx.restore();

    const scrim = ctx.createLinearGradient(0, vSize * 0.45, 0, vSize);
    scrim.addColorStop(0, 'rgba(0,0,0,0)');
    scrim.addColorStop(1, 'rgba(8,14,18,0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, vSize, vSize);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px "Segoe UI", system-ui, sans-serif';
    const titleLines = wrapText(ctx, track.title, vSize - 64, 2);
    const startY = vSize - 88 - (titleLines.length - 1) * 44;
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, 32, startY + idx * 44);
    });

    ctx.fillStyle = 'rgba(218, 255, 190, 0.92)';
    ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
    const artistLine = wrapText(ctx, track.artist, vSize - 64, 1)[0] ?? '';
    ctx.fillText(artistLine, 32, vSize - 36);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = liteMode ? 1 : 4;
  texture.generateMipmaps = !liteMode;
  if (liteMode) texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

let cachedBannerTexture: THREE.CanvasTexture | null = null;

export function getXboxBannerTexture(): THREE.CanvasTexture {
  if (cachedBannerTexture) return cachedBannerTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Classic Xbox 360 silver-white top bar with lime-green swoop
    const bg = ctx.createLinearGradient(0, 0, 0, 96);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.52, '#e4ecef');
    bg.addColorStop(1, '#bcc9d4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 96);

    // Lime-green Xbox wave swoosh at bottom edge
    const greenGrad = ctx.createLinearGradient(0, 52, 512, 96);
    greenGrad.addColorStop(0, '#9cf030');
    greenGrad.addColorStop(0.5, '#62c810');
    greenGrad.addColorStop(1, '#399606');
    ctx.fillStyle = greenGrad;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.quadraticCurveTo(180, 42, 340, 64);
    ctx.quadraticCurveTo(440, 76, 512, 56);
    ctx.lineTo(512, 96);
    ctx.lineTo(0, 96);
    ctx.closePath();
    ctx.fill();

    // Glowing green optical disc emblem on left (original DiscBox 3D mark)
    const orb = ctx.createRadialGradient(54, 42, 4, 54, 42, 24);
    orb.addColorStop(0, '#f3ffd4');
    orb.addColorStop(0.48, '#7de61e');
    orb.addColorStop(1, '#1e6e05');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(54, 42, 22, 0, Math.PI * 2);
    ctx.fill();

    // Crisp optical disc rings & spindle hole inside emblem
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(54, 42, 13, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e8f4fa';
    ctx.beginPath();
    ctx.arc(54, 42, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#20323c';
    ctx.beginPath();
    ctx.arc(54, 42, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Brand text
    ctx.fillStyle = '#2b3944';
    ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('DISCBOX 3D', 90, 52);

    ctx.fillStyle = '#3f8c08';
    ctx.font = '800 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('AUDIO', 312, 50);
  }

  cachedBannerTexture = new THREE.CanvasTexture(canvas);
  cachedBannerTexture.colorSpace = THREE.SRGBColorSpace;
  cachedBannerTexture.anisotropy = 4;
  return cachedBannerTexture;
}

// Generous LRU Cache so 125+ track libraries stay GPU-resident with ZERO blank-cover flashes on fast scroll
const MAX_CACHE_ENTRIES = 420;
const textureCache = new Map<string, THREE.Texture>();
const inFlightLoads = new Map<string, Promise<THREE.Texture | null>>();
const loader = new THREE.TextureLoader();
loader.setCrossOrigin('anonymous');

function createSpineTexture(track: Track): THREE.CanvasTexture {
  const w = 96;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Glossy Xbox 360 lime-green spine base
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#3e9608');
    grad.addColorStop(0.5, '#62cc14');
    grad.addColorStop(1, '#368206');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Classic silver-white top X360 spine header box
    const topGrad = ctx.createLinearGradient(0, 0, 0, 88);
    topGrad.addColorStop(0, '#ffffff');
    topGrad.addColorStop(1, '#ccd7e0');
    ctx.fillStyle = topGrad;
    ctx.fillRect(4, 4, w - 8, 82);

    // Mini green optical disc emblem on spine top
    const orb = ctx.createRadialGradient(w / 2, 34, 2, w / 2, 34, 15);
    orb.addColorStop(0, '#f3ffd4');
    orb.addColorStop(0.5, '#76e01a');
    orb.addColorStop(1, '#1f6c05');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(w / 2, 34, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, 34, 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#253540';
    ctx.beginPath();
    ctx.arc(w / 2, 34, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#253540';
    ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DISC', w / 2, 72);

    // Dark inner label strip for crisp vertical title & artist legibility
    ctx.fillStyle = 'rgba(11, 24, 10, 0.72)';
    ctx.fillRect(10, 98, w - 20, h - 132);

    // Vertical rotated text (reading top-to-bottom like real game/CD spines)
    ctx.save();
    ctx.translate(w / 2, 114);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = 'left';

    const labelMax = h - 166;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
    let titleStr = track.title;
    while (titleStr.length > 1 && ctx.measureText(titleStr).width > labelMax * 0.62) {
      titleStr = `${titleStr.slice(0, -2)}…`;
    }
    ctx.fillText(titleStr, 0, -4);

    ctx.fillStyle = '#b4ff70';
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    let artistStr = track.artist;
    while (artistStr.length > 1 && ctx.measureText(artistStr).width > labelMax * 0.56) {
      artistStr = `${artistStr.slice(0, -2)}…`;
    }
    ctx.fillText(artistStr, 0, 16);
    ctx.restore();

    // Bottom DISC emblem strip
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AUDIO', w / 2, h - 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an authentic Collector's Edition back cover texture for 360° Flip & Inspect mode,
 * showing track metadata, duration, play count, edition serial number, and a retail barcode.
 */
export function createCollectorBackCoverTexture(
  track: Track,
  editionIndex: number,
  totalTracks: number,
  spins: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const hue = hashString(track.id) % 360;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, `hsl(${hue}, 32%, 14%)`);
    bg.addColorStop(0.6, `hsl(${(hue + 24) % 360}, 24%, 9%)`);
    bg.addColorStop(1, '#090c10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle acoustic concentric rings watermark
    ctx.strokeStyle = `hsla(${hue}, 70%, 65%, 0.14)`;
    ctx.lineWidth = 3;
    for (let r = 80; r <= 280; r += 40) {
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.34, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Top collector edition header strip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(28, 28, w - 56, 48);
    ctx.fillStyle = `hsl(${hue}, 85%, 70%)`;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('DISCBOX 3D · COLLECTOR ARCHIVE', 44, 59);

    const serial = `#${String(Math.max(1, editionIndex)).padStart(3, '0')} / ${String(Math.max(1, totalTracks)).padStart(3, '0')}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 16px monospace';
    ctx.fillText(serial, w - 44, 58);

    // Track Title & Artist
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
    const titleLines = wrapText(ctx, track.title, w - 72, 3);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, 36, 138 + idx * 42);
    });

    const afterTitleY = 148 + titleLines.length * 42;
    ctx.fillStyle = `hsl(${hue}, 82%, 72%)`;
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(track.artist.slice(0, 34), 36, afterTitleY);

    // Metadata specs card
    const cardY = afterTitleY + 34;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(32, cardY, w - 64, 195);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, cardY, w - 64, 195);

    const mins = Math.floor((track.duration || 0) / 60);
    const secs = Math.floor((track.duration || 0) % 60);
    const durText = track.duration > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : '—';
    const rows: Array<[string, string]> = [
      ['ALBUM', (track.album || 'Single Release').slice(0, 26)],
      ['SHELF FOLDER', (track.folderName || 'Library').slice(0, 26)],
      ['DURATION', durText],
      ['TOTAL SPINS', `${spins}×`],
      ['FORMAT', 'HI-FI DIGITAL STEREO · 44.1 kHz'],
    ];
    rows.forEach(([k, v], i) => {
      const y = cardY + 34 + i * 34;
      ctx.fillStyle = 'rgba(203, 213, 225, 0.62)';
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(k, 48, y);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(v, 185, y);
    });

    // Crisp authentic retail barcode at bottom-right
    const bcX = w - 212;
    const bcY = h - 122;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bcX, bcY, 178, 86);
    ctx.fillStyle = '#0f172a';
    let seed = 0;
    for (let i = 0; i < track.id.length; i += 1) seed = (seed * 31 + track.id.charCodeAt(i)) >>> 0;
    let curX = bcX + 12;
    for (let i = 0; i < 36; i += 1) {
      const bit = (seed >> (i % 24)) & 1;
      const barW = bit ? 3 : 1.8;
      if (i % 2 === 0 || bit) {
        ctx.fillRect(curX, bcY + 10, barW, 54);
      }
      curX += barW + 2.1;
      if (curX > bcX + 164) break;
    }
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`DB3D-${(seed % 900000) + 100000}`, bcX + 89, bcY + 78);

    // Bottom-left audio seal
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.62)';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('TACTILE 3D MEDIA ARCHIVE', 36, h - 62);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('DRAG TO SPIN 360° · PRESS ESC TO RETURN', 36, h - 40);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function useTrackSpineTexture(
  track: Track | null | undefined,
  disabled = false
): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(() => {
    if (!track || disabled) return null;
    return textureCache.get(`spine:${track.id}`) ?? null;
  });

  useEffect(() => {
    if (!track || disabled) {
      setTexture(null);
      return;
    }
    const key = `spine:${track.id}`;
    let tex = textureCache.get(key);
    if (!tex) {
      tex = createSpineTexture(track);
      touchCache(key, tex);
    } else {
      touchCache(key, tex);
    }
    setTexture(tex);
  }, [track?.id, track?.title, track?.artist, disabled]);

  return texture;
}

function touchCache(key: string, tex: THREE.Texture): void {
  if (textureCache.has(key)) {
    textureCache.delete(key);
  }
  textureCache.set(key, tex);
  while (textureCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = textureCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    const oldTex = textureCache.get(oldestKey);
    textureCache.delete(oldestKey);
    oldTex?.dispose();
  }
}

function loadCoverImageOnce(url: string, liteMode: boolean): Promise<THREE.Texture | null> {
  const imgKey = `img:${url}`;
  const cached = textureCache.get(imgKey);
  if (cached) {
    touchCache(imgKey, cached);
    return Promise.resolve(cached);
  }
  const existing = inFlightLoads.get(imgKey);
  if (existing) return existing;

  const promise = new Promise<THREE.Texture | null>((resolve) => {
    loader.load(
      url,
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = liteMode ? 1 : 8;
        loaded.minFilter = liteMode ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
        loaded.magFilter = THREE.LinearFilter;
        loaded.generateMipmaps = !liteMode;
        loaded.needsUpdate = true;
        touchCache(imgKey, loaded);
        inFlightLoads.delete(imgKey);
        resolve(loaded);
      },
      undefined,
      () => {
        inFlightLoads.delete(imgKey);
        resolve(null);
      }
    );
  });
  inFlightLoads.set(imgKey, promise);
  return promise;
}

/**
 * Proactively pre-warms GPU cover textures (and desktop spines) for tracks within ±radius
 * of the current carousel focus so newly entering far-left/far-right cases NEVER flash blank!
 */
export function preloadTrackTextures(
  tracks: Track[],
  centerIndex: number,
  liteMode = false,
  radius = 12
): void {
  if (tracks.length === 0) return;
  const start = Math.max(0, centerIndex - radius);
  const end = Math.min(tracks.length - 1, centerIndex + radius);
  for (let i = start; i <= end; i += 1) {
    const t = tracks[i];
    if (!t) continue;
    if (t.coverUrl) {
      void loadCoverImageOnce(t.coverUrl, liteMode);
    } else {
      const procKey = `proc:${t.id}`;
      if (!textureCache.has(procKey)) {
        touchCache(procKey, createProceduralCoverTexture(t, liteMode));
      }
    }
    if (!liteMode) {
      const spineKey = `spine:${t.id}`;
      if (!textureCache.has(spineKey)) {
        touchCache(spineKey, createSpineTexture(t));
      }
    }
  }
}

export function useTrackCoverTexture(
  track: Track | null | undefined,
  liteMode = false
): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(() => {
    if (!track) return null;
    if (track.coverUrl) {
      const cachedImg = textureCache.get(`img:${track.coverUrl}`);
      if (cachedImg) return cachedImg;
    }
    const procKey = `proc:${track.id}`;
    let fallbackTex = textureCache.get(procKey);
    if (!fallbackTex) {
      fallbackTex = createProceduralCoverTexture(track, liteMode);
      touchCache(procKey, fallbackTex);
    }
    return fallbackTex;
  });

  useEffect(() => {
    if (!track) {
      setTexture(null);
      return;
    }

    let cancelled = false;
    const procKey = `proc:${track.id}`;
    let fallbackTex = textureCache.get(procKey);
    if (!fallbackTex) {
      fallbackTex = createProceduralCoverTexture(track, liteMode);
      touchCache(procKey, fallbackTex);
    }

    if (!track.coverUrl) {
      setTexture(fallbackTex);
      return;
    }

    const imgKey = `img:${track.coverUrl}`;
    const cachedImg = textureCache.get(imgKey);
    if (cachedImg) {
      touchCache(imgKey, cachedImg);
      setTexture(cachedImg);
      return;
    }

    setTexture(fallbackTex);

    void loadCoverImageOnce(track.coverUrl, liteMode).then((loaded) => {
      if (!cancelled) {
        setTexture(loaded ?? fallbackTex ?? null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [track?.id, track?.coverUrl, liteMode]);

  return texture;
}
