import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  Download,
  Play,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore.ts';
import {
  computeWrappedReport,
  exportWrappedPosterPng,
  formatHourLabel,
} from '../wrapped/wrappedStats.ts';

const SLIDE_COUNT = 6;

function useCountUp(target: number, active: boolean, durationMs = 950): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, durationMs]);
  return val;
}

export function WrappedModal() {
  const open = usePlayerStore((s) => s.wrappedOpen);
  const tracks = usePlayerStore((s) => s.tracks);
  const favoriteIds = usePlayerStore((s) => s.favoriteIds);
  const listeningStats = usePlayerStore((s) => s.listeningStats);
  const setWrappedOpen = usePlayerStore((s) => s.setWrappedOpen);
  const selectAndLoadTrack = usePlayerStore((s) => s.selectAndLoadTrack);

  const [slide, setSlide] = useState(0);
  const [saving, setSaving] = useState(false);

  const report = useMemo(
    () => computeWrappedReport(listeningStats, tracks, favoriteIds),
    [listeningStats, tracks, favoriteIds]
  );

  useEffect(() => {
    if (!open) return;
    setSlide(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setWrappedOpen(false);
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlide((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setWrappedOpen]);

  const animatedMinutes = useCountUp(report.totalMinutes, open && slide === 2, 1100);
  const animatedDiscs = useCountUp(report.totalDiscsInCrate, open && slide === 0, 900);

  if (!open) return null;

  const heroTrack = report.topTracks[0] ?? null;

  const handleExportPng = async () => {
    setSaving(true);
    try {
      await exportWrappedPosterPng(report);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="wrapped-backdrop" onClick={() => setWrappedOpen(false)}>
      <div
        className={`wrapped-card slide-theme-${slide}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Story Progress Bars */}
        <div className="wrapped-progress-row">
          {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
            <button
              key={i}
              type="button"
              className={`wrapped-bar ${i <= slide ? 'filled' : ''}`}
              onClick={() => setSlide(i)}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>

        <button
          type="button"
          className="wrapped-close"
          onClick={() => setWrappedOpen(false)}
          aria-label="Close Wrapped"
        >
          <X size={18} />
        </button>

        {/* SLIDE 0: INTRO */}
        {slide === 0 && (
          <div className="wrapped-slide">
            <div className="wrapped-kicker">
              <Sparkles size={15} />
              <span>X360 DISC WRAPPED · {report.year}</span>
            </div>
            <div className="wrapped-spinning-emblem">
              {heroTrack?.track.coverUrl ? (
                <img src={heroTrack.track.coverUrl} alt="" />
              ) : (
                <Disc3 size={64} />
              )}
              <span className="wrapped-emblem-hole" />
            </div>
            <h1 className="wrapped-hero-title">Your {report.year}, Spun.</h1>
            <p className="wrapped-lead">
              You built a physical 3D shelf of <strong>{animatedDiscs} discs</strong> across{' '}
              <strong>{report.uniqueArtists} artists</strong>. Let&apos;s see what owned your
              turntable.
            </p>
          </div>
        )}

        {/* SLIDE 1: TOP 5 DISCS */}
        {slide === 1 && (
          <div className="wrapped-slide">
            <div className="wrapped-kicker">
              {report.hasRealListening ? 'YOUR HEAVY ROTATION' : 'YOUR CRATE HIGHLIGHTS'}
            </div>
            <h2 className="wrapped-title">Top 5 Discs on Your Shelf</h2>
            <div className="wrapped-top5">
              {report.topTracks.map((item, idx) => (
                <div
                  key={item.track.id}
                  className="wrapped-rank-row"
                  style={{ animationDelay: `${idx * 90}ms` }}
                >
                  <span className="wrapped-rank-num">{item.rank}</span>
                  <div className="wrapped-rank-cover">
                    {item.track.coverUrl ? (
                      <img src={item.track.coverUrl} alt="" />
                    ) : (
                      <Disc3 size={18} />
                    )}
                  </div>
                  <div className="wrapped-rank-text">
                    <strong>{item.track.title}</strong>
                    <span>{item.track.artist}</span>
                  </div>
                  <span className="wrapped-rank-stat">
                    {item.spins > 0 ? `${item.spins}×` : `${item.minutes}m`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDE 2: BIG NUMBER CLIMAX */}
        {slide === 2 && (
          <div className="wrapped-slide">
            <div className="wrapped-kicker">
              {report.hasRealListening ? 'TOTAL TIME SPINNING' : 'TOTAL MUSIC IN YOUR CRATE'}
            </div>
            <div className="wrapped-big-number">{animatedMinutes.toLocaleString()}</div>
            <div className="wrapped-big-unit">MINUTES OF SOUND</div>
            <p className="wrapped-lead">
              {report.hasRealListening
                ? `Across ${report.totalSpins} disc spins — your peak listening hour hits around ${formatHourLabel(report.peakHour)}.`
                : `That's over ${Math.max(1, Math.round(report.totalMinutes / 60))} hours of 3D cases ready to drop onto your turntable.`}
            </p>
          </div>
        )}

        {/* SLIDE 3: #1 OBSESSION + TOP ARTIST */}
        {slide === 3 && (
          <div className="wrapped-slide">
            <div className="wrapped-kicker">YOUR #1 OBSESSION</div>
            {heroTrack && (
              <>
                <div className="wrapped-hero-case">
                  {heroTrack.track.coverUrl ? (
                    <img src={heroTrack.track.coverUrl} alt="" />
                  ) : (
                    <Disc3 size={72} />
                  )}
                </div>
                <h2 className="wrapped-title">{heroTrack.track.title}</h2>
                <p className="wrapped-lead">
                  by <strong>{heroTrack.track.artist}</strong>
                  {report.topArtist && (
                    <>
                      <br />
                      Top Artist: <strong>{report.topArtist.name}</strong> (
                      {report.topArtist.spins > 0
                        ? `${report.topArtist.spins} spins`
                        : `${report.topArtist.trackCount} discs in shelf`}
                      )
                    </>
                  )}
                </p>
                <button
                  type="button"
                  className="nxe-btn nxe-btn-green"
                  onClick={() => {
                    selectAndLoadTrack(heroTrack.track.id);
                    setWrappedOpen(false);
                  }}
                >
                  <Play size={15} />
                  <span>Spin This Disc Now</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* SLIDE 4: XBOX ACHIEVEMENT LISTENING PERSONA */}
        {slide === 4 && (
          <div className="wrapped-slide">
            <div className="wrapped-achievement-badge">
              <Trophy size={34} />
            </div>
            <div className="wrapped-kicker">
              ACHIEVEMENT UNLOCKED · +{report.persona.gamerscore}G
            </div>
            <h1 className="wrapped-hero-title">{report.persona.title}</h1>
            <p className="wrapped-lead">{report.persona.tagline}</p>
            <div className="wrapped-persona-pill">{report.persona.peakWindow}</div>
          </div>
        )}

        {/* SLIDE 5: FINAL SHAREABLE 9:16 POSTER CARD */}
        {slide === 5 && (
          <div className="wrapped-slide">
            <div className="wrapped-kicker">BUILT TO SHARE · 9:16 STORY CARD</div>
            <div className="wrapped-poster-preview">
              <div className="wp-top">
                <div className="wp-cover">
                  {heroTrack?.track.coverUrl ? (
                    <img src={heroTrack.track.coverUrl} alt="" />
                  ) : (
                    <Disc3 size={34} />
                  )}
                </div>
                <div>
                  <div className="wp-year">X360 WRAPPED {report.year}</div>
                  <div className="wp-persona">{report.persona.title}</div>
                  <div className="wp-stats">
                    {report.totalMinutes} min &middot; {report.totalDiscsInCrate} discs &middot;{' '}
                    +{report.persona.gamerscore}G
                  </div>
                </div>
              </div>
              <ol className="wp-list">
                {report.topTracks.slice(0, 5).map((item) => (
                  <li key={item.track.id}>
                    <strong>{item.track.title}</strong> — {item.track.artist}
                  </li>
                ))}
              </ol>
              <div className="wp-footer">SPUN ON X360 DISC PLAYER</div>
            </div>

            <button
              type="button"
              className="nxe-btn nxe-btn-green wrapped-download-btn"
              onClick={() => void handleExportPng()}
              disabled={saving}
            >
              <Download size={16} />
              <span>{saving ? 'Rendering 1080×1920 Card...' : 'Save Shareable Poster (PNG)'}</span>
            </button>
          </div>
        )}

        {/* Slide Navigation Controls */}
        <div className="wrapped-nav">
          <button
            type="button"
            className="wrapped-nav-btn"
            onClick={() => setSlide((s) => Math.max(0, s - 1))}
            disabled={slide === 0}
          >
            <ChevronLeft size={18} />
            <span>Back</span>
          </button>
          <span className="wrapped-counter">
            {slide + 1} / {SLIDE_COUNT}
          </span>
          <button
            type="button"
            className="wrapped-nav-btn primary"
            onClick={() =>
              slide < SLIDE_COUNT - 1 ? setSlide((s) => s + 1) : setWrappedOpen(false)
            }
          >
            <span>{slide < SLIDE_COUNT - 1 ? 'Next' : 'Done'}</span>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
