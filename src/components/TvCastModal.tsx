import { useEffect, useState } from 'react';
import { Check, Copy, Radio, Tv, Wifi, X } from 'lucide-react';
import type { TvServerStatus } from '../../shared/types.ts';
import {
  getSavedLanServerUrl,
  isElectronRuntime,
  setSavedLanServerUrl,
} from '../platform/backend.ts';
import { usePlayerStore } from '../store/playerStore.ts';

interface TvCastModalProps {
  onReconnectLan: () => void;
}

export function TvCastModal({ onReconnectLan }: TvCastModalProps) {
  const open = usePlayerStore((s) => s.tvModalOpen);
  const tvMode = usePlayerStore((s) => s.tvMode);
  const setTvModalOpen = usePlayerStore((s) => s.setTvModalOpen);
  const toggleTvMode = usePlayerStore((s) => s.toggleTvMode);

  const [status, setStatus] = useState<TvServerStatus>({
    running: false,
    port: 3600,
    urls: [],
  });
  const [busy, setBusy] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState(() => getSavedLanServerUrl());

  const isElectron = isElectronRuntime();

  useEffect(() => {
    if (!open || !window.electronAPI) return;
    void window.electronAPI.getTvServerStatus().then(setStatus);
  }, [open]);

  if (!open) return null;

  const handleToggleServer = async () => {
    if (!window.electronAPI || busy) return;
    setBusy(true);
    try {
      const next = await window.electronAPI.toggleTvServer(!status.running);
      setStatus(next);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      window.setTimeout(() => setCopiedUrl(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveManualUrl = () => {
    setSavedLanServerUrl(manualUrl);
    onReconnectLan();
    setTvModalOpen(false);
  };

  return (
    <div className="nxe-modal-backdrop" onClick={() => setTvModalOpen(false)}>
      <div className="nxe-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nxe-modal-header">
          <div>
            <h2>Android TV Box &amp; Remote Mode</h2>
            <p>Stream your 3D disc library to your Android Box over Wi-Fi with full D-Pad control</p>
          </div>
          <button
            type="button"
            className="nxe-icon-btn"
            onClick={() => setTvModalOpen(false)}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* TV Remote Optimization Toggle */}
        <button
          type="button"
          className={`nxe-autohide-row ${tvMode ? 'active' : ''}`}
          onClick={toggleTvMode}
        >
          <span className="nxe-autohide-left">
            <Tv size={16} />
            <span>
              <strong>TV Remote &amp; Low-GPU Performance Mode</strong>
              <small>Large glowing D-Pad focus rings + fast floor shader for Android TV Boxes</small>
            </span>
          </span>
          <span className={`nxe-switch-pill ${tvMode ? 'on' : ''}`}>
            {tvMode ? 'ON' : 'OFF'}
          </span>
        </button>

        {isElectron ? (
          <div className="tv-server-box">
            <div className="tv-server-row">
              <div className="tv-server-meta">
                <Wifi size={16} />
                <div>
                  <strong>Wi-Fi Android TV Server</strong>
                  <span>
                    {status.running
                      ? `Streaming your library & lyrics on port ${status.port}`
                      : 'Start to open this 3D player on your Android TV Box'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={`nxe-btn ${status.running ? '' : 'nxe-btn-green'}`}
                onClick={() => void handleToggleServer()}
                disabled={busy}
              >
                <Radio size={14} />
                <span>{status.running ? 'Stop Server' : 'Start TV Server'}</span>
              </button>
            </div>

            {status.running && status.urls.length > 0 && (
              <div className="tv-url-list">
                <div className="tv-url-hint">
                  Open this link on your Android TV Box browser (or enter it in the Android TV app):
                </div>
                {status.urls.map((url) => (
                  <div key={url} className="tv-url-item">
                    <code>{url}</code>
                    <button
                      type="button"
                      className="nxe-icon-btn"
                      onClick={() => void handleCopy(url)}
                      title="Copy URL"
                    >
                      {copiedUrl === url ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="tv-server-box">
            <div className="tv-url-hint">Enter your PC&apos;s X360 Disc Player LAN Server URL:</div>
            <div className="tv-manual-row">
              <input
                type="text"
                className="tv-url-input"
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
                placeholder="http://192.168.1.10:3600"
              />
              <button
                type="button"
                className="nxe-btn nxe-btn-green"
                onClick={handleSaveManualUrl}
              >
                Connect
              </button>
            </div>
          </div>
        )}

        {/* Remote Control Cheat Sheet */}
        <div className="tv-remote-guide">
          <div className="tv-guide-title">Android TV Remote Controls</div>
          <div className="tv-guide-grid">
            <span><strong>◀ / ▶</strong> Browse 3D cases or buttons</span>
            <span><strong>OK / Enter</strong> Open case &amp; play disc</span>
            <span><strong>▼ / ▲</strong> Switch between Shelf &amp; Controls</span>
            <span><strong>Back</strong> Exit Lyrics / Close panels</span>
            <span><strong>Media Keys</strong> Play, Pause, Next &amp; Prev</span>
            <span><strong>H / L</strong> Hide Dock / 3D Lyrics Board</span>
          </div>
        </div>
      </div>
    </div>
  );
}
