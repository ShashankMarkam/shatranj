import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Ico } from './Ico';
import { LookFirst } from '../screens/LookFirst';

/** The book's routine on demand: Sheru asks the three questions about the position on the board. */
export function LookFirstButton({ fen, className = 'btn secondary compact', disabled }: { fen: string; className?: string; disabled?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} disabled={disabled} title={t('look.tip')} aria-label={className === 'ctl' ? t('look.button') : undefined} onClick={() => setOpen(true)}>{className === 'ctl' ? <Icon name="eye" size={28} /> : className.includes('btn-ico') || className === 'act' ? <><Ico name="eye" /><span>{t(className === 'act' ? 'look.short' : 'look.button')}</span></> : t('look.button')}</button>
      {open && <LookFirst fen={fen} onClose={() => setOpen(false)} />}
    </>
  );
}
