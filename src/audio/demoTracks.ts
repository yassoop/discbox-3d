import type { Track, TrackLyrics } from '../../shared/types.ts';

export const DEMO_TRACKS: Track[] = [
  {
    id: 'demo:midnight-turntable',
    filePath: '',
    fileName: 'Midnight Turntable (Demo)',
    folderName: 'Demo Crate',
    rootFolder: 'Built-in Demo',
    title: 'Midnight Turntable',
    artist: 'Lo-Fi 360 Sessions',
    album: 'Demo Crate',
    duration: 90,
    mtimeMs: 1,
    coverUrl: null,
    coverStatus: 'missing',
  },
  {
    id: 'demo:emerald-horizon',
    filePath: '',
    fileName: 'Emerald Horizon (Demo)',
    folderName: 'Demo Crate',
    rootFolder: 'Built-in Demo',
    title: 'Emerald Horizon',
    artist: 'NXE Synth Collective',
    album: 'Demo Crate',
    duration: 90,
    mtimeMs: 2,
    coverUrl: null,
    coverStatus: 'missing',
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
    mtimeMs: 3,
    coverUrl: null,
    coverStatus: 'missing',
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
      plainText: 'Drop the needle down...\nWatch the walnut platter spin\nMidnight lo-fi glow\nWelcome to X360 Disc Player',
      lines: [
        { time: 1.0, text: 'Drop the needle onto the groove...' },
        { time: 5.5, text: 'Watch the warm platter spin in 3D' },
        { time: 10.0, text: 'No flat playlists — just tactile sound' },
        { time: 15.0, text: 'Add your own music folder anytime in Top Bar' },
        { time: 20.5, text: 'Welcome to X360 Disc Player ♪' },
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

  start(trackId: string, volume: number): void {
    this.stop();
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
    this.elapsedSec = 0;
    this.startTimeMs = Date.now();
    this.step = 0;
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
