import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Segmented } from '../ui/Segmented';
import { Ico } from '../ui/Ico';
import { PlayStage } from './PlayNav';
import { RequireAccount } from './RequireAccount';
import { Empty } from '../ui/Empty';

interface Club { id: number; name: string; description: string; members: number; joined: boolean }
const post = (body: unknown) => fetch('/api/clubs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Find a club, or start your own. */
function ClubsBody() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [q, setQ] = useState('');
  const [got, setGot] = useState<{ key: string; clubs: Club[] | null } | null>(null);
  const [making, setMaking] = useState(false);
  const [name, setName] = useState('');
  const [about, setAbout] = useState('');
  const [error, setError] = useState('');
  const key = `${scope}/${q.trim().toLowerCase()}`;
  const load = useCallback(() => {
    void fetch(`/api/clubs?q=${encodeURIComponent(q.trim())}${scope === 'mine' ? '&mine=1' : ''}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ clubs: Club[] }>) : null))
      .catch(() => null)
      .then((d) => setGot({ key, clubs: d?.clubs ?? null }));
  }, [q, scope, key]);
  useEffect(() => { const w = setTimeout(load, 250); return () => clearTimeout(w); }, [load]);

  async function create() {
    setError('');
    try {
      const r = await post({ action: 'create', name, description: about });
      if (r.ok) return navigate(`/play/clubs/${((await r.json()) as { id: number }).id}`);
      setError(t(r.status === 409 ? 'club.errTaken' : r.status === 429 ? 'club.errLimit' : r.status === 400 ? 'club.errName' : 'friends.errGeneric'));
    } catch {
      setError(t('friends.errGeneric'));
    }
  }
  const clubs = got?.key === key ? got.clubs : undefined;

  return (
    <>
      <Segmented<'all' | 'mine'> label={t('club.title')} value={scope} onChange={setScope} options={[{ value: 'all', label: t('lb.all') }, { value: 'mine', label: t('club.mine') }]} />
      <input className="input" type="search" value={q} maxLength={30} placeholder={t('club.search')} aria-label={t('club.search')} onChange={(e) => setQ(e.target.value)} />
      {clubs === undefined && <p className="muted center">{t('lb.loading')}</p>}
      {clubs === null && <p className="status bad" role="status">{t('friends.errGeneric')}</p>}
      {clubs && clubs.length === 0 && <Empty><p>{t(scope === 'mine' ? 'club.noneMine' : 'club.none')}</p></Empty>}
      {clubs && clubs.length > 0 && (
        <div className="panel">
          {clubs.map((c) => (
            <Link key={c.id} className="panel-row" to={`/play/clubs/${c.id}`}>
              <Icon name="person" size={36} />
              <span className="grow">
                <strong>{c.name}</strong>
                <span className="muted small block">{t('club.members', { count: c.members })}{c.joined ? ` · ${t('club.joined')}` : ''}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
      )}
      {making ? (
        <div className="panel-card">
          <label className="field">{t('club.name')}<input className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">{t('club.about')}<input className="input" value={about} maxLength={120} onChange={(e) => setAbout(e.target.value)} /></label>
          <p className="muted small">{t('club.public')}</p>
          {error && <p className="status bad" role="status">{error}</p>}
          <div className="grid2">
            <button type="button" className="btn" disabled={name.trim().length < 3} onClick={() => void create()}>{t('club.create')}</button>
            <button type="button" className="btn secondary" onClick={() => setMaking(false)}>{t('club.cancel')}</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn secondary btn-ico" onClick={() => setMaking(true)}><Ico name="plus" /><span>{t('club.new')}</span></button>
      )}
    </>
  );
}

export default function Clubs() {
  const { t } = useTranslation();
  return (
    <section>
      <h1 className="sr-only">{t('club.title')}</h1>
      <PlayStage at="clubs">
      <RequireAccount><ClubsBody /></RequireAccount>
      </PlayStage>
    </section>
  );
}
