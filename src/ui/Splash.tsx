import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildTiles } from './splashTiles';

import { saverOn } from '../prefs/device';

const KEY = 'shala-splash-seen';
const REPLAY_EVENT = 'shala-replay-intro';
const SHOW_MS = 1150;
const FADE_MS = 500;

function seen(): boolean {
  try { return localStorage.getItem(KEY) === '1' || saverOn(); } catch { return false; }
}
function markSeen() {
  try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ }
}

/** Ask the app to play the opening animation again (used by the "Replay intro" button). */
export function replayIntro() {
  window.dispatchEvent(new Event(REPLAY_EVENT));
}

/** Opening animation on the very first visit: a poster of coloured piece tiles with the name in an ornate cartouche. */
export function Splash() {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<'off' | 'on' | 'out'>(() => (seen() ? 'off' : 'on'));
  // Keep the grid alive through the exit so the outro can animate it.
  const active = phase !== 'off';
  const grid = useMemo(() => (active ? buildTiles(window.innerWidth, window.innerHeight) : { cols: 6, rows: 0, tiles: [] }), [active]);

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
      <div className="splash-grid" style={{ gridTemplateColumns: `repeat(${grid.cols}, 1fr)` }} aria-hidden="true">
        {grid.tiles.map((tile, i) => (
          <svg key={i} className="splash-tile" viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" style={{ ['--d' as string]: `${tile.delay}ms` }} focusable="false">
            <rect width="64" height="64" fill={tile.bg} />
            {tile.orn && (
              <g fill="none" stroke={tile.orn} strokeWidth="0.8" opacity="0.7">
                <path d="M32 2L62 32L32 62L2 32Z" />
                <path d="M32 9L55 32L32 55L9 32Z" />
                <circle cx="32" cy="32" r="21" strokeDasharray="1 3" />
              </g>
            )}
            <path d={tile.shape} fill={tile.fg} />
          </svg>
        ))}
      </div>

      <div className="splash-badge">
        <svg viewBox="0 0 320 240" aria-hidden="true" focusable="false">
          <defs>
            <path id="cart" d="M160 6C176 26 196 34 222 34C250 34 270 40 284 56C292 72 298 92 314 120C298 148 292 168 284 184C270 200 250 206 222 206C196 206 176 214 160 234C144 214 124 206 98 206C70 206 50 200 36 184C28 168 22 148 6 120C22 92 28 72 36 56C50 40 70 34 98 34C124 34 144 26 160 6Z" />
          </defs>
          <use href="#cart" fill="#5B1E2B" stroke="#D9A441" strokeWidth="5" />
          <use href="#cart" fill="none" stroke="#D9A441" strokeWidth="1.5" transform="translate(160 120) scale(0.9) translate(-160 -120)" />
          <use href="#cart" fill="none" stroke="#E7B95A" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.5 7" transform="translate(160 120) scale(0.8) translate(-160 -120)" />
          <g fill="#E7B95A">
            <circle cx="160" cy="26" r="4" /><circle cx="160" cy="214" r="4" />
            <circle cx="40" cy="120" r="4" /><circle cx="280" cy="120" r="4" />
          </g>
        </svg>
        <div className="splash-title">
          <p className="splash-hi" lang="hi">शतरंज</p>
          <p className="splash-en">Shatranj</p>
        </div>
      </div>

      <button type="button" className="splash-skip" onClick={(e) => { e.stopPropagation(); close(); }}>{t('splash.skip')}</button>
    </div>
  );
}
