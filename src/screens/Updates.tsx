import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { UPDATES, updateKey } from '../content/updates';
import { showDate } from '../progress/dates';
import en from '../i18n/updates.en.json';
import hi from '../i18n/updates.hi.json';

const STEP = 5;

/** What's new: the latest releases, older ones on request. The texts live in their own files, so only this page downloads them. */
export default function Updates() {
  const { t, i18n } = useTranslation();
  const [limit, setLimit] = useState(STEP);
  const text = (i18n.language.startsWith('hi') ? hi : en) as Record<string, string>;
  return (
    <div className="stack doc">
      <TopBack to="/me?tab=settings" title={t('updates.title')} />
      <div className="stack">
      {UPDATES.slice(0, limit).map((u) => (
        <details key={u.version} className="card upd" open={u === UPDATES[0]}>
          <summary><strong>{text[`${updateKey(u.version)}.title`]}</strong><span className="muted small num">{u.version} · {showDate(u.date, i18n.language)}</span></summary>
          <ul>
            {Array.from({ length: u.items }, (_, i) => <li key={i}>{text[`${updateKey(u.version)}.${i + 1}`]}</li>)}
          </ul>
        </details>
      ))}
      </div>
      {UPDATES.length > limit && <button type="button" className="btn secondary" onClick={() => setLimit(limit + 2 * STEP)}>{t('common.more')}</button>}
    </div>
  );
}
