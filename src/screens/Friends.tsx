import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../profile/profile';
import { TopBack } from '../ui/TopBack';
import { RequireAccount } from './RequireAccount';

interface Person { username: string; displayName: string; avatar: string; lastSeen: number }
interface Challenge extends Person { gameId: string; base: number; inc: number }
interface Data { friends: Person[]; incoming: Person[]; outgoing: Person[]; challenges: Challenge[]; blocked: Person[]; acceptRequests: boolean; at: number }
interface Found { username: string; displayName: string; avatar: string; relation: 'friend' | 'sent' | 'received' | null }

const post = (body: unknown) => fetch('/api/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function Row({ p, sub, children }: { p: Person; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="panel-row friend-row">
      <Avatar avatar={p.avatar} size={40} />
      <span className="grow">
        <strong>{p.displayName || p.username}</strong>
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
              {p.relation === null && <button type="button" className="btn compact" onClick={() => void act({ action: 'request', username: p.username })}>{t('friends.add')}</button>}
              {p.relation === 'received' && <button type="button" className="btn compact" onClick={() => void act({ action: 'accept', username: p.username })}>{t('friends.accept')}</button>}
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
                <button type="button" className="btn secondary compact" onClick={() => void act({ action: 'dismiss', gameId: c.gameId })}>{t('live.decline')}</button>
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
                <button type="button" className="btn compact" onClick={() => void act({ action: 'accept', username: p.username })}>{t('friends.accept')}</button>
                <button type="button" className="btn secondary compact" onClick={() => void act({ action: 'remove', username: p.username })}>{t('live.decline')}</button>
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
            <Link className="btn compact" to={`/play/friend?to=${encodeURIComponent(p.username)}`}>{t('friends.challenge')}</Link>
            <button type="button" className="btn secondary compact danger" onClick={() => { if (armed !== p.username) return setArmed(p.username); void act({ action: 'remove', username: p.username }); }}>
              {armed === p.username ? t('friends.removeSure') : t('friends.remove')}
            </button>
          </Row>
        ))}
      </div>

      {data && data.blocked.length > 0 && (
        <>
          <h2>{t('friends.blocked')}</h2>
          <div className="panel">
            {data.blocked.map((p) => (
              <Row key={p.username} p={p}>
                <button type="button" className="btn secondary compact" onClick={() => void act({ action: 'unblock', username: p.username })}>{t('friends.unblock')}</button>
              </Row>
            ))}
          </div>
        </>
      )}

      {data && (
        <label className="panel-row">
          <input type="checkbox" checked={data.acceptRequests} onChange={(e) => void act({ action: 'setAccept', value: e.target.checked })} />
          <span className="grow">
            <strong>{t('friends.acceptReq')}</strong>
            <span className="muted small block">{t('friends.acceptHint')}</span>
          </span>
        </label>
      )}

      {data && data.outgoing.length > 0 && (
        <>
          <h2>{t('friends.sent')}</h2>
          <div className="panel">
            {data.outgoing.map((p) => (
              <Row key={p.username} p={p}>
                <button type="button" className="btn secondary compact" onClick={() => void act({ action: 'remove', username: p.username })}>{t('friends.cancel')}</button>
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
    <section className="stack">
      <TopBack to="/play" title={t('friends.title')} preview={false} />
      <RequireAccount><FriendsBody /></RequireAccount>
    </section>
  );
}
