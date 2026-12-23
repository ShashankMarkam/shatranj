import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Toggle } from '../ui/Toggle';
import { IconAction } from '../ui/IconAction';
import { CATEGORIES, CLUB_ICONS, COUNTRIES, countryName, type ClubProfile } from './api';

const BLANK: ClubProfile = { name: '', description: '', about: '', icon: 'person', category: '', country: '', private: false };

/** The same form starts a club and changes one. */
export function ClubForm({ start = BLANK, yes, error, onSave, onCancel }: { start?: ClubProfile; yes: string; error: string; onSave: (p: ClubProfile) => void; onCancel: () => void }) {
  const { t, i18n } = useTranslation();
  const [p, setP] = useState<ClubProfile>(start);
  const set = <K extends keyof ClubProfile>(k: K, v: ClubProfile[K]) => setP((o) => ({ ...o, [k]: v }));
  const places = COUNTRIES.map((c) => [c, countryName(c, i18n.language)]).sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <form className="panel-card club-form" onSubmit={(e) => { e.preventDefault(); onSave(p); }}>
      <label className="field">{t('club.name')}<input className="input" value={p.name} maxLength={40} onChange={(e) => set('name', e.target.value)} /></label>
      <div className="club-icons" role="radiogroup" aria-label={t('club.icon')}>
        {CLUB_ICONS.map((i, n) => (
          <button key={i} type="button" role="radio" aria-checked={p.icon === i} aria-label={`${t('club.icon')} ${n + 1}`} onClick={() => set('icon', i)}><Icon name={i} size={28} /></button>
        ))}
      </div>
      <label className="field">{t('club.about')}<textarea className="input" rows={2} value={p.description} maxLength={500} onChange={(e) => set('description', e.target.value)} /></label>
      <label className="field">{t('club.inside')}<textarea className="input" rows={2} value={p.about} maxLength={500} onChange={(e) => set('about', e.target.value)} /></label>
      <div className="grid2">
        <select className="input" aria-label={t('club.category')} value={p.category} onChange={(e) => set('category', e.target.value)}>
          <option value="">{t('club.category')}</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t(`club.cat.${c}`)}</option>)}
        </select>
        <select className="input" aria-label={t('club.country')} value={p.country} onChange={(e) => set('country', e.target.value)}>
          <option value="">{t('club.country')}</option>
          {places.map(([c, name]) => <option key={c} value={c}>{name}</option>)}
        </select>
      </div>
      <div className="panel"><Toggle label={t('club.private')} sub={t('club.privateNote')} on={p.private} onChange={(v) => set('private', v)} /></div>
      <p className="muted small">{t('club.public')}</p>
      {error && <p className="status bad" role="alert">{error}</p>}
      <div className="actions">
        <IconAction submit ico="check" label={yes} disabled={p.name.trim().length < 3} />
        <IconAction ico="x" quiet label={t('club.cancel')} onClick={onCancel} />
      </div>
    </form>
  );
}
