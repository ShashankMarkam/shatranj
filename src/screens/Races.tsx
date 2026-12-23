import { Waiting } from '../ui/Waiting';
import { Flair } from '../profile/Flair';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../profile/profile';
import { Icon } from '../app/Icon';
import { TopBack } from '../ui/TopBack';
import { RequireAccount } from './RequireAccount';
import { Empty } from '../ui/Empty';

interface Race { id: number; opponent: string; mine: number | null; theirs: number | null; waiting: boolean; result: 'win' | 'loss' | 'draw' | null }
interface Friend { username: string; displayName: string; avatar: string; flair?: string }

/** Puzzle races against friends: you each play the same puzzles when it suits you, and the higher score wins. */
function Body() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [races, setRaces] = useState<Race[] | null | undefined>(undefined);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    void fetch('/api/races').then((r) => (r.ok ? (r.json() as Promise<{ races: Race[] }>) : null)).catch(() => null).then((d) => setRaces(d ? d.races : null));
  }, []);
  useEffect(() => {
    load();
    void fetch('/api/friends').then((r) => r.json()).then((j: { friends?: Friend[] }) => setFriends(j.friends ?? [])).catch(() => undefined);
  }, [load]);

  async function challenge(to: string) {
    setError('');
    const r = await fetch('/api/races', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to }) }).catch(() => null);
    if (r?.ok) return navigate(`/train/mode/storm?race=${((await r.json()) as { id: number }).id}`);
    setError(t(r?.status === 429 ? 'race.errMany' : 'race.errCreate'));
  }

  if (races === undefined) return <Waiting />;
  if (races === null) return <p className="status bad" role="status">{t('friends.errGeneric')}</p>;
  return (
    <>
      {error && <p role="alert" className="error">{error}</p>}
      <h2 className="eyebrow">{t('race.new')}</h2>
      {friends.length === 0 ? (
        <Empty><p>{t('race.noFriends')}</p><Link className="btn" to="/play/friends">{t('race.findFriends')}</Link></Empty>
      ) : (
        <div className="panel">
          {friends.map((f) => (
            <button key={f.username} type="button" className="panel-row" onClick={() => void challenge(f.username)}>
              <Avatar avatar={f.avatar} size={36} />
              <span className="grow"><strong>{f.displayName || f.username} <Flair id={f.flair} /></strong><span className="muted small block">@{f.username}</span></span>
              <span className="chip-tag">{t('race.go')}</span>
            </button>
          ))}
        </div>
      )}
      {races.length > 0 && <h2 className="eyebrow">{t('race.yours')}</h2>}
      {races.length > 0 && <div className="panel">
        {races.map((r) => (
          <Link key={r.id} className="panel-row" to={`/train/mode/storm?race=${r.id}`}>
            <Icon name="patang" size={36} />
            <span className="grow">
              <strong>@{r.opponent}</strong>
              <span className="muted small block">{r.result ? t(`race.${r.result}Short`, { you: r.mine, them: r.theirs }) : r.waiting ? t('race.waitingShort') : t('race.toPlay')}</span>
            </span>
            {r.mine === null && <span className="chip-tag">{t('race.play')}</span>}
          </Link>
        ))}
      </div>}
    </>
  );
}

export default function Races() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <TopBack to="/play" title={t('race.title0')} />
      <RequireAccount why="races"><Body /></RequireAccount>
    </section>
  );
}
