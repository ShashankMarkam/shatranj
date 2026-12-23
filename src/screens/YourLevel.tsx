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

/** Second first-minute screen (canvas W02): swipe a wheel to say where you are with chess. */
export default function YourLevel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  const startX = useRef<number | null>(null);
  const cur = RANKS[idx];
  const go = (i: number) => setIdx(Math.max(0, Math.min(RANKS.length - 1, i)));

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
        <Link to="/welcome" className="icon-btn" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>
        <StepChip n={2} />
      </header>
      <div className="cv" style={{ paddingTop: 4, gap: 10, overflowX: 'clip' }}>
        <h1 className="display">{t('ob2.title')}</h1>
        <div className="lv-hero" aria-live="polite">
          <div className="lv-stage" aria-hidden="true">
            <span className="lv-ped-ring" /><span className="lv-ped-body" /><span className="lv-ped-top" /><span className="lv-ped-shadow" />
            <span className="lv-swish l" /><span className="lv-swish r" /><span className="lv-swish l2" /><span className="lv-swish r2" />
            <img className="lv-piece" src={cur.img} alt="" />
          </div>
          <p className="lv-name">{t(`stage.${cur.key}`)}</p>
          <span className="lv-pill num">{t('ob2.range', { range: cur.range })}</span>
          <p className="muted small" style={{ margin: 0 }}>{t(`ob2.${cur.key}`)}</p>
        </div>
        <div
          className="lv-wheel"
          role="listbox"
          aria-label={t('ob2.choose')}
          onPointerDown={(e) => { startX.current = e.clientX; }}
          onPointerUp={(e) => {
            if (startX.current == null) return;
            const dx = e.clientX - startX.current;
            startX.current = null;
            if (Math.abs(dx) < 30) return;
            go(idx + (dx < 0 ? 1 : -1) * (Math.abs(dx) > 140 ? 2 : 1));
          }}
        >
          <LevelDial />
          <span className="lv-arc" aria-hidden="true" />
          {RANKS.map((r, k) => {
            const d = k - idx;
            const a = d * STEP;
            const far = Math.abs(d) > 3;
            return (
              <button
                key={r.key}
                type="button"
                className={`lv-item${d === 0 ? ' on' : ''}`}
                role="option"
                aria-selected={d === 0}
                aria-label={`${t(`stage.${r.key}`)}, ${r.range}`}
                style={{ transform: `rotate(${a}deg) translateY(-${RADIUS}px) rotate(${-a}deg) translate(-50%, -27px)`, opacity: far ? 0 : 1, pointerEvents: far ? 'none' : 'auto' }}
                onClick={() => go(k)}
              >
                <span className="lv-dot"><img src={r.img} alt="" /></span>
                <b>{t(`stage.${r.key}`)}</b>
                <span className="r num">{r.range}</span>
              </button>
            );
          })}
        </div>
        <p className="lv-hint">
          <button type="button" aria-label={t('ob2.prev')} onClick={() => go(idx - 1)} disabled={idx === 0}>‹</button>
          {t('ob2.swipe')}
          <button type="button" aria-label={t('ob2.next')} onClick={() => go(idx + 1)} disabled={idx === RANKS.length - 1}>›</button>
        </p>
        <p className="small" style={{ margin: 0, textAlign: 'center' }}>
          <Link to="/start/import/chesscom">{t('ob2.import')}</Link> · <Link to="/start/rules">{t('ob2.rules')}</Link>
        </p>
        <div className="cv-foot lv-foot">
          <button type="button" className="btn secondary" onClick={() => void beginner()}>{t('ob2.new')}</button>
          <button type="button" className="btn lv-next btn-ico" onClick={() => void next()}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            <span>{t('ob2.nextBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
