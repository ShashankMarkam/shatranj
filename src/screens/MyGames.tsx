import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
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
  if (games === undefined) return <p className="muted center">{t('lb.loading')}</p>;
  if (games === null) return <p className="status bad" role="status">{t('friends.errGeneric')}</p>;
  if (games.length === 0) return <div className="card stack center"><p>{t('mygames.none')}</p><Link className="btn" to="/play/friend">{t('mygames.start')}</Link></div>;
  return (
    <div className="panel">
      {games.map((g) => (
        <Link key={g.id} className="panel-row" to={`/g/${g.id}`}>
          <Icon name="patang" size={36} />
          <span className="grow">
            <strong>@{g.opponent}</strong>
            <span className="muted small block">{t('mygames.days', { count: g.days })}</span>
          </span>
          {g.yourMove && <span className="chip-tag">{t('mygames.yourMove')}</span>}
        </Link>
      ))}
    </div>
  );
}

export default function MyGames() {
  const { t } = useTranslation();
  return (
    <section className="stack">
      <TopBack to="/play" title={t('mygames.title')} preview={false} />
      <RequireAccount><Body /></RequireAccount>
    </section>
  );
}
