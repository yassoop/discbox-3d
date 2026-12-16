import { beforeEach, describe, expect, it } from 'vitest';
import type { Track } from '../shared/types.ts';
import { PHASE_DURATIONS } from '../src/scene/choreography.ts';
import { getFilteredTracks, usePlayerStore } from '../src/store/playerStore.ts';

function sampleTracks(): Track[] {
  return [
    {
      id: 't1',
      filePath: '/a/Song One - Artist A.mp3',
      fileName: 'Song One - Artist A.mp3',
      folderName: 'FolderA',
      rootFolder: '/a',
      title: 'Song One',
      artist: 'Artist A',
      album: 'Album A',
      duration: 180,
      mtimeMs: 1,
      coverUrl: null,
      coverStatus: 'ready',
    },
    {
      id: 't2',
      filePath: '/a/Song Two - Artist B.mp3',
      fileName: 'Song Two - Artist B.mp3',
      folderName: 'FolderA',
      rootFolder: '/a',
      title: 'Song Two',
      artist: 'Artist B',
      album: 'Album B',
      duration: 210,
      mtimeMs: 2,
      coverUrl: null,
      coverStatus: 'ready',
    },
  ];
}

function advanceThroughCurrentPhase() {
  const s = usePlayerStore.getState();
  const dur = PHASE_DURATIONS[s.phase];
  const steps = Math.ceil(dur / 0.05) + 1;
  for (let i = 0; i < steps; i += 1) {
    usePlayerStore.getState().tickAnimation(0.05);
  }
}

describe('playerStore choreography & queue', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      tracks: [],
      folders: [],
      queueIds: [],
      seatedTrackId: null,
      outgoingTrackId: null,
      incomingTrackId: null,
      isPlaying: false,
      phase: 'IDLE_SHELF',
      phaseElapsed: 0,
      searchQuery: '',
      selectedFolder: null,
      focusedIndex: 0,
      repeat: 'off',
      shuffle: false,
    });
  });

  it('walks through PRESENTING -> OPENING -> TRANSFERRING -> SEATING -> IDLE and starts playback when disc lands', () => {
    usePlayerStore.getState().setLibrarySnapshot({
      tracks: sampleTracks(),
      folders: ['/a'],
      coverProgress: { total: 0, completed: 0, inFlight: 0, running: false },
    });

    usePlayerStore.getState().selectAndLoadTrack('t1');
    expect(usePlayerStore.getState().phase).toBe('PRESENTING_CASE');
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    advanceThroughCurrentPhase();
    expect(usePlayerStore.getState().phase).toBe('OPENING_CASE');

    advanceThroughCurrentPhase();
    expect(usePlayerStore.getState().phase).toBe('TRANSFERRING_DISC');

    advanceThroughCurrentPhase();
    expect(usePlayerStore.getState().phase).toBe('SEATING_AND_CLOSING');
    expect(usePlayerStore.getState().seatedTrackId).toBe('t1');
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    advanceThroughCurrentPhase();
    expect(usePlayerStore.getState().phase).toBe('IDLE_SHELF');
    expect(usePlayerStore.getState().incomingTrackId).toBeNull();
  });

  it('swaps previous disc out cleanly before presenting the next case', () => {
    usePlayerStore.getState().setLibrarySnapshot({
      tracks: sampleTracks(),
      folders: ['/a'],
      coverProgress: { total: 0, completed: 0, inFlight: 0, running: false },
    });

    usePlayerStore.setState({ seatedTrackId: 't1', isPlaying: true, phase: 'IDLE_SHELF' });
    usePlayerStore.getState().selectAndLoadTrack('t2');

    expect(usePlayerStore.getState().phase).toBe('RETURNING_PREVIOUS');
    expect(usePlayerStore.getState().outgoingTrackId).toBe('t1');
    expect(usePlayerStore.getState().incomingTrackId).toBe('t2');
    expect(usePlayerStore.getState().seatedTrackId).toBeNull();

    advanceThroughCurrentPhase();
    expect(usePlayerStore.getState().phase).toBe('PRESENTING_CASE');
    expect(usePlayerStore.getState().outgoingTrackId).toBeNull();
  });

  it('filters favorites and sorts by artist and recently played', () => {
    const list = sampleTracks();
    const byArtist = getFilteredTracks(list, '', null, { sortBy: 'artist' });
    expect(byArtist.map((t) => t.id)).toEqual(['t1', 't2']);

    const byRecent = getFilteredTracks(list, '', null, {
      sortBy: 'recent',
      playHistory: { t2: 999999, t1: 100 },
    });
    expect(byRecent.map((t) => t.id)).toEqual(['t2', 't1']);

    const favOnly = getFilteredTracks(list, '', null, {
      favoritesOnly: true,
      favoriteIds: ['t2'],
    });
    expect(favOnly.map((t) => t.id)).toEqual(['t2']);
  });
});
