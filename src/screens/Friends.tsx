import { Flair } from '../profile/Flair';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar, useProfile } from '../profile/profile';
import { refreshInbox } from '../live/inbox';
import { Ico } from '../ui/Ico';
import { PlayStage } from './PlayNav';
import { RequireAccount } from './RequireAccount';

interface Person { username: string; displayName: string; avatar: string; flair?: string; lastSeen: number }
interface Challenge extends Person { gameId: string; base: number; inc: number }
interface Data { friends: Person[]; incoming: Person[]; outgoing: Person[]; challenges: Challenge[]; blocked: Person[]; acceptRequests: boolean; at: number }
interface Found { username: string; displayName: string; avatar: string; flair?: string; relation: 'friend' | 'sent' | 'received' | null }

const post = (body: unknown) => fetch('/api/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function Row({ p, sub, children }: { p: Person; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="panel-row friend-row">
      <Avatar avatar={p.avatar} size={40} />
      <span className="grow">
        <strong>{p.displayName || p.username} <Flair id={p.flair} /></strong>
        <span className="muted small block">@{p.username}{sub && <> · {sub}</>}</span>
      </span>
      {children && <div className="friend-actions">{children}</div>}
    </div>
  );
}

/** Friends: find players by username, answer requests, join challenges, and challenge a friend. */
function FriendsBody() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { username } = useProfile();
  const [data, setData] = useState<Data | null>(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Found[]>([]);
  const [armed, setArmed] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/friends');
      if (r.ok) setData({ ...((await r.json()) as Omit<Data, 'at'>), at: Date.now() });
    } catch { /* offline: keep what is on screen */ }
  }, []);
  // the list refreshes itself while the screen is open, so a new request or challenge shows up
  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    const i = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 20_000);
    return () => { clearTimeout(first); clearInterval(i); };
  }, [load]);

  const term = q.trim().toLowerCase().replace(/^@/, '');
  useEffect(() => {
    if (term.length < 2) return;
    let live = true;
    const wait = setTimeout(() => {
      void fetch(`/api/players?q=${encodeURIComponent(term)}`).then((r) => r.json()).then((j: { players?: Found[] }) => live && setFound(j.players ?? [])).catch(() => undefined);
    }, 300);
    return () => { live = false; clearTimeout(wait); };
  }, [term, data]);

  async function act(body: unknown) {
    setError('');
    try {
      const r = await post(body);
      if (!r.ok) setError(t(r.status === 429 ? 'friends.errTooMany' : 'friends.errGeneric'));
    } catch {
      setError(t('friends.errGeneric'));
    }
    setArmed('');
    await load();
    void refreshInbox();
  }

  const ago = (ms: number): string => {
    const m = Math.max(0, Math.round((data!.at - ms) / 60_000));
    if (ms === 0) return t('friends.longAgo');
    if (m < 10) return t('friends.online');
    const rtf = new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto' });
    return m < 60 ? rtf.format(-m, 'minute') : m < 1440 ? rtf.format(-Math.round(m / 60), 'hour') : rtf.format(-Math.round(m / 1440), 'day');
  };
  const shown = term.length < 2 ? [] : found;

  return (
    <>
      <a className="btn btn-ico" href={`https://wa.me/?text=${encodeURIComponent(t('fr.waText', { url: location.origin, name: username }))}`} target="_blank" rel="noreferrer"><Ico name="send" /><span>{t('fr.wa')}</span></a>
      <label className="field">
        <span className="field-label">{t('friends.find')}</span>
        <input className="input" value={q} placeholder={t('friends.findHint')} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setQ(e.target.value)} />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      {term.length >= 2 && (
        <div className="panel">
          {shown.length === 0 && <p className="muted small panel-row">{t('friends.noResults')}</p>}
          {shown.map((p) => (
            <Row key={p.username} p={{ ...p, lastSeen: 0 }}>
              {p.relation === null && <button type="button" className="ico-btn" aria-label={t('friends.add')} title={t('friends.add')} onClick={() => void act({ action: 'request', username: p.username })}><Ico name="addlist" size={22} /></button>}
              {p.relation === 'received' && <button type="button" className="ico-btn" aria-label={t('friends.accept')} title={t('friends.accept')} onClick={() => void act({ action: 'accept', username: p.username })}><Ico name="check" size={22} /></button>}
              {p.relation === 'sent' && <span className="muted small">{t('friends.requested')}</span>}
              {p.relation === 'friend' && <span className="muted small">{t('friends.isFriend')}</span>}
            </Row>
          ))}
        </div>
      )}

      {data && data.challenges.length > 0 && (
        <>
          <h2>{t('friends.challenges')}</h2>
          <div className="panel">
            {data.challenges.map((c) => (
              <Row key={c.gameId} p={c} sub={`${c.base / 60}+${c.inc}`}>
                <button type="button" className="btn compact" onClick={() => { void post({ action: 'dismiss', gameId: c.gameId }); navigate(`/g/${c.gameId}`); }}>{t('friends.join')}</button>
                <button type="button" className="ico-btn" aria-label={t('live.decline')} title={t('live.decline')} onClick={() => void act({ action: 'dismiss', gameId: c.gameId })}><Ico name="x" size={22} /></button>
              </Row>
            ))}
          </div>
        </>
      )}

      {data && data.incoming.length > 0 && (
        <>
          <h2>{t('friends.requests')}</h2>
          <div className="panel">
            {data.incoming.map((p) => (
              <Row key={p.username} p={p}>
                <button type="button" className="ico-btn" aria-label={t('friends.accept')} title={t('friends.accept')} onClick={() => void act({ action: 'accept', username: p.username })}><Ico name="check" size={22} /></button>
                <button type="button" className="ico-btn" aria-label={t('live.decline')} title={t('live.decline')} onClick={() => void act({ action: 'remove', username: p.username })}><Ico name="x" size={22} /></button>
              </Row>
            ))}
          </div>
        </>
      )}

      <h2>{t('friends.title')}</h2>
      <div className="panel">
        {data && data.friends.length === 0 && <p className="muted small panel-row">{t('friends.none')}</p>}
        {data?.friends.map((p) => (
          <Row key={p.username} p={p} sub={ago(p.lastSeen)}>
            <Link className="ico-btn" to={`/play/friend?to=${encodeURIComponent(p.username)}`} aria-label={t('friends.challenge')} title={t('friends.challenge')}><Ico name="swords" size={22} /></Link>
            {armed === p.username
              ? <button type="button" className="btn secondary compact danger" onClick={() => void act({ action: 'remove', username: p.username })}>{t('friends.removeSure')}</button>
              : <button type="button" className="ico-btn" aria-label={t('friends.remove')} title={t('friends.remove')} onClick={() => setArmed(p.username)}><Ico name="x" size={20} /></button>}
          </Row>
        ))}
      </div>

      {data && data.outgoing.length > 0 && (
        <>
          <h2>{t('friends.sent')}</h2>
          <div className="panel">
            {data.outgoing.map((p) => (
              <Row key={p.username} p={p}>
                <button type="button" className="ico-btn" aria-label={t('friends.cancel')} title={t('friends.cancel')} onClick={() => void act({ action: 'remove', username: p.username })}><Ico name="x" size={22} /></button>
              </Row>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export default function Friends() {
  const { t } = useTranslation();
  return (
    <section>
      <h1 className="sr-only">{t('friends.title')}</h1>
      <PlayStage at="friends">
      <RequireAccount><FriendsBody /></RequireAccount>
      <p className="muted small">{t('fr.note')} <Link to="/me/privacy">{t('me.privacy')}</Link></p>
      </PlayStage>
    </section>
  );
}
