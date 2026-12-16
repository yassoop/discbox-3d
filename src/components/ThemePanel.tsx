import { useEffect } from 'react';
import { Disc3, EyeOff, Moon, Palette, Radio, Sun, X } from 'lucide-react';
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

  const setThemePanelOpen = usePlayerStore((s) => s.setThemePanelOpen);
  const setCaseStyle = usePlayerStore((s) => s.setCaseStyle);
  const setPlayerStyle = usePlayerStore((s) => s.setPlayerStyle);
  const setRoomScene = usePlayerStore((s) => s.setRoomScene);
  const setColorMode = usePlayerStore((s) => s.setColorMode);
  const setBackdropTheme = usePlayerStore((s) => s.setBackdropTheme);
  const applyThemePreset = usePlayerStore((s) => s.applyThemePreset);
  const toggleAutoHideControls = usePlayerStore((s) => s.toggleAutoHideControls);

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
    <div className="nxe-theme-popover" onClick={(e) => e.stopPropagation()}>
      <div className="nxe-theme-header">
        <div className="nxe-theme-heading">
          <Palette size={16} />
          <span>Themes, Players &amp; Display</span>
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
              preset.backdropTheme === backdropTheme;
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
