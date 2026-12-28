import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { Segmented } from '../ui/Segmented';
import { Ico } from '../ui/Ico';
import { PlayStage } from './PlayNav';
import { RequireAccount } from './RequireAccount';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { CATEGORIES, COUNTRIES, countryName, send, useApi, type ClubRow } from '../clubs/api';
import { ClubForm } from '../clubs/ClubForm';
import { IconAction } from '../ui/IconAction';

interface Found { clubs: ClubRow[]; invites: { id: number; name: string; icon: string; message: string }[] }

/** Find a club, answer an invitation, or start your own. */
function ClubsBody() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const link = params.get('invite') ?? '';
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [country, setCountry] = useState('');
  const [making, setMaking] = useState(false);
  const [error, setError] = useState('');
  const [d, again] = useApi<Found>(`/api/clubs?q=${encodeURIComponent(q.trim())}${scope === 'mine' ? '&mine=1' : ''}&category=${category}&country=${country}`);
  const places = COUNTRIES.map((c) => [c, countryName(c, i18n.language)]).sort((a, b) => a[1].localeCompare(b[1]));

  async function join(body: Record<string, unknown>) {
    const r = await send(t, '/api/clubs', { action: 'join', ...body });
    setError(r.error);
    if (!r.error) navigate(`/play/clubs/${String(r.data.id)}`);
  }

  if (making) {
    return <ClubForm yes={t('club.create')} error={error} onCancel={() => { setMaking(false); setError(''); }}
      onSave={(p) => void send(t, '/api/clubs', { action: 'create', ...p }).then((r) => (r.error ? setError(r.error) : navigate(`/play/clubs/${String(r.data.id)}`)))} />;
  }
  return (
    <>
      {link && (
        <div className="panel-card">
          <p><strong>{t('club.linkInvite')}</strong></p>
          <div className="actions">
            <IconAction ico="join" label={t('club.join')} onClick={() => void join({ invite: link })} />
            <IconAction ico="x" quiet label={t('live.decline')} onClick={() => setParams({}, { replace: true })} />
          </div>
        </div>
      )}
      {error && <p className="status bad" role="alert">{error}</p>}
      {d?.invites && d.invites.length > 0 && (
        <div className="panel">
          {d.invites.map((c) => (
            <div key={c.id} className="panel-row friend-row">
              <Icon name={c.icon as IconName} size={28} />
              <Link className="grow person-link" to={`/play/clubs/${c.id}`}><strong>{c.name}</strong><span className="muted small block">{c.message || t('club.invitedYou')}</span></Link>
              <button type="button" className="ico-btn" aria-label={t('club.join')} title={t('club.join')} onClick={() => void join({ id: c.id })}><Ico name="check" size={22} /></button>
              <button type="button" className="ico-btn" aria-label={t('live.decline')} title={t('live.decline')} onClick={() => void send(t, '/api/clubs', { action: 'dismiss', id: c.id }).then(again)}><Ico name="x" size={22} /></button>
            </div>
          ))}
        </div>
      )}
      <Segmented<'all' | 'mine'> swipe label={t('club.title')} value={scope} onChange={setScope} options={[{ value: 'all', name: t('lb.all'), label: <Icon name="globe" size={26} /> }, { value: 'mine', name: t('club.mine'), label: <Icon name="shield" size={26} /> }]} />
      <input className="input" type="search" value={q} maxLength={40} placeholder={t('club.search')} aria-label={t('club.search')} onChange={(e) => setQ(e.target.value)} />
      <div className="grid2">
        <select className="input" aria-label={t('club.category')} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t('club.category')}</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t(`club.cat.${c}`)}</option>)}
        </select>
        <select className="input" aria-label={t('club.country')} value={country} onChange={(e) => setCountry(e.target.value)}>
          <option value="">{t('club.country')}</option>
          {places.map(([c, name]) => <option key={c} value={c}>{name}</option>)}
        </select>
      </div>
      {d === undefined && <Waiting />}
      {d === null && <p className="status bad" role="status">{t('friends.errGeneric')}</p>}
      {d && d.clubs.length === 0 && <Empty><p>{t(scope === 'mine' ? 'club.noneMine' : 'club.none')}</p></Empty>}
      {d && d.clubs.length > 0 && (
        <div className="panel">
          {d.clubs.map((c) => (
            <Link key={c.id} className="panel-row" to={`/play/clubs/${c.id}`}>
              <Icon name={c.icon as IconName} size={28} />
              <span className="grow">
                <strong>{c.name}</strong>
                <span className="muted small block">{[t('club.members', { count: c.members }), c.friends ? t('club.friendsIn', { count: c.friends }) : '', c.private ? t('club.private') : '', c.joined ? t('club.joined') : ''].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="chev"><Ico name="fwd" size={18} /></span>
            </Link>
          ))}
        </div>
      )}
      <div className="actions"><IconAction ico="plus" label={t('club.new')} onClick={() => setMaking(true)} /></div>
    </>
  );
}

export default function Clubs() {
  const { t } = useTranslation();
  return (
    <section>
      <h1 className="sr-only">{t('club.title')}</h1>
      <PlayStage at="clubs">
      <RequireAccount why="clubs"><ClubsBody /></RequireAccount>
      </PlayStage>
    </section>
  );
}
