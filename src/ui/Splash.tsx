import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { saverOn } from '../prefs/device';

const KEY = 'shala-splash-seen';
const REPLAY_EVENT = 'shala-replay-intro';
const SHOW_MS = 950;
const FADE_MS = 250;

function seen(): boolean {
  try { return sessionStorage.getItem(KEY) === '1' || saverOn(); } catch { return false; }
}
function markSeen() {
  try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
}

/** Ask the app to play the opening animation again (used by the "Replay intro" button). */
export function replayIntro() {
  window.dispatchEvent(new Event(REPLAY_EVENT));
}

/** Opening animation each time the app is opened (not on a reload of the same tab): the logo builds itself (the knight hops onto its board), then the name is underlined. */
export function Splash() {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<'off' | 'on' | 'out'>(() => (seen() ? 'off' : 'on'));
  const close = useCallback(() => {
    markSeen();
    setPhase((p) => (p === 'on' ? 'out' : p));
  }, []);

  useEffect(() => {
    const again = () => setPhase('on');
    window.addEventListener(REPLAY_EVENT, again);
    return () => window.removeEventListener(REPLAY_EVENT, again);
  }, []);

  useEffect(() => {
    if (phase === 'on') {
      const timer = window.setTimeout(close, SHOW_MS);
      const onKey = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter') && close();
      window.addEventListener('keydown', onKey);
      return () => { window.clearTimeout(timer); window.removeEventListener('keydown', onKey); };
    }
    if (phase === 'out') {
      const timer = window.setTimeout(() => setPhase('off'), FADE_MS);
      return () => window.clearTimeout(timer);
    }
  }, [phase, close]);

  if (phase === 'off') return null;

  return (
    <div className={`splash${phase === 'out' ? ' out' : ''}`} role="dialog" aria-label={t('app.name')} onClick={close}>
      <svg className="splash-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <clipPath id="splash-clip"><rect width="64" height="64" rx="12" /></clipPath>
        <g clipPath="url(#splash-clip)">
          <rect width="64" height="64" fill="#F4EFE3" />
          <rect className="splash-sq" width="32" height="32" fill="#AEC0DE" />
          <rect className="splash-sq late" x="32" y="32" width="32" height="32" fill="#AEC0DE" />
        </g>
        <g className="splash-hop">
          <g transform="translate(32 32) rotate(-14) scale(0.78) translate(-30 -31)">
            <path d="M18 49C18 38 22 33 29 29C24 29 19 31 15 33C11 30 11 26 15 21C19 15 24 11 28 10L30 5L35 9C43 12 47 22 46 33C45 39 44 44 44 49zM14 49h34v8H14z" fill="#23242C" />
            <circle cx="34" cy="19" r="2" fill="#F4EFE3" />
          </g>
        </g>
      </svg>
      <p className="splash-name">{t('app.name')}</p>
      <svg className="splash-line" viewBox="0 0 120 12" aria-hidden="true" focusable="false">
        <path d="M4 8C22 3 36 10 58 6S98 4 116 7" pathLength="1" />
      </svg>
    </div>
  );
}
