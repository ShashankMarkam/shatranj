import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { Avatar } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';
import { Toggle } from '../ui/Toggle';
import { Confirm } from '../ui/Confirm';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { Ico, type IcoName } from '../ui/Ico';
import { useInbox } from '../live/inbox';
import { countryName, isAdmin, send, useApi, when, type ClubDetail, type ClubRow, type Role } from '../clubs/api';
import { ClubForm } from '../clubs/ClubForm';
import { Chat, Posts, Topic } from '../clubs/Talk';
import { Arena, EventList, Match, NewEvent, VoteChess, type EventKind } from '../clubs/Events';
import { RequireAccount } from './RequireAccount';

const url = '/api/clubs';
type View = 'chat' | 'events' | 'members' | 'news' | 'note' | 'forum' | 'topic' | 'match' | 'vote' | 'arena' | 'alerts' | 'invite' | 'settings' | 'log';
const ALERTS = [['news', 1], ['forum', 2], ['events', 4]] as const;

/** Friends to invite, and the link anyone can join with. */
function Invite({ d, reload }: { d: ClubDetail; reload: () => void }) {
  const { t } = useTranslation();
  const inbox = useInbox(true);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const link = d.invite ? `${location.origin}/play/clubs?invite=${d.invite}` : '';
  const members = new Set(d.members.map((m) => m.username));
  const friends = (inbox?.friends ?? []).filter((f) => !members.has(f.username));
  async function invite(username: string) {
    const r = await send(t, url, { action: 'invite', id: d.club.id, username, message });
    setNote(r.error || t('club.invited', { name: username }));
  }
  async function newLink() {
    const r = await send(t, url, { action: 'link', id: d.club.id });
    setNote(r.error);
    reload();
  }
  return (
    <>
      <div className="panel-card">
        {link && <p className="club-link small">{link}</p>}
        <div className="grid2">
          {link && <button type="button" className="btn btn-ico" onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}><Ico name={copied ? 'ok' : 'clipboard'} /><span>{t(copied ? 'club.copied' : 'club.copy')}</span></button>}
          <button type="button" className={link ? 'btn secondary btn-ico' : 'btn btn-ico'} onClick={() => { setCopied(false); void newLink(); }}><Ico name="refresh" /><span>{t(link ? 'club.newLink' : 'club.makeLink')}</span></button>
        </div>
      </div>
      <input className="input" value={message} maxLength={140} placeholder={t('club.message')} aria-label={t('club.message')} onChange={(e) => setMessage(e.target.value)} />
      {note && <p className="muted small" role="status">{note}</p>}
      {friends.length === 0 ? <Empty><p>{t('club.noFriends')}</p></Empty> : (
        <div className="panel">
          {friends.map((f) => (
            <div key={f.username} className="panel-row">
              <Avatar avatar={f.avatar} size={32} /><strong className="grow">{f.displayName || f.username}</strong>
              <button type="button" className="ico-btn" aria-label={t('club.invite')} title={t('club.invite')} onClick={() => void invite(f.username)}><Ico name="invite" size={22} /></button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Members({ d, act }: { d: ClubDetail; act: (body: Record<string, unknown>) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<ClubDetail['members'][number]>();
  const manage = (m: { role: Role }) => m.role !== 'owner' && (d.role === 'owner' || (d.role === 'admin' && m.role !== 'admin'));
  const list = d.members.length ? d.members : d.admins;
  return (
    <>
      {d.requests.length > 0 && (
        <div className="panel">
          {d.requests.map((p) => (
            <div key={p.username} className="panel-row friend-row">
              <Avatar avatar={p.avatar} size={40} />
              <Link className="grow person-link" to={`/u/${p.username}`}><strong>{p.displayName || p.username}</strong><span className="muted small block">{p.message || t('club.wants')}</span></Link>
              <button type="button" className="ico-btn" aria-label={t('friends.accept')} title={t('friends.accept')} onClick={() => act({ action: 'approve', username: p.username })}><Ico name="check" size={22} /></button>
              <button type="button" className="ico-btn" aria-label={t('live.decline')} title={t('live.decline')} onClick={() => act({ action: 'decline', username: p.username })}><Ico name="x" size={22} /></button>
            </div>
          ))}
        </div>
      )}
      <div className="panel">
        {list.map((m) => (
          <div key={m.username} className="panel-row">
            <Avatar avatar={m.avatar} size={40} />
            <Link className="grow person-link" to={`/u/${m.username}`}><strong>{m.displayName || m.username} <Flair id={m.flair} /></strong><span className="muted small block">@{m.username}{m.role !== 'member' ? ` · ${t(`club.role.${m.role}`)}` : ''}</span></Link>
            {manage(m) && <button type="button" className="ico-btn" aria-label={t('club.manage', { name: m.username })} title={t('club.manage', { name: m.username })} onClick={() => setOpen(m)}><Ico name="gear" size={20} /></button>}
          </div>
        ))}
      </div>
      {open && (
        <Sheet title={open.displayName || open.username} onClose={() => setOpen(undefined)}>
          {d.role === 'owner' && (
            <div className="segmented" role="group" aria-label={t('club.roleLabel')}>
              {(['member', 'coordinator', 'admin'] as const).map((r) => (
                <button key={r} type="button" className="seg" aria-pressed={open.role === r} onClick={() => { act({ action: 'role', username: open.username, role: r }); setOpen({ ...open, role: r }); }}>{t(`club.role.${r}`)}</button>
              ))}
            </div>
          )}
          <button type="button" className="btn danger-outline btn-ico" onClick={() => { act({ action: 'remove', username: open.username }); setOpen(undefined); }}><Ico name="userx" /><span>{t('club.kick')}</span></button>
        </Sheet>
      )}
    </>
  );
}

/** Challenge this club with one you run. */
function Challenge({ rival }: { rival: ClubDetail['club'] }) {
  const { t } = useTranslation();
  const [mine] = useApi<{ clubs: ClubRow[] }>(`${url}?mine=1`);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const clubs = (mine?.clubs ?? []).filter((c) => c.runs && c.id !== rival.id);
  if (clubs.length === 0) return null;
  return (
    <>
      <button type="button" className="btn secondary btn-ico" onClick={() => setOpen(true)}><Ico name="swords" /><span>{t(sent ? 'club.sent' : 'club.challenge')}</span></button>
      {open && <NewEvent club={clubs[0].id} from={clubs} rival={{ id: rival.id, name: rival.name, icon: rival.icon }} onDone={() => setSent(true)} onClose={() => setOpen(false)} />}
    </>
  );
}

function ClubBody({ id }: { id: number }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [d, reload] = useApi<ClubDetail>(`${url}?id=${id}`);
  const [more, setMore] = useState(false);
  const [armed, setArmed] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const view = params.get('v') as View | null;
  const item = Number(params.get('x')) || 0;
  const show = (v: View, x = 0) => { setMore(false); setParams(x ? { v, x: String(x) } : { v }, { replace: true }); };

  async function act(body: Record<string, unknown>) {
    const r = await send(t, url, { id, ...body });
    setError(r.error);
    if (!r.error && body.action === 'delete') return navigate('/play/clubs', { replace: true });
    reload();
  }

  if (d === undefined) return <Waiting />;
  if (d === null) return <Empty pose="worried"><p>{t('club.gone')}</p></Empty>;
  const { club, role } = d;
  const open = role !== '' || !club.private;
  const at: View = view ?? (role ? 'chat' : open ? 'events' : 'members');
  const tabs: View[] = role ? ['chat', 'events', 'members'] : ['events', 'members'];
  const facts = [t('club.members', { count: d.count }), countryName(club.country, i18n.language), club.category && t(`club.cat.${club.category}`)].filter(Boolean).join(' · ');
  const rows: [View, IcoName, string, boolean][] = [
    ['forum', 'chat', 'club.forum', role !== ''], ['news', 'send', 'club.news', role !== ''], ['note', 'book', 'club.notes', role !== ''],
    ['alerts', 'info', 'club.alerts', role !== ''], ['invite', 'invite', 'club.invite', isAdmin(role)],
    ['settings', 'edit', 'club.settings', isAdmin(role)], ['log', 'list', 'club.log', isAdmin(role)],
  ];
  return (
    <>
      {/* a part opened from a tab gets the whole screen: its own back link is enough */}
      {(tabs.includes(at) || at === 'settings') && (
        <div className="club-head">
          <Icon name={club.icon as IconName} size={44} />
          <div className="grow"><h2 className="display">{club.name}</h2><p className="muted small">{facts}{club.private && ` · ${t('club.private')}`}</p></div>
          {role && <button type="button" className="ico-btn" aria-label={t('club.more')} title={t('club.more')} onClick={() => setMore(true)}><Ico name="list" /></button>}
        </div>
      )}
      {(!view || view === 'members') && club.description && <p className="club-body">{club.description}</p>}
      {view === 'members' && club.about && <p className="club-body muted">{club.about}</p>}
      {error && <p className="status bad" role="alert">{error}</p>}
      {!role && (
        <>
          {club.private && !d.invited && !d.requested && <input className="input" value={message} maxLength={140} placeholder={t('club.message')} aria-label={t('club.message')} onChange={(e) => setMessage(e.target.value)} />}
          {d.requested
            ? <button type="button" className="btn secondary" onClick={() => void act({ action: 'dismiss' })}>{t('club.withdrawAsk')}</button>
            : <button type="button" className="btn" onClick={() => void act({ action: 'join', message })}>{t(club.private && !d.invited ? 'club.ask' : 'club.join')}</button>}
          <Challenge rival={club} />
        </>
      )}
      {open && tabs.includes(at) && <Segmented<View> label={t('club.title')} value={at} onChange={(v) => show(v)} options={tabs.map((v) => ({ value: v, label: t(`club.tab.${v}`) }))} />}
      {!tabs.includes(at) && <button type="button" className="link-btn club-back" onClick={() => show(at === 'topic' ? 'forum' : at === 'match' || at === 'vote' || at === 'arena' ? 'events' : 'chat')}><Ico name="back" size={18} /> {t(`club.view.${at}`)}</button>}

      {at === 'chat' && role && <Chat club={id} role={role} />}
      {at === 'events' && open && <EventList club={id} role={role} open={(kind: EventKind, x) => show(kind, x)} />}
      {at === 'members' && (
        <>
          <Members d={d} act={(b) => void act(b)} />
          {role && <Link className="btn secondary btn-ico" to={`/play/leaderboard?club=${id}`}><Ico name="list" /><span>{t('club.standings')}</span></Link>}
        </>
      )}
      {(at === 'news' || at === 'note') && role && <Posts key={at} club={id} role={role} kind={at} open={() => undefined} />}
      {at === 'forum' && role && <Posts club={id} role={role} kind="topic" open={(x) => show('topic', x)} />}
      {at === 'topic' && role && <Topic club={id} role={role} topic={item} gone={() => show('forum')} />}
      {at === 'match' && open && <Match club={id} role={role} id={item} back={() => show('events')} />}
      {at === 'vote' && open && <VoteChess club={id} role={role} id={item} back={() => show('events')} />}
      {at === 'arena' && open && <Arena club={id} role={role} id={item} />}
      {at === 'alerts' && role && (
        <div className="panel">
          {ALERTS.map(([k, bit]) => <Toggle key={k} label={t(`club.alert.${k}`)} on={(d.mute & bit) === 0} onChange={(on) => void act({ action: 'prefs', mute: on ? d.mute & ~bit : d.mute | bit })} />)}
        </div>
      )}
      {at === 'invite' && isAdmin(role) && <Invite d={d} reload={reload} />}
      {at === 'settings' && isAdmin(role) && (
        <ClubForm start={club} yes={t('club.save')} error={error} onCancel={() => show('chat')}
          onSave={(p) => void send(t, url, { action: 'settings', id, ...p }).then((r) => { setError(r.error); if (!r.error) { show('chat'); reload(); } })} />
      )}
      {at === 'log' && isAdmin(role) && (d.log.length === 0 ? <Empty><p>{t('club.nothing')}</p></Empty> : (
        <div className="panel">
          {d.log.map((l, i) => <div key={i} className="panel-row slim"><span className="grow">{t(`club.did.${l.action.replace('.', '_')}`, { who: l.actor ?? '?', name: l.target ?? '' })}</span><span className="muted tiny">{when(l.at, i18n.language)}</span></div>)}
        </div>
      ))}

      {more && (
        <Sheet title={club.name} onClose={() => setMore(false)}>
          <div className="panel">
            {rows.filter((r) => r[3]).map(([v, ico, key]) => <button key={v} type="button" className="panel-row slim" onClick={() => show(v)}><Ico name={ico} /><strong className="grow">{t(key)}</strong><Ico name="fwd" /></button>)}
          </div>
          {role === 'owner'
            ? <button type="button" className="btn danger-outline btn-ico" onClick={() => { setMore(false); setArmed(true); }}><Ico name="trash" /><span>{t('club.delete')}</span></button>
            : <button type="button" className="btn danger-outline" onClick={() => { setMore(false); setParams({}, { replace: true }); void act({ action: 'leave' }); }}>{t('club.leave')}</button>}
        </Sheet>
      )}
      {armed && <Confirm title={t('club.delQ', { name: club.name })} body={t('club.delBody')} yes={t('club.delete')} icon="trash" onYes={() => { setArmed(false); void act({ action: 'delete' }); }} onNo={() => setArmed(false)} />}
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
