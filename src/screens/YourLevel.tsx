import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { SELF_MAX, SELF_MIN, SELF_SITES, clampSelf, levelForSelf, setSelfRating, useSelfRating, type SelfSite } from '../rating/self';

/** The first step: say what your rating is. Guided learning, Train and Today then start from that level. */
export default function YourLevel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const self = useSelfRating();
  const [text, setText] = useState<string | null>(null);
  const [site, setSite] = useState<SelfSite | null>(null);
  const shown = text ?? String(self.rating);
  const chosenSite = site ?? self.site;
  const n = Number(shown);
  const valid = Number.isFinite(n) && n >= SELF_MIN && n <= SELF_MAX;
  const level = valid ? levelForSelf(clampSelf(n), chosenSite) : null;

  async function save(rating: number, s: SelfSite) {
    await setSelfRating(rating, s);
    navigate('/');
  }

  return (
    <section className="stack" aria-labelledby="screen-title">
      <h1 id="screen-title">{t('start.rating.title')}</h1>
      <p className="muted">{t('start.rating.intro')}</p>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (valid) void save(n, chosenSite); }}>
        <label className="field">
          <span className="field-label">{t('start.rating.label')}</span>
          <input className="input" type="number" inputMode="numeric" min={SELF_MIN} max={SELF_MAX} step={50} value={shown} onChange={(e) => setText(e.target.value)} aria-invalid={!valid} />
        </label>
        <div className="field">
          <span className="field-label" id="site-label">{t('start.rating.from')}</span>
          <div role="group" aria-labelledby="site-label" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SELF_SITES.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={s === chosenSite} onClick={() => setSite(s)}>{t(`start.site.${s}`)}</button>
            ))}
          </div>
        </div>
        <p className="muted small" role="status">{valid ? t('start.rating.result', { level, name: t(`level.${level}.name`) }) : t('start.rating.invalid', { min: SELF_MIN, max: SELF_MAX })}</p>
        <button type="submit" className="btn" disabled={!valid}>{t('start.rating.go')}</button>
        <p className="muted small">{t('start.rating.both')}</p>
      </form>
      <h2>{t('start.more')}</h2>
      <Link className="choice" to="/start/import/chesscom">
        <span className="choice-title">{t('screen.start.chesscom')}</span>
        <span className="muted small">{t('screen.start.importHint')}</span>
      </Link>
      <Link className="choice" to="/start/import/lichess">
        <span className="choice-title">{t('screen.start.lichess')}</span>
        <span className="muted small">{t('screen.start.importHint')}</span>
      </Link>
      <Link className="choice" to="/start/check?mode=ten">
        <span className="choice-title">{t('screen.start.test')}</span>
        <span className="muted small">{t('screen.start.testHint')}</span>
      </Link>
      <button type="button" className="choice" onClick={() => void save(200, 'other')}>
        <span className="choice-title">{t('screen.start.new')}</span>
        <span className="muted small">{t('screen.start.newHint')}</span>
      </button>
    </section>
  );
}
