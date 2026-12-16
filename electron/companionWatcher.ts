import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { CompanionTrackEvent } from '../shared/types.ts';

const execFileAsync = promisify(execFile);

interface BusListEntry {
  name?: string;
  pid?: number;
}

/**
 * Watches external Linux MPRIS2 media players (Spotify, Chrome/Brave YouTube Music, VLC, etc.)
 * via systemd's built-in `busctl` with zero native dependencies.
 * Automatically ignores our own Electron app's Chromium MPRIS instance.
 */
export class CompanionWatcher {
  private timer: NodeJS.Timeout | null = null;
  private activeBusName: string | null = null;
  private lastKey = '';
  private running = false;

  constructor(private readonly onChange: (event: CompanionTrackEvent | null) => void) {}

  isRunning(): boolean {
    return this.running;
  }

  start(): boolean {
    if (this.running) return true;
    if (process.platform !== 'linux') return false;
    this.running = true;
    this.lastKey = '';
    void this.poll();
    this.timer = setInterval(() => {
      void this.poll();
    }, 1800);
    return true;
  }

  stop(): void {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.activeBusName = null;
    this.lastKey = '';
  }

  async sendControl(action: 'PlayPause' | 'Next' | 'Previous'): Promise<void> {
    if (!this.activeBusName || process.platform !== 'linux') return;
    try {
      await execFileAsync(
        'busctl',
        [
          '--user',
          'call',
          this.activeBusName,
          '/org/mpris/MediaPlayer2',
          'org.mpris.MediaPlayer2.Player',
          action,
        ],
        { timeout: 1500 }
      );
    } catch {
      // ignore unreachable player
    }
  }

  private async poll(): Promise<void> {
    if (!this.running) return;
    try {
      const { stdout } = await execFileAsync('busctl', ['--user', 'list', '--json=short'], {
        timeout: 1500,
      });
      const list = JSON.parse(stdout) as BusListEntry[];
      const candidates = list.filter((entry) => {
        const name = entry.name ?? '';
        if (!name.startsWith('org.mpris.MediaPlayer2.')) return false;
        if (entry.pid === process.pid) return false;
        if (name.includes(`instance${process.pid}`)) return false;
        return true;
      });

      // Prefer Spotify first, then any other playing player
      candidates.sort((a, b) => {
        const sa = (a.name ?? '').includes('spotify') ? 0 : 1;
        const sb = (b.name ?? '').includes('spotify') ? 0 : 1;
        return sa - sb;
      });

      for (const cand of candidates) {
        const busName = cand.name;
        if (!busName) continue;
        const info = await this.inspectPlayer(busName);
        if (info && info.title) {
          this.activeBusName = busName;
          const key = `${info.title}|${info.artist}|${info.isPlaying}|${info.coverUrl ?? ''}`;
          if (key !== this.lastKey) {
            this.lastKey = key;
            this.onChange(info);
          }
          return;
        }
      }
    } catch {
      // busctl unavailable or no active media player
    }
  }

  private async inspectPlayer(busName: string): Promise<CompanionTrackEvent | null> {
    try {
      const [statusOut, metaOut] = await Promise.all([
        execFileAsync(
          'busctl',
          [
            '--user',
            'get-property',
            busName,
            '/org/mpris/MediaPlayer2',
            'org.mpris.MediaPlayer2.Player',
            'PlaybackStatus',
            '--json=short',
          ],
          { timeout: 1200 }
        ),
        execFileAsync(
          'busctl',
          [
            '--user',
            'get-property',
            busName,
            '/org/mpris/MediaPlayer2',
            'org.mpris.MediaPlayer2.Player',
            'Metadata',
            '--json=short',
          ],
          { timeout: 1200 }
        ),
      ]);

      const statusJson = JSON.parse(statusOut.stdout) as { data?: string };
      const metaJson = JSON.parse(metaOut.stdout) as {
        data?: Record<string, { data?: unknown }>;
      };
      const meta = metaJson.data ?? {};

      const title = typeof meta['xesam:title']?.data === 'string' ? meta['xesam:title'].data.trim() : '';
      if (!title) return null;

      const artistRaw = meta['xesam:artist']?.data;
      const artist = Array.isArray(artistRaw)
        ? artistRaw.filter((x): x is string => typeof x === 'string').join(', ')
        : typeof artistRaw === 'string'
          ? artistRaw
          : 'Unknown Artist';

      const album =
        typeof meta['xesam:album']?.data === 'string' ? meta['xesam:album'].data : 'Companion';

      let artUrl =
        typeof meta['mpris:artUrl']?.data === 'string' ? meta['mpris:artUrl'].data : null;
      if (artUrl && !artUrl.startsWith('http://') && !artUrl.startsWith('https://')) {
        artUrl = null;
      }

      const lenMicro = typeof meta['mpris:length']?.data === 'number' ? meta['mpris:length'].data : 0;
      const duration = lenMicro > 0 ? lenMicro / 1_000_000 : 180;
      const playerName = busName.replace('org.mpris.MediaPlayer2.', '').split('.')[0] || 'System';

      return {
        title,
        artist: artist || 'Unknown Artist',
        album,
        coverUrl: artUrl,
        duration,
        isPlaying: statusJson.data === 'Playing',
        playerName,
      };
    } catch {
      return null;
    }
  }
}
