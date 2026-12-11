import { useTranslation } from 'react-i18next';
import { defaultPieces } from 'react-chessboard';
import type { Side } from './data';

/** A small king in the colour you play the opening with. */
export function SideMark({ side, withText = false }: { side: Side; withText?: boolean }) {
  const { t } = useTranslation();
  const text = t(side === 'w' ? 'openings.forWhite' : 'openings.forBlack');
  return (
    <span className="side-mark" title={text} aria-label={withText ? undefined : text}>
      <span className="side-king" aria-hidden="true">{defaultPieces[side === 'w' ? 'wK' : 'bK']()}</span>
      {withText && <span>{text}</span>}
    </span>
  );
}
