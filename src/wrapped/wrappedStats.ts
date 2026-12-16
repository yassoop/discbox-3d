import type { Track } from '../../shared/types.ts';

export interface ListeningStats {
  totalSpins: number;
  totalSeconds: number;
  trackSpins: Record<string, number>;
  trackSeconds: Record<string, number>;
  artistSpins: Record<string, number>;
  hourBuckets: number[]; // length 24
  activeDays: string[];  // YYYY-MM-DD
  companionSpins: number;
}

export interface WrappedRankedTrack {
  rank: number;
  track: Track;
  spins: number;
  minutes: number;
}

export interface WrappedPersona {
  title: string;
  gamerscore: number;
  tagline: string;
  peakWindow: string;
}

export interface WrappedReport {
  year: number;
  hasRealListening: boolean;
  totalMinutes: number;
  totalSpins: number;
  totalDiscsInCrate: number;
  uniqueArtists: number;
  activeDaysCount: number;
  topTracks: WrappedRankedTrack[];
  topArtist: {
    name: string;
    spins: number;
    trackCount: number;
  } | null;
  peakHour: number;
  hourBuckets: number[];
  persona: WrappedPersona;
}

const LS_STATS = 'x360:wrappedStats:v1';

export function createEmptyListeningStats(): ListeningStats {
  return {
    totalSpins: 0,
    totalSeconds: 0,
    trackSpins: {},
    trackSeconds: {},
    artistSpins: {},
    hourBuckets: Array.from({ length: 24 }, () => 0),
    activeDays: [],
    companionSpins: 0,
  };
}

export function loadListeningStats(): ListeningStats {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyListeningStats();
  }
  try {
    const raw = window.localStorage.getItem(LS_STATS);
    if (!raw) return createEmptyListeningStats();
    const parsed = JSON.parse(raw) as Partial<ListeningStats>;
    return {
      totalSpins: parsed.totalSpins ?? 0,
      totalSeconds: parsed.totalSeconds ?? 0,
      trackSpins: parsed.trackSpins ?? {},
      trackSeconds: parsed.trackSeconds ?? {},
      artistSpins: parsed.artistSpins ?? {},
      hourBuckets:
        Array.isArray(parsed.hourBuckets) && parsed.hourBuckets.length === 24
          ? parsed.hourBuckets
          : Array.from({ length: 24 }, () => 0),
      activeDays: Array.isArray(parsed.activeDays) ? parsed.activeDays : [],
      companionSpins: parsed.companionSpins ?? 0,
    };
  } catch {
    return createEmptyListeningStats();
  }
}

export function saveListeningStats(stats: ListeningStats): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LS_STATS, JSON.stringify(stats));
  } catch {
    // ignore storage quota
  }
}

export function recordTrackSpin(
  prev: ListeningStats,
  track: Track,
  options?: { isCompanion?: boolean; now?: Date }
): ListeningStats {
  const now = options?.now ?? new Date();
  const dayKey = now.toISOString().slice(0, 10);
  const hour = now.getHours();
  const nextHours = [...prev.hourBuckets];
  nextHours[hour] = (nextHours[hour] ?? 0) + 1;

  const activeDays = prev.activeDays.includes(dayKey)
    ? prev.activeDays
    : [...prev.activeDays, dayKey];

  const primaryArtist = (track.artist.split(',')[0] ?? track.artist).trim() || 'Unknown Artist';

  return {
    totalSpins: prev.totalSpins + 1,
    totalSeconds: prev.totalSeconds,
    trackSpins: {
      ...prev.trackSpins,
      [track.id]: (prev.trackSpins[track.id] ?? 0) + 1,
    },
    trackSeconds: { ...prev.trackSeconds },
    artistSpins: {
      ...prev.artistSpins,
      [primaryArtist]: (prev.artistSpins[primaryArtist] ?? 0) + 1,
    },
    hourBuckets: nextHours,
    activeDays,
    companionSpins: prev.companionSpins + (options?.isCompanion ? 1 : 0),
  };
}

export function recordListeningDelta(
  prev: ListeningStats,
  trackId: string,
  deltaSeconds: number
): ListeningStats {
  if (deltaSeconds <= 0 || deltaSeconds > 15) return prev;
  return {
    ...prev,
    totalSeconds: prev.totalSeconds + deltaSeconds,
    trackSeconds: {
      ...prev.trackSeconds,
      [trackId]: (prev.trackSeconds[trackId] ?? 0) + deltaSeconds,
    },
  };
}

export function formatHourLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

export function computeWrappedReport(
  stats: ListeningStats,
  tracks: Track[],
  favoriteIds: string[],
  year = new Date().getFullYear()
): WrappedReport {
  const hasRealListening = stats.totalSpins > 0;
  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const favSet = new Set(favoriteIds);

  // Compute unique artists across crate
  const artistCrateCounts = new Map<string, number>();
  for (const t of tracks) {
    const a = (t.artist.split(',')[0] ?? t.artist).trim() || 'Unknown Artist';
    artistCrateCounts.set(a, (artistCrateCounts.get(a) ?? 0) + 1);
  }

  let topTracks: WrappedRankedTrack[] = [];

  if (hasRealListening) {
    const entries = Object.entries(stats.trackSpins)
      .map(([id, spins]) => ({
        track: trackMap.get(id),
        spins,
        seconds: stats.trackSeconds[id] ?? spins * (trackMap.get(id)?.duration || 180),
      }))
      .filter((x): x is { track: Track; spins: number; seconds: number } => Boolean(x.track))
      .sort((a, b) => b.spins - a.spins || b.seconds - a.seconds)
      .slice(0, 5);

    topTracks = entries.map((e, idx) => ({
      rank: idx + 1,
      track: e.track,
      spins: e.spins,
      minutes: Math.max(1, Math.round(e.seconds / 60)),
    }));
  }

  // If user has < 5 played tracks yet, fill cleanly from favorites / crate highlights
  if (topTracks.length < 5 && tracks.length > 0) {
    const already = new Set(topTracks.map((x) => x.track.id));
    const candidates = [...tracks]
      .filter((t) => !already.has(t.id))
      .sort((a, b) => {
        const fa = favSet.has(a.id) ? 1 : 0;
        const fb = favSet.has(b.id) ? 1 : 0;
        if (fa !== fb) return fb - fa;
        return (b.duration || 0) - (a.duration || 0);
      });
    for (const c of candidates) {
      if (topTracks.length >= 5) break;
      topTracks.push({
        rank: topTracks.length + 1,
        track: c,
        spins: stats.trackSpins[c.id] ?? 0,
        minutes: Math.max(1, Math.round((c.duration || 180) / 60)),
      });
    }
  }

  // Top Artist (from real spins first, falling back to largest crate presence)
  let topArtist: WrappedReport['topArtist'] = null;
  if (hasRealListening && Object.keys(stats.artistSpins).length > 0) {
    const [name, spins] = Object.entries(stats.artistSpins).sort((a, b) => b[1] - a[1])[0];
    topArtist = {
      name,
      spins,
      trackCount: artistCrateCounts.get(name) ?? 1,
    };
  } else if (artistCrateCounts.size > 0) {
    const [name, count] = Array.from(artistCrateCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    topArtist = {
      name,
      spins: 0,
      trackCount: count,
    };
  }

  // Peak listening hour
  let peakHour = 21;
  let maxHourVal = 0;
  stats.hourBuckets.forEach((v, h) => {
    if (v > maxHourVal) {
      maxHourVal = v;
      peakHour = h;
    }
  });

  const crateDurationMinutes = Math.round(
    tracks.reduce((sum, t) => sum + (t.duration > 0 ? t.duration : 195), 0) / 60
  );
  const listenedMinutes = Math.max(
    stats.totalSpins > 0 ? Math.max(1, Math.round(stats.totalSeconds / 60)) : 0,
    stats.totalSpins * 2
  );
  const totalMinutes = hasRealListening ? listenedMinutes : crateDurationMinutes;

  // Compute personalized Xbox-style Disc Persona
  let persona: WrappedPersona;
  if (peakHour >= 22 || peakHour <= 4) {
    persona = {
      title: 'Midnight Vinyl Owl',
      gamerscore: 250,
      tagline: `You come alive after dark — peak disc spins hit around ${formatHourLabel(peakHour)}.`,
      peakWindow: `Late Night · ${formatHourLabel(peakHour)}`,
    };
  } else if (tracks.length >= 100) {
    persona = {
      title: '360 Crate Archivist',
      gamerscore: 360,
      tagline: `With ${tracks.length} physical 3D discs on your shelf, you curate music like a golden-era collector.`,
      peakWindow: `Peak Spin · ${formatHourLabel(peakHour)}`,
    };
  } else if (favoriteIds.length >= 5) {
    persona = {
      title: 'Heavy Rotation Purist',
      gamerscore: 200,
      tagline: `You know your classics — ${favoriteIds.length} starred discs stay locked on your turntable.`,
      peakWindow: `Peak Spin · ${formatHourLabel(peakHour)}`,
    };
  } else {
    persona = {
      title: 'Tactile Sound Explorer',
      gamerscore: 150,
      tagline: 'You never settle for flat playlists — every track deserves its own 3D case and spinning groove.',
      peakWindow: `Peak Spin · ${formatHourLabel(peakHour)}`,
    };
  }

  return {
    year,
    hasRealListening,
    totalMinutes,
    totalSpins: stats.totalSpins,
    totalDiscsInCrate: tracks.length,
    uniqueArtists: artistCrateCounts.size,
    activeDaysCount: Math.max(1, stats.activeDays.length),
    topTracks,
    topArtist,
    peakHour,
    hourBuckets: stats.hourBuckets,
    persona,
  };
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Renders a crisp 1080x1920 vertical 9:16 shareable poster PNG for TikTok / Instagram Stories / X.
 */
export async function exportWrappedPosterPng(report: WrappedReport): Promise<void> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Vibrant dark Xbox 360 emerald-to-obsidian gradient background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0d1b12');
  bg.addColorStop(0.45, '#112918');
  bg.addColorStop(1, '#070b0f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative vinyl concentric arcs
  ctx.save();
  ctx.strokeStyle = 'rgba(134, 245, 44, 0.14)';
  ctx.lineWidth = 4;
  for (let r = 220; r <= 780; r += 85) {
    ctx.beginPath();
    ctx.arc(W * 0.86, 360, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Header Badge
  ctx.fillStyle = '#8ef22e';
  ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`X360 DISC WRAPPED · ${report.year}`, 78, 128);

  // Hero Cover Art of #1 Disc
  const hero = report.topTracks[0];
  const coverSize = 460;
  const coverX = (W - coverSize) / 2;
  const coverY = 185;

  // Lime-green Xbox 360 case border around hero cover
  ctx.fillStyle = '#62c810';
  ctx.beginPath();
  ctx.roundRect(coverX - 18, coverY - 18, coverSize + 36, coverSize + 36, 36);
  ctx.fill();

  const heroImg = hero?.track.coverUrl ? await loadImg(hero.track.coverUrl) : null;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(coverX, coverY, coverSize, coverSize, 22);
  ctx.clip();
  if (heroImg) {
    ctx.drawImage(heroImg, coverX, coverY, coverSize, coverSize);
  } else {
    const g = ctx.createLinearGradient(coverX, coverY, coverX + coverSize, coverY + coverSize);
    g.addColorStop(0, '#5ec912');
    g.addColorStop(1, '#183a08');
    ctx.fillStyle = g;
    ctx.fillRect(coverX, coverY, coverSize, coverSize);
  }
  ctx.restore();

  // Headline Persona + Big Stat
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 62px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(report.persona.title, W / 2, 745);

  ctx.fillStyle = '#9cf542';
  ctx.font = '800 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `ACHIEVEMENT UNLOCKED · +${report.persona.gamerscore}G · ${report.persona.peakWindow.toUpperCase()}`,
    W / 2,
    802
  );

  // 3 Big Stat Columns
  const statsY = 910;
  const statItems = [
    { val: String(report.totalMinutes), label: report.hasRealListening ? 'MINUTES SPUN' : 'CRATE MINUTES' },
    { val: String(report.totalDiscsInCrate), label: '3D DISCS' },
    { val: String(report.uniqueArtists), label: 'ARTISTS' },
  ];
  statItems.forEach((st, i) => {
    const cx = 210 + i * 330;
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 76px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(st.val, cx, statsY);
    ctx.fillStyle = 'rgba(220, 240, 228, 0.72)';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(st.label, cx, statsY + 42);
  });

  // Top 5 Discs Card
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.beginPath();
  ctx.roundRect(78, 1020, W - 156, 670, 32);
  ctx.fill();

  ctx.fillStyle = '#8ef22e';
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(report.hasRealListening ? 'YOUR TOP 5 DISCS' : 'YOUR CRATE HIGHLIGHTS', 124, 1084);

  report.topTracks.slice(0, 5).forEach((item, i) => {
    const y = 1168 + i * 102;
    ctx.fillStyle = '#8ef22e';
    ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${item.rank}`, 124, y);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    const title = item.track.title.length > 30 ? `${item.track.title.slice(0, 29)}…` : item.track.title;
    ctx.fillText(title, 194, y - 6);

    ctx.fillStyle = 'rgba(210, 230, 220, 0.72)';
    ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
    const artist = item.track.artist.length > 36 ? `${item.track.artist.slice(0, 35)}…` : item.track.artist;
    ctx.fillText(artist, 194, y + 30);
  });

  // Footer Branding
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SPUN ON X360 DISC PLAYER', W / 2, 1810);
  ctx.fillStyle = '#8ef22e';
  ctx.font = '600 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('3D Xbox Cases · Classic Vinyl Turntable · Synced 3D Lyrics', W / 2, 1852);

  const link = document.createElement('a');
  link.download = `X360-Disc-Wrapped-${report.year}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
