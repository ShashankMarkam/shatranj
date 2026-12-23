import { Waiting } from '../ui/Waiting';
import { Flair } from '../profile/Flair';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../profile/profile';
import { Segmented } from '../ui/Segmented';
import { TopBack } from '../ui/TopBack';
import { RequireAccount } from './RequireAccount';
import { Empty } from '../ui/Empty';

type Speed = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'daily';
type Scope = 'all' | 'friends' | 'week';
interface Entry { username: string; displayName: string; avatar: string; flair?: string; rating: number; games: number; you: boolean }
interface Data { minGames: number; me: { rating: number; games: number } | null; players: Entry[] }

/** The best rated players for each time control, for everyone or just your friends. */
function Board() {
  const { t } = useTranslation();
  const [speed, setSpeed] = useState<Speed>('blitz');
  const [scope, setScope] = useState<Scope>('all');
  const [got, setGot] = useState<{ key: string; data: Data | null } | null>(null);
  const key = `${speed}/${scope}`;
  useEffect(() => {
    let live = true;
    void fetch(`/api/leaderboard?speed=${speed}&scope=${scope}`)
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
      .catch(() => null)
      .then((data) => live && setGot({ key, data }));
    return () => { live = false; };
  }, [speed, scope, key]);
  const data = got?.key === key ? got.data : undefined; // undefined: still loading, null: failed

  return (
    <>
      <div className="seg-scroll">
        <Segmented<Speed> label={t('lb.speed')} value={speed} onChange={setSpeed} options={(['bullet', 'blitz', 'rapid', 'classical', 'daily'] as const).map((s) => ({ value: s, label: t(`ratings.m.${s}`) }))} />
      </div>
      <Segmented<Scope> label={t('lb.scope')} value={scope} onChange={setScope} options={[{ value: 'all', label: t('lb.all') }, { value: 'friends', label: t('lb.friends') }, { value: 'week', label: t('lb.week') }]} />
      {data === undefined && <Waiting />}
      {data === null && <p className="status bad" role="status">{t('friends.errGeneric')}</p>}
      {data && (
        <>
          {data.players.length === 0 ? (
            <Empty><p>{scope === 'week' ? t('lb.weekEmpty') : t('lb.empty', { count: data.minGames })}</p></Empty>
          ) : (
            <ol className="panel lb-list">
              {data.players.map((p, i) => (
                <li key={p.username} className={`panel-row${p.you ? ' lb-you' : ''}`}>
                  <span className="lb-rank">{i + 1}</span>
                  <Avatar avatar={p.avatar} size={40} />
                  <span className="grow">
                    <strong>{p.displayName || p.username} <Flair id={p.flair} /></strong>
                    <span className="muted small block">@{p.username} · {t('lb.games', { count: p.games })}</span>
                  </span>
                  <strong className="lb-rating">{p.rating}</strong>
                </li>
              ))}
            </ol>
          )}
          <p className="muted small center">
            {scope === 'week' ? (data.me ? t('lb.weekYours', { points: data.me.rating, count: data.me.games }) : t('lb.weekNone')) : !data.me ? t('lb.noRating') : data.me.games < data.minGames ? t('lb.needMore', { n: data.minGames - data.me.games, rating: data.me.rating }) : t('lb.yours', { rating: data.me.rating })}
          </p>
        </>
      )}
    </>
  );
}

export default function Leaderboard() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <TopBack to="/play" title={t('lb.title')} />
      <RequireAccount why="top"><Board /></RequireAccount>
      <p className="muted small">{t('lb.shown')} <Link to="/me/privacy">{t('me.privacy')}</Link></p>
    </section>
  );
}
