import type { ReactNode } from 'react';
import { Icon } from '../app/Icon';
import { Link } from 'react-router';
import { backTarget } from '../app/back';
import { useTranslation } from 'react-i18next';

import { Scribble } from './Scribble';

/** Header for full-screen flows: back arrow and title, then any buttons. `onBack` goes back a step inside the same screen. */
export function TopBack({ to = '', title, onBack, gesture, children }: { to?: string; title: ReactNode; onBack?: () => void; /** The phone's back gesture does the same as `onBack`, so phones need no arrow. */ gesture?: boolean; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <header className="topback">
      {onBack
        ? <button type="button" className={`icon-btn${gesture ? ' back' : ''}`} aria-label={t('common.back')} onClick={onBack}><Icon name="back" size={22} /></button>
        : <Link to={backTarget(to)} className="icon-btn back" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>}
      {/* a plain title is underlined like the main pages' titles */}
      <h1>{typeof title === 'string' ? <span className="ttl">{title}<Scribble /></span> : title}</h1>
      {children}
    </header>
  );
}
