import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { setSelfRating, SELF_MAX, SELF_MIN, useSelfRating, type SelfSite } from '../rating/self';
import { Sheet } from './Sheet';

const SITES: SelfSite[] = ['chesscom', 'lichess', 'fide', 'other'];
const NAMES: Record<Exclude<SelfSite, 'other'>, string> = { chesscom: 'Chess.com', lichess: 'Lichess', fide: 'FIDE' };

/** Settings: the rating the player gave at the start, open to change. Lessons and puzzles move with it. */
export function RatingRow() {
  const { t } = useTranslation();
  const now = useSelfRating();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [site, setSite] = useState<SelfSite>('chesscom');
  const rating = Number(value);
  const ok = value !== '' && rating >= SELF_MIN && rating <= SELF_MAX;
  const save = async () => {
    await setSelfRating(rating, site);
    setOpen(false);
  };
  return (
    <>
      <div className="list-rows card-rows">
        <button type="button" onClick={() => { setValue(String(now.rating)); setSite(now.site); setOpen(true); }}>
          <Icon name="patang" size={30} /><strong>{t('me.myRating')}</strong><span className="count-chip num">{now.rating}</span>
        </button>
      </div>
      {open && (
        <Sheet title={t('me.myRating')} onClose={() => setOpen(false)}>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok) void save(); }}>
            <p className="muted small" style={{ margin: 0 }}>{t('me.myRating.hint', { min: SELF_MIN, max: SELF_MAX })}</p>
            <input className="input num" type="number" inputMode="numeric" min={SELF_MIN} max={SELF_MAX} value={value} onChange={(e) => setValue(e.target.value)} aria-label={t('me.myRating')} />
            <select className="input" value={site} onChange={(e) => setSite(e.target.value as SelfSite)} aria-label={t('me.myRating.from')}>
              {SITES.map((s) => <option key={s} value={s}>{s === 'other' ? t('me.myRating.other') : NAMES[s]}</option>)}
            </select>
            <button type="submit" className="btn" disabled={!ok}>{t('me.myRating.save')}</button>
          </form>
        </Sheet>
      )}
    </>
  );
}
