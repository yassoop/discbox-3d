import { describe, expect, it } from 'vitest';
import type { Track } from '../shared/types.ts';
import {
  computeWrappedReport,
  createEmptyListeningStats,
  recordListeningDelta,
  recordTrackSpin,
} from '../src/wrapped/wrappedStats.ts';

const tracks: Track[] = [
  {
    id: 'a',
    filePath: '/a.mp3',
    fileName: 'Feel Good Inc - Gorillaz.mp3',
    folderName: 'Sunnify',
    rootFolder: '/',
    title: 'Feel Good Inc',
    artist: 'Gorillaz',
    album: 'Demon Days',
    duration: 222,
    mtimeMs: 1,
    coverUrl: null,
    coverStatus: 'ready',
  },
  {
    id: 'b',
    filePath: '/b.mp3',
    fileName: 'Dark Red - Steve Lacy.mp3',
    folderName: 'Sunnify',
    rootFolder: '/',
    title: 'Dark Red',
    artist: 'Steve Lacy',
    album: 'Demo',
    duration: 173,
    mtimeMs: 2,
    coverUrl: null,
    coverStatus: 'ready',
  },
];

describe('X360 Disc Wrapped stats', () => {
  it('tracks spins, listening minutes, peak hour, and ranks top track & artist', () => {
    let stats = createEmptyListeningStats();
    const lateNight = new Date('2026-12-16T23:15:00');
    stats = recordTrackSpin(stats, tracks[0], { now: lateNight });
    stats = recordTrackSpin(stats, tracks[0], { now: lateNight });
    stats = recordTrackSpin(stats, tracks[1], { now: lateNight });
    stats = recordListeningDelta(stats, tracks[0].id, 10);

    const report = computeWrappedReport(stats, tracks, ['b'], 2026);
    expect(report.hasRealListening).toBe(true);
    expect(report.totalSpins).toBe(3);
    expect(report.topTracks[0].track.id).toBe('a');
    expect(report.topTracks[0].spins).toBe(2);
    expect(report.topArtist?.name).toBe('Gorillaz');
    expect(report.peakHour).toBe(23);
    expect(report.persona.title).toBe('Midnight Vinyl Owl');
  });

  it('builds a clean Day-1 crate recap even before any spins are logged', () => {
    const report = computeWrappedReport(createEmptyListeningStats(), tracks, ['b'], 2026);
    expect(report.hasRealListening).toBe(false);
    expect(report.totalDiscsInCrate).toBe(2);
    expect(report.topTracks[0].track.id).toBe('b'); // starred favorite prioritized
  });
});
