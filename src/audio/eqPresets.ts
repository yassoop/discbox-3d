export type EqPresetId = 'flat' | 'bass' | 'vinyl' | 'lofi' | 'vocal' | 'club' | 'custom';

export type EqBands = [number, number, number, number, number];

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 12000] as const;
export const EQ_LABELS = ['60Hz', '230Hz', '910Hz', '3.6k', '12k'] as const;

export const EQ_PRESETS: Record<Exclude<EqPresetId, 'custom'>, { label: string; bands: EqBands }> = {
  flat: { label: 'Flat', bands: [0, 0, 0, 0, 0] },
  bass: { label: 'Bass Boost', bands: [7, 4, 0, 1, 2] },
  vinyl: { label: 'Warm Vinyl', bands: [4, 3, 1, -2, -3] },
  lofi: { label: 'Late-Night Lo-Fi', bands: [3, 2, -1, -4, -7] },
  vocal: { label: 'Vocal Clarity', bands: [-2, 1, 4, 5, 2] },
  club: { label: 'Club Punch', bands: [6, 3, -1, 3, 5] },
};

export interface RecordCrate {
  id: string;
  name: string;
  trackIds: string[];
}
