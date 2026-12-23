import { useTranslation } from 'react-i18next';
import { Ico } from './Ico';

/** Send it, or take it back. The move already shows on the board. */
export function ConfirmMove({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="explain-panel nudge2" role="alert">
      <p><strong>{t('gp.playThis')}</strong></p>
      <div className="grid2">
        <button type="button" className="btn secondary compact btn-ico" onClick={onNo}><Ico name="x" /><span>{t('gp.no')}</span></button>
        <button type="button" className="btn compact btn-ico" onClick={onYes} autoFocus><Ico name="check" /><span>{t('gp.yes')}</span></button>
      </div>
    </div>
  );
}
