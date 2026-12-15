import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { SELF_MAX, SELF_MIN, SELF_SITES, clampSelf, levelForSelf, setSelfRating, useSelfRating, type SelfSite } from '../rating/self';

const PIECE: IconName[] = ['pawn', 'pawn', 'ghoda', 'ghoda', 'bishop', 'bishop', 'rook', 'rook', 'crown', 'crown'];

/** Onboarding, two quick steps. Step 1: one tap on how much chess you know (two answers finish at once). Step 2: only for people with a rating. */
export default function YourLevel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const self = useSelfRating();
  const [step, setStep] = useState<'who' | 'rating'>('who');
  const [text, setText] = useState<string | null>(null);
  const [site, setSite] = useState<SelfSite | null>(null);
  const shown = text ?? String(self.rating);
  const chosenSite = site ?? self.site;
  const n = Number(shown);
  const valid = Number.isFinite(n) && n >= SELF_MIN && n <= SELF_MAX;
  const level = valid ? levelForSelf(clampSelf(n), chosenSite) : 1;

  async function save(rating: number, s: SelfSite) {
    await setSelfRating(rating, s);
    navigate('/');
  }

  const dots = (
    <div className="ob-dots" aria-hidden="true"><span className={step === 'who' ? 'on' : ''} /><span className={step === 'rating' ? 'on' : ''} /></div>
  );

  if (step === 'who') {
    const options: { id: string; icon: IconName; run: () => void }[] = [
      { id: 'new', icon: 'pawn', run: () => void save(200, 'other') },
      { id: 'moves', icon: 'ghoda', run: () => void save(400, 'other') },
      { id: 'rated', icon: 'rook', run: () => setStep('rating') },
    ];
    return (
      <section className="ob" aria-labelledby="screen-title">
        {dots}
        <h1 id="screen-title" className="center">{t('ob.who.title')}</h1>
        <div className="ob-cards">
          {options.map((o, i) => (
            <button key={o.id} type="button" className="ob-card" style={{ ['--i' as string]: i }} onClick={o.run}>
              <span className="ob-card-art" aria-hidden="true"><Icon name={o.icon} size={44} /></span>
              <span className="grow"><strong>{t(`ob.who.${o.id}`)}</strong><span className="muted small block">{t(`ob.who.${o.id}.sub`)}</span></span>
              <span className="go" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
        <Link className="ob-link" to="/start/check?mode=ten">{t('ob.who.test')}</Link>
      </section>
    );
  }

  return (
    <section className="ob" aria-labelledby="screen-title">
      <button type="button" className="ob-back" onClick={() => setStep('who')}>← {t('ob.back')}</button>
      {dots}
      <h1 id="screen-title" className="center">{t('ob.rating.title')}</h1>

      <div className="rate-hero" aria-hidden="true" style={{ ['--lv' as string]: level }}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`rate-bar${i + 1 === level ? ' on' : i + 1 < level ? ' past' : ''}`} style={{ ['--i' as string]: i }} />
        ))}
        <span className="rate-piece"><span><Icon name={PIECE[level - 1]} size={44} /></span></span>
      </div>

      <form className="ob-form" onSubmit={(e) => { e.preventDefault(); if (valid) void save(n, chosenSite); }}>
        <input className="ob-number" type="number" inputMode="numeric" min={SELF_MIN} max={SELF_MAX} step={50} value={shown} onChange={(e) => setText(e.target.value)} aria-label={t('start.rating.label')} aria-invalid={!valid} />
        <input className="ob-slider" type="range" min={100} max={2800} step={50} value={valid ? clampSelf(n) : 400} onChange={(e) => setText(e.target.value)} aria-label={t('start.rating.label')} />
        <p className="center muted ob-level" role="status">{valid ? t('start.rating.result', { level, name: t(`level.${level}.name`) }) : t('start.rating.invalid', { min: SELF_MIN, max: SELF_MAX })}</p>
        <button type="submit" className="btn" disabled={!valid}>{t('ob.next')}</button>
        <label className="ob-from">
          <span className="muted small">{t('start.rating.from')}</span>
          <select className="input" value={chosenSite} onChange={(e) => setSite(e.target.value as SelfSite)} aria-label={t('start.rating.from')}>
            {SELF_SITES.map((s) => <option key={s} value={s}>{t(`start.site.${s}`)}</option>)}
          </select>
        </label>
      </form>
      <Link className="ob-link" to="/start/import/chesscom">{t('ob.import')}</Link>
    </section>
  );
}
