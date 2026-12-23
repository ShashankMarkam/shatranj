import { useTranslation } from 'react-i18next';
import { TopBack } from './TopBack';

/** A page whose puzzles or openings are still on the way. Fast loads never show the word at all. */
export function Loading({ to, title }: { to: string; title: string }) {
  return <div className="fit-screen"><TopBack to={to} title={title} /><Wait /></div>;
}

export function Wait() {
  const { t } = useTranslation();
  return <p className="wait muted" role="status"><span className="spinner" aria-hidden="true" />{t('train.loading')}</p>;
}
