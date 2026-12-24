import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { defaultPieces } from 'react-chessboard';
import { Face, Flag } from '../library/Person';
import { nameOf } from '../library/players';

/** The opening card of a master game on a phone: who plays whom, over the whole screen. Goes on a tap or by itself. */
export function GameIntro({ white, black, year, title, onDone }: { white: string; black: string; year?: number; title: string; onDone: () => void }) {
  const { t } = useTranslation();
  const [left, setLeft] = useState(4);
  useEffect(() => {
    const tick = setTimeout(() => (left > 1 ? setLeft(left - 1) : onDone()), 1000);
    return () => clearTimeout(tick);
  }, [left, onDone]);
  const side = (c: 'w' | 'b', name: string) => (
    <span className={`mg-side ${c}`}>
      <Face name={name} size={104} />
      <strong>{nameOf(name)}</strong>
      <Flag name={name} year={year} />
      <span className="mg-king" aria-hidden="true">{defaultPieces[`${c}K`]!()}</span>
    </span>
  );
  return createPortal(
    <div className="mg-intro" role="dialog" aria-label={title} onClick={onDone}>
      <h2>{title}</h2>
      <div className="mg-vs">{side('w', white)}{side('b', black)}<b aria-hidden="true">VS</b></div>
      <button type="button" className="btn" autoFocus>{t('lib.watch')} · <span className="num">{left}</span></button>
    </div>,
    document.body,
  );
}
