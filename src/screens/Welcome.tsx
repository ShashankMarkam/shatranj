import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { setLanguage } from '../app/language';
import { SUPPORTED_LANGUAGES, currentLanguage } from '../i18n';
import { db } from '../progress/db';
import { accountsEnabled, showSignIn, useAccount } from '../sync/account';

export const INTRO_KEY = 'shatranj-intro';
/** First screen: one picture, one button. Signing in is a quiet second choice. */
export default function Welcome() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signedIn, status } = useAccount();
  const [fresh] = useState(!signedIn);
  const button = useRef<HTMLDivElement>(null);

  const leave = async () => {
    try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* storage blocked: the intro may show again */ }
    navigate((await db.settings.get('main'))?.onboarded ? '/' : '/start', { replace: true });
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
    <section className="welcome">
      <div className="welcome-lang" role="group" aria-label={t('screen.profile.language')}>
        {SUPPORTED_LANGUAGES.map((lang) => (
          <button key={lang} type="button" lang={lang} aria-pressed={active === lang} className={active === lang ? 'on' : ''} onClick={() => void setLanguage(lang)}>{t(`lang.${lang}`)}</button>
        ))}
      </div>
      <div className="welcome-hero">
        <div className="welcome-steps" aria-hidden="true">
          <span style={{ ['--i' as string]: 0 }}><Icon name="pawn" size={56} /></span>
          <span style={{ ['--i' as string]: 1 }}><Icon name="ghoda" size={56} /></span>
          <span style={{ ['--i' as string]: 2 }}><Icon name="crown" size={56} /></span>
        </div>
        <h1 className="center">{t('app.name')}</h1>
        <p className="center muted">{t('app.pitch')}</p>
      </div>
      <div className="welcome-foot">
        <button type="button" className="btn" onClick={() => void leave()}>{signedIn ? t('screen.welcome.continue') : t('welcome.start')}</button>
        {!signedIn && accountsEnabled && (
          <>
            <p className="muted small center">{t('welcome.have')}</p>
            <div className="signin-slot" ref={button} />
          </>
        )}
      </div>
    </section>
  );
}
