import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { GLASSES, HANDS, HATS, MOODS, OUTFITS, PROPS, Sheru, type SheruProps } from '../ui/Sheru';

/** Sheru's character sheet: every expression, outfit, accessory, prop and gesture, so each can be reviewed before it goes into the lessons. */
function Cell({ label, size = 150, ...p }: SheruProps & { label: string }) {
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
      <h2 className="eyebrow">{t('sheru.moods')}</h2>
      <div className="sheru-grid">{MOODS.map((m) => <Cell key={m} mood={m} label={t(`sheru.mood.${m}`)} />)}</div>
      <h2 className="eyebrow">{t('sheru.outfits')}</h2>
      <div className="sheru-grid">{OUTFITS.map((o) => <Cell key={o} outfit={o} mood="proud" label={t(`sheru.outfit.${o}`)} />)}</div>
      <h2 className="eyebrow">{t('sheru.accessories')}</h2>
      <div className="sheru-grid">
        {GLASSES.filter((g) => g !== 'none').map((g) => <Cell key={g} glasses={g} label={t(`sheru.glasses.${g}`)} />)}
        {HATS.filter((h) => h !== 'none').map((h) => <Cell key={h} hat={h} label={t(`sheru.hat.${h}`)} />)}
        <Cell scarf label={t('sheru.scarf')} />
        <Cell scarf glasses="on" hat="cap" outfit="winter" mood="cheer" label={t('sheru.winterSet')} />
      </div>
      <h2 className="eyebrow">{t('sheru.props')}</h2>
      <div className="sheru-grid">{PROPS.filter((p) => p !== 'none').map((p) => <Cell key={p} prop={p} glasses="on" label={t(`sheru.prop.${p}`)} />)}</div>
      <h2 className="eyebrow">{t('sheru.hands')}</h2>
      <div className="sheru-grid">{HANDS.filter((h) => h !== 'none').map((h) => <Cell key={h} hand={h} mood="wink" label={t(`sheru.hand.${h}`)} />)}</div>
    </section>
  );
}
