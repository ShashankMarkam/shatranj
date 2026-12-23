import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { MiniBoard } from '../openings/MiniBoard';
import { Avatar } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { SheruFace, Spoken } from '../voice/Spoken';

export const START_BOARD = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
export const SHERU_IMG = '/art/sheru-avatar.webp';

/** A player beside the board: picture, name, rating, flair and clock. */
export function PlayerTag({ img, avatar = '', name, rating, flair, clock }: { img?: string; avatar?: string; name: string; rating?: number | string; flair?: string; clock?: string }) {
  return (
    <div className="ptag">
      {img ? <img className="sheru-av" src={img} alt="" width="36" height="36" /> : <Avatar avatar={avatar} size={36} />}
      <span className="ptag-name"><strong>{name}</strong>{rating !== undefined && <span className="muted">({rating})</span>}<Flair id={flair} /></span>
      {clock && <span className="clock">{clock}</span>}
    </div>
  );
}

/** Sheru's speech bubble. */
export function Bubble({ children, live }: { children: ReactNode; live?: boolean }) {
  return (
    <div className="bub">
      <SheruFace><img className="sheru-av" src={SHERU_IMG} alt="" width="52" height="52" /></SheruFace>
      <Spoken className="bub-text" aria-live={live ? 'polite' : undefined}>{children}</Spoken>
    </div>
  );
}

/** The frame of every main page on a wide screen: a board on the left, one panel on the right. A phone shows the panel alone. */
export function Stage({ fen = START_BOARD, flip, to, label, top, bottom, head, foot, children }: {
  fen?: string; flip?: boolean; /** Makes the board a link. */ to?: string; label: string;
  top?: ReactNode; bottom?: ReactNode; head?: ReactNode; foot?: ReactNode; children: ReactNode;
}) {
  const board = <MiniBoard board={fen.split(' ')[0]} flip={flip} label={label} />;
  return (
    <div className="stage-wrap"><div className={`stage${top || bottom ? ' tags' : ''}`}>
      <div className="stage-board">
        {top}
        {to ? <Link to={to} aria-label={label}>{board}</Link> : board}
        {bottom}
      </div>
      <div className="side">
        {head && <div className="side-head">{head}</div>}
        <div className="side-body">{children}</div>
        {foot && <div className="side-foot">{foot}</div>}
      </div>
    </div></div>
  );
}
