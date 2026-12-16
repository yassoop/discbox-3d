import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, dialog, ipcMain, protocol, screen } from 'electron';
import type { CoverUpdateEvent, LibrarySnapshot, Track } from '../shared/types.ts';
import { CompanionWatcher } from './companionWatcher.ts';
import { CoverFetchQueue, saveCustomCoverFile } from './coverFetcher.ts';
import { saveLibraryCache, scanMusicFolders } from './libraryScanner.ts';
import { fetchAndCacheLyricsForTrack } from './lyricsFetcher.ts';
import { registerMediaProtocol } from './mediaProtocol.ts';
import { LanTvServer } from './tvServer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Enable Linux MPRIS2 D-Bus MediaSession integration for hardware media keys & GNOME bar
app.commandLine.appendSwitch('enable-features', 'HardwareMediaKeyHandling,MediaSessionService');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'local-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
    },
  },
]);

const DEFAULT_SUNNIFY_PATH = path.join(os.homedir(), 'Pictures', 'Music', 'Sunnify');

interface AppSettings {
  folders: string[];
}

let mainWindow: BrowserWindow | null = null;
let savedWindowBounds: Electron.Rectangle | null = null;
let configuredFolders: string[] = [];
let indexedTracks: Track[] = [];
const trackMap = new Map<string, Track>();
let coverQueue: CoverFetchQueue;
let tvServer: LanTvServer;
let companionWatcher: CompanionWatcher;
let coversDir = '';
let lyricsDir = '';
let cacheFilePath = '';
let settingsFilePath = '';

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await fs.readFile(settingsFilePath, 'utf8');
    const parsed = JSON.parse(raw) as AppSettings;
    if (Array.isArray(parsed.folders) && parsed.folders.length > 0) {
      return { folders: parsed.folders };
    }
  } catch {
    // First launch
  }

  const initialFolders: string[] = [];
  if (await pathExists(DEFAULT_SUNNIFY_PATH)) {
    initialFolders.push(DEFAULT_SUNNIFY_PATH);
  } else {
    const musicDir = app.getPath('music');
    if (await pathExists(musicDir)) {
      initialFolders.push(musicDir);
    }
  }
  const settings = { folders: initialFolders };
  await saveSettings(settings);
  return settings;
}

async function saveSettings(settings: AppSettings): Promise<void> {
  await fs.mkdir(path.dirname(settingsFilePath), { recursive: true });
  await fs.writeFile(settingsFilePath, JSON.stringify(settings, null, 2), 'utf8');
}

function getSnapshot(): LibrarySnapshot {
  return {
    tracks: indexedTracks,
    folders: configuredFolders,
    coverProgress: coverQueue.getProgress(),
  };
}

function broadcastLibrary(): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('library:updated', getSnapshot());
  }
}

function broadcastCoverUpdate(update: CoverUpdateEvent): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('library:cover-updated', update);
  }
}

function startQueueForTracks(targets: Track[], forceRefetch = false): void {
  coverQueue.start(
    targets,
    (update) => {
      broadcastCoverUpdate(update);
    },
    () => {
      void saveLibraryCache(cacheFilePath, indexedTracks);
    },
    { forceRefetch }
  );
}

async function performScan(): Promise<LibrarySnapshot> {
  coverQueue.cancel();
  indexedTracks = await scanMusicFolders({
    folders: configuredFolders,
    coversDir,
    cacheFilePath,
  });

  trackMap.clear();
  for (const t of indexedTracks) {
    trackMap.set(t.id, t);
  }

  // Automatically retry both pending and previously missing covers on startup/rescan
  const needCovers = indexedTracks.filter((t) => t.coverStatus !== 'ready');
  for (const t of needCovers) t.coverStatus = 'pending';
  startQueueForTracks(needCovers, false);

  const snapshot = getSnapshot();
  broadcastLibrary();
  return snapshot;
}

function createWindow(): void {
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const winWidth = Math.min(1320, Math.max(960, Math.floor(workArea.width * 0.96)));
  const winHeight = Math.min(820, Math.max(560, Math.floor(workArea.height * 0.94)));

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    minWidth: Math.min(960, workArea.width),
    minHeight: Math.min(540, workArea.height),
    center: true,
    title: 'DiscBox 3D',
    backgroundColor: '#dde6ee',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('window:fullscreen-changed', true);
  });
  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('window:fullscreen-changed', false);
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  const userData = app.getPath('userData');
  coversDir = path.join(userData, 'covers');
  lyricsDir = path.join(userData, 'lyrics');
  cacheFilePath = path.join(userData, 'library-cache.json');
  settingsFilePath = path.join(userData, 'settings.json');
  coverQueue = new CoverFetchQueue(coversDir, 3);
  companionWatcher = new CompanionWatcher((event) => {
    if (event && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('companion:track', event);
    }
  });
  tvServer = new LanTvServer({
    distDir: path.join(__dirname, '..', 'dist'),
    coversDir,
    getTracks: () => indexedTracks,
    getTrackById: (id) => trackMap.get(id),
    getFolders: () => configuredFolders,
    getLyrics: async (trackId, forceRefresh = false) => {
      const track = trackMap.get(trackId);
      if (!track) {
        return {
          trackId,
          synced: false,
          instrumental: false,
          lines: [],
          plainText: null,
          source: 'none',
        };
      }
      return fetchAndCacheLyricsForTrack(track, { lyricsDir, forceRefresh });
    },
    rescan: async () => {
      await performScan();
    },
  });

  registerMediaProtocol({
    getTrackById: (id) => trackMap.get(id),
    coversDir,
  });

  const settings = await loadSettings();
  configuredFolders = settings.folders;

  ipcMain.handle('library:get', async () => {
    if (indexedTracks.length === 0 && configuredFolders.length > 0) {
      return performScan();
    }
    return getSnapshot();
  });

  ipcMain.handle('library:rescan', async () => performScan());

  ipcMain.handle('covers:retry-missing', async (_event, trackIds?: string[]) => {
    coverQueue.cancel();
    const idSet = trackIds && trackIds.length > 0 ? new Set(trackIds) : null;
    const targets = indexedTracks.filter((t) =>
      idSet ? idSet.has(t.id) : t.coverStatus !== 'ready'
    );
    for (const t of targets) {
      t.coverStatus = 'pending';
    }
    startQueueForTracks(targets, Boolean(idSet));
    const snapshot = getSnapshot();
    broadcastLibrary();
    return snapshot;
  });

  ipcMain.handle('covers:set-custom', async (_event, trackId: string) => {
    const track = trackMap.get(trackId);
    if (!track) return null;

    const result = await dialog.showOpenDialog({
      title: `Choose Cover Art for ${track.title}`,
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const coverUrl = await saveCustomCoverFile(trackId, result.filePaths[0], coversDir);
    track.coverUrl = coverUrl;
    track.coverStatus = 'ready';
    await saveLibraryCache(cacheFilePath, indexedTracks);

    const update: CoverUpdateEvent = {
      trackId,
      coverUrl,
      coverStatus: 'ready',
      progress: coverQueue.getProgress(),
    };
    broadcastCoverUpdate(update);
    return update;
  });

  ipcMain.handle(
    'lyrics:get',
    async (_event, trackId: string, forceRefresh = false) => {
      const track = trackMap.get(trackId);
      if (!track) {
        return {
          trackId,
          synced: false,
          instrumental: false,
          lines: [],
          plainText: null,
          source: 'none',
        };
      }
      return fetchAndCacheLyricsForTrack(track, {
        lyricsDir,
        forceRefresh,
      });
    }
  );

  ipcMain.handle('tv:status', () => tvServer.getStatus());

  ipcMain.handle('tv:toggle', async (_event, enable: boolean) => {
    return enable ? tvServer.start(3600) : tvServer.stop();
  });

  ipcMain.handle('companion:toggle', (_event, enable: boolean) => {
    if (enable) return companionWatcher.start();
    companionWatcher.stop();
    return false;
  });

  ipcMain.handle(
    'companion:control',
    async (_event, action: 'PlayPause' | 'Next' | 'Previous') => {
      await companionWatcher.sendControl(action);
    }
  );

  ipcMain.handle('window:mini-widget', (_event, enable: boolean) => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    if (enable) {
      if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
      savedWindowBounds = mainWindow.getBounds();
      mainWindow.setMinimumSize(280, 280);
      mainWindow.setSize(340, 340, true);
      mainWindow.setAlwaysOnTop(true, 'floating');
      return true;
    }
    mainWindow.setAlwaysOnTop(false);
    const workArea = screen.getPrimaryDisplay().workAreaSize;
    mainWindow.setMinimumSize(Math.min(960, workArea.width), Math.min(540, workArea.height));
    if (savedWindowBounds) {
      mainWindow.setBounds(savedWindowBounds, true);
    } else {
      mainWindow.setSize(
        Math.min(1320, Math.floor(workArea.width * 0.96)),
        Math.min(820, Math.floor(workArea.height * 0.94)),
        true
      );
    }
    return false;
  });

  ipcMain.handle('window:fullscreen', (_event, enable?: boolean) => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    const next = typeof enable === 'boolean' ? enable : !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return mainWindow.isFullScreen();
  });

  ipcMain.handle('folders:get', async () => configuredFolders);

  ipcMain.handle('folders:add', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Select Music Folder',
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    const chosen = result.filePaths[0];
    if (!configuredFolders.includes(chosen)) {
      configuredFolders = [...configuredFolders, chosen];
      await saveSettings({ folders: configuredFolders });
    }
    return performScan();
  });

  ipcMain.handle('folders:remove', async (_event, folderPath: string) => {
    configuredFolders = configuredFolders.filter((f) => f !== folderPath);
    await saveSettings({ folders: configuredFolders });
    return performScan();
  });

  createWindow();
  void performScan();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  coverQueue?.cancel();
  companionWatcher?.stop();
  void tvServer?.stop();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
