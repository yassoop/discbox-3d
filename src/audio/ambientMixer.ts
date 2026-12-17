/**
 * Pure Web Audio Cozy Ambient Soundscape Mixer (0 bytes of external audio files!):
 * - Soft Rain on Window (bandpass/lowpass pink noise + subtle gentle raindrop texture)
 * - Warm Vinyl Crackle (soft analog surface warmth + authentic micro-crackles)
 */
class AmbientSoundMixer {
  private ctx: AudioContext | null = null;
  private rainGain: GainNode | null = null;
  private crackleGain: GainNode | null = null;
  private rainVol = 0;
  private crackleVol = 0;
  private initialized = false;

  private ensureContext(): void {
    if (this.initialized || typeof window === 'undefined' || !window.AudioContext) return;
    try {
      const ctx = new window.AudioContext();
      this.ctx = ctx;

      // 1. Rain on Window buffer (4-second seamless brown/pink filtered noise loop)
      const rainLen = ctx.sampleRate * 4;
      const rainBuf = ctx.createBuffer(2, rainLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch += 1) {
        const out = rainBuf.getChannelData(ch);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < rainLen; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          // Occasional tiny gentle raindrop tap on glass
          const drop = Math.random() < 0.00035 ? (Math.random() - 0.5) * 0.45 : 0;
          out[i] = (b0 + b1 + b2) * 0.9 + drop;
        }
      }
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = rainBuf;
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 1650;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(ctx.destination);
      rainSrc.start();
      this.rainGain = rainGain;

      // 2. Warm Vinyl Crackle buffer (4-second seamless soft hiss + sparse micro-pops)
      const vinLen = ctx.sampleRate * 4;
      const vinBuf = ctx.createBuffer(2, vinLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch += 1) {
        const out = vinBuf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < vinLen; i += 1) {
          const hiss = (Math.random() * 2 - 1) * 0.018;
          lp = lp * 0.85 + hiss * 0.15;
          let pop = 0;
          const r = Math.random();
          if (r < 0.00018) {
            pop = (Math.random() * 0.8 + 0.2) * (Math.random() < 0.5 ? 1 : -1) * 0.55;
          } else if (r < 0.00085) {
            pop = (Math.random() - 0.5) * 0.16;
          }
          out[i] = lp + pop;
        }
      }
      const vinSrc = ctx.createBufferSource();
      vinSrc.buffer = vinBuf;
      vinSrc.loop = true;

      const vinFilter = ctx.createBiquadFilter();
      vinFilter.type = 'bandpass';
      vinFilter.frequency.value = 2400;
      vinFilter.Q.value = 0.7;

      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0;
      vinSrc.connect(vinFilter);
      vinFilter.connect(crackleGain);
      crackleGain.connect(ctx.destination);
      vinSrc.start();
      this.crackleGain = crackleGain;

      this.initialized = true;
    } catch {
      // ignore unavailable audio context
    }
  }

  setLevels(rainVolume: number, crackleVolume: number): void {
    this.rainVol = Math.max(0, Math.min(1, rainVolume));
    this.crackleVol = Math.max(0, Math.min(1, crackleVolume));

    if (this.rainVol === 0 && this.crackleVol === 0 && !this.initialized) return;
    this.ensureContext();
    if (!this.ctx) return;

    if ((this.rainVol > 0 || this.crackleVol > 0) && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(this.rainVol * 0.28, now, 0.08);
    }
    if (this.crackleGain) {
      this.crackleGain.gain.setTargetAtTime(this.crackleVol * 0.34, now, 0.08);
    }
  }
}

export const ambientMixer = new AmbientSoundMixer();
