import { Piece } from '../ui/Piece';
import { Avatar } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ENGINE_NAME } from '../app/about';
import { barShare, formatScore, type Score } from '../engine/score';
import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { nameAt } from '../openings/data';
import { useOpenings } from '../openings/useOpenings';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import type { HighlightKind } from '../chess/Board';
import { usePrefs } from '../prefs/prefs';
import { sanWords } from '../chess/speak';

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`; // a daily game: days and hours
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Said in words beside a clock that has turned red. */
export function LowTime() {
  const { t } = useTranslation();
  return <small>{t('game.lowTime')}</small>;
}

/** Name, rating and (optional) clock, above or below the board. */
export function PlayerBar({ icon, img, avatar, name, flair, sub, taken, clock, active, low, end }: { end?: ReactNode; icon: IconName; taken?: ReactNode; img?: string; avatar?: string; name: string; flair?: string; sub?: string; clock?: string; active?: boolean; low?: boolean }) {
  return (
    <div className="player-bar">
      {img ? <img className="sheru-av" src={img} alt="" width="32" height="32" /> : avatar !== undefined ? <Avatar avatar={avatar} size={36} /> : <span className="avatar"><Icon name={icon} size={26} width={2.8} /></span>}
      <span><strong>{name} <Flair id={flair} /></strong>{sub && <> <span className="muted small">{sub}</span></>}</span>
      {taken}
      {clock !== undefined && <span className={`clock${active ? ' run' : ''}${low ? ' low' : ''}`}>{low && <LowTime />}{clock}</span>}
      {end}
    </div>
  );
}

export interface MoveItem {
  san: string;
  /** Small picture after the move, e.g. its review badge. */
  mark?: ReactNode;
  /** Seconds it took. */
  time?: number;
  /** Played too fast, and it went wrong. */
  rushed?: boolean;
}

/** Numbered move list. One horizontal line on a phone, a wrapped grid on a wide screen (see CSS).
 *  `current` is the index of the highlighted ply; `onPick` makes the moves tappable. */
export function MoveList({ moves, current, onPick, empty, label, followEnd = true }: { moves: MoveItem[]; current?: number; onPick?: (ply: number) => void; empty?: ReactNode; label: string; followEnd?: boolean }) {
  const { t } = useTranslation();
  const words = usePrefs().moveNames === 'words';
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector('[aria-current="true"]') as HTMLElement | null;
    if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    else if (ref.current) ref.current.scrollLeft = followEnd ? ref.current.scrollWidth : 0;
  }, [moves.length, current, followEnd]);
  if (!moves.length) return <p className="muted small movelist-empty">{empty}</p>;
  const rows: { n: number; w?: number; b?: number }[] = [];
  moves.forEach((_, i) => {
    if (i % 2 === 0) rows.push({ n: i / 2 + 1, w: i, b: i + 1 < moves.length ? i + 1 : undefined });
  });
  const longest = Math.max(1, ...moves.map((m) => m.time ?? 0));
  const cell = (i: number | undefined) =>
    i === undefined ? <span /> : (
      <button
        type="button"
        className="mv"
        title={moves[i].time === undefined ? undefined : t('rv.seconds', { s: moves[i].time!.toFixed(1) })}
        aria-current={current === i ? 'true' : undefined}
        disabled={!onPick}
        onClick={() => onPick?.(i)}
      >
        {words ? sanWords(moves[i].san, t) : moves[i].san}{moves[i].mark}
        {moves[i].time !== undefined && <i className={`mv-time${moves[i].rushed ? ' rushed' : ''}`} style={{ width: `${Math.max(4, (moves[i].time! / longest) * 100)}%` }} />}
      </button>
    );
  return (
    <ol className="movelist" ref={ref} aria-label={label}>
      {rows.map((r) => (
        <li key={r.n}>
          <span className="mvn">{r.n}.</span>
          {cell(r.w)}
          {cell(r.b)}
        </li>
      ))}
    </ol>
  );
}

/** The opening being played: its name, and whether the last move is still a known book move. */
export function useOpeningName(moves: string[]): { name: string; book: boolean } | null {
  const { data } = useOpenings();
  return useMemo(() => {
    if (!data || !moves.length) return null;
    const name = nameAt(data, moves);
    return name ? { name, book: data.nameByPrefix.has(moves.join(' ')) } : null;
  }, [data, moves]);
}

export function OpeningRow({ moves }: { moves: string[] }) {
  const { t } = useTranslation();
  const o = useOpeningName(moves);
  return <p className="op-row"><Icon name="kitaab" size={22} /><span>{o?.name ?? t('gm.start')}</span>{o?.book && <span className="op-book">{t('gm.book')}</span>}</p>;
}

/** Whose move it is, lined up with the opening's name below it. */
export function Turn({ white, className = '', children }: { white: boolean; className?: string; children: ReactNode }) {
  return <p className={`status turn ${className}`} role="status"><Piece code={white ? 'wP' : 'bP'} size={22} /><span>{children}</span></p>;
}

/** A control with only a picture: its name shows on hover and is read aloud. */
export function Ctl({ icon, label, bad, on, disabled, onClick, className = '' }: { icon: IconName; label: string; bad?: boolean; on?: boolean; disabled?: boolean; onClick: () => void; className?: string }) {
  return <button type="button" className={`ctl${bad ? ' bad' : ''} ${className}`} aria-label={label} title={label} aria-pressed={on} disabled={disabled} onClick={onClick}><Icon name={icon} size={28} /></button>;
}

/** How the game stands, White's share in white. The number is for whoever is ahead; it turns with the board. */
export function EvalBar({ score, flip = false }: { score?: Score | null; flip?: boolean }) {
  const { t } = useTranslation();
  const share = score ? barShare(score) : 50;
  const cp = Math.abs(score?.cp ?? 0) / 100;
  const short = !score ? '' : score.mate !== undefined ? `M${Math.abs(score.mate)}` : cp >= 100 ? '' : cp >= 10 ? String(Math.round(cp)) : cp.toFixed(1);
  return (
    <div className={`evalbar${flip ? ' flip' : ''}`} role="img" aria-label={`${t('review.engine', { engine: ENGINE_NAME })} ${score ? formatScore(score) : ''}`}>
      <div className="evalbar-white" style={{ height: `${share}%` }} />
      <span className={share >= 50 ? 'ev-low' : 'ev-high'}>{short}</span>
    </div>
  );
}

/** First, previous, play, next, last. Playing steps through the moves by itself until the end or until you take over. */
export function PlayCtls({ n, at, onAt, auto = false, wait = 1100, end, onMenu }: { n: number; at: number; onAt: (at: number) => void; auto?: boolean; /** Time on each move while it plays by itself, in ms. */ wait?: number; /** Stands in for the jump to the last move. */ end?: ReactNode; /** Opens the page's Options, the last button of the row. */ onMenu?: () => void }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(auto);
  const step = useRef(onAt);
  useEffect(() => { step.current = onAt; });
  const running = on && at < n;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => { if (at + 1 >= n) setOn(false); step.current(at + 1); }, wait);
    return () => clearTimeout(id);
  }, [running, at, n, wait]);
  const go = (x: number) => { setOn(false); onAt(x); };
  return (
    <div className="ctls" role="group" aria-label={t('gm.look')}>
      <Ctl icon="first" label={t('rv.nav.first')} disabled={at === 0} onClick={() => go(0)} />
      <Ctl icon="prev" label={t('gm.prev')} disabled={at === 0} onClick={() => go(at - 1)} />
      <Ctl icon={running ? 'pause' : 'replay'} label={t(running ? 'rv.pause' : 'rv.play')} disabled={at >= n} onClick={() => setOn(!running)} />
      <Ctl icon="fwd" label={t('gm.next')} disabled={at >= n} onClick={() => go(at + 1)} />
      {end ?? <Ctl icon="last" label={t('gm.last')} disabled={at >= n} onClick={() => go(n)} />}
      {onMenu && <Ctl icon="scroll" label={t('gm.options')} onClick={() => { setOn(false); onMenu(); }} />}
    </div>
  );
}

/** The position after `ply` moves, or null for the live one. */
export function fenAt(moves: string[], ply: number | null, start?: string): string | null {
  if (ply === null) return null;
  const c = new Chess(start);
  moves.slice(0, ply).forEach((m) => playUci(c, m));
  return c.fen();
}

/** The two squares of a move, lit as the last one played. */
export const lastMarks = (uci?: string): Record<string, HighlightKind[]> => (uci ? { [uci.slice(0, 2)]: ['last'], [uci.slice(2, 4)]: ['last'] } : {});

/** Look back through the game: first, previous, next, last. `at` is how many moves are shown; null is the live position. */
function GameNav({ n, at, onAt }: { n: number; at: number | null; onAt: (at: number | null) => void }) {
  const { t } = useTranslation();
  const cur = at ?? n;
  const go = (x: number) => onAt(x >= n ? null : Math.max(0, x));
  return (
    <>
      <Ctl icon="first" label={t('gm.first')} disabled={cur === 0} onClick={() => go(0)} />
      <Ctl icon="prev" label={t('gm.prev')} disabled={cur === 0} onClick={() => go(cur - 1)} />
      <Ctl icon="fwd" label={t('gm.next')} disabled={at === null} onClick={() => go(cur + 1)} />
      <Ctl icon="last" label={t('gm.last')} disabled={at === null} onClick={() => onAt(null)} />
    </>
  );
}

/** The second row of a game's controls: turn the board, and look back through the moves. */
export function BoardCtls({ onFlip, ...nav }: { n: number; at: number | null; onAt: (at: number | null) => void; onFlip: () => void }) {
  const { t } = useTranslation();
  return <div className="ctls wide-only" role="group" aria-label={t('gm.look')}><GameNav {...nav} /><Ctl icon="flip" label={t('gm.flip')} onClick={onFlip} /></div>;
}

/** The move list. On a phone it is one line with an arrow at each end; on a wide screen the arrows are in the panel's own row. */
export function MoveStrip({ n, at, onAt, children }: { n: number; at: number | null; onAt: (at: number | null) => void; children: ReactNode }) {
  const { t } = useTranslation();
  const cur = at ?? n;
  return (
    <div className="strip">
      <Ctl icon="prev" className="phone-only" label={t('gm.prev')} disabled={cur === 0} onClick={() => onAt(cur - 1)} />
      {children}
      <Ctl icon="fwd" className="phone-only" label={t('gm.next')} disabled={cur >= n} onClick={() => onAt(cur + 1 >= n ? null : cur + 1)} />
    </div>
  );
}

/** A phone game's button: a picture with its name under it. */
export function Act({ icon, label, dot, disabled, onClick }: { icon: IconName; label: string; dot?: boolean; disabled?: boolean; onClick: () => void }) {
  return <button type="button" className="act" disabled={disabled} onClick={onClick}><span className="tab-ico"><Icon name={icon} size={28} />{dot && <span className="dot" />}</span><span>{label}</span></button>;
}

/** One line in a game's Options sheet. */
export function OptRow({ icon, label, disabled, onClick }: { icon: IconName; label: string; disabled?: boolean; onClick: () => void }) {
  return <button type="button" disabled={disabled} onClick={onClick}><Icon name={icon} size={28} /><strong>{label}</strong></button>;
}
