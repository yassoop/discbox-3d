import { beforeEach, describe, expect, it } from 'vitest';
import type { Track } from '../shared/types.ts';
import { EQ_FREQUENCIES, EQ_PRESETS } from '../src/audio/eqPresets.ts';
import { getFilteredTracks, resolveGraphicsTier, usePlayerStore } from '../src/store/playerStore.ts';
import { getScenePalette } from '../src/theme/themes.ts';

function makeTracks(): Track[] {
  return [
    {
      id: 't1',
      filePath: '/m/Track One.mp3',
      fileName: 'Track One.mp3',
      folderName: 'Jazz',
      rootFolder: '/m',
      title: 'Alpha Groove',
      artist: 'Miles',
      album: 'Blue',
      duration: 200,
      mtimeMs: 1,
      coverUrl: null,
      coverStatus: 'ready',
    },
    {
      id: 't2',
      filePath: '/m/Track Two.mp3',
      fileName: 'Track Two.mp3',
      folderName: 'Synth',
      rootFolder: '/m',
      title: 'Beta Drift',
      artist: 'Kavinsky',
      album: 'Night',
      duration: 215,
      mtimeMs: 2,
      coverUrl: null,
      coverStatus: 'ready',
    },
    {
      id: 't3',
      filePath: '/m/Track Three.mp3',
      fileName: 'Track Three.mp3',
      folderName: 'LoFi',
      rootFolder: '/m',
      title: 'Gamma Rain',
      artist: 'Nujabes',
      album: 'Modal',
      duration: 240,
      mtimeMs: 3,
      coverUrl: null,
      coverStatus: 'ready',
    },
  ];
}

describe('EQ, Up Next Queue, Custom Record Crates, Sleep Timer & Adaptive Lighting', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      tracks: makeTracks(),
      queueIds: ['t1', 't2', 't3'],
      upNextIds: [],
      crates: [],
      selectedCrateId: null,
      selectedFolder: null,
      favoritesOnly: false,
      searchQuery: '',
      seatedTrackId: 't1',
      incomingTrackId: null,
      outgoingTrackId: null,
      phase: 'IDLE_SHELF',
      phaseElapsed: 0,
      isPlaying: true,
      eqPreset: 'flat',
      eqBands: [0, 0, 0, 0, 0],
      sleepTimerEndsAt: null,
      rainVolume: 0,
      vinylCrackleVolume: 0,
      inspectTrackId: null,
    });
  });

  it('applies 5-band EQ presets and clamps manual band edits to -12..+12 dB', () => {
    expect(EQ_FREQUENCIES).toHaveLength(5);
    expect(Object.keys(EQ_PRESETS).length).toBeGreaterThanOrEqual(6);

    usePlayerStore.getState().setEqPreset('bass');
    expect(usePlayerStore.getState().eqPreset).toBe('bass');
    expect(usePlayerStore.getState().eqBands[0]).toBeGreaterThan(0);

    usePlayerStore.getState().setEqBand(0, 25);
    expect(usePlayerStore.getState().eqPreset).toBe('custom');
    expect(usePlayerStore.getState().eqBands[0]).toBe(12);

    usePlayerStore.getState().setEqBand(4, -30);
    expect(usePlayerStore.getState().eqBands[4]).toBe(-12);
  });

  it('prioritizes explicit Up Next queue tracks in nextTrack and supports reordering', () => {
    const store = usePlayerStore.getState();
    store.addToUpNext('t3');
    store.playNext('t2');
    expect(usePlayerStore.getState().upNextIds).toEqual(['t2', 't3']);

    store.moveUpNext(0, 1);
    expect(usePlayerStore.getState().upNextIds).toEqual(['t3', 't2']);

    store.nextTrack(false);
    expect(usePlayerStore.getState().incomingTrackId).toBe('t3');
    expect(usePlayerStore.getState().upNextIds).toEqual(['t2']);

    store.removeFromUpNext(0);
    expect(usePlayerStore.getState().upNextIds).toEqual([]);
  });

  it('creates custom 3D Record Crates, toggles tracks, and filters the shelf', () => {
    const crateId = usePlayerStore.getState().createCrate('Late Night', 't3');
    expect(crateId).toBeTruthy();

    usePlayerStore.getState().toggleTrackInCrate(crateId!, 't1');
    const crate = usePlayerStore.getState().crates.find((c) => c.id === crateId);
    expect(crate?.trackIds).toEqual(['t3', 't1']);

    const filtered = getFilteredTracks(makeTracks(), '', null, {
      crateTrackIds: crate?.trackIds ?? null,
    });
    expect(filtered.map((t) => t.id)).toEqual(['t1', 't3']);

    usePlayerStore.getState().setSelectedCrateId(crateId);
    expect(usePlayerStore.getState().selectedCrateId).toBe(crateId);

    usePlayerStore.getState().deleteCrate(crateId!);
    expect(usePlayerStore.getState().crates).toEqual([]);
    expect(usePlayerStore.getState().selectedCrateId).toBeNull();
  });

  it('sets and clears sleep timer and merges adaptive album accent into scene palette', () => {
    usePlayerStore.getState().setSleepTimer(30);
    const endsAt = usePlayerStore.getState().sleepTimerEndsAt;
    expect(endsAt).not.toBeNull();
    expect(endsAt! - Date.now()).toBeGreaterThan(29 * 60 * 1000);

    usePlayerStore.getState().setSleepTimer(null);
    expect(usePlayerStore.getState().sleepTimerEndsAt).toBeNull();

    const base = getScenePalette('nxe', 'dark');
    const adapted = getScenePalette('nxe', 'dark', {
      accent: '#ff4d94',
      accentBright: '#ff85b8',
      accentDark: '#a81c58',
    });

    expect(base.accent).not.toBe('#ff4d94');
    expect(adapted.accent).toBe('#ff4d94');
    expect(adapted.accentBright).toBe('#ff85b8');
    expect(adapted.accentDark).toBe('#a81c58');
    expect(adapted.horizonArc).toBe('#ff85b8');
  });

  it('resolves graphics quality tiers cleanly for Desktop, Android Phone, and Android TV', () => {
    expect(resolveGraphicsTier('auto', false, false)).toBe('ultra');
    expect(resolveGraphicsTier('auto', false, true)).toBe('hd');
    expect(resolveGraphicsTier('auto', true, false)).toBe('hd');
    expect(resolveGraphicsTier('performance', false, false)).toBe('performance');
    expect(resolveGraphicsTier('ultra', false, true)).toBe('ultra');
  });
});
