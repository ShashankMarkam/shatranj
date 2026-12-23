import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Confirm } from '../ui/Confirm';
import { Sheet } from '../ui/Sheet';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { ago } from '../live/ago';
import { refreshInbox } from '../live/inbox';
import { RequireAccount } from './RequireAccount';
import { ReportBlock } from './ReportBlock';
import { FriendLink } from './FriendLink';

interface Profile {
  username: string; displayName: string; avatar: string; flair?: string;
  you: boolean; blocked: boolean; hidden: boolean; canAdd: boolean; relation: 'friend' | 'sent' | 'received' | null; lastSeen?: number;
  ratings: { speed: string; rating: number; games: number }[];
  games: { result: 'won' | 'lost' | 'draw'; speed: string; opponent: string; at: number }[];
}

const SPEEDS = ['bullet', 'blitz', 'rapid', 'classical', 'daily'];

function PlayerBody({ name }: { name: string }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [got, setGot] = useState<{ p: Profile | null; at: number } | 'failed' | undefined>();
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'' | 'remove' | 'report'>('');
  const adding = useRef(false);

  const load = useCallback(() => {
    void fetch(`/api/players?u=${encodeURIComponent(name)}`)
      .then(async (r) => (r.ok ? { p: (await r.json()) as Profile, at: Date.now() } : r.status === 404 ? { p: null, at: 0 } : 'failed'))
      .catch(() => 'failed' as const)
      .then((v) => setGot(v as typeof got));
  }, [name]);
  useEffect(load, [load]);

  const act = useCallback(async (action: 'request' | 'accept' | 'remove' | 'unblock') => {
    setError('');
    setSheet('');
    try {
      const r = await fetch('/api/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, username: name }) });
      // 409: already sent or already friends, which the reload shows
      if (!r.ok && r.status !== 409) setError(t(r.status === 429 ? 'friends.errTooMany' : 'friends.errGeneric'));
    } catch {
      setError(t('friends.errGeneric'));
    }
    void refreshInbox();
    load();
  }, [name, load, t]);

  const p = typeof got === 'object' ? got.p : undefined;
  // Opened from a friend link: send the request once. The flag is used up as soon as your standing with this player is
  // known, so Cancel, Remove or Unblock never sends it again. It stays while you still need a username (the server says no to both).
  useEffect(() => {
    if (!params.has('add') || !p || (!p.canAdd && !p.relation && !p.blocked)) return;
    setParams({}, { replace: true });
    if (!p.canAdd || adding.current) return;
    adding.current = true;
    void act('request');
  }, [p, params, setParams, act]);

  if (got === undefined) return <Waiting />;
  if (got === 'failed') return <p className="status bad" role="status">{t('friends.errGeneric')}</p>;
  if (!p) return <Empty pose="worried"><p>{t('player.gone')}</p></Empty>;
  const shown = p.displayName || p.username;
  return (
    <>
      <div className="ep-me">
        <Avatar avatar={p.avatar} size={88} />
        <strong className="ep-name">{shown} <Flair id={p.flair} size={24} /></strong>
        <span className="muted small">@{p.username}{p.lastSeen !== undefined && <> · {ago(p.lastSeen, got.at, t, i18n.language)}</>}</span>
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      {p.you ? (
        <>
          <FriendLink username={p.username} />
          <Link className="btn secondary" to="/me/profile">{t('profile.title')}</Link>
        </>
      ) : p.blocked ? (
        <>
          <p className="muted small center" role="status">{t('player.blocked')}</p>
          <button type="button" className="btn secondary" onClick={() => void act('unblock')}>{t('player.unblock')}</button>
        </>
      ) : p.relation === 'friend' ? (
        <div className="grid2">
          <Link className="btn btn-ico" to={`/play/friend?to=${encodeURIComponent(p.username)}`}><Ico name="swords" /><span>{t('friends.challenge')}</span></Link>
          <button type="button" className="btn secondary btn-ico" onClick={() => setSheet('remove')}><Ico name="userx" /><span>{t('friends.remove')}</span></button>
        </div>
      ) : p.relation === 'received' ? (
        <div className="grid2">
          <button type="button" className="btn" onClick={() => void act('accept')}>{t('friends.accept')}</button>
          <button type="button" className="btn secondary" onClick={() => void act('remove')}>{t('live.decline')}</button>
        </div>
      ) : p.relation === 'sent' ? (
        <>
          <p className="muted small center" role="status">{t('player.sent')}</p>
          <button type="button" className="btn secondary" onClick={() => void act('remove')}>{t('friends.cancel')}</button>
        </>
      ) : p.canAdd ? (
        <button type="button" className="btn btn-ico" onClick={() => void act('request')}><Ico name="plus" /><span>{t('player.add')}</span></button>
      ) : (
        <p className="muted small center">{t('player.closed')}</p>
      )}

      {!p.hidden && (
        <>
          {p.ratings.length === 0 ? <p className="muted small center">{t('player.noRatings')}</p> : (
            <div className="panel">
              {[...p.ratings].sort((x, y) => SPEEDS.indexOf(x.speed) - SPEEDS.indexOf(y.speed)).map((r) => (
                <div key={r.speed} className="panel-row slim"><span className="grow">{t(`ratings.m.${r.speed}`)}</span><span className="muted small">{t('lb.games', { count: r.games })}</span><strong className="lb-rating">{r.rating}</strong></div>
              ))}
            </div>
          )}
          <h2>{t('player.games')}</h2>
          <div className="panel">
            {p.games.length === 0 && <p className="muted small panel-row">{t('player.noGames')}</p>}
            {p.games.map((g) => (
              <div key={g.at} className="panel-row slim">
                <strong>{t(`player.${g.result}`)}</strong>
                <span className="grow muted small">{t('player.vs', { name: g.opponent === 'deleted' ? t('player.deleted') : `@${g.opponent}` })} · {t(`ratings.m.${g.speed}`)}</span>
                <span className="muted small">{new Date(g.at).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {!p.you && !p.blocked && <button type="button" className="link-btn small muted" onClick={() => setSheet('report')}>{t('report.open', { name: `@${p.username}` })}</button>}
      {sheet === 'report' && <Sheet title={t('live.reportTitle', { name: shown })} onClose={() => { setSheet(''); load(); }}><ReportBlock username={p.username} startOpen /></Sheet>}
      {sheet === 'remove' && <Confirm title={t('friends.removeQ', { name: `@${p.username}` })} body={t('friends.removeBody')} yes={t('friends.remove')} icon="userx" onYes={() => void act('remove')} onNo={() => setSheet('')} />}
    </>
  );
}

export default function Player() {
  const { t } = useTranslation();
  const name = (useParams().name ?? '').toLowerCase();
  return (
    <section className="stack">
      <TopBack to="/play/friends" title={t('player.title')} />
      <RequireAccount why="friends"><PlayerBody key={name} name={name} /></RequireAccount>
    </section>
  );
}
