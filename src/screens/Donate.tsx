import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { DONATE_URL, SOURCE_URL } from '../app/about';

/** In place of a membership: everything is free, and giving is optional. */
export default function Donate() {
  const { t } = useTranslation();
  return (
    <div className="pg fin">
      <TopBack to="/me?tab=settings" title={t('donate.title')} />
      <Icon name="chai" size={96} width={2.2} />
      <h2 className="display">{t('donate.free')}</h2>
      <p className="muted">{t(DONATE_URL ? 'donate.why' : 'donate.soon')}</p>
      <div className="pg-foot">
        {DONATE_URL && <a className="btn" href={DONATE_URL} target="_blank" rel="noreferrer">{t('donate.give')}</a>}
        <a className="btn secondary" href={SOURCE_URL} target="_blank" rel="noreferrer">{t('me.source')}</a>
      </div>
    </div>
  );
}
