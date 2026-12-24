import { Icon } from '../app/Icon';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { StepChip } from '../ui/StepChip';
import { LevelDial } from './LevelDial';
import { ratingOfLevel, setSelfRating } from '../rating/self';

/** The six ranks of the wheel. `rating` is the starting rating each one stands for before the placement check. */
export const RANKS = [
  { key: 'knight', img: '/art/rank-knight.svg', range: '600–1000', rating: 800 },
  { key: 'bishop', img: '/art/rank-bishop.svg', range: '1000–1400', rating: 1200 },
  { key: 'rook', img: '/art/rank-rook.svg', range: '1400–1800', rating: 1600 },
  { key: 'queen', img: '/art/rank-queen.svg', range: '1800–2100', rating: 1950 },
  { key: 'king', img: '/art/rank-king.svg', range: '2100–2300', rating: 2200 },
  { key: 'master', img: '/art/rank-master.svg', range: '2300+', rating: 2450 },
] as const;

const STEP = 15;
const RADIUS = 340;
/** Pixels a finger travels for the wheel to turn by one rank: the gap between two ranks on the arc. */
const SPACING = (RADIUS * STEP * Math.PI) / 180;

/** Second first-minute screen (canvas W02): turn a wheel to say where you are with chess. */
export default function YourLevel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  /** Where the wheel sits while a finger is on it, in ranks (1.4 is between bishop and rook). */
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ x: number; idx: number } | null>(null);
  const dragged = useRef(false);
  const clamp = (i: number) => Math.max(0, Math.min(RANKS.length - 1, i));
  const pos = drag ?? idx;
  const on = Math.round(pos);
  const cur = RANKS[on];
  const go = (i: number) => setIdx(clamp(i));
  const posAt = (x: number, from: { x: number; idx: number }) => clamp(from.idx - (x - from.x) / SPACING);
  const release = (x: number) => {
    const from = start.current;
    start.current = null;
    if (from && dragged.current) go(Math.round(posAt(x, from)));
    setDrag(null);
  };

  /** Never played: Level 1 and the easiest puzzles, with no test, then the five short cards. */
  const beginner = async () => {
    await setSelfRating(ratingOfLevel(1), 'other');
    navigate('/what-is-chess');
  };
  const next = async () => {
    await setSelfRating(cur.rating, 'other');
    navigate('/start/check');
  };

  return (
    <div className="cv" style={{ padding: 0, gap: 0 }}>
      <header className="cv-top">
        <Link to="/welcome" className="icon-btn back" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>
        <StepChip n={2} />
      </header>
      <div className="cv lv-page">
        <div className="yp-say">
          <img className="sheru-av" src="/art/sheru-avatar.webp" alt="" width="84" height="84" />
          <h1 className="yp-bub lv-ask">{t('ob2.title')}</h1>
        </div>
        <div className="lv-mid">
          <div
            className={`lv-wheel${drag === null ? '' : ' dragging'}`}
            role="listbox"
            tabIndex={0}
            aria-label={t('ob2.choose')}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              e.preventDefault();
              go(idx + (e.key === 'ArrowRight' ? 1 : -1));
            }}
            onPointerDown={(e) => { start.current = { x: e.clientX, idx }; dragged.current = false; }}
            onPointerMove={(e) => {
              const from = start.current;
              if (!from || (!dragged.current && Math.abs(e.clientX - from.x) < 6)) return;
              if (!dragged.current) e.currentTarget.setPointerCapture?.(e.pointerId);
              dragged.current = true;
              setDrag(posAt(e.clientX, from));
            }}
            onPointerUp={(e) => release(e.clientX)}
            onPointerCancel={() => { start.current = null; setDrag(null); }}
          >
            <LevelDial turn={-pos * STEP} />
            <span className="lv-arc" aria-hidden="true" />
            {RANKS.map((r, k) => {
              const d = k - pos;
              const a = d * STEP;
              const far = Math.abs(d) > 3.5;
              return (
                <button
                  key={r.key}
                  type="button"
                  className={`lv-item${k === on ? ' on' : ''}`}
                  role="option"
                  aria-selected={k === on}
                  aria-label={`${t(`stage.${r.key}`)}, ${r.range}`}
                  style={{ transform: `rotate(${a}deg) translateY(-${RADIUS}px) rotate(${-a}deg) translate(-50%, -36px)`, opacity: far ? 0 : 1, pointerEvents: far ? 'none' : 'auto' }}
                  onClick={() => { if (!dragged.current) go(k); }}
                >
                  <span className="lv-dot"><img src={r.img} alt="" /></span>
                </button>
              );
            })}
          </div>
          <div className="lv-pick" aria-live="polite">
            <p className="lv-rank">{t(`stage.${cur.key}`)}</p>
            <p className="lv-range num">{cur.range}</p>
            <p className="muted small">{t(`ob2.${cur.key}`)}</p>
          </div>
        </div>
        <div className="stack cv-foot lv-foot">
          <button type="button" className="btn btn-ico" onClick={() => void next()}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            <span>{t('ob2.nextBtn')}</span>
          </button>
          <p className="lv-other">
            <button type="button" onClick={() => void beginner()}>{t('ob2.new')}</button>
            <Link to="/start/import/chesscom">{t('ob2.import')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
