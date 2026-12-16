import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { nxeSfx } from '../audio/nxeSfx.ts';
import { usePlayerStore } from '../store/playerStore.ts';

/**
 * Iconic Classic Xbox 360 "Achievement Unlocked"-style floating pill toast
 * that slides in whenever a new disc seats onto the spindle & begins spinning.
 */
export function AchievementToast() {
  const seatedTrackId = usePlayerStore((s) => s.seatedTrackId);
  const tracks = usePlayerStore((s) => s.tracks);
  const companionActive = usePlayerStore((s) => s.companionMode);

  const [toast, setToast] = useState<{
    id: string;
    title: string;
    artist: string;
    subtitle: string;
  } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!seatedTrackId) return;
    const track = tracks.find((t) => t.id === seatedTrackId);
    if (!track) return;

    const isCompanionTrack = track.id.startsWith('companion:');
    setToast({
      id: `${track.id}-${Date.now()}`,
      title: track.title,
      artist: track.artist,
      subtitle:
        isCompanionTrack || companionActive
          ? 'COMPANION SYNCED · +10 PTS'
          : 'NOW SPINNING · +10 PTS',
    });
    setVisible(true);
    nxeSfx.playAchievementBloop();

    const hideTimer = window.setTimeout(() => setVisible(false), 3200);
    return () => window.clearTimeout(hideTimer);
  }, [seatedTrackId]);

  if (!toast) return null;

  return (
    <div className={`x360-ach-toast ${visible ? 'show' : ''}`} aria-live="polite">
      <div className="x360-ach-orb">
        <Trophy size={16} />
      </div>
      <div className="x360-ach-body">
        <span className="x360-ach-kicker">{toast.subtitle}</span>
        <span className="x360-ach-title">
          {toast.title} <em>— {toast.artist}</em>
        </span>
      </div>
    </div>
  );
}
