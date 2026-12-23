import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { setLanguage } from '../app/language';
import { SUPPORTED_LANGUAGES, currentLanguage } from '../i18n';
import { db } from '../progress/db';
import { accountsEnabled, showSignIn, useAccount } from '../sync/account';

export const INTRO_KEY = 'shatranj-intro';

/** First screen (canvas W01): Sheru, one button to start, one to find your level, and sign-in for people who already have an account. */
export default function Welcome() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signedIn, status } = useAccount();
  const [fresh] = useState(!signedIn);
  const button = useRef<HTMLDivElement>(null);

  const leave = async (to = '/start') => {
    try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* storage blocked: the intro may show again */ }
    navigate((await db.settings.get('main'))?.onboarded ? '/' : to, { replace: true });
  };

  useEffect(() => {
    if (accountsEnabled && !signedIn && button.current) void showSignIn(button.current).catch(() => undefined);
  }, [signedIn]);
  // signing in here also pulls your saved level, so someone who already finished setup goes straight home
  useEffect(() => {
    if (fresh && signedIn && (status === 'ok' || status === 'error')) void leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, signedIn, status]);

  const active = currentLanguage();
  return (
    <section className="wl" aria-labelledby="screen-title">
      <div className="wl-art">
        <span className="w-chk tl" aria-hidden="true" />
        <span className="w-chk br" aria-hidden="true" />
        <img src="/art/sheru-hero.webp" alt={t('ob1.heroAlt')} />
      </div>
      <div className="wl-main">
        <span className="wl-brand"><img src="/icons/logo.svg" alt="" width="44" height="44" /><strong>{t('app.name')}</strong></span>
        <h1 id="screen-title" className="display">{t('wl.title')}</h1>
        <button type="button" className="btn" onClick={() => void leave('/start')}>{signedIn ? t('screen.welcome.continue') : t('ob1.start')}</button>
        <button type="button" className="btn secondary" onClick={() => void leave('/start/check?mode=ten')}>{t('ob1.play')}</button>
        {!signedIn && accountsEnabled && <div className="signin-slot" ref={button} />}
        <div className="wl-lang" role="group" aria-label={t('screen.profile.language')}>
        {SUPPORTED_LANGUAGES.map((lang) => (
          <button key={lang} type="button" lang={lang} aria-pressed={active === lang} onClick={() => void setLanguage(lang)}>{t(`lang.${lang}`)}</button>
        ))}
        </div>
      </div>
    </section>
  );
}
