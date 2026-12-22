import { Flair } from '../profile/Flair';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { usePrefs } from '../prefs/prefs';
import { sanWords } from '../chess/speak';

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`; // a daily game: days and hours
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Name, rating and (optional) clock, above or below the board. */
export function PlayerBar({ icon, img, name, flair, sub, clock, active, low }: { icon: IconName; img?: string; name: string; flair?: string; sub?: string; clock?: string; active?: boolean; low?: boolean }) {
  return (
    <div className="player-bar">
      {img ? <img className="sheru-av" src={img} alt="" width="32" height="32" /> : <span className="avatar"><Icon name={icon} size={26} width={2.8} /></span>}
      <span><strong>{name} <Flair id={flair} /></strong>{sub && <> <span className="muted small">{sub}</span></>}</span>
      {clock !== undefined && <span className={`clock${active ? ' run' : ''}${low ? ' low' : ''}`}>{clock}</span>}
    </div>
  );
}

export interface MoveItem {
  san: string;
  /** Short mark shown after the move, e.g. "??". */
  mark?: string;
  tone?: string;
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
  const cell = (i: number | undefined) =>
    i === undefined ? <span /> : (
      <button
        type="button"
        className={`mv${moves[i].tone ? ` ${moves[i].tone}` : ''}`}
        aria-current={current === i ? 'true' : undefined}
        disabled={!onPick}
        onClick={() => onPick?.(i)}
      >
        {words ? sanWords(moves[i].san, t) : moves[i].san}{moves[i].mark && <b>{moves[i].mark}</b>}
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
