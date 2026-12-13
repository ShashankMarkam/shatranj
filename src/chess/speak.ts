import type { Move } from 'chess.js';
import type { TFunction } from 'i18next';

type Played = Pick<Move, 'color' | 'piece' | 'to' | 'captured' | 'promotion' | 'san' | 'flags'>;

/** One sentence for a screen reader after a move, e.g. "Black played knight takes pawn on e4. Check." */
export function describeMove(m: Played, t: TFunction): string {
  const side = t(m.color === 'w' ? 'board.sideW' : 'board.sideB');
  const piece = t(`piece.${m.piece}`);
  let s: string;
  if (m.flags.includes('k')) s = t('say.castleShort', { side });
  else if (m.flags.includes('q')) s = t('say.castleLong', { side });
  else if (m.promotion) s = t('say.promote', { side, piece: t(`piece.${m.promotion}`), square: m.to });
  else if (m.captured) s = t('say.capture', { side, piece, captured: t(`piece.${m.captured}`), square: m.to });
  else s = t('say.move', { side, piece, square: m.to });
  return m.san.endsWith('#') ? `${s} ${t('say.mate')}` : m.san.endsWith('+') ? `${s} ${t('say.check')}` : s;
}
