import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { HATS, OUTFITS, POSES, Sheru, type SheruProps } from '../ui/Sheru';

/** Sheru's character sheet: the five poses, the outfits and the hats, so each can be reviewed before it goes into the lessons. */
function Cell({ label, size = 160, ...p }: SheruProps & { label: string }) {
  return (
    <figure className="sheru-cell">
      <Sheru size={size} {...p} />
      <figcaption className="muted small">{label}</figcaption>
    </figure>
  );
}

export default function SheruSheet() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <TopBack to="/me" title={t('sheru.title')} />
      <p className="muted">{t('sheru.intro')}</p>
      <h2 className="eyebrow">{t('sheru.poses')}</h2>
      <div className="sheru-grid">{POSES.map((o) => <Cell key={o} pose={o} label={t(`sheru.pose.${o}`)} />)}</div>
      <h2 className="eyebrow">{t('sheru.outfits')}</h2>
      <div className="sheru-grid">{OUTFITS.map((o) => <Cell key={o} outfit={o} label={t(`sheru.outfit.${o}`)} />)}</div>
      <h2 className="eyebrow">{t('sheru.hats')}</h2>
      <div className="sheru-grid">{HATS.filter((h) => h !== 'none').map((h) => <Cell key={h} hat={h} pose="playful" label={t(`sheru.hat.${h}`)} />)}</div>
    </section>
  );
}
