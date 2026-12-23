import { Waiting } from '../ui/Waiting';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Ico } from '../ui/Ico';
import { Empty } from '../ui/Empty';
import { TopBack } from '../ui/TopBack';
import { RequireAccount } from './RequireAccount';

interface G { id: string; opponent: string; yourMove: boolean; days: number }

/** Your daily games that are still being played, with the ones waiting for your move first. */
function Body() {
  const { t } = useTranslation();
  const [games, setGames] = useState<G[] | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void fetch('/api/games').then((r) => (r.ok ? (r.json() as Promise<{ games: G[] }>) : null)).catch(() => null).then((d) => live && setGames(d ? [...d.games].sort((a, b) => Number(b.yourMove) - Number(a.yourMove)) : null));
    return () => { live = false; };
  }, []);
  if (games === undefined) return <Waiting />;
  if (games === null) return <p className="status bad" role="status">{t('friends.errGeneric')}</p>;
  if (games.length === 0) return <Empty><p>{t('mygames.none')}</p></Empty>;
  return (
    <div className="panel">
      {games.map((g) => (
        <Link key={g.id} className="panel-row" to={`/g/${g.id}`}>
          <span className="avatar" aria-hidden="true">{g.opponent.slice(0, 1).toUpperCase()}</span>
          <span className="grow">
            <strong>@{g.opponent}</strong>
            <span className="muted small block">{t('mygames.days', { count: g.days })}</span>
          </span>
          {g.yourMove ? <span className="badge brand">{t('mygames.yourMove')}</span> : <span className="muted tiny">{t('mygames.wait')}</span>}
        </Link>
      ))}
    </div>
  );
}

export default function MyGames() {
  const { t } = useTranslation();
  return (
    <section className="pg">
      <TopBack to="/play" title={t('dg.title')} />
      <p className="muted small">{t('dg.sub')}</p>
      <RequireAccount why="games"><Body /><div className="pg-foot"><Link className="btn btn-ico" to="/play/friend?daily=1"><Ico name="plus" /><span>{t('mygames.start')}</span></Link></div></RequireAccount>
    </section>
  );
}
