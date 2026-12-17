import { useEffect, useRef } from 'react';
import { resolveAudioUrl } from '../platform/backend.ts';
import { extractAlbumAccent } from '../theme/albumColorExtractor.ts';
import { ambientMixer } from './ambientMixer.ts';
import { demoAudioSynth, isDemoTrackId } from './demoTracks.ts';
import { EQ_FREQUENCIES } from './eqPresets.ts';
import {
  audioSpectrumBars,
  resetAudioSpectrum,
  SPECTRUM_BAR_COUNT,
} from './spectrumBus.ts';
import { usePlayerStore } from '../store/playerStore.ts';

export function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const eqFiltersRef = useRef<BiquadFilterNode[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const currentTrackSrcIdRef = useRef<string | null>(null);

  const tracks = usePlayerStore((s) => s.tracks);
  const incomingTrackId = usePlayerStore((s) => s.incomingTrackId);
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const replayNonce = usePlayerStore((s) => s.replayNonce);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const rainVolume = usePlayerStore((s) => s.rainVolume);
  const vinylCrackleVolume = usePlayerStore((s) => s.vinylCrackleVolume);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);

  // Initialize hidden <audio> element once
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    audioRef.current = audio;

    const updatePositionState = () => {
      if (
        'mediaSession' in navigator &&
        typeof navigator.mediaSession.setPositionState === 'function' &&
        Number.isFinite(audio.duration) &&
        audio.duration > 0
      ) {
        try {
          navigator.mediaSession.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate || 1,
            position: Math.min(audio.currentTime, audio.duration),
          });
        } catch {
          // ignore transient seek clamping errors
        }
      }
    };

    const onTimeUpdate = () => {
      usePlayerStore.getState().setPlaybackClock(audio.currentTime, audio.duration);
    };
    const onLoadedMetadata = () => {
      usePlayerStore.getState().setPlaybackClock(audio.currentTime, audio.duration);
      updatePositionState();
    };
    const onPlay = () => updatePositionState();
    const onPause = () => updatePositionState();
    const onSeeked = () => updatePositionState();
    const onEnded = () => {
      usePlayerStore.getState().nextTrack(true);
    };
    const onError = () => {
      usePlayerStore.getState().setIsPlaying(false);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('seeked', onSeeked);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('seeked', onSeeked);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      resetAudioSpectrum();
      if (ctxRef.current) {
        void ctxRef.current.close();
      }
    };
  }, []);

  // Linux MPRIS2 / Hardware Media Key integration via Chromium MediaSession API
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    const safeSet = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Action unsupported on platform
      }
    };

    safeSet('play', () => {
      const st = usePlayerStore.getState();
      if (st.seatedTrackId) {
        st.setIsPlaying(true);
      } else {
        st.togglePlayPause();
      }
    });
    safeSet('pause', () => {
      usePlayerStore.getState().setIsPlaying(false);
    });
    safeSet('nexttrack', () => {
      usePlayerStore.getState().nextTrack(false);
    });
    safeSet('previoustrack', () => {
      usePlayerStore.getState().prevTrack();
    });
    safeSet('stop', () => {
      usePlayerStore.getState().ejectDisc();
    });
    safeSet('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        usePlayerStore.getState().requestSeek(details.seekTime);
      }
    });

    return () => {
      safeSet('play', null);
      safeSet('pause', null);
      safeSet('nexttrack', null);
      safeSet('previoustrack', null);
      safeSet('stop', null);
      safeSet('seekto', null);
    };
  }, []);

  // Update GNOME top-bar / MPRIS metadata & playbackState whenever active track or play state changes
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const track = seatedTrackId ? tracks.find((t) => t.id === seatedTrackId) ?? null : null;

    if (!track) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      return;
    }

    const artwork: MediaImage[] = track.coverUrl
      ? [{ src: track.coverUrl, sizes: '600x600', type: 'image/jpeg' }]
      : [];

    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.album || 'DiscBox 3D Library',
      artwork,
    });
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
  }, [seatedTrackId, isPlaying, tracks]);

  // Hook up Web Audio AnalyserNode for both Ring-of-Light glow and 48-bar 3D spectrum ring
  const ensureAnalyser = () => {
    const audio = audioRef.current;
    if (!audio || analyserRef.current) return;
    try {
      const AudioCtx = window.AudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;

      // 5-Band Real Graphic Equalizer Chain (60Hz lowshelf -> 230Hz, 910Hz, 3.6kHz peaking -> 12kHz highshelf)
      const currentBands = usePlayerStore.getState().eqBands;
      const filters: BiquadFilterNode[] = EQ_FREQUENCIES.map((freq, idx) => {
        const f = ctx.createBiquadFilter();
        f.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
        f.frequency.value = freq;
        if (f.type === 'peaking') f.Q.value = 1.1;
        f.gain.value = currentBands[idx] ?? 0;
        return f;
      });
      eqFiltersRef.current = filters;

      let node: AudioNode = source;
      for (const f of filters) {
        node.connect(f);
        node = f;
      }
      node.connect(analyser);
      analyser.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = analyser;

      const bins = new Uint8Array(analyser.frequencyBinCount); // 128 bins
      const sampleLoop = () => {
        if (analyserRef.current && usePlayerStore.getState().isPlaying) {
          analyserRef.current.getByteFrequencyData(bins);

          // Bass/mid energy for Ring of Light
          let sum = 0;
          const bassCount = Math.min(20, bins.length);
          for (let i = 0; i < bassCount; i += 1) sum += bins[i];
          usePlayerStore.getState().setAudioEnergy(sum / (bassCount * 255));

          // Mirror-symmetric 48-bar spectrum ring across usable musical bins (2..86)
          const half = SPECTRUM_BAR_COUNT / 2;
          for (let i = 0; i < half; i += 1) {
            const binIdx = Math.min(bins.length - 1, Math.floor(2 + (i / half) * 68));
            const val = Math.pow(bins[binIdx] / 255, 1.2);
            audioSpectrumBars[i] = val;
            audioSpectrumBars[SPECTRUM_BAR_COUNT - 1 - i] = val;
          }
        } else {
          usePlayerStore.getState().setAudioEnergy(0);
          resetAudioSpectrum();
        }
        rafRef.current = requestAnimationFrame(sampleLoop);
      };
      rafRef.current = requestAnimationFrame(sampleLoop);
    } catch {
      // Non-fatal if Web Audio unavailable
    }
  };

  // Live-update 5-band Web Audio EQ filter gains
  useEffect(() => {
    const ctx = ctxRef.current;
    eqFiltersRef.current.forEach((f, idx) => {
      const targetGain = eqBands[idx] ?? 0;
      if (ctx) {
        f.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.03);
      } else {
        f.gain.value = targetGain;
      }
    });
  }, [eqBands]);

  // Cozy Rain on Window + Warm Vinyl Crackle ambient soundscape mixer
  useEffect(() => {
    ambientMixer.setLevels(rainVolume, vinylCrackleVolume);
  }, [rainVolume, vinylCrackleVolume]);

  // Album-Art Adaptive Lighting: sample dominant color from seated track's album cover
  useEffect(() => {
    if (!adaptiveLighting || !seatedTrackId) {
      usePlayerStore.getState().setAdaptiveAccent(null);
      return;
    }
    const track = tracks.find((t) => t.id === seatedTrackId);
    if (!track?.coverUrl) {
      usePlayerStore.getState().setAdaptiveAccent(null);
      return;
    }
    let cancelled = false;
    void extractAlbumAccent(track.coverUrl).then((accent) => {
      if (!cancelled) {
        usePlayerStore.getState().setAdaptiveAccent(accent);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [adaptiveLighting, seatedTrackId, tracks]);

  // Sleep Timer with gentle 15-second volume fade-out before pausing
  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const timer = window.setInterval(() => {
      const st = usePlayerStore.getState();
      if (!st.sleepTimerEndsAt) return;
      const remainingMs = st.sleepTimerEndsAt - Date.now();
      const audio = audioRef.current;
      if (remainingMs <= 0) {
        st.setIsPlaying(false);
        st.setSleepTimer(null);
        ambientMixer.setLevels(0, 0);
        if (audio) audio.volume = st.muted ? 0 : st.volume;
        return;
      }
      if (remainingMs <= 15_000) {
        const fade = Math.max(0, remainingMs / 15_000);
        if (audio) audio.volume = (st.muted ? 0 : st.volume) * fade;
        demoAudioSynth.setVolume((st.muted ? 0 : st.volume) * fade);
        ambientMixer.setLevels(st.rainVolume * fade, st.vinylCrackleVolume * fade);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [sleepTimerEndsAt]);

  // Accumulate real listening seconds for DiscBox Wrapped every 5s while playing
  useEffect(() => {
    if (!isPlaying || !seatedTrackId) return;
    const timer = window.setInterval(() => {
      const st = usePlayerStore.getState();
      if (st.isPlaying && st.seatedTrackId) {
        st.addListeningSeconds(st.seatedTrackId, 5);
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isPlaying, seatedTrackId]);

  // Built-in Demo Disc Web Audio synth playback + spectrum loop
  useEffect(() => {
    if (!isDemoTrackId(seatedTrackId)) {
      demoAudioSynth.stop();
      return;
    }

    if (isPlaying && seatedTrackId) {
      demoAudioSynth.start(seatedTrackId, muted ? 0 : volume);
    } else {
      demoAudioSynth.pause();
    }

    let raf = 0;
    const tickDemo = () => {
      const st = usePlayerStore.getState();
      if (!isDemoTrackId(st.seatedTrackId)) return;
      const elapsed = demoAudioSynth.getElapsed();
      st.setPlaybackClock(elapsed, 90);
      const analyser = demoAudioSynth.getAnalyser();
      if (analyser && st.isPlaying) {
        const bins = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(bins);
        let sum = 0;
        const bassCount = Math.min(20, bins.length);
        for (let i = 0; i < bassCount; i += 1) sum += bins[i];
        st.setAudioEnergy(sum / (bassCount * 255));

        const half = SPECTRUM_BAR_COUNT / 2;
        for (let i = 0; i < half; i += 1) {
          const binIdx = Math.min(bins.length - 1, Math.floor(2 + (i / half) * 68));
          const val = Math.pow(bins[binIdx] / 255, 1.15);
          audioSpectrumBars[i] = val;
          audioSpectrumBars[SPECTRUM_BAR_COUNT - 1 - i] = val;
        }
      } else {
        st.setAudioEnergy(0);
        resetAudioSpectrum();
      }
      if (elapsed >= 89.5 && st.isPlaying) {
        st.nextTrack(true);
        return;
      }
      raf = requestAnimationFrame(tickDemo);
    };
    raf = requestAnimationFrame(tickDemo);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [seatedTrackId, isPlaying]);

  useEffect(() => {
    demoAudioSynth.setVolume(muted ? 0 : volume);
  }, [volume, muted]);

  // Preload incoming audio & warm AudioContext while the 3D case is opening so disc landing has 0ms lag!
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !incomingTrackId || seatedTrackId) return;
    if (incomingTrackId.startsWith('companion:') || isDemoTrackId(incomingTrackId)) return;
    if (currentTrackSrcIdRef.current !== incomingTrackId) {
      currentTrackSrcIdRef.current = incomingTrackId;
      audio.pause();
      audio.src = resolveAudioUrl(incomingTrackId);
      audio.load();
      ensureAnalyser();
    }
  }, [incomingTrackId, seatedTrackId]);

  // Load new source whenever seatedTrackId changes (right when disc lands on spindle)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!seatedTrackId || seatedTrackId.startsWith('companion:') || isDemoTrackId(seatedTrackId)) {
      if (!incomingTrackId || seatedTrackId?.startsWith('companion:') || isDemoTrackId(seatedTrackId)) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        currentTrackSrcIdRef.current = null;
      }
      usePlayerStore.getState().setAudioEnergy(0);
      resetAudioSpectrum();
      return;
    }

    if (currentTrackSrcIdRef.current !== seatedTrackId) {
      currentTrackSrcIdRef.current = seatedTrackId;
      audio.src = resolveAudioUrl(seatedTrackId);
      audio.currentTime = 0;
    }

    if (isPlaying) {
      ensureAnalyser();
      if (ctxRef.current?.state === 'suspended') {
        void ctxRef.current.resume();
      }
      void audio.play().catch(() => {
        usePlayerStore.getState().setIsPlaying(false);
      });
    }
  }, [seatedTrackId, replayNonce]);

  // Sync play/pause state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !seatedTrackId || seatedTrackId.startsWith('companion:') || isDemoTrackId(seatedTrackId)) return;

    if (isPlaying) {
      ensureAnalyser();
      if (ctxRef.current?.state === 'suspended') {
        void ctxRef.current.resume();
      }
      if (audio.paused) {
        void audio.play().catch(() => {
          usePlayerStore.getState().setIsPlaying(false);
        });
      }
    } else if (!audio.paused) {
      audio.pause();
    }
  }, [isPlaying, seatedTrackId]);

  // Sync volume & mute
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Apply explicit seek requests (for both real local audio AND built-in demo discs)
  useEffect(() => {
    if (seekRequest === null) return;
    const st = usePlayerStore.getState();
    if (Number.isFinite(seekRequest)) {
      if (isDemoTrackId(st.seatedTrackId)) {
        const clamped = Math.max(0, Math.min(90, seekRequest));
        demoAudioSynth.seek(clamped);
        st.setPlaybackClock(clamped, 90);
      } else {
        const audio = audioRef.current;
        if (audio) {
          const maxDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : st.duration;
          const clamped = maxDur > 0 ? Math.max(0, Math.min(maxDur, seekRequest)) : Math.max(0, seekRequest);
          audio.currentTime = clamped;
          st.setPlaybackClock(clamped, maxDur);
        }
      }
    }
    st.clearSeekRequest();
  }, [seekRequest]);

  return null;
}
