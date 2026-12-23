import { Waiting } from '../ui/Waiting';
import { Flair } from '../profile/Flair';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../profile/profile';
import { TopBack } from '../ui/TopBack';
import { RequireAccount } from './RequireAccount';
import { Empty } from '../ui/Empty';
import { Confirm } from '../ui/Confirm';

interface Detail { club: { id: number; name: string; description: string; owner: string }; mine: boolean; joined: boolean; members: { username: string; displayName: string; avatar: string; flair?: string; owner: boolean }[] }
const post = (body: unknown) => fetch('/api/clubs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** One club: who is in it, and join, leave or delete. */
function ClubBody({ id }: { id: number }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [d, setD] = useState<Detail | null | undefined>(undefined);
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    void fetch(`/api/clubs?id=${id}`).then((r) => (r.ok ? (r.json() as Promise<Detail>) : null)).catch(() => null).then(setD);
  }, [id]);
  useEffect(() => { const w = setTimeout(load, 0); return () => clearTimeout(w); }, [load]);

  async function act(action: 'join' | 'leave' | 'delete') {
    setError('');
    setArmed(false);
    try {
      const r = await post({ action, id });
      if (!r.ok) setError(t(r.status === 429 ? 'club.errLimit' : r.status === 409 ? 'club.errFull' : 'friends.errGeneric'));
      else if (action === 'delete') return navigate('/play/clubs', { replace: true });
    } catch {
      setError(t('friends.errGeneric'));
    }
    load();
  }

  if (d === undefined) return <Waiting />;
  if (d === null) return <Empty pose="worried"><p>{t('club.gone')}</p></Empty>;
  return (
    <>
      <div className="panel-card">
        <h2 className="display" style={{ fontSize: 24 }}>{d.club.name}</h2>
        {d.club.description && <p>{d.club.description}</p>}
        <p className="muted small">{t('club.members', { count: d.members.length })}{d.club.owner && ` · ${t('club.owner', { name: d.club.owner })}`}</p>
        {error && <p className="status bad" role="status">{error}</p>}
        {d.mine ? (
          <button type="button" className="btn secondary danger" onClick={() => setArmed(true)}>{t('club.delete')}</button>
        ) : d.joined ? (
          <button type="button" className="btn secondary" onClick={() => void act('leave')}>{t('club.leave')}</button>
        ) : (
          <button type="button" className="btn" onClick={() => void act('join')}>{t('club.join')}</button>
        )}
      </div>
      {armed && <Confirm title={t('club.delQ', { name: d.club.name })} body={t('club.delBody')} yes={t('club.delete')} icon="trash" onYes={() => void act('delete')} onNo={() => setArmed(false)} />}
      <div className="panel">
        {d.members.map((m) => (
          <div key={m.username} className="panel-row">
            <Avatar avatar={m.avatar} size={40} />
            <span className="grow"><strong>{m.displayName || m.username} <Flair id={m.flair} /></strong><span className="muted small block">@{m.username}{m.owner ? ` · ${t('club.ownerTag')}` : ''}</span></span>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Club() {
  const { t } = useTranslation();
  const id = Number(useParams().id);
  return (
    <section className="stack">
      <TopBack to="/play/clubs" title={t('club.title')} />
      <RequireAccount why="clubs"><ClubBody id={id} /></RequireAccount>
    </section>
  );
}
