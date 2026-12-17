import { useEffect, useState } from 'react';
import {
  Award,
  CloudRain,
  Disc3,
  EyeOff,
  Moon,
  Package,
  Palette,
  Plus,
  Radio,
  SlidersHorizontal,
  Sun,
  Timer,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { EQ_LABELS, EQ_PRESETS, type EqPresetId } from '../audio/eqPresets.ts';
import { resolveGraphicsTier, usePlayerStore, type GraphicsQuality } from '../store/playerStore.ts';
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
  const mobileMode = usePlayerStore((s) => s.mobileMode);
  const graphicsQuality = usePlayerStore((s) => s.graphicsQuality);
  const resolvedTier = resolveGraphicsTier(graphicsQuality, tvMode, mobileMode);
  const adaptiveLighting = usePlayerStore((s) => s.adaptiveLighting);
  const rainVolume = usePlayerStore((s) => s.rainVolume);
  const vinylCrackleVolume = usePlayerStore((s) => s.vinylCrackleVolume);
  const eqPreset = usePlayerStore((s) => s.eqPreset);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const crates = usePlayerStore((s) => s.crates);
  const selectedCrateId = usePlayerStore((s) => s.selectedCrateId);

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
  const setGraphicsQuality = usePlayerStore((s) => s.setGraphicsQuality);
  const toggleAdaptiveLighting = usePlayerStore((s) => s.toggleAdaptiveLighting);
  const setRainVolume = usePlayerStore((s) => s.setRainVolume);
  const setVinylCrackleVolume = usePlayerStore((s) => s.setVinylCrackleVolume);
  const setEqPreset = usePlayerStore((s) => s.setEqPreset);
  const setEqBand = usePlayerStore((s) => s.setEqBand);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const createCrate = usePlayerStore((s) => s.createCrate);
  const deleteCrate = usePlayerStore((s) => s.deleteCrate);
  const setSelectedCrateId = usePlayerStore((s) => s.setSelectedCrateId);

  const [newCrateName, setNewCrateName] = useState('');
  const [sleepMinLeft, setSleepMinLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!sleepTimerEndsAt) {
      setSleepMinLeft(null);
      return;
    }
    const tick = () => {
      const rem = sleepTimerEndsAt - Date.now();
      setSleepMinLeft(rem > 0 ? Math.max(1, Math.ceil(rem / 60000)) : null);
    };
    tick();
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
  }, [sleepTimerEndsAt]);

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

      {/* Mode Switch: Light / Dark + Album-Art Adaptive Lighting */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Appearance &amp; Lighting</span>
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
        <button
          type="button"
          className={`nxe-autohide-row ${adaptiveLighting ? 'active' : ''}`}
          style={{ marginTop: 6 }}
          onClick={toggleAdaptiveLighting}
        >
          <span className="nxe-autohide-left">
            <Palette size={15} />
            <span>
              <strong>Album-Art Adaptive Lighting</strong>
              <small>Tint 3D studio lights, spectrum &amp; HUD to match playing cover</small>
            </span>
          </span>
          <span className={`nxe-switch-pill ${adaptiveLighting ? 'on' : ''}`}>
            {adaptiveLighting ? 'ON' : 'OFF'}
          </span>
        </button>

        {/* 3D Graphics Quality Selector (Auto / Performance / HD 3D / Ultra 3D) */}
        <div style={{ marginTop: 10 }}>
          <span className="nxe-theme-label">
            3D Graphics Quality (Active: {resolvedTier.toUpperCase()})
          </span>
          <div className="eq-presets-row" style={{ marginTop: 6 }}>
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'performance', label: 'Performance' },
                { id: 'hd', label: 'HD 3D' },
                { id: 'ultra', label: 'Ultra 3D' },
              ] as Array<{ id: GraphicsQuality; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`nxe-preset-chip ${graphicsQuality === opt.id ? 'active' : ''}`}
                onClick={() => setGraphicsQuality(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cozy Ambient Soundscapes (Pure Web Audio Rain + Vinyl Crackle) */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Cozy Ambient Soundscapes</span>
        <div className="ambient-stack">
          <div className="ambient-row">
            <span className="ambient-label">
              <CloudRain size={13} />
              <span>Rain on Window</span>
            </span>
            <input
              type="range"
              className="nxe-slider"
              min={0}
              max={1}
              step={0.02}
              value={rainVolume}
              style={{ flex: 1, ['--slider-pct' as string]: `${rainVolume * 100}%` }}
              onChange={(e) => setRainVolume(Number(e.target.value))}
            />
            <span className="ambient-pct">{Math.round(rainVolume * 100)}%</span>
          </div>
          <div className="ambient-row">
            <span className="ambient-label">
              <Disc3 size={13} />
              <span>Vinyl Crackle</span>
            </span>
            <input
              type="range"
              className="nxe-slider"
              min={0}
              max={1}
              step={0.02}
              value={vinylCrackleVolume}
              style={{ flex: 1, ['--slider-pct' as string]: `${vinylCrackleVolume * 100}%` }}
              onChange={(e) => setVinylCrackleVolume(Number(e.target.value))}
            />
            <span className="ambient-pct">{Math.round(vinylCrackleVolume * 100)}%</span>
          </div>
        </div>
      </div>

      {/* 5-Band Real Web Audio Equalizer */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">
          5-Band Audio Equalizer {eqPreset === 'custom' ? '(Custom)' : ''}
        </span>
        <div className="eq-presets-row">
          {(
            Object.entries(EQ_PRESETS) as Array<
              [Exclude<EqPresetId, 'custom'>, { label: string }]
            >
          ).map(([id, preset]) => (
            <button
              key={id}
              type="button"
              className={`nxe-preset-chip ${eqPreset === id ? 'active' : ''}`}
              onClick={() => setEqPreset(id)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="eq-bands-grid">
          {EQ_LABELS.map((label, idx) => {
            const db = eqBands[idx] ?? 0;
            return (
              <div key={label} className="eq-band-row">
                <span className="eq-band-freq">{label}</span>
                <input
                  type="range"
                  className="nxe-slider"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={db}
                  style={{
                    flex: 1,
                    ['--slider-pct' as string]: `${((db + 12) / 24) * 100}%`,
                  }}
                  onChange={(e) => setEqBand(idx, Number(e.target.value))}
                />
                <span className="eq-band-db">
                  {db > 0 ? `+${db}` : db} dB
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sleep Timer */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">
          <Timer size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
          Sleep Timer {sleepMinLeft !== null ? `(${sleepMinLeft}m left · gentle fade-out)` : ''}
        </span>
        <div className="sleep-timer-row">
          {[
            { label: 'OFF', min: null },
            { label: '15m', min: 15 },
            { label: '30m', min: 30 },
            { label: '60m', min: 60 },
          ].map((opt) => {
            const isActive =
              opt.min === null
                ? sleepTimerEndsAt === null
                : sleepMinLeft !== null &&
                  ((opt.min === 15 && sleepMinLeft <= 15) ||
                    (opt.min === 30 && sleepMinLeft > 15 && sleepMinLeft <= 30) ||
                    (opt.min === 60 && sleepMinLeft > 30));
            return (
              <button
                key={opt.label}
                type="button"
                className={`nxe-preset-chip ${isActive ? 'active' : ''}`}
                onClick={() => setSleepTimer(opt.min)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom 3D Record Crates (Playlists) */}
      <div className="nxe-theme-section">
        <span className="nxe-theme-label">Custom 3D Record Crates (Playlists)</span>
        <form
          className="crate-create-row"
          onSubmit={(e) => {
            e.preventDefault();
            const id = createCrate(newCrateName);
            if (id) setNewCrateName('');
          }}
        >
          <input
            type="text"
            className="crate-input"
            value={newCrateName}
            onChange={(e) => setNewCrateName(e.target.value)}
            placeholder="New crate name (e.g. Late Night)"
          />
          <button type="submit" className="nxe-btn nxe-btn-green">
            <Plus size={13} />
            <span>Create</span>
          </button>
        </form>
        {crates.length > 0 && (
          <div className="crate-list">
            {crates.map((crate) => (
              <div key={crate.id} className="crate-row">
                <button
                  type="button"
                  className={`crate-select-btn ${selectedCrateId === crate.id ? 'active' : ''}`}
                  onClick={() =>
                    setSelectedCrateId(selectedCrateId === crate.id ? null : crate.id)
                  }
                >
                  <Package size={13} />
                  <span>{crate.name}</span>
                  <small>{crate.trackIds.length} discs</small>
                </button>
                <button
                  type="button"
                  className="queue-mini-btn danger"
                  onClick={() => deleteCrate(crate.id)}
                  title={`Delete crate "${crate.name}"`}
                  aria-label={`Delete crate ${crate.name}`}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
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
        <span className="nxe-theme-label">3D Room Environment (HD &amp; Ultra)</span>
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
