import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { TopBack } from '../ui/TopBack';
import { Confirm } from '../ui/Confirm';
import { Sheet } from '../ui/Sheet';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { ago } from '../live/ago';
import { refreshInbox } from '../live/inbox';
import { RequireAccount } from './RequireAccount';
import { ReportBlock } from './ReportBlock';
import { FriendLink } from './FriendLink';
import { IconAction } from '../ui/IconAction';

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
          <FriendLink username={p.username}><IconAction ico="edit" quiet label={t('profile.title')} to="/me/profile" /></FriendLink>
        </>
      ) : p.blocked ? (
        <>
          <p className="muted small center" role="status">{t('player.blocked')}</p>
          <div className="actions"><IconAction ico="refresh" quiet label={t('player.unblock')} onClick={() => void act('unblock')} /></div>
        </>
      ) : p.relation === 'friend' ? (
        <div className="actions">
          <IconAction ico="swords" label={t('friends.challenge')} to={`/play/friend?to=${encodeURIComponent(p.username)}`} />
          <IconAction ico="userx" quiet label={t('friends.remove')} onClick={() => setSheet('remove')} />
        </div>
      ) : p.relation === 'received' ? (
        <div className="actions">
          <IconAction ico="check" label={t('friends.accept')} onClick={() => void act('accept')} />
          <IconAction ico="x" quiet label={t('live.decline')} onClick={() => void act('remove')} />
        </div>
      ) : p.relation === 'sent' ? (
        <>
          <p className="muted small center" role="status">{t('player.sent')}</p>
          <div className="actions"><IconAction ico="x" quiet label={t('friends.cancel')} onClick={() => void act('remove')} /></div>
        </>
      ) : p.canAdd ? (
        <div className="actions"><IconAction ico="invite" label={t('player.add')} onClick={() => void act('request')} /></div>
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
