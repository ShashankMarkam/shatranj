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
import { IconAction } from '../ui/IconAction';
import { Chat, Posts, Topic } from '../clubs/Talk';
import { Arena, EventList, Match, NewEvent, VoteChess, type EventKind } from '../clubs/Events';
import { RequireAccount } from './RequireAccount';

const url = '/api/clubs';
type View = 'chat' | 'events' | 'members' | 'news' | 'note' | 'forum' | 'topic' | 'match' | 'vote' | 'arena' | 'alerts' | 'invite' | 'settings' | 'log';
const TAB_ICON: Partial<Record<View, IcoName>> = { chat: 'chat', events: 'calendar', members: 'users' };
const ALERTS = [['news', 1], ['forum', 2], ['events', 4]] as const;

/** Friends to invite, and the link anyone can join with. */
function Invite({ d, reload }: { d: ClubDetail; reload: () => void }) {
  const { t } = useTranslation();
  const inbox = useInbox(true);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [replacing, setReplacing] = useState(false);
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
        <div className="actions">
          {link && <IconAction ico={copied ? 'ok' : 'clipboard'} label={t(copied ? 'club.copied' : 'club.copy')} onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))} />}
          <IconAction ico={link ? 'refresh' : 'plus'} quiet={link !== ''} label={t(link ? 'club.newLink' : 'club.makeLink')} onClick={() => (link ? setReplacing(true) : void newLink())} />
        </div>
      </div>
      {replacing && <Confirm title={t('club.newLinkQ')} body={t('club.newLinkBody')} yes={t('club.newLink')} icon="refresh" onYes={() => { setReplacing(false); setCopied(false); void newLink(); }} onNo={() => setReplacing(false)} />}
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
  const [kick, setKick] = useState<ClubDetail['members'][number]>();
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
          <button type="button" className="btn danger-outline icon-only" aria-label={t('club.kick')} title={t('club.kick')} onClick={() => { setKick(open); setOpen(undefined); }}><Ico name="userx" size={24} /></button>
        </Sheet>
      )}
      {kick && <Confirm title={t('club.kickQ', { name: kick.displayName || kick.username })} body={t('club.kickBody')} yes={t('club.kick')} icon="userx" onYes={() => { act({ action: 'remove', username: kick.username }); setKick(undefined); }} onNo={() => setKick(undefined)} />}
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
      <IconAction ico={sent ? 'ok' : 'swords'} quiet label={t(sent ? 'club.sent' : 'club.challenge')} onClick={() => setOpen(true)} />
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

  if (d === undefined) return <><TopBack to="/play/clubs" title={t('club.title')} /><Waiting /></>;
  if (d === null) return <><TopBack to="/play/clubs" title={t('club.title')} /><Empty pose="worried"><p>{t('club.gone')}</p></Empty></>;
  const { club, role } = d;
  const open = role !== '' || !club.private;
  const at: View = view ?? (role ? 'chat' : open ? 'events' : 'members');
  const tabs: View[] = role ? ['chat', 'events', 'members'] : ['events', 'members'];
  const facts = [t('club.members', { count: d.count }), countryName(club.country, i18n.language), club.category && t(`club.cat.${club.category}`), club.private && t('club.private')].filter(Boolean).join(' · ');
  const rows: [View, IcoName, string, boolean][] = [
    ['forum', 'chat', 'club.forum', role !== ''], ['news', 'send', 'club.news', role !== ''], ['note', 'book', 'club.notes', role !== ''],
    ['alerts', 'info', 'club.alerts', role !== ''], ['invite', 'invite', 'club.invite', isAdmin(role)],
    ['settings', 'edit', 'club.settings', isAdmin(role)], ['log', 'list', 'club.log', isAdmin(role)],
  ];
  const up: View = at === 'topic' ? 'forum' : at === 'match' || at === 'vote' || at === 'arena' ? 'events' : 'chat';
  return (
    <div className={at === 'chat' && role ? 'club-page fill' : 'club-page'}>
      {tabs.includes(at) ? (
        <TopBack to="/play/clubs" title={
          <span className="club-title">
            <Icon name={club.icon as IconName} size={36} />
            <span><strong>{club.name}</strong><small className="muted">{facts}</small></span>
          </span>
        }>
          {role && <button type="button" className="ico-btn" aria-label={t('club.more')} title={t('club.more')} onClick={() => setMore(true)}><Ico name="list" /></button>}
        </TopBack>
      ) : <TopBack onBack={() => show(up)} title={t(`club.view.${at}`)} />}
      {open && tabs.includes(at) && (
        <Segmented<View> label={t('club.title')} value={at} onChange={(v) => show(v)}
          options={tabs.map((v) => ({ value: v, name: t(`club.tab.${v}`), label: <Ico name={TAB_ICON[v]!} size={24} /> }))} />
      )}
      {(at === 'members' || !role) && club.description && <p className="club-body">{club.description}</p>}
      {at === 'members' && club.about && <p className="club-body muted">{club.about}</p>}
      {error && <p className="status bad" role="alert">{error}</p>}
      {!role && (
        <>
          {club.private && !d.invited && !d.requested && <input className="input" value={message} maxLength={140} placeholder={t('club.message')} aria-label={t('club.message')} onChange={(e) => setMessage(e.target.value)} />}
          {d.requested && <p className="muted small center">{t('club.requestSent')}</p>}
          <div className="actions">
            {d.requested
              ? <IconAction ico="x" quiet label={t('club.withdrawAsk')} onClick={() => void act({ action: 'dismiss' })} />
              : <IconAction ico={club.private && !d.invited ? 'send' : 'join'} label={t(club.private && !d.invited ? 'club.ask' : 'club.join')} onClick={() => void act({ action: 'join', message })} />}
            <Challenge rival={club} />
          </div>
        </>
      )}

      {at === 'chat' && role && <Chat club={id} role={role} />}
      {at === 'events' && open && <EventList club={id} role={role} open={(kind: EventKind, x) => show(kind, x)} />}
      {at === 'members' && (
        <>
          <Members d={d} act={(b) => void act(b)} />
          {role && <div className="actions"><IconAction ico="medal" quiet label={t('club.standings')} to={`/play/leaderboard?club=${id}`} /></div>}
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
            {role === 'owner'
              ? <button type="button" className="panel-row slim danger" onClick={() => { setMore(false); setArmed(true); }}><Ico name="trash" /><strong className="grow">{t('club.delete')}</strong></button>
              : <button type="button" className="panel-row slim danger" onClick={() => { setMore(false); setParams({}, { replace: true }); void act({ action: 'leave' }); }}><Ico name="door" /><strong className="grow">{t('club.leave')}</strong></button>}
          </div>
        </Sheet>
      )}
      {armed && <Confirm title={t('club.delQ', { name: club.name })} body={t('club.delBody')} yes={t('club.delete')} icon="trash" onYes={() => { setArmed(false); void act({ action: 'delete' }); }} onNo={() => setArmed(false)} />}
    </div>
  );
}

export default function Club() {
  const { t } = useTranslation();
  const id = Number(useParams().id);
  return (
    <section className="stack">
      <h1 className="sr-only">{t('club.title')}</h1>
      <RequireAccount why="clubs"><ClubBody id={id} /></RequireAccount>
    </section>
  );
}
