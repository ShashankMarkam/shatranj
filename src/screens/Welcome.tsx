import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../app/LanguagePicker';
import { Icon, type IconName } from '../app/Icon';
import { db } from '../progress/db';
import { accountsEnabled, showSignIn, useAccount } from '../sync/account';

export const INTRO_KEY = 'shatranj-intro';
const FEATURES: { k: string; icon: IconName }[] = [
  { k: 'learn', icon: 'kamal' },
  { k: 'train', icon: 'fork' },
  { k: 'play', icon: 'ghoda' },
  { k: 'keep', icon: 'stamp' },
];
const TOTAL = FEATURES.length + 1;

/** First screen for someone who is not signed in: swipeable slides about the app, with sign-in pinned underneath. */
export default function Welcome() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signedIn, status } = useAccount();
  const [fresh] = useState(!signedIn);
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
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

  const goTo = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });

  return (
    <section className="welcome">
      <div className="slides" ref={track} onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        <article className="slide" aria-roledescription="slide" aria-label={t('welcome.slide', { n: 1, total: TOTAL })}>
          <img className="logo" src="/icons/logo.svg" alt="" />
          <h1 className="center">{t('app.name')}</h1>
          <p className="center muted">{t('app.pitch')}</p>
          <div className="slide-lang"><LanguagePicker /></div>
        </article>
        {FEATURES.map((f, i) => (
          <article key={f.k} className="slide" aria-roledescription="slide" aria-label={t('welcome.slide', { n: i + 2, total: TOTAL })}>
            <span className="slide-art" aria-hidden="true"><Icon name={f.icon} size={84} width={3} /></span>
            <h2 className="center">{t(`welcome.${f.k}.h`)}</h2>
            <p className="center muted">{t(`welcome.${f.k}.p`)}</p>
          </article>
        ))}
      </div>
      <div className="welcome-foot">
        <div className="dots" role="tablist" aria-label={t('welcome.slides')}>
          {Array.from({ length: TOTAL }, (_, i) => (
            <button key={i} type="button" role="tab" aria-selected={index === i} aria-label={t('welcome.slide', { n: i + 1, total: TOTAL })} className={index === i ? 'on' : ''} onClick={() => goTo(i)} />
          ))}
        </div>
        {signedIn
          ? <button type="button" className="btn" onClick={() => void leave()}>{t('screen.welcome.continue')}</button>
          : (
            <>
              {accountsEnabled && <div className="signin-slot" ref={button} />}
              <button type="button" className="btn secondary" onClick={() => void leave()}>{t('welcome.later')}</button>
              {accountsEnabled && <p className="muted small center">{t('welcome.note')}</p>}
            </>
          )}
      </div>
    </section>
  );
}
