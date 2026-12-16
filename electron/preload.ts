import { contextBridge, ipcRenderer } from 'electron';
import type {
  CompanionTrackEvent,
  CoverUpdateEvent,
  ElectronAPI,
  LibrarySnapshot,
} from '../shared/types.ts';

const api: ElectronAPI = {
  getLibrary: () => ipcRenderer.invoke('library:get'),
  rescanLibrary: () => ipcRenderer.invoke('library:rescan'),
  retryMissingCovers: (trackIds?: string[]) =>
    ipcRenderer.invoke('covers:retry-missing', trackIds),
  setCustomCover: (trackId: string) => ipcRenderer.invoke('covers:set-custom', trackId),
  getLyrics: (trackId: string, forceRefresh?: boolean) =>
    ipcRenderer.invoke('lyrics:get', trackId, forceRefresh),
  getTvServerStatus: () => ipcRenderer.invoke('tv:status'),
  toggleTvServer: (enable: boolean) => ipcRenderer.invoke('tv:toggle', enable),
  toggleCompanionMode: (enable: boolean) => ipcRenderer.invoke('companion:toggle', enable),
  companionControl: (action: 'PlayPause' | 'Next' | 'Previous') =>
    ipcRenderer.invoke('companion:control', action),
  setMiniWidgetMode: (enable: boolean) => ipcRenderer.invoke('window:mini-widget', enable),
  toggleFullscreen: (enable?: boolean) => ipcRenderer.invoke('window:fullscreen', enable),
  getFolders: () => ipcRenderer.invoke('folders:get'),
  addFolder: () => ipcRenderer.invoke('folders:add'),
  removeFolder: (folderPath: string) => ipcRenderer.invoke('folders:remove', folderPath),
  onLibraryUpdated: (cb: (snapshot: LibrarySnapshot) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, snapshot: LibrarySnapshot) => {
      cb(snapshot);
    };
    ipcRenderer.on('library:updated', handler);
    return () => ipcRenderer.removeListener('library:updated', handler);
  },
  onCoverUpdated: (cb: (event: CoverUpdateEvent) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: CoverUpdateEvent) => {
      cb(payload);
    };
    ipcRenderer.on('library:cover-updated', handler);
    return () => ipcRenderer.removeListener('library:cover-updated', handler);
  },
  onCompanionTrack: (cb: (event: CompanionTrackEvent) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: CompanionTrackEvent) => {
      cb(payload);
    };
    ipcRenderer.on('companion:track', handler);
    return () => ipcRenderer.removeListener('companion:track', handler);
  },
  onFullscreenChanged: (cb: (isFullscreen: boolean) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, isFullscreen: boolean) => {
      cb(isFullscreen);
    };
    ipcRenderer.on('window:fullscreen-changed', handler);
    return () => ipcRenderer.removeListener('window:fullscreen-changed', handler);
  },
};

contextBridge.exposeInMainWorld('electronAPI', api);
