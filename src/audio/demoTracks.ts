import type { Track, TrackLyrics } from '../../shared/types.ts';

function makeSvgCover(svgInner: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${svgInner}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const COVER_MIDNIGHT = makeSvgCover(`
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/><stop offset="52%" stop-color="#312e81"/><stop offset="100%" stop-color="#f97316"/>
    </linearGradient>
    <radialGradient id="sun" cx="50%" cy="46%" r="34%">
      <stop offset="0%" stop-color="#fef08a"/><stop offset="60%" stop-color="#fb923c"/><stop offset="100%" stop-color="#ea580c" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="270" r="180" fill="url(#sun)"/>
  <circle cx="300" cy="270" r="118" fill="#fde047" opacity="0.92"/>
  <rect x="0" y="340" width="600" height="260" fill="#090d1a" opacity="0.88"/>
  <path d="M0 350 L50 350 L50 280 L110 280 L110 330 L160 330 L160 250 L230 250 L230 340 L340 340 L340 270 L410 270 L410 315 L475 315 L475 240 L545 240 L545 340 L600 340 L600 600 L0 600 Z" fill="#0f172a"/>
  <g stroke="#fbbf24" stroke-width="2.5" opacity="0.45">
    <line x1="90" y1="40" x2="72" y2="140"/><line x1="190" y1="20" x2="174" y2="110"/><line x1="430" y1="30" x2="412" y2="135"/><line x1="510" y1="70" x2="492" y2="170"/>
  </g>
  <circle cx="300" cy="450" r="88" fill="#111827" stroke="#f59e0b" stroke-width="5"/>
  <circle cx="300" cy="450" r="56" fill="none" stroke="#fde68a" stroke-width="2" opacity="0.45"/>
  <circle cx="300" cy="450" r="24" fill="#f97316"/><circle cx="300" cy="450" r="7" fill="#0f172a"/>
  <text x="300" y="92" text-anchor="middle" fill="#fef3c7" font-family="system-ui,sans-serif" font-size="38" font-weight="900" letter-spacing="4">MIDNIGHT</text>
  <text x="300" y="132" text-anchor="middle" fill="#fdba74" font-family="system-ui,sans-serif" font-size="22" font-weight="700" letter-spacing="8">TURNTABLE</text>
`);

const COVER_EMERALD = makeSvgCover(`
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0fdf4"/><stop offset="48%" stop-color="#86efac"/><stop offset="100%" stop-color="#14532d"/>
    </linearGradient>
    <radialGradient id="orb" cx="38%" cy="32%" r="60%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#84cc16"/><stop offset="100%" stop-color="#15803d"/>
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <path d="M0 390 Q180 300 360 395 T600 360 L600 600 L0 600 Z" fill="#166534" opacity="0.42"/>
  <path d="M0 440 Q220 355 410 450 T600 420 L600 600 L0 600 Z" fill="#052e16" opacity="0.72"/>
  <circle cx="300" cy="280" r="165" fill="url(#orb)"/>
  <circle cx="300" cy="280" r="118" fill="none" stroke="#ffffff" stroke-width="10" opacity="0.75"/>
  <circle cx="300" cy="280" r="46" fill="#ecfccb"/><circle cx="300" cy="280" r="20" fill="#14532d"/>
  <text x="300" y="518" text-anchor="middle" fill="#f7fee7" font-family="system-ui,sans-serif" font-size="40" font-weight="900" letter-spacing="3">EMERALD</text>
  <text x="300" y="556" text-anchor="middle" fill="#bef264" font-family="system-ui,sans-serif" font-size="22" font-weight="700" letter-spacing="9">HORIZON</text>
`);

const COVER_RAINY = makeSvgCover(`
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#fde68a"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <rect x="40" y="40" width="240" height="240" rx="22" fill="#b45309"/>
  <circle cx="420" cy="180" r="120" fill="#1e293b"/>
  <circle cx="420" cy="180" r="68" fill="none" stroke="#fbbf24" stroke-width="5"/>
  <circle cx="420" cy="180" r="22" fill="#f59e0b"/>
  <path d="M40 330 L320 330 A140 140 0 0 1 180 470 L40 470 Z" fill="#0f766e"/>
  <rect x="340" y="330" width="220" height="220" rx="26" fill="#9a3412"/>
  <circle cx="450" cy="440" r="64" fill="#fef3c7"/>
  <text x="58" y="542" fill="#1c1917" font-family="system-ui,sans-serif" font-size="36" font-weight="900" letter-spacing="2">RAINY CRATE</text>
`);

const COVER_NEON = makeSvgCover(`
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#090418"/><stop offset="55%" stop-color="#4c1d95"/><stop offset="100%" stop-color="#ec4899"/>
    </linearGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#fb7185"/><stop offset="100%" stop-color="#c026d3"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="255" r="145" fill="url(#sun)"/>
  <g fill="#2e1065">
    <rect x="140" y="255" width="320" height="10"/><rect x="140" y="282" width="320" height="14"/><rect x="140" y="314" width="320" height="18"/><rect x="140" y="348" width="320" height="24"/>
  </g>
  <rect x="0" y="385" width="600" height="215" fill="#0b061d"/>
  <g stroke="#22d3ee" stroke-width="2.5" opacity="0.8">
    <line x1="0" y1="410" x2="600" y2="410"/><line x1="0" y1="448" x2="600" y2="448"/><line x1="0" y1="500" x2="600" y2="500"/><line x1="0" y1="565" x2="600" y2="565"/>
    <line x1="300" y1="385" x2="30" y2="600"/><line x1="300" y1="385" x2="170" y2="600"/><line x1="300" y1="385" x2="300" y2="600"/><line x1="300" y1="385" x2="430" y2="600"/><line x1="300" y1="385" x2="570" y2="600"/>
  </g>
  <text x="300" y="92" text-anchor="middle" fill="#67e8f9" font-family="system-ui,sans-serif" font-size="38" font-weight="900" letter-spacing="5">NEON DRIFT</text>
`);

const COVER_ARCTIC = makeSvgCover(`
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e0f2fe"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0c4a6e"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <polygon points="300,82 490,390 110,390" fill="#ffffff" opacity="0.22"/>
  <polygon points="300,126 445,365 155,365" fill="none" stroke="#f0f9ff" stroke-width="8"/>
  <circle cx="300" cy="285" r="95" fill="none" stroke="#bae6fd" stroke-width="14" opacity="0.85"/>
  <circle cx="300" cy="285" r="32" fill="#e0f2fe"/>
  <text x="300" y="485" text-anchor="middle" fill="#f0f9ff" font-family="system-ui,sans-serif" font-size="40" font-weight="900" letter-spacing="5">ARCTIC</text>
  <text x="300" y="528" text-anchor="middle" fill="#bae6fd" font-family="system-ui,sans-serif" font-size="22" font-weight="700" letter-spacing="9">CHROME</text>
`);

export const DEMO_TRACKS: Track[] = [
  {
    id: 'demo:neon-arcade',
    filePath: '',
    fileName: 'Neon Arcade Drift (Demo)',
    folderName: 'Demo Crate',
    rootFolder: 'Built-in Demo',
    title: 'Neon Arcade Drift',
    artist: 'Synthwave 2006',
    album: 'Demo Crate',
    duration: 90,
    mtimeMs: 1,
    coverUrl: COVER_NEON,
    coverStatus: 'ready',
  },
  {
    id: 'demo:rainy-crate',
    filePath: '',
    fileName: 'Rainy Crate Groove (Demo)',
    folderName: 'Demo Crate',
    rootFolder: 'Built-in Demo',
    title: 'Rainy Crate Groove',
    artist: 'Velvet Vinyl Club',
    album: 'Demo Crate',
    duration: 90,
    mtimeMs: 2,
    coverUrl: COVER_RAINY,
    coverStatus: 'ready',
  },
  {
    id: 'demo:midnight-turntable',
    filePath: '',
    fileName: 'Midnight Turntable (Demo)',
    folderName: 'Demo Crate',
    rootFolder: 'Built-in Demo',
    title: 'Midnight Turntable',
    artist: 'Lo-Fi Horizon',
    album: 'Demo Crate',
    duration: 90,
    mtimeMs: 3,
    coverUrl: COVER_MIDNIGHT,
    coverStatus: 'ready',
  },
  {
    id: 'demo:emerald-horizon',
    filePath: '',
    fileName: 'Emerald Horizon (Demo)',
    folderName: 'Demo Crate',
    rootFolder: 'Built-in Demo',
    title: 'Emerald Horizon',
    artist: 'DiscBox Synth Collective',
    album: 'Demo Crate',
    duration: 90,
    mtimeMs: 4,
    coverUrl: COVER_EMERALD,
    coverStatus: 'ready',
  },
  {
    id: 'demo:arctic-chrome',
    filePath: '',
    fileName: 'Arctic Chrome (Demo)',
    folderName: 'Demo Crate',
    rootFolder: 'Built-in Demo',
    title: 'Arctic Chrome',
    artist: 'Glass Acoustics',
    album: 'Demo Crate',
    duration: 90,
    mtimeMs: 5,
    coverUrl: COVER_ARCTIC,
    coverStatus: 'ready',
  },
];

export function isDemoTrackId(trackId: string | null | undefined): boolean {
  return Boolean(trackId && trackId.startsWith('demo:'));
}

export function getDemoLyrics(trackId: string): TrackLyrics {
  if (trackId === 'demo:midnight-turntable') {
    return {
      trackId,
      synced: true,
      instrumental: false,
      source: 'lrc-file',
      plainText: 'Drop the needle down...\nWatch the walnut platter spin\nMidnight lo-fi glow\nWelcome to DiscBox 3D',
      lines: [
        { time: 1.0, text: 'Drop the needle onto the groove...' },
        { time: 5.5, text: 'Watch the warm platter spin in 3D' },
        { time: 10.0, text: 'No flat playlists — just tactile sound' },
        { time: 15.0, text: 'Add your own music folder anytime in Top Bar' },
        { time: 20.5, text: 'Welcome to DiscBox 3D ♪' },
      ],
    };
  }
  return {
    trackId,
    synced: true,
    instrumental: false,
    source: 'lrc-file',
    plainText: 'Built-in 3D Demo Disc\nAdd your own music folders anytime!',
    lines: [
      { time: 1.0, text: 'Spinning built-in synth demo disc...' },
      { time: 6.0, text: 'Try switching Themes, Vinyl Turntable & Dark Mode' },
      { time: 12.0, text: 'Click Folders in the top bar to load your own MP3s' },
    ],
  };
}

/**
 * Pure Web Audio lo-fi / synthwave groove synthesizer for built-in demo discs,
 * so brand-new users with an empty Music folder immediately hear warm music
 * AND see the 3D audio spectrum visualizer dance!
 */
export class DemoAudioSynth {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private step = 0;
  private activeTrackId: string | null = null;
  private startTimeMs = 0;
  private elapsedSec = 0;

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  getElapsed(): number {
    if (!this.activeTrackId || this.stepTimer === null) return this.elapsedSec;
    return Math.min(90, this.elapsedSec + (Date.now() - this.startTimeMs) / 1000);
  }

  setVolume(vol: number): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)) * 0.35, this.ctx.currentTime, 0.04);
    }
  }

  seek(seconds: number): void {
    const clamped = Math.max(0, Math.min(90, seconds));
    this.elapsedSec = clamped;
    this.startTimeMs = Date.now();
    this.step = Math.floor(clamped / 0.42);
  }

  start(trackId: string, volume: number): void {
    const isSameTrack = this.activeTrackId === trackId;
    const resumeOffset = isSameTrack ? this.getElapsed() : 0;
    this.pause();
    if (typeof window === 'undefined' || !window.AudioContext) return;

    if (!this.ctx) {
      this.ctx = new window.AudioContext();
      this.masterGain = this.ctx.createGain();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    this.activeTrackId = trackId;
    this.elapsedSec = resumeOffset;
    this.startTimeMs = Date.now();
    this.step = Math.floor(resumeOffset / 0.42);
    this.setVolume(volume);

    const chordsByTrack: Record<string, number[][]> = {
      'demo:midnight-turntable': [
        [220.0, 261.63, 329.63, 392.0],   // Am7
        [174.61, 220.0, 261.63, 329.63],  // Fmaj7
        [196.0, 246.94, 293.66, 392.0],   // G6
        [164.81, 196.0, 246.94, 293.66],  // Em7
      ],
      'demo:emerald-horizon': [
        [196.0, 246.94, 293.66, 369.99],  // Gmaj7
        [164.81, 196.0, 246.94, 329.63],  // Em7
        [261.63, 329.63, 392.0, 493.88],  // Cmaj7
        [220.0, 277.18, 329.63, 392.0],   // A7
      ],
      'demo:rainy-crate': [
        [146.83, 220.0, 261.63, 329.63],  // Dm9
        [196.0, 246.94, 329.63, 349.23],  // G13
        [130.81, 196.0, 246.94, 329.63],  // Cmaj7
        [174.61, 220.0, 261.63, 329.63],  // Fmaj7
      ],
    };
    const chords = chordsByTrack[trackId] ?? chordsByTrack['demo:midnight-turntable'];

    const triggerStep = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const chord = chords[Math.floor(this.step / 4) % chords.length];

      // Warm electric-piano chord on beat 0 of every bar
      if (this.step % 4 === 0) {
        chord.forEach((freq) => {
          if (!this.ctx || !this.masterGain) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 1.55);
        });
      }

      // Soft lo-fi kick on beats 0 & 2
      if (this.step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(120, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        kGain.gain.setValueAtTime(0.42, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        kick.connect(kGain);
        kGain.connect(this.masterGain);
        kick.start(now);
        kick.stop(now + 0.24);
      }

      // Gentle sparkling melody note on off-beats
      const melodyFreq = chord[this.step % chord.length] * 2;
      const bell = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(melodyFreq, now);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.linearRampToValueAtTime(0.075, now + 0.015);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      bell.connect(bGain);
      bGain.connect(this.masterGain);
      bell.start(now);
      bell.stop(now + 0.35);

      this.step += 1;
    };

    triggerStep();
    this.stepTimer = window.setInterval(triggerStep, 420);
  }

  pause(): void {
    if (this.stepTimer !== null) {
      this.elapsedSec = this.getElapsed();
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  stop(): void {
    this.pause();
    this.activeTrackId = null;
    this.elapsedSec = 0;
  }
}

export const demoAudioSynth = new DemoAudioSynth();
