import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { setLanguage } from '../app/language';
import { SUPPORTED_LANGUAGES, currentLanguage } from '../i18n';
import { db } from '../progress/db';
import { accountsEnabled, showSignIn, useAccount } from '../sync/account';
import { StepChip } from '../ui/StepChip';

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
    <section className="cv" style={{ padding: '28px 24px', gap: 18 }} aria-labelledby="screen-title">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <img className="w-logo" src="/icons/logo.svg" alt="" />
          <span style={{ display: 'grid', gap: 1 }}>
            <strong style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.1 }}>{t('app.name')}</strong>
            <span className="muted" style={{ fontSize: 12.5, lineHeight: 1.3 }}>{t('ob1.tagline')}</span>
          </span>
        </span>
        <StepChip n={1} />
      </div>
      <div className="w-hero">
        <span className="w-chk tl" aria-hidden="true" />
        <span className="w-chk br" aria-hidden="true" />
        <img src="/art/sheru-hero.png" alt={t('ob1.heroAlt')} style={{ position: 'relative', width: '66%', height: 'auto', display: 'block', marginTop: -24 }} />
        <span className="w-tag">
          <svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><circle cx="6" cy="3.5" r="2.8" fill="#23242C" /><path d="M3.5 7h5l1 5.5h-7z" fill="#23242C" /><rect x="1" y="12.5" width="10" height="3" rx="1" fill="#23242C" /></svg>
          {t('ob1.guide')}
        </span>
      </div>
      <h1 id="screen-title" className="display" style={{ fontSize: 30 }}>{t('ob1.hi')}</h1>
      <p className="muted" style={{ margin: 0 }}>{t('ob1.pitch')}</p>
      <div className="stack cv-foot" style={{ marginTop: 'auto', width: '100%' }}>
        <button type="button" className="btn w-start btn-ico" onClick={() => void leave('/start')}>
          <img src="/art/rank-knight.svg" alt="" style={{ width: 22, height: 22 }} />
          <span>{signedIn ? t('screen.welcome.continue') : t('ob1.start')}</span>
        </button>
        <button type="button" className="btn secondary btn-ico" onClick={() => void leave('/start/check?mode=ten')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="22" x2="18" y1="12" y2="12" /><line x1="6" x2="2" y1="12" y2="12" /><line x1="12" x2="12" y1="6" y2="2" /><line x1="12" x2="12" y1="22" y2="18" /></svg>
          <span>{t('ob1.play')}</span>
        </button>
      </div>
      {!signedIn && accountsEnabled && (
        <div className="stack" style={{ gap: 6 }}>
          <p className="muted tiny" style={{ margin: 0, textAlign: 'center' }}>{t('welcome.have')}</p>
          <div className="signin-slot" ref={button} />
        </div>
      )}
      <p className="muted tiny" style={{ margin: 0, textAlign: 'center' }}>{t('ob1.offline')}</p>
      <div className="row-between" role="group" aria-label={t('screen.profile.language')} style={{ justifyContent: 'center', gap: 16 }}>
        {SUPPORTED_LANGUAGES.map((lang) => (
          <button key={lang} type="button" lang={lang} aria-pressed={active === lang} onClick={() => void setLanguage(lang)} className="tiny" style={{ background: 'none', border: 0, padding: '6px 8px', font: 'inherit', fontWeight: active === lang ? 700 : 500, color: active === lang ? 'var(--text)' : 'var(--text-2)', cursor: 'pointer' }}>{t(`lang.${lang}`)}</button>
        ))}
      </div>
    </section>
  );
}
