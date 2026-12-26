import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type StudyRow } from '../progress/db';
import { showDate } from '../progress/dates';
import { fromMoves, lineOf } from '../chess/tree';
import { fenAfter } from '../chess/moves';
import { MiniBoard } from '../openings/MiniBoard';
import { TopBack } from '../ui/TopBack';
import { LastBoard } from '../ui/PuzzleSays';
import { Confirm } from '../ui/Confirm';
import { Ico } from '../ui/Ico';
import { Sheet } from '../ui/Sheet';

const lastBoard = (r: StudyRow) => lineOf(fromMoves(r.start, r.moves), []).twigs.reduce((fen, x) => fenAfter(fen, x.uci) ?? fen, r.start).split(' ')[0];

/** Analysis you saved from the analysis board, grouped by the collection name you give each one. Stays on this device. */
export default function Studies() {
  const { t, i18n } = useTranslation();
  const rows = useLiveQuery(() => db.studies.orderBy('at').reverse().toArray(), []);
  const [editing, setEditing] = useState<StudyRow | null>(null);
  const [look, setLook] = useState<number>();
  const [armed, setArmed] = useState<number | null>(null);
  const groups = new Map<string, StudyRow[]>();
  for (const r of rows ?? []) groups.set(r.collection, [...(groups.get(r.collection) ?? []), r]);
  const names = [...groups.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)));

  const beside = rows?.find((r) => r.id === look) ?? rows?.[0];
  return (<>
    <LastBoard fen={beside && `${lastBoard(beside)} w`} />
    <section className="stack lib">
      <TopBack to="/analyze" title={t('studies.title')} />
      {rows && rows.length === 0 ? (
        <div className="card stack center">
          <p>{t('studies.empty')}</p>
          <Link className="btn" to="/train/analysis">{t('studies.go')}</Link>
        </div>
      ) : (
        names.map((name) => (
          <div key={name || '-'}>
            {names.length > 1 && <h2 className="coach-h">{name || t('studies.none')}</h2>}
            <ul className="g-list gh">
              {(groups.get(name) ?? []).map((r) => (
                <li key={r.id}>
                  <Link className="g-open" to={`/train/analysis?study=${r.id}`} onPointerEnter={() => setLook(r.id)} onFocus={() => setLook(r.id)}>
                    <MiniBoard board={lastBoard(r)} flip={false} />
                    <span className="grow"><strong>{r.title}</strong><span className="muted small">{t('studies.moves', { count: Math.ceil(r.moves.length / 2) })} · {showDate(r.at, i18n.language, { day: 'numeric', month: 'short' })}</span></span>
                  </Link>
                  <button type="button" className="ico-btn" aria-label={t('studies.edit')} title={t('studies.edit')} onClick={() => setEditing(r)}><Ico name="edit" /></button>
                  <button type="button" className="ico-btn" aria-label={t('studies.delete')} title={t('studies.delete')} onClick={() => setArmed(r.id ?? null)}><Ico name="trash" /></button>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      {editing && (
        <Sheet title={t('studies.edit')} onClose={() => setEditing(null)}>
          <label className="field">{t('studies.name')}
            <input className="input" value={editing.title} maxLength={60} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
          </label>
          <label className="field">{t('studies.collection')}
            <input className="input" list="collections" value={editing.collection} maxLength={30} onChange={(e) => setEditing({ ...editing, collection: e.target.value })} />
          </label>
          <datalist id="collections">{names.filter(Boolean).map((n) => <option key={n} value={n} />)}</datalist>
          <button type="button" className="btn" onClick={() => { void db.studies.update(editing.id!, { title: editing.title.trim() || t('studies.position'), collection: editing.collection.trim() }); setEditing(null); }}>{t('studies.save')}</button>
        </Sheet>
      )}
      {armed !== null && <Confirm title={t('studies.delQ')} body={t('studies.delBody')} yes={t('studies.delete')} icon="trash" onYes={() => { void db.studies.delete(armed); setArmed(null); }} onNo={() => setArmed(null)} />}
      {!!rows?.length && <p className="muted small center">{t('studies.note')}</p>}
    </section>
  </>);
}
