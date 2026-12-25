import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SHERU_IMG } from '../ui/Stage';
import type { Grade } from '../engine/grade';
import { formatScore, scoreToCp, winPercent, type Score } from '../engine/score';
import { lureOf } from '../coach/explain';
import { Icon } from '../app/Icon';

const DOT = (x: number) => `M${x} 22.6v.1`;
const BANG = (x: number) => `M${x} 9.5v8.6${DOT(x)}`;
const ASK = (x: number) => `M${x - 3.4} 11.6c.3-4.6 7-4 6.5.2-.3 2.6-3.1 2.6-3.1 6.2${DOT(x)}`;
/** Colour, ink (dark on the light ones) and drawing of each label. Our own drawings of ordinary chess notation. */
const LOOK: Record<Grade, { fill: string; dark?: boolean; d: string; solid?: boolean }> = {
  brilliant: { fill: '#1C8F93', d: BANG(12.4) + BANG(19.6) },
  great: { fill: '#3E6FB5', d: BANG(16) },
  best: { fill: '#2F7D55', solid: true, d: 'M16 7.6l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z' },
  book: { fill: '#E3AE62', dark: true, d: 'M16 11.6v11.6M16 11.6c-2.2-2-5.2-2.3-8-1.7v11.4c2.8-.6 5.8-.3 8 1.9 2.2-2.2 5.2-2.5 8-1.9V9.9c-2.8-.6-5.8-.3-8 1.7z' },
  good: { fill: '#6F9468', d: 'M9.5 16.6l4.6 4.8L22.8 11' },
  inaccuracy: { fill: '#F2C54E', dark: true, d: ASK(12.2) + BANG(20.8) },
  mistake: { fill: '#D9692A', d: ASK(16) },
  miss: { fill: '#D9534A', d: 'M11 11l10 10M21 11L11 21' },
  blunder: { fill: '#A81E2D', d: ASK(11.4) + ASK(20.8) },
};
export const GRADE_FILL = (g: Grade) => LOOK[g].fill;

/** The round stamp that names a move's quality. */
export function MoveBadge({ grade, size = 22 }: { grade: Grade; size?: number | string }) {
  const { fill, dark, d, solid } = LOOK[grade];
  const ink = dark ? '#23242C' : '#fff';
  return (
    <svg className="mvb" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M16.3 2.3c8 .1 13.6 5.7 13.4 13.9-.2 8-5.7 13.6-13.9 13.5C7.8 29.6 2.2 24 2.3 15.8 2.5 7.9 8.2 2.2 16.3 2.3z" fill={fill} stroke="#23242C" strokeWidth="1.6" />
      <path d={d} fill={solid ? ink : 'none'} stroke={ink} strokeWidth={solid ? 1 : 2.7} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Why a wrong move of yours looked right, said before what it missed, in the same paragraph. */
export function LookedRight({ fen, uci }: { fen: string; uci: string }) {
  const { t } = useTranslation();
  const p = useMemo(() => lureOf(fen, uci), [fen, uci]);
  return p && <><span className="rv-lure"><Icon name="eye" size={18} /><span><strong>{t('rv.looked')}</strong> {t(`pt.${p.key}`, { piece: p.piece ? t(`piece.${p.piece}`) : '', square: p.square ?? '' })}</span></span>{' '}</>;
}

/** The badge pinned to a square's corner, and a short flash behind the piece for a blunder or a find. `file` and `rank` are as seen on screen, 0 to 7. */
export function SquareMark({ grade, file, rank }: { grade: Grade; file: number; rank: number }) {
  const flash = grade === 'blunder' || grade === 'miss' ? 'bad' : grade === 'brilliant' || grade === 'great' ? 'gold' : '';
  return (
    <>
      {flash && <span className={`sq-flash ${flash}`} aria-hidden="true" />}
      <span className="sq-badge" style={{ right: file === 7 ? '2%' : '-14%', top: rank === 7 ? '2%' : '-14%' }}><MoveBadge grade={grade} size="100%" /></span>
    </>
  );
}

export type Mood = 'proud' | 'calm' | 'think' | 'worry' | 'shock';
const EMOTE: Partial<Record<Mood, ReactNode>> = {
  proud: <><path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#F2B04C" /><path d="M20 16v5M17.5 18.5h5" /></>,
  think: <><path d="M4 12a2 2 0 1 0 .1 0zM12 9a2.3 2.3 0 1 0 .1 0zM20 5a2.6 2.6 0 1 0 .1 0z" fill="#fff" /></>,
  worry: <path d="M13 3c4 5.5 6 8.5 6 11.5a6 6 0 0 1-12 0C7 11.5 9 8.5 13 3z" fill="#A9CDF2" />,
  shock: <path d="M5 4l3 6M13 2v7M21 5l-4 6" strokeWidth="2.6" />,
};

/** Sheru coaching: his portrait with a small sign of how he feels, and what he says. */
export function CoachBubble({ mood, head, children }: { mood: Mood; head?: ReactNode; children: ReactNode }) {
  const text = useRef<HTMLDivElement>(null);
  // a long explanation on a short phone: smaller words before any scrolling
  useLayoutEffect(() => {
    const e = text.current!;
    e.classList.remove('tight');
    if (e.scrollHeight > e.clientHeight + 1) e.classList.add('tight');
  });
  return (
    <div className="bub rv-bub">
      <span className={`rv-face ${mood}`} key={mood}>
        <img className="sheru-av" src={SHERU_IMG} alt="" width="52" height="52" />
        {EMOTE[mood] && <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{EMOTE[mood]}</svg>}
      </span>
      <div ref={text} className="bub-text" aria-live="polite">{head && <div className="rv-head">{head}</div>}{children}</div>
    </div>
  );
}

/** The move's label, and how far it moved the score. */
export function Verdict({ grade, before, after }: { grade: Grade; before: Score; after: Score }) {
  const { t } = useTranslation();
  return (
    <>
      <strong className="rv-pill" style={{ ['--g' as string]: GRADE_FILL(grade) }}><MoveBadge grade={grade} size={20} />{t(`grade.${grade}`)}</strong>
      <span className="rv-swing num">{formatScore(before)} → {formatScore(after)}</span>
    </>
  );
}

/** Who stood better through the game: White's share is light, Black's is dark. Drag, or use the arrow keys, to look at any move. */
export function EvalGraph({ scores, total, at, marks, name, onAt, onHover, onOpen }: {
  scores: Score[]; total: number; at: number; marks: { ply: number; grade: Grade }[];
  /** The move at a ply, for screen readers. */ name: (ply: number) => string;
  onAt: (ply: number) => void; onHover: (ply: number | null) => void; onOpen?: () => void;
}) {
  const { t } = useTranslation();
  const last = Math.max(1, total - 1);
  const x = (i: number) => (i / last) * 100;
  const y = (s: Score) => 100 - winPercent(scoreToCp(s)); // levels off at ten pawns
  const pts = scores.map((s, i) => `${x(i).toFixed(2)},${y(s).toFixed(2)}`);
  return (
    <div
      className="rv-graph"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        onHover(Math.max(0, Math.min(scores.length - 1, Math.round(((e.clientX - r.left) / r.width) * last))));
      }}
      onPointerLeave={() => onHover(null)}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {pts.length > 1 && <path className="g-white" d={`M0,100 L${pts.join(' L')} L${x(scores.length - 1)},100 Z`} />}
        <line x1="0" y1="50" x2="100" y2="50" className="g-mid" vectorEffect="non-scaling-stroke" />
      </svg>
      <i className="g-head" style={{ left: `${x(at)}%` }} />
      {marks.map((m) => scores[m.ply] && <i key={m.ply} className="g-dot" style={{ left: `${x(m.ply)}%`, top: `${Math.max(7, Math.min(93, y(scores[m.ply])))}%`, background: GRADE_FILL(m.grade) }} />)}
      <input type="range" min={0} max={total - 1} value={at} aria-label={t('review.graph')} aria-valuetext={name(at)} onChange={(e) => onAt(Number(e.target.value))} onPointerUp={onOpen} onKeyDown={(e) => e.key === 'Enter' && onOpen?.()} />
    </div>
  );
}
