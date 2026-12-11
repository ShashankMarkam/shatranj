import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../app/LanguagePicker';

export default function Welcome() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <img className="logo" src="/icons/logo.svg" alt="" />
      <h1 className="center">{t('app.name')}</h1>
      <p className="center muted">{t('app.pitch')}</p>
      <h2>{t('screen.welcome.chooseLanguage')}</h2>
      <LanguagePicker />
      <Link className="btn" to="/start">
        {t('screen.welcome.continue')}
      </Link>
    </section>
  );
}
