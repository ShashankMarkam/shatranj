import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { TopBack } from '../ui/TopBack';
import { StatCard } from '../ui/bits';
import { Ico } from '../ui/Ico';
import { recapOf } from '../games/recap';
import { nameOf, pastGames } from '../games/past';

/** Your year so far, with a line to share. */
export default function Recap() {
  const { t } = useTranslation();
  const year = today().slice(0, 4);
  const r = useLiveQuery(async () => recapOf(year, await pastGames(), await db.puzzleLog.toArray(), await db.daily.toArray()), [year]);
  if (!r) return null;
  const share = () => {
    const text = t('recap.share', { year, days: r.days, puzzles: r.puzzles, games: r.games });
    if (typeof navigator.share === 'function') void navigator.share({ text }).catch(() => undefined);
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };
  return (
    <div className="pg">
      <TopBack to="/me" title={t('recap.title')} />
      <h2 className="display">{year}</h2>
      <div className="grid3">
        {(['days', 'xp', 'lessons', 'puzzles', 'games', 'wins'] as const).map((k) => <StatCard key={k} label={t(`recap.${k}`)} value={r[k]} />)}
      </div>
      {r.longest > 0 && <p className="card">{t('recap.longest', { n: r.longest })}</p>}
      {r.beaten && <p className="card">{t('insights.bestWin', { bot: nameOf(r.beaten, t), rating: r.beaten.botRating })}</p>}
      <div className="pg-foot"><button type="button" className="btn btn-ico" onClick={share}><Ico name="share" /><span>{t('game.share')}</span></button></div>
    </div>
  );
}
