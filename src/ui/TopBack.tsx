import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PreviewTag } from './PreviewTag';

/** Header for full-screen preview flows: back arrow, title, preview tag. */
export function TopBack({ to, title, preview = true }: { to: string; title: string; preview?: boolean }) {
  const { t } = useTranslation();
  return (
    <header className="topback">
      <Link to={to} className="icon-btn" aria-label={t('common.back')}>←</Link>
      <h1>{title}</h1>
      {preview && <PreviewTag />}
    </header>
  );
}
