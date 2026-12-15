import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { SELF_MAX, SELF_MIN, SELF_SITES, clampSelf, levelForSelf, setSelfRating, useSelfRating, type SelfSite } from '../rating/self';

const STEP = 100;
const PIECE: IconName[] = ['pawn', 'pawn', 'ghoda', 'ghoda', 'bishop', 'bishop', 'rook', 'rook', 'crown', 'crown'];

/** The first step: say what your rating is. One number, one button; the other ways hide behind "More ways". */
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
  const level = valid ? levelForSelf(clampSelf(n), chosenSite) : 1;
  const bump = (d: number) => setText(String(clampSelf((valid ? n : self.rating) + d)));

  async function save(rating: number, s: SelfSite) {
    await setSelfRating(rating, s);
    navigate('/');
  }

  return (
    <section className="rate" aria-labelledby="screen-title">
      <h1 id="screen-title" className="center">{t('start.rating.title')}</h1>

      <div className="rate-hero" aria-hidden="true" style={{ ['--lv' as string]: level }}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`rate-bar${i + 1 === level ? ' on' : i + 1 < level ? ' past' : ''}`} style={{ ['--i' as string]: i }} />
        ))}
        <span className="rate-piece"><span><Icon name={PIECE[level - 1]} size={44} /></span></span>
      </div>
      <p className="center rate-level" role="status">{valid ? t('start.rating.result', { level, name: t(`level.${level}.name`) }) : t('start.rating.invalid', { min: SELF_MIN, max: SELF_MAX })}</p>

      <form className="rate-form" onSubmit={(e) => { e.preventDefault(); if (valid) void save(n, chosenSite); }}>
        <div className="rate-stepper">
          <button type="button" className="icon-btn" aria-label={t('start.rating.less')} onClick={() => bump(-STEP)}>−</button>
          <input className="input rate-input" type="number" inputMode="numeric" min={SELF_MIN} max={SELF_MAX} step={STEP} value={shown} onChange={(e) => setText(e.target.value)} aria-label={t('start.rating.label')} aria-invalid={!valid} />
          <button type="button" className="icon-btn" aria-label={t('start.rating.more')} onClick={() => bump(STEP)}>+</button>
        </div>
        <label className="rate-from">
          <span className="muted small">{t('start.rating.from')}</span>
          <select className="input" value={chosenSite} onChange={(e) => setSite(e.target.value as SelfSite)}>
            {SELF_SITES.map((s) => <option key={s} value={s}>{t(`start.site.${s}`)}</option>)}
          </select>
        </label>
        <button type="submit" className="btn" disabled={!valid}>{t('start.rating.go')}</button>
      </form>

      <details className="rate-more">
        <summary>{t('start.more')}</summary>
        <div className="stack">
          <Link className="chip" to="/start/import/chesscom">{t('screen.start.chesscom')}</Link>
          <Link className="chip" to="/start/import/lichess">{t('screen.start.lichess')}</Link>
          <Link className="chip" to="/start/check?mode=ten">{t('screen.start.test')}</Link>
          <button type="button" className="chip" onClick={() => void save(200, 'other')}>{t('screen.start.new')}</button>
        </div>
      </details>
    </section>
  );
}
