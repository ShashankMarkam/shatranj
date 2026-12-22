import { Icon } from '../app/Icon';
import { Link } from 'react-router';
import { backTarget } from '../app/back';
import { useTranslation } from 'react-i18next';

/** Header for full-screen flows: back arrow and title. */
export function TopBack({ to, title }: { to: string; title: string }) {
  const { t } = useTranslation();
  return (
    <header className="topback">
      <Link to={backTarget(to)} className="icon-btn" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>
      <h1>{title}</h1>
    </header>
  );
}
