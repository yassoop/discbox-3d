/**
 * Shared zero-allocation audio spectrum bus updated at 60 FPS by AudioEngine
 * and consumed directly inside Three.js useFrame loops without triggering React re-renders.
 */
export const SPECTRUM_BAR_COUNT = 48;
export const audioSpectrumBars = new Float32Array(SPECTRUM_BAR_COUNT);

export function resetAudioSpectrum(): void {
  audioSpectrumBars.fill(0);
}
