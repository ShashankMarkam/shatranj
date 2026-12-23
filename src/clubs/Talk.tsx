import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { Ico } from '../ui/Ico';
import { Confirm } from '../ui/Confirm';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { isAdmin, send, useApi, when, type Person, type Role } from './api';

interface Post extends Person { id: number; kind: string; title: string; body: string; at: number; replies: number; mine: boolean }
interface Feed { posts: Post[] }
type Kind = 'news' | 'note' | 'topic';
const url = '/api/club-posts';

/**
 * One message, with delete (yours, or any for an admin) and report (anyone else's). In chat it is a bubble, yours on the
 * right, and the two buttons wait until you tap it. `follow`: the one above is from the same person.
 */
function Message({ post, club, role, onGone, bubble = false, follow = false }: { post: Post; club: number; role: Role; onGone: () => void; bubble?: boolean; follow?: boolean }) {
  const { t, i18n } = useTranslation();
  const [ask, setAsk] = useState<'' | 'delete' | 'report'>('');
  const [note, setNote] = useState('');
  async function go() {
    const what = ask;
    setAsk('');
    const r = what === 'delete' ? await send(t, url, { club, delete: post.id }) : await send(t, '/api/report', { postId: post.id, reason: 'abuse' });
    setNote(r.error || (what === 'report' ? t('report.reported') : ''));
    if (what === 'delete' && !r.error) onGone();
  }
  const mine = bubble && post.mine;
  const time = bubble ? new Date(post.at).toLocaleTimeString(i18n.language, { hour: 'numeric', minute: '2-digit' }) : when(post.at, i18n.language);
  return (
    <article className={['club-msg', bubble && 'chatline', mine && 'own', follow && 'again'].filter(Boolean).join(' ')} tabIndex={bubble ? 0 : undefined}>
      {!mine && (follow ? <span className="club-gap" /> : <Avatar avatar={post.avatar} size={32} />)}
      <div className="club-text">
        {!mine && !follow && <p className="small"><Link className="person-link" to={`/u/${post.username}`}><strong>{post.displayName || post.username}</strong> <Flair id={post.flair} /></Link></p>}
        {post.title && <p><strong>{post.title}</strong></p>}
        <p className="club-body">{post.body}</p>
        <span className="club-time">{time}</span>
        {note && <p className="muted tiny" role="status">{note}</p>}
      </div>
      <div className="club-acts">
        {(post.mine || isAdmin(role)) && <button type="button" className="ico-btn" aria-label={t('club.remove')} title={t('club.remove')} onClick={() => setAsk('delete')}><Ico name="trash" size={18} /></button>}
        {!post.mine && <button type="button" className="ico-btn" aria-label={t('club.report')} title={t('club.report')} onClick={() => setAsk('report')}><Ico name="flag" size={18} /></button>}
      </div>
      {ask && <Confirm title={t(ask === 'delete' ? 'club.removeQ' : 'club.reportQ')} body={post.body.slice(0, 120)} yes={t(ask === 'delete' ? 'club.remove' : 'club.report')} icon={ask === 'delete' ? 'trash' : 'flag'} onYes={() => void go()} onNo={() => setAsk('')} />}
    </article>
  );
}

/** A box to write in. `titled` adds a title line. */
function Compose({ club, kind, titled = false, parent, max, onSent }: { club: number; kind: string; titled?: boolean; parent?: number; max: number; onSent: () => void }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    const r = await send(t, url, { club, kind, title, body, parent });
    setBusy(false);
    setError(r.error);
    if (!r.error) { setTitle(''); setBody(''); onSent(); }
  }
  return (
    <form className="club-compose" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      {titled && <input className="input" value={title} maxLength={80} placeholder={t('club.title_')} aria-label={t('club.title_')} onChange={(e) => setTitle(e.target.value)} />}
      <div className="row-send">
        {kind === 'chat'
          ? <input className="input" value={body} maxLength={max} placeholder={t('club.write')} aria-label={t('club.write')} onChange={(e) => setBody(e.target.value)} />
          : <textarea className="input" rows={3} value={body} maxLength={max} placeholder={t('club.write')} aria-label={t('club.write')} onChange={(e) => setBody(e.target.value)} />}
        <button type="submit" className="btn compact" disabled={busy || !body.trim() || (titled && !title.trim())} aria-label={t('club.send')} title={t('club.send')}><Ico name="send" /></button>
      </div>
      {error && <p className="status bad" role="alert">{error}</p>}
    </form>
  );
}

/** The chat, asked every five seconds for what is new; once a minute in full, so a deleted message also leaves other screens. */
function useChat(club: number): [Post[] | null | undefined, () => void] {
  const [posts, setPosts] = useState<Post[] | null>();
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    let after = 0;
    let n = 0;
    let timer: ReturnType<typeof setTimeout>;
    const read = async () => {
      const full = n++ % 12 === 0;
      if (document.visibilityState === 'visible') {
        const d = await fetch(`${url}?club=${club}&kind=chat${full ? '' : `&after=${after}`}`).then((r) => (r.ok ? (r.json() as Promise<Feed>) : null)).catch(() => null);
        if (!live) return;
        if (d) {
          after = d.posts.at(-1)?.id ?? (full ? 0 : after);
          setPosts((old) => (full || !old ? d.posts : d.posts.length ? [...old, ...d.posts.filter((p) => !old.some((o) => o.id === p.id))] : old));
        } else setPosts((old) => old ?? null);
      } else n--;
      timer = setTimeout(() => void read(), 5000);
    };
    timer = setTimeout(() => void read(), 0);
    return () => { live = false; clearTimeout(timer); };
  }, [club, turn]);
  return [posts, () => setTurn((x) => x + 1)];
}

export function Chat({ club, role }: { club: number; role: Role }) {
  const { t, i18n } = useTranslation();
  const [posts, again] = useChat(club);
  const log = useRef<HTMLDivElement>(null);
  const last = posts?.at(-1)?.id;
  useEffect(() => { log.current?.scrollTo(0, log.current.scrollHeight); }, [last]);
  return (
    <div className="club-chat">
      <div className="club-log" ref={log} aria-live="polite">
        {posts === undefined && <Waiting />}
        {posts === null && <p className="status bad">{t('friends.errGeneric')}</p>}
        {posts?.length === 0 && <Empty><p>{t('club.noChat')}</p></Empty>}
        {posts?.map((p, i) => {
          const day = new Date(p.at).toDateString();
          const newDay = i === 0 || new Date(posts[i - 1].at).toDateString() !== day;
          return (
            <Fragment key={p.id}>
              {newDay && <p className="club-day">{new Date(p.at).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}</p>}
              <Message post={p} club={club} role={role} onGone={again} bubble follow={!newDay && posts[i - 1].username === p.username} />
            </Fragment>
          );
        })}
      </div>
      <Compose club={club} kind="chat" max={300} onSent={again} />
    </div>
  );
}

/** Announcements, notes or the forum's topics. */
export function Posts({ club, role, kind, open }: { club: number; role: Role; kind: Kind; open: (topic: number) => void }) {
  const { t, i18n } = useTranslation();
  const [d, again] = useApi<Feed>(`${url}?club=${club}&kind=${kind}`);
  return (
    <>
      {(kind === 'topic' || isAdmin(role)) && <Compose club={club} kind={kind} titled={kind !== 'news'} max={kind === 'note' ? 2000 : 1000} onSent={again} />}
      {d === undefined && <Waiting />}
      {d === null && <p className="status bad">{t('friends.errGeneric')}</p>}
      {d?.posts.length === 0 && <Empty><p>{t('club.nothing')}</p></Empty>}
      {kind === 'topic' ? (
        d && d.posts.length > 0 && (
          <div className="panel">
            {d.posts.map((p) => (
              <button key={p.id} type="button" className="panel-row" onClick={() => open(p.id)}>
                <Avatar avatar={p.avatar} size={32} />
                <span className="grow"><strong>{p.title}</strong><span className="muted small block">{p.displayName || p.username} · {t('club.replies', { count: p.replies })} · {when(p.at, i18n.language)}</span></span>
                <Ico name="fwd" />
              </button>
            ))}
          </div>
        )
      ) : (
        d?.posts.map((p) => <Message key={p.id} post={p} club={club} role={role} onGone={again} />)
      )}
    </>
  );
}

export function Topic({ club, role, topic, gone }: { club: number; role: Role; topic: number; gone: () => void }) {
  const { t } = useTranslation();
  const [d, again] = useApi<Feed>(`${url}?club=${club}&topic=${topic}`, 15000);
  if (d === undefined) return <Waiting />;
  if (d === null) return <Empty><p>{t('club.nothing')}</p></Empty>;
  return (
    <>
      {d.posts.map((p) => <Message key={p.id} post={p} club={club} role={role} onGone={p.id === topic ? gone : again} />)}
      <Compose club={club} kind="reply" parent={topic} max={1000} onSent={again} />
    </>
  );
}
