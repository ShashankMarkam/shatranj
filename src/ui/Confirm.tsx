import { useTranslation } from 'react-i18next';
import { Sheet } from './Sheet';
import { Ico, type IcoName } from './Ico';

/** Asks before something that cannot be taken back. */
export function Confirm({ title, body, yes, no, icon = 'flag', onYes, onNo }: { title: string; body: string; yes: string; no?: string; icon?: IcoName; onYes: () => void; onNo: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet title={title} onClose={onNo}>
      <p className="muted">{body}</p>
      <button type="button" className="btn danger btn-ico" onClick={onYes}><Ico name={icon} /><span>{yes}</span></button>
      <button type="button" className="btn secondary btn-ico" onClick={onNo}><span>{no ?? t('common.cancel')}</span></button>
    </Sheet>
  );
}
