import { useEffect } from 'react';
import {
  Award,
  Disc3,
  EyeOff,
  Moon,
  Radio,
  SlidersHorizontal,
  Sun,
  Tv,
  X,
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore.ts';
import {
  BACKDROP_OPTIONS,
  CASE_STYLE_OPTIONS,
  PLAYER_STYLE_OPTIONS,
  ROOM_SCENE_OPTIONS,
  THEME_PRESETS,
} from '../theme/themes.ts';

export function ThemePanel() {
  const open = usePlayerStore((s) => s.themePanelOpen);
  const caseStyle = usePlayerStore((s) => s.caseStyle);
  const playerStyle = usePlayerStore((s) => s.playerStyle);
  const roomScene = usePlayerStore((s) => s.roomScene);
  const colorMode = usePlayerStore((s) => s.colorMode);
  const backdropTheme = usePlayerStore((s) => s.backdropTheme);
  const autoHideControls = usePlayerStore((s) => s.autoHideControls);
  const lyricsScale = usePlayerStore((s) => s.lyricsScale);
  const companionMode = usePlayerStore((s) => s.companionMode);
  const tvMode = usePlayerStore((s) => s.tvMode);

  const setThemePanelOpen = usePlayerStore((s) => s.setThemePanelOpen);
  const setCaseStyle = usePlayerStore((s) => s.setCaseStyle);
  const setPlayerStyle = usePlayerStore((s) => s.setPlayerStyle);
  const setRoomScene = usePlayerStore((s) => s.setRoomScene);
  const setColorMode = usePlayerStore((s) => s.setColorMode);
  const setBackdropTheme = usePlayerStore((s) => s.setBackdropTheme);
  const applyThemePreset = usePlayerStore((s) => s.applyThemePreset);
  const toggleAutoHideControls = usePlayerStore((s) => s.toggleAutoHideControls);
  const setLyricsScale = usePlayerStore((s) => s.setLyricsScale);
  const setWrappedOpen = usePlayerStore((s) => s.setWrappedOpen);
  const setTvModalOpen = usePlayerStore((s) => s.setTvModalOpen);
  const setCompanionMode = usePlayerStore((s) => s.setCompanionMode);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemePanelOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setThemePanelOpen]);

  if (!open) return null;

  return (
    <div
      className="nxe-theme-popover"
      onClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="nxe-theme-header">
        <div className="nxe-theme-heading">
          <SlidersHorizontal size={16} />
          <span>Settings, Themes &amp; Studio</span>
        </div>
        <button
          type="button"
          className="nxe-icon-btn"
          onClick={() => setThemePanelOpen(false)}
          aria-label="Close theme panel"
        >
          <X size={14} />
        </button>
      </div>

      {/* Mode Switch: Light / Dark */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Appearance Mode</span>
        <div className="nxe-mode-toggle">
          <button
            type="button"
            className={`nxe-mode-btn ${colorMode === 'light' ? 'active' : ''}`}
            onClick={() => setColorMode('light')}
          >
            <Sun size={14} />
            <span>Light Mode</span>
          </button>
          <button
            type="button"
            className={`nxe-mode-btn ${colorMode === 'dark' ? 'active' : ''}`}
            onClick={() => setColorMode('dark')}
          >
            <Moon size={14} />
            <span>Dark Mode</span>
          </button>
        </div>
      </div>

      {/* Player Hardware Deck Style (Xbox 360 Deck vs Classic Movie Needle Turntable) */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Player Hardware</span>
        <div className="nxe-player-grid">
          {PLAYER_STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`nxe-style-card ${playerStyle === opt.id ? 'active' : ''}`}
              onClick={() => setPlayerStyle(opt.id)}
            >
              {opt.id === 'turntable' ? <Radio size={15} /> : <Disc3 size={15} />}
              <strong>{opt.label}</strong>
              <span>{opt.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Case & Disc Medium Style */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Case &amp; Disc Style</span>
        <div className="nxe-style-grid">
          {CASE_STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`nxe-style-card ${caseStyle === opt.id ? 'active' : ''}`}
              onClick={() => setCaseStyle(opt.id)}
            >
              <Disc3 size={15} />
              <strong>{opt.label}</strong>
              <span>{opt.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3D Room Environment */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">3D Room Environment (Desktop)</span>
        <div className="nxe-style-grid">
          {ROOM_SCENE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`nxe-style-card ${roomScene === opt.id ? 'active' : ''}`}
              onClick={() => setRoomScene(opt.id)}
            >
              <strong>{opt.label}</strong>
              <span>{opt.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3D Studio Background */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">3D Background Atmosphere</span>
        <div className="nxe-backdrop-grid">
          {BACKDROP_OPTIONS.map((bg) => (
            <button
              key={bg.id}
              type="button"
              className={`nxe-backdrop-btn ${backdropTheme === bg.id ? 'active' : ''}`}
              onClick={() => setBackdropTheme(bg.id)}
            >
              <span
                className="nxe-swatch"
                style={{
                  background: colorMode === 'dark' ? bg.swatchDark : bg.swatchLight,
                }}
              />
              <span>{bg.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Studio Extras & Connections (Wrapped, Spotify Sync, TV Box) */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Extras &amp; Connections</span>
        <div className="nxe-extras-stack">
          <button
            type="button"
            className="nxe-autohide-row nxe-wrapped-row"
            onClick={() => {
              setThemePanelOpen(false);
              setWrappedOpen(true);
            }}
          >
            <span className="nxe-autohide-left">
              <Award size={15} />
              <span>
                <strong>DiscBox Wrapped</strong>
                <small>Interactive 6-slide listening recap &amp; 9:16 story poster</small>
              </span>
            </span>
            <span className="nxe-switch-pill on">OPEN</span>
          </button>

          {typeof window !== 'undefined' && window.electronAPI && (
            <button
              type="button"
              className={`nxe-autohide-row ${companionMode ? 'active' : ''}`}
              onClick={() => {
                const next = !companionMode;
                void window.electronAPI?.toggleCompanionMode(next).then((active) => {
                  setCompanionMode(active);
                });
              }}
            >
              <span className="nxe-autohide-left">
                <Radio size={15} />
                <span>
                  <strong>Spotify / System Companion Sync</strong>
                  <small>Spin 3D discs live for Spotify, YouTube Music or VLC</small>
                </span>
              </span>
              <span className={`nxe-switch-pill ${companionMode ? 'on' : ''}`}>
                {companionMode ? 'ON' : 'OFF'}
              </span>
            </button>
          )}

          <button
            type="button"
            className={`nxe-autohide-row ${tvMode ? 'active' : ''}`}
            onClick={() => {
              setThemePanelOpen(false);
              setTvModalOpen(true);
            }}
          >
            <span className="nxe-autohide-left">
              <Tv size={15} />
              <span>
                <strong>TV Box &amp; Phone Wi-Fi Server</strong>
                <small>Stream your library to Android TV Box or phone over Wi-Fi</small>
              </span>
            </span>
            <span className={`nxe-switch-pill ${tvMode ? 'on' : ''}`}>
              {tvMode ? 'TV' : 'OPEN'}
            </span>
          </button>
        </div>
      </div>

      {/* 3D Lyrics Card Size Preference */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">3D Lyrics Wall Card Size ({Math.round(lyricsScale * 100)}%)</span>
        <div className="nxe-lyrics-size-row">
          {[
            { label: 'S', val: 0.8 },
            { label: 'M', val: 1.0 },
            { label: 'L', val: 1.2 },
            { label: 'XL', val: 1.4 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={`nxe-preset-chip ${Math.abs(lyricsScale - preset.val) < 0.06 ? 'active' : ''}`}
              onClick={() => setLyricsScale(preset.val)}
            >
              {preset.label}
            </button>
          ))}
          <input
            type="range"
            className="nxe-slider"
            min={0.75}
            max={1.45}
            step={0.05}
            value={lyricsScale}
            style={{
              flex: 1,
              ['--slider-pct' as string]: `${((lyricsScale - 0.75) / 0.7) * 100}%`,
            }}
            onChange={(e) => setLyricsScale(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Control Bar Auto-Hide Option */}
      <div className="nxe-theme-section">
        <button
          type="button"
          className={`nxe-autohide-row ${autoHideControls ? 'active' : ''}`}
          onClick={toggleAutoHideControls}
        >
          <span className="nxe-autohide-left">
            <EyeOff size={15} />
            <span>
              <strong>Auto-Hide Control Bar</strong>
              <small>Hides bottom dock after 4s of inactivity (or press H anytime)</small>
            </span>
          </span>
          <span className={`nxe-switch-pill ${autoHideControls ? 'on' : ''}`}>
            {autoHideControls ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* One-Click Theme Presets */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Quick Presets</span>
        <div className="nxe-preset-row">
          {THEME_PRESETS.map((preset) => {
            const isCurrent =
              preset.caseStyle === caseStyle &&
              preset.playerStyle === playerStyle &&
              preset.colorMode === colorMode &&
              preset.backdropTheme === backdropTheme &&
              (!preset.roomScene || preset.roomScene === roomScene);
            return (
              <button
                key={preset.id}
                type="button"
                className={`nxe-preset-chip ${isCurrent ? 'active' : ''}`}
                onClick={() => applyThemePreset(preset)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
