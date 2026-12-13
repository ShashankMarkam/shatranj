import { useTranslation } from 'react-i18next';
import type { Loose } from '../chess/nudge';
import { Sheru } from './Sheru';

/** Sheru's "wait a second" before a move that gives a piece away. One look for bot games and live games. */
export function Nudge({ loose, onUndo, onKeep }: { loose: Loose; onUndo: () => void; onKeep: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="nudge" role="alert">
      <Sheru pose="worried" size={52} />
      <div className="stack">
        <p><strong>{t('nudge.title')}</strong> {t('nudge.body', { attacker: t(`piece.${loose.attacker}`), piece: t(`piece.${loose.piece}`), square: loose.square })}</p>
        <div className="grid2">
          <button type="button" className="btn" onClick={onUndo}>{t('nudge.undo')}</button>
          <button type="button" className="btn secondary" onClick={onKeep}>{t('nudge.keep')}</button>
        </div>
      </div>
    </div>
  );
}
