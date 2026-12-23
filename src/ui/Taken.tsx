import { useTranslation } from 'react-i18next';
import { taken } from '../chess/taken';
import { Piece } from './Piece';

/** The pieces a player has captured, and the points they are ahead. */
export function Taken({ fen, by }: { fen: string; by: 'w' | 'b' }) {
  const { t } = useTranslation();
  const { pieces, lead } = taken(fen, by);
  if (!pieces.length && lead <= 0) return null;
  return (
    <span className="taken">
      {pieces.map((k, i) => <span key={i} className={i && pieces[i - 1] !== k ? 'gap' : undefined}><Piece code={(by === 'w' ? 'b' : 'w') + k.toUpperCase()} size={18} /></span>)}
      {lead > 0 && <b className="num" title={t('game.ahead', { count: lead })} aria-label={t('game.ahead', { count: lead })}>+{lead}</b>}
    </span>
  );
}
