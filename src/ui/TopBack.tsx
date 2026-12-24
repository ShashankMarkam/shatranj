import type { ReactNode } from 'react';
import { Icon } from '../app/Icon';
import { Link } from 'react-router';
import { backTarget } from '../app/back';
import { useTranslation } from 'react-i18next';

/** Header for full-screen flows: back arrow and title, then any buttons. `onBack` goes back a step inside the same screen. */
export function TopBack({ to = '', title, onBack, children }: { to?: string; title: ReactNode; onBack?: () => void; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <header className="topback">
      {onBack
        ? <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={onBack}><Icon name="back" size={22} /></button>
        : <Link to={backTarget(to)} className="icon-btn back" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>}
      <h1>{title}</h1>
      {children}
    </header>
  );
}
