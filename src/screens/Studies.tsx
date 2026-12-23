import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type StudyRow } from '../progress/db';
import { showDate } from '../progress/dates';
import { TopBack } from '../ui/TopBack';
import { Confirm } from '../ui/Confirm';

/** Analysis you saved from the analysis board, grouped by the collection name you give each one. Stays on this device. */
export default function Studies() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const rows = useLiveQuery(() => db.studies.orderBy('at').reverse().toArray(), []);
  const [editing, setEditing] = useState<number | null>(null);
  const [armed, setArmed] = useState<number | null>(null);
  const groups = new Map<string, StudyRow[]>();
  for (const r of rows ?? []) groups.set(r.collection, [...(groups.get(r.collection) ?? []), r]);
  const names = [...groups.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)));
  const patch = (id: number | undefined, change: Partial<StudyRow>) => id != null && void db.studies.update(id, change);

  return (
    <section className="stack">
      <TopBack to="/analyze" title={t('studies.title')} />
      {rows && rows.length === 0 ? (
        <div className="card stack center">
          <p>{t('studies.empty')}</p>
          <Link className="btn" to="/train/analysis">{t('studies.go')}</Link>
        </div>
      ) : (
        names.map((name) => (
          <div key={name || '-'} className="stack">
            <h2>{name || t('studies.none')}</h2>
            <div className="panel">
              {(groups.get(name) ?? []).map((r) => (
                <div key={r.id} className="stack panel-row study-row">
                  {editing === r.id ? (
                    <>
                      <label className="field">{t('studies.name')}
                        <input className="input" value={r.title} maxLength={60} onChange={(e) => patch(r.id, { title: e.target.value })} />
                      </label>
                      <label className="field">{t('studies.collection')}
                        <input className="input" value={r.collection} maxLength={30} onChange={(e) => patch(r.id, { collection: e.target.value.trim() === '' ? '' : e.target.value })} />
                      </label>
                      <span className="muted small">{t('studies.collectionHint')}</span>
                      <button type="button" className="btn compact" onClick={() => setEditing(null)}>{t('studies.done')}</button>
                    </>
                  ) : (
                    <>
                      <span className="grow"><strong>{r.title}</strong> <span className="muted small block">{t('studies.moves', { count: r.moves.length })} · {showDate(r.at, i18n.language)}</span></span>
                      <span className="row-actions">
                        <button type="button" className="btn compact" onClick={() => navigate(`/train/analysis?study=${r.id}`)}>{t('studies.open')}</button>
                        <button type="button" className="btn secondary compact" onClick={() => setEditing(r.id ?? null)}>{t('studies.edit')}</button>
                        <button type="button" className="btn secondary compact danger" onClick={() => setArmed(r.id ?? null)}>{t('studies.delete')}</button>
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}
      {armed !== null && <Confirm title={t('studies.delQ')} body={t('studies.delBody')} yes={t('studies.delete')} icon="trash" onYes={() => { void db.studies.delete(armed); setArmed(null); }} onNo={() => setArmed(null)} />}
      <p className="muted small center">{t('studies.note')}</p>
    </section>
  );
}
