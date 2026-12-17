export interface AdaptiveAccentColors {
  accent: string;
  accentBright: string;
  accentDark: string;
}

const colorCache = new Map<string, AdaptiveAccentColors | null>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hue2rgb = (p: number, q: number, tInput: number) => {
    let t = tInput;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const r = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
  const g = Math.round(hue2rgb(p, q, h) * 255);
  const b = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Samples a tiny 16x16 downsample of an album cover image to find its richest,
 * most vibrant accent hue for real-time 3D studio adaptive lighting.
 */
export async function extractAlbumAccent(imageUrl: string | null): Promise<AdaptiveAccentColors | null> {
  if (!imageUrl || typeof document === 'undefined') return null;
  if (colorCache.has(imageUrl)) return colorCache.get(imageUrl) ?? null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          colorCache.set(imageUrl, null);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;

        let bestScore = -1;
        let bestH = 0.28;
        let bestS = 0.72;

        // Bucket hues into 18 sectors weighted by chroma so dominant vibrant color wins
        const buckets = new Array<number>(18).fill(0);
        const satSum = new Array<number>(18).fill(0);
        const hueSum = new Array<number>(18).fill(0);

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
          if (s < 0.16 || l < 0.12 || l > 0.88) continue;
          const weight = s * (1 - Math.abs(l - 0.5) * 1.4);
          const idx = Math.min(17, Math.floor(h * 18));
          buckets[idx] += weight;
          satSum[idx] += s * weight;
          hueSum[idx] += h * weight;
        }

        for (let i = 0; i < 18; i += 1) {
          if (buckets[i] > bestScore) {
            bestScore = buckets[i];
            if (buckets[i] > 0) {
              bestH = hueSum[i] / buckets[i];
              bestS = Math.min(0.92, Math.max(0.58, satSum[i] / buckets[i]));
            }
          }
        }

        if (bestScore <= 0.1) {
          colorCache.set(imageUrl, null);
          resolve(null);
          return;
        }

        const result: AdaptiveAccentColors = {
          accent: hslToHex(bestH, bestS, 0.48),
          accentBright: hslToHex(bestH, Math.min(0.96, bestS + 0.08), 0.64),
          accentDark: hslToHex(bestH, bestS, 0.3),
        };
        colorCache.set(imageUrl, result);
        resolve(result);
      } catch {
        colorCache.set(imageUrl, null);
        resolve(null);
      }
    };
    img.onerror = () => {
      colorCache.set(imageUrl, null);
      resolve(null);
    };
    img.src = imageUrl;
  });
}
