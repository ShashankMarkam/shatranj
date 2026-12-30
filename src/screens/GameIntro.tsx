import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { defaultPieces } from 'react-chessboard';
import { Face, Flag } from '../library/Person';
import { nameOf } from '../library/players';
import { Scribble } from '../ui/Scribble';

/** The opening card of a master game on a phone: who plays whom, over the whole screen. Goes on a tap or by itself. */
export function GameIntro({ white, black, year, title, onDone }: { white: string; black: string; year?: number; title: string; onDone: () => void }) {
  const { t } = useTranslation();
  // the line along the button runs for the same four seconds (canvas.css, mg-wait)
  useEffect(() => {
    const go = setTimeout(onDone, 4000);
    return () => clearTimeout(go);
  }, [onDone]);
  const side = (c: 'w' | 'b', name: string) => (
    <span className={`mg-side ${c}`}>
      <span className="mg-king" aria-hidden="true">{defaultPieces[`${c}K`]!()}</span>
      <Face name={name} size={104} />
      <strong>{nameOf(name)}</strong>
      <Flag name={name} year={year} />
    </span>
  );
  return createPortal(
    <div className="mg-intro" role="dialog" aria-label={title} onClick={onDone}>
      <h2><span>{title}<Scribble /></span></h2>
      <div className="mg-vs">{side('w', white)}<b aria-hidden="true">VS</b>{side('b', black)}</div>
      <button type="button" className="btn" autoFocus>{t('lib.watch')}<i aria-hidden="true" /></button>
    </div>,
    document.body,
  );
}
