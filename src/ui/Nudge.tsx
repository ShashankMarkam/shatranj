import { useTranslation } from 'react-i18next';
import type { Loose } from '../chess/nudge';
import { Ico } from './Ico';

/** Sheru's "wait a second" before a move that gives a piece away. One look for bot games and live games. */
export function Nudge({ loose, onUndo, onKeep }: { loose: Loose; onUndo: () => void; onKeep: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="explain-panel nudge2" role="alert">
      <p><strong>{t('nudge.title')}</strong> {t('nudge.body', { attacker: t(`piece.${loose.attacker}`), piece: t(`piece.${loose.piece}`), square: loose.square })}</p>
      <div className="grid2">
        <button type="button" className="btn secondary compact btn-ico" onClick={onKeep}><Ico name="play" /><span>{t('nudge.keep')}</span></button>
        <button type="button" className="btn compact btn-ico" onClick={onUndo}><Ico name="think" /><span>{t('nudge.undo')}</span></button>
      </div>
    </div>
  );
}
