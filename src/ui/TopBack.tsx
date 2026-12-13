import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

/** Header for full-screen flows: back arrow and title. */
export function TopBack({ to, title }: { to: string; title: string }) {
  const { t } = useTranslation();
  return (
    <header className="topback">
      <Link to={to} className="icon-btn" aria-label={t('common.back')}>←</Link>
      <h1>{title}</h1>
    </header>
  );
}
