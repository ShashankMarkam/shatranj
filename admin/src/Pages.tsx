import { useState } from 'react';
import logo from '../../public/icons/logo.svg';
import { Segmented } from '../../src/ui/Segmented';
import { Ico } from '../../src/ui/Ico';
import { LEVELS } from '../../src/content/levels';
import { Card, Change, Games, Tile, useWords, Who } from './bits';
import { Area, Columns, Rows } from './charts';
import { buckets, nice, percent, useTx, type Overview, type Person } from './data';

type Metric = 'lessons' | 'puzzles' | 'games';
export type Tab = 'overview' | 'players' | 'games' | 'learning' | 'community';
interface P { d: Overview; open: (id: string) => void; go: (t: Tab) => void }

function useColumns(d: Overview, m: Metric | 'joined') {
  const { day } = useWords();
  return buckets(d.series, (x) => x[m]).map((b) => ({ key: b.from, label: day(b.from), title: b.from === b.to ? day(b.from) : `${day(b.from)} – ${day(b.to)}`, n: b.n }));
}
const total = (d: Overview, m: Metric | 'joined') => d.series.reduce((n, x) => n + x[m], 0);

export function OverviewPage({ d, open, go }: P) {
  const tx = useTx();
  const { day } = useWords();
  const [metric, setMetric] = useState<Metric>('puzzles');
  const cols = useColumns(d, metric);
  const newest = d.players.filter((p) => p.username).slice(0, 4);
  return (
    <div className="dash-over">
      <Card title={tx('accounts')} className="a" go={{ label: tx('go.players'), onClick: () => go('players') }}>
        <div className="dash-plate">
          <img src={logo} alt="" width="28" height="28" />
          <span className="dash-live"><i className={d.totals.online ? 'on' : ''} />{tx('online', { n: d.totals.online })}</span>
          <small>{tx('accountsAll')}</small>
          <strong>{nice(d.totals.accounts)}</strong>
          <span>{tx('withProfile', { n: nice(d.totals.profiles) })}</span>
        </div>
      </Card>
      <section className="dash-card b"><Tile label={tx('newPlayers')} value={nice(total(d, 'joined'))}><Change now={total(d, 'joined')} before={d.previous.joined} days={d.days} /></Tile></section>
      <Card title={tx('activity')} icon="train" className="c" tools={<Segmented label={tx('activity')} value={metric} options={(['puzzles', 'lessons', 'games'] as const).map((v) => ({ value: v, label: tx(`m.${v}`) }))} onChange={setMetric} />}>
        <Columns items={cols} label={tx(`m.${metric}`)} empty={tx('none.period')} every={cols.length > 9 ? 2 : 1} />
      </Card>
      <Card title={tx('activePlayers')} className="d">
        <div className="dash-mid"><strong>{nice(d.active)}</strong><Change now={d.active} before={d.previous.active} days={d.days} /></div>
        {d.days > 1 && (
          <>
            <Area points={d.series.map((x) => ({ title: day(x.day), n: x.active }))} label={tx('activePerDay')} />
            <div className="dash-ends"><span>{day(d.series[0].day)}</span><span>{day(d.series[d.series.length - 1].day)}</span></div>
          </>
        )}
      </Card>
      <Card title={tx('latest')} className="e" go={{ label: tx('go.players'), onClick: () => go('players') }}><PeopleTable people={d.players.slice(0, 5)} open={open} /></Card>
      <Card title={tx('cameBack')} icon="repeat" className="f">
        <div className="dash-big"><strong>{nice(d.kept)}</strong><span>{d.previous.active ? tx(d.days === 1 ? 'cameBackOf.1' : 'cameBackOf', { n: nice(d.previous.active), days: d.days }) : tx(d.days === 1 ? 'cameBackNone.1' : 'cameBackNone', { days: d.days })}</span></div>
        {d.previous.active > 0 && <div className="dash-meter" aria-hidden="true"><i style={{ width: `${(100 * d.kept) / d.previous.active}%` }} /></div>}
        <div className="dash-inset">
          <ul className="dash-three"><li>{tx('seen.day')}<b>{nice(d.totals.day)}</b></li><li>{tx('seen.week')}<b>{nice(d.totals.week)}</b></li><li>{tx('seen.month')}<b>{nice(d.totals.month)}</b></li></ul>
          {newest.length > 0 && <div className="dash-faces">{newest.map((p) => <button key={p.id} type="button" aria-label={p.name} title={p.name} onClick={() => open(p.id)}><Who p={{ ...p, name: '' }} size={40} /></button>)}{d.totals.accounts > newest.length && <button type="button" className="more" aria-label={tx('go.players')} title={tx('go.players')} onClick={() => go('players')}>+{nice(d.totals.accounts - newest.length)}</button>}</div>}
        </div>
      </Card>
    </div>
  );
}

type Sort = 'seen' | 'joined' | 'xp' | 'lessons' | 'puzzles' | 'streak' | 'rating' | 'games';
const COLS: [Sort, string][] = [['xp', 'wide'], ['lessons', 'wide'], ['puzzles', ''], ['streak', 'wide'], ['rating', 'wide'], ['games', 'wide'], ['joined', 'wide'], ['seen', '']];

function PeopleTable({ people, open, sort, onSort }: { people: Person[]; open: (id: string) => void; sort?: Sort; onSort?: (s: Sort) => void }) {
  const tx = useTx();
  const w = useWords();
  if (!people.length) return <p className="dash-none flat">{tx('none.players')}</p>;
  return (
    <table className="dash-table tap">
      <thead><tr><th>{tx('col.player')}</th>{COLS.map(([k, c]) => <th key={k} className={`r ${c}`} aria-sort={sort === k ? 'descending' : undefined}>{onSort ? <button type="button" onClick={() => onSort(k)}>{tx(`col.${k}`)}</button> : tx(`col.${k}`)}</th>)}</tr></thead>
      <tbody>
        {people.map((p) => (
          <tr key={p.id} onClick={() => open(p.id)}>
            <td><button type="button" className="dash-open" onClick={(e) => { e.stopPropagation(); open(p.id); }}><Who p={p} sub={p.username ? `@${p.username}` : tx('noProfile')} /></button></td>
            <td className="r wide">{nice(p.xp)}</td><td className="r wide">{nice(p.lessons)}</td>
            <td className="r">{nice(p.puzzles)}<small>{p.puzzles ? percent(p.solved, p.puzzles) : ''}</small></td>
            <td className="r wide">{p.streak || '–'}</td><td className="r wide">{p.rating ?? '–'}</td><td className="r wide">{nice(p.games)}</td>
            <td className="r wide" title={p.joined ? w.when(p.joined) : tx('joinedUnknown')}>{p.joined ? w.day(new Date(p.joined).toISOString(), { day: 'numeric', month: 'short', year: 'numeric' }) : '–'}</td>
            <td className="r">{w.ago(p.seen)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PlayersPage({ d, open }: P) {
  const tx = useTx();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('seen');
  const [show, setShow] = useState(25);
  const find = q.trim().toLowerCase().replace(/^@/, '');
  const w = useWords();
  const cols = useColumns(d, 'joined');
  const newest = d.players.filter((p) => p.joined).sort((a, b) => b.joined - a.joined).slice(0, 5);
  const found = d.players.filter((p) => !find || p.name.toLowerCase().includes(find) || p.username?.includes(find)).sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1));
  return (
    <>
      <div className="dash-tiles">
        <section className="dash-card"><Tile label={tx('accounts')} value={nice(d.totals.accounts)} /></section>
        <section className="dash-card"><Tile label={tx('onlineNow')} value={nice(d.totals.online)} /></section>
        <section className="dash-card"><Tile label={tx('activePlayers')} value={nice(d.active)}><Change now={d.active} before={d.previous.active} days={d.days} /></Tile></section>
        <section className="dash-card"><Tile label={tx('newPlayers')} value={nice(total(d, 'joined'))}><Change now={total(d, 'joined')} before={d.previous.joined} days={d.days} /></Tile></section>
      </div>
      <div className="dash-two">
        <Card title={tx('newPlayers')} icon="invite" className="big"><Columns items={cols} label={tx('newPlayers')} empty={tx('none.period')} every={cols.length > 9 ? 2 : 1} /></Card>
        <Card title={tx('newest')} icon="calendar">
          {newest.length ? <ul className="dash-new">{newest.map((p) => <li key={p.id}><button type="button" onClick={() => open(p.id)}><Who p={p} sub={w.when(p.joined)} /></button></li>)}</ul> : <p className="dash-none flat">{tx('none.players')}</p>}
        </Card>
      </div>
      <section className="dash-card">
        <div className="dash-find">
          <label><Ico name="search" size={18} /><input id="dash-search" type="search" value={q} placeholder={tx('find')} aria-label={tx('search')} onChange={(e) => setQ(e.target.value)} /></label>
          <select value={sort} aria-label={tx('sort')} title={tx('sort')} onChange={(e) => setSort(e.target.value as Sort)}>{(['seen', 'joined', 'xp', 'lessons', 'puzzles', 'streak', 'rating', 'games'] as const).map((k) => <option key={k} value={k}>{tx(`col.${k}`)}</option>)}</select>
        </div>
        <PeopleTable people={found.slice(0, show)} open={open} sort={sort} onSort={setSort} />
        {found.length > show && <button type="button" className="dash-more" onClick={() => setShow(show + 50)}>{tx('more')}</button>}
      </section>
    </>
  );
}

export function GamesPage({ d }: P) {
  const tx = useTx();
  const w = useWords();
  const n = total(d, 'games');
  const cols = useColumns(d, 'games');
  const of = (k: string) => d.results.find((r) => r.k === k)?.n ?? 0;
  const ended = [{ k: 'whiteWon', n: of('1-0') }, { k: 'drawn', n: of('1/2-1/2') }, { k: 'blackWon', n: of('0-1') }];
  const all = ended.reduce((s, x) => s + x.n, 0);
  return (
    <>
      <div className="dash-tiles">
        <section className="dash-card"><Tile label={tx('gamesPlayed')} value={nice(n)}><Change now={n} before={d.previous.games} days={d.days} /></Tile></section>
        <section className="dash-card"><Tile label={tx('gamesLive')} value={nice(d.totals.live)} /></section>
        <section className="dash-card"><Tile label={tx('gamesAll')} value={nice(d.totals.games)} /></section>
        <section className="dash-card"><Tile label={tx('races')} value={nice(d.totals.races)} /></section>
      </div>
      <div className="dash-two">
        <Card title={tx('gamesPlayed')} icon="swords" className="big"><Columns items={cols} label={tx('gamesPlayed')} empty={tx('none.period')} every={cols.length > 9 ? 2 : 1} /></Card>
        <Card title={tx('results')} icon="scale">
          {all ? (
            <>
              <div className="dash-split" aria-hidden="true">{ended.filter((x) => x.n).map((x) => <i key={x.k} className={x.k} style={{ flexGrow: x.n }} />)}</div>
              <ul className="dash-key">{ended.map((x) => <li key={x.k}><i className={x.k} />{tx(x.k)}<b>{nice(x.n)}</b><small>{percent(x.n, all)}</small></li>)}</ul>
            </>
          ) : <p className="dash-none flat">{tx('none.period')}</p>}
        </Card>
        <Card title={tx('speeds')} icon="later"><Rows items={Object.entries(d.speeds).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: k, label: w.speed(k), n: v }))} empty={tx('none.period')} /></Card>
        <Card title={tx('endings')} icon="flag"><Rows items={d.reasons.map((r) => ({ key: r.k, label: w.ending(r.k), n: r.n }))} empty={tx('none.period')} /></Card>
        <Card title={tx('hours')} icon="calendar"><Columns items={Array.from({ length: 24 }, (_, h) => ({ key: String(h), label: String(h), title: `${h}:00`, n: d.hours.find((x) => x.h === h)?.n ?? 0 }))} label={tx('hours')} empty={tx('none.period')} every={6} /></Card>
      </div>
      <Card title={tx('recentGames')} icon="list"><Games games={d.recent} /></Card>
    </>
  );
}

export function LearningPage({ d }: P) {
  const tx = useTx();
  const w = useWords();
  const [metric, setMetric] = useState<'lessons' | 'puzzles'>('lessons');
  const cols = useColumns(d, metric);
  const themes = d.themes.filter((x) => w.theme(x.id) !== x.id);
  const hard = [...d.lessons].sort((a, b) => b.mistakes - a.mistakes).filter((x) => x.mistakes > 0).slice(0, 6);
  return (
    <>
      <div className="dash-tiles">
        <section className="dash-card"><Tile label={tx('m.lessons')} value={nice(total(d, 'lessons'))}><Change now={total(d, 'lessons')} before={d.previous.lessons} days={d.days} /></Tile></section>
        <section className="dash-card"><Tile label={tx('m.puzzles')} value={nice(total(d, 'puzzles'))}><Change now={total(d, 'puzzles')} before={d.previous.puzzles} days={d.days} /></Tile></section>
        <section className="dash-card"><Tile label={tx('solvedShare')} value={percent(d.answers.solved, d.answers.tried)} /></section>
        <section className="dash-card" title={tx('opensNote')}><Tile label={tx('opens')} value={nice(d.totals.opens)} /></section>
      </div>
      <div className="dash-two">
        <Card title={tx('activity')} icon="train" className="big" tools={<Segmented label={tx('activity')} value={metric} options={(['lessons', 'puzzles'] as const).map((v) => ({ value: v, label: tx(`m.${v}`) }))} onChange={setMetric} />}><Columns items={cols} label={tx(`m.${metric}`)} empty={tx('none.period')} every={cols.length > 9 ? 2 : 1} /></Card>
        <Card title={tx('startLevels')} icon="medal"><Columns items={LEVELS.map((l) => ({ key: String(l.id), label: String(l.id), title: tx('level', { n: l.id }), n: d.levels.find((x) => x.level === l.id)?.n ?? 0 }))} label={tx('startLevels')} empty={tx('none.players')} /></Card>
        <Card title={tx('topLessons')} icon="book"><Rows items={d.lessons.slice(0, 6).map((x) => ({ key: x.id, label: w.lesson(x.id), n: x.n }))} empty={tx('none.lessons')} /></Card>
        <Card title={tx('hardLessons')} icon="bulb"><Rows items={hard.map((x) => ({ key: x.id, label: w.lesson(x.id), n: x.mistakes, value: x.mistakes.toFixed(1) }))} empty={tx('none.lessons')} /></Card>
        <Card title={tx('themes')} icon="target"><Rows items={themes.slice(0, 6).map((x) => ({ key: x.id, label: w.theme(x.id), n: x.n, note: tx('solvedOf', { p: percent(x.solved, x.n) }) }))} empty={tx('none.period')} /></Card>
      </div>
    </>
  );
}

export function CommunityPage({ d, open }: P) {
  const tx = useTx();
  const w = useWords();
  return (
    <>
      <div className="dash-tiles">
        <section className="dash-card"><Tile label={tx('friends')} value={nice(d.totals.friends)} /></section>
        <section className="dash-card"><Tile label={tx('requests')} value={nice(d.totals.requests)} /></section>
        <section className="dash-card"><Tile label={tx('clubs')} value={nice(d.totals.clubs)} /></section>
        <section className="dash-card"><Tile label={tx('messages')} value={nice(d.totals.messages)} /></section>
      </div>
      <div className="dash-two">
        <Card title={tx('reports')} icon="flag" className="big">
          {d.reports.length ? (
            <ul className="dash-reports">
              {d.reports.map((r) => (
                <li key={r.id}>
                  <div><b>{w.why(r.reason)}</b><small>{w.ago(r.at)}</small></div>
                  <p><button type="button" onClick={() => open(r.reported)} disabled={!r.reported}>{r.reported ? `@${r.reported}` : tx('gone')}</button> {tx('reportedBy', { name: r.reporter ? `@${r.reporter}` : tx('gone') })}{r.total > 1 && <span className="dash-pill down">{tx('times', { n: r.total })}</span>}</p>
                  {r.note && <blockquote>{r.note}</blockquote>}
                </li>
              ))}
            </ul>
          ) : <p className="dash-none flat">{tx('none.reports')}</p>}
        </Card>
        <Card title={tx('topClubs')} icon="users"><Rows items={d.clubs.map((c) => ({ key: String(c.id), label: c.name, n: c.members, note: tx('posts', { n: c.posts }) }))} empty={tx('none.clubs')} /></Card>
      </div>
    </>
  );
}
