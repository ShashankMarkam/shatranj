import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { usePrefs } from '../prefs/prefs';
import { sanWords } from './speak';
import type { Path, Tree, Twig } from './tree';

/** Moves with their side lines and notes as running text: a side line starts a line of its own, one inside it stays in brackets. */
export function MoveTree({ tree, path, onPick, label }: { tree: Tree; path: Path; onPick: (path: Path) => void; label: string }) {
  const { t } = useTranslation();
  const words = usePrefs().moveNames === 'words';
  const ref = useRef<HTMLDivElement>(null);
  const here = path.join('.');
  useEffect(() => { ref.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }); }, [here]);
  const [, turn, , , , no] = tree.start.split(' ');
  const move = (x: Twig, at: Path, always: boolean) => {
    const ply = (Number(no) - 1) * 2 + (turn === 'b' ? 1 : 0) + at.length - 1;
    const key = at.join('.');
    return (
      <span key={key} className="mt-mv">
        {(ply % 2 === 0 || always) && <span className="mvn">{Math.floor(ply / 2) + 1}{ply % 2 ? '…' : '.'}</span>}
        <button type="button" className="mv" aria-current={key === here ? 'true' : undefined} onClick={() => onPick(at)}>{words ? sanWords(x.san, t) : x.san}{x.mark}</button>
        {x.note && <span className="mt-note">{x.note}</span>}
      </span>
    );
  };
  const after = (stem: { next: Twig[] }, from: Path, always: boolean, deep: number): ReactNode[] => {
    const out: ReactNode[] = [];
    for (let x = stem, at = from; x.next.length;) {
      const [main, ...side] = x.next;
      const next = [...at, 0];
      out.push(move(main, next, always));
      side.forEach((s, k) => { const p = [...at, k + 1]; out.push(<span key={`${p.join('.')}s`} className={deep ? 'mt-in' : 'mt-side'}>{move(s, p, true)}{after(s, p, !!s.note, deep + 1)}</span>); });
      always = !!main.note || side.length > 0;
      x = main; at = next;
    }
    return out;
  };
  return <div className="movetree" ref={ref} role="group" aria-label={label}>{tree.note && <p className="mt-note">{tree.note}</p>}{after(tree, [], true, 0)}</div>;
}
