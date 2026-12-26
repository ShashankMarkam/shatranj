import { useTranslation } from 'react-i18next';
import { Empty } from './Empty';
import { Ico } from './Ico';
import { TopBack } from './TopBack';

/** A page whose puzzles or openings are still on the way. Fast loads never show the word at all. */
export function Loading({ to, title }: { to: string; title: string }) {
  return <div className="fit-screen"><TopBack to={to} title={title} /><Wait /></div>;
}

export function Wait() {
  const { t } = useTranslation();
  return <p className="wait muted" role="status"><span className="spinner" aria-hidden="true" />{t('train.loading')}</p>;
}

/** Something did not arrive: the one card for it, on its own page when `to` is given. Nothing is in progress yet, so trying again is a reload. */
export function LoadFailed({ to, title = '' }: { to?: string; title?: string }) {
  const { t } = useTranslation();
  const card = <Empty><p role="alert">{t('train.loadError')}</p><button type="button" className="btn secondary btn-ico" onClick={() => location.reload()}><Ico name="retry" /><span>{t('train.retry')}</span></button></Empty>;
  return to ? <div className="fit-screen"><TopBack to={to} title={title} />{card}</div> : card;
}
