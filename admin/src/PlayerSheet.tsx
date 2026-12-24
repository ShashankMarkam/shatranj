import { Sheet } from '../../src/ui/Sheet';
import { Games, Tile, useWords, Who } from './bits';
import { Rows } from './charts';
import { nice, percent, useAdmin, useTx, type Detail } from './data';

const WEEKS = 18;

/** One player in detail. */
export function PlayerSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const tx = useTx();
  const w = useWords();
  const { data: p, fail } = useAdmin<Detail>(`player=${encodeURIComponent(id)}`);
  const xp = new Map(p?.daily.map((x) => [x.day, x]));
  const best = Math.max(...(p?.daily.map((x) => x.xp) ?? []), 1);
  const now = new Date();
  const back = (WEEKS - 1) * 7 + ((now.getDay() + 6) % 7); // the grid starts on a Monday
  const cells = Array.from({ length: back + 1 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  return (
    <Sheet title={tx('player')} onClose={onClose}>
      {!p ? <p className="ad-none flat" role="status">{fail ? tx('failed') : tx('loading')}</p> : (
        <div className="ad-detail">
          <div className="ad-head">
            <Who p={p} size={56} sub={p.username ? `@${p.username}` : tx('noProfile')} />
            <ul>
              <li>{tx('col.seen')} <b>{w.ago(p.seen)}</b></li>
              {p.joined > 0 && <li>{tx('col.joined')} <b>{w.day(new Date(p.joined).toISOString(), { day: 'numeric', month: 'short', year: 'numeric' })}</b></li>}
              {p.strikes > 0 && <li>{tx('strikes')} <b>{p.strikes}</b></li>}
              {p.reports > 0 && <li>{tx('reports')} <b>{p.reports}</b></li>}
            </ul>
          </div>
          <div className="ad-stats">
            <Tile label={tx('col.xp')} value={nice(p.daily.reduce((n, d) => n + d.xp, 0))} />
            <Tile label={tx('col.lessons')} value={p.lessons.length} />
            <Tile label={tx('col.puzzles')} value={nice(p.puzzles)} />
            <Tile label={tx('solvedShare')} value={percent(p.solved, p.puzzles)} />
            <Tile label={tx('bestStreak')} value={p.best} />
            <Tile label={tx('stamps')} value={p.stamps} />
            <Tile label={tx('gamesWon')} value={`${p.record.won}/${p.record.games}`} />
            <Tile label={tx('friends')} value={p.friends} />
          </div>
          <section>
            <h3>{tx('activity')}</h3>
            <div className="ad-heat" role="img" aria-label={tx('activeDays', { n: cells.filter((c) => xp.has(c)).length, of: cells.length })}>
              {cells.map((c) => { const x = xp.get(c); return <i key={c} data-s={x ? Math.max(1, Math.ceil((4 * x.xp) / best)) : 0} title={`${w.day(c)}: ${x ? tx('dayLine', { xp: x.xp, lessons: x.lessons, puzzles: x.puzzles }) : '–'}`} />; })}
            </div>
          </section>
          {p.ratings.length > 0 && <section><h3>{tx('ratings')}</h3><ul className="ad-list">{p.ratings.map((r) => <li key={r.speed}>{w.speed(r.speed)}<span><small>{tx('gamesN', { n: r.games })}</small> <b>{r.rating}</b></span></li>)}</ul></section>}
          {p.themes.length > 0 && <section><h3>{tx('themesSolved')}</h3><Rows of={100} items={p.themes.filter((x) => w.theme(x.id) !== x.id).slice(0, 6).map((x) => ({ key: x.id, label: w.theme(x.id), n: (100 * x.solved) / x.n, value: percent(x.solved, x.n), note: tx('answersN', { n: x.n }) }))} empty="" /></section>}
          {p.lessons.length > 0 && <section><h3>{tx('lastLessons')}</h3><ul className="ad-list">{p.lessons.slice(0, 6).map((l) => <li key={l.id}>{w.lesson(l.id)}<small>{l.mistakes ? tx('mistakesN', { n: l.mistakes }) : tx('perfect')}</small></li>)}</ul></section>}
          {p.clubs.length > 0 && <section><h3>{tx('clubs')}</h3><ul className="ad-list">{p.clubs.map((c) => <li key={c}>{c}</li>)}</ul></section>}
          {p.games.length > 0 && <section className="full"><h3>{tx('recentGames')}</h3><Games games={p.games} /></section>}
        </div>
      )}
    </Sheet>
  );
}
