import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type PuzzleLogRow } from '../progress/db';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { TopBack } from '../ui/TopBack';
import { Parts } from '../ui/Parts';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { LineChart } from '../ui/LineChart';
import { ResultBar, Form } from '../ui/Results';
import { SkillBar, StatCard } from '../ui/bits';
import { gamePoints, puzzlePoints, type Point, type RatingMode } from '../rating/history';
import { endOf, nameOf, openingOf, useGames, useOpenReview, type PastGame } from '../games/past';
import { PARTS, puzzleStats, scoreOf, statsOf, type Tally } from '../games/stats';
import { useOpenings } from '../openings/useOpenings';
import { useAccount } from '../sync/account';
import { THEME_ICON } from '../puzzles/themes';

const MODES: [RatingMode, IconName][] = [['rapid', 'clock'], ['blitz', 'bolt'], ['bullet', 'bullet'], ['classical', 'hourglass'], ['daily', 'calendar'], ['bots', 'bot'], ['puzzle', 'goti']];
const PERIODS = [7, 30, 90, 365, 0] as const;
type Period = (typeof PERIODS)[number];
const THEMES = new Set(Object.keys(THEME_ICON).filter((k) => !(PARTS as readonly string[]).includes(k)));

const change = (pts: Point[]) => (pts.length > 1 ? pts[pts.length - 1].rating - pts[0].rating : 0);
const Change = ({ by }: { by: number }) => (by ? <span className={`num ${by > 0 ? 'up' : 'down'}`}>{by > 0 ? '+' : '−'}{Math.abs(by)}</span> : null);

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rt-panel"><h2>{title}</h2><div className="card rt-rows">{children}</div></section>;
}
/** A name and its score, then the result bar and how many games. */
function Line({ label, tally }: { label: string; tally: Tally }) {
  return <div className="rt-line"><span>{label}</span><b className="num">{scoreOf(tally)}%</b><ResultBar tally={tally} /><span className="muted tiny num">{tally.n}</span></div>;
}

/** Your ratings: every kind at a glance, and behind each one its graph and what your games say about you. */
export default function Ratings() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const games = useGames();
  const log = useLiveQuery(() => db.puzzleLog.orderBy('seq').toArray(), []);
  const old = useLiveQuery(() => db.ratingLog.orderBy('at').toArray(), []);
  const imported = useLiveQuery(() => db.rating.get('main'), []);
  const [period, setPeriod] = useState<Period>(0);
  const all = useMemo(() => {
    if (!games || !log || !old) return null;
    return MODES.map(([mode, icon]) => {
      const mine = mode === 'puzzle' ? [] : games.filter((g) => (mode === 'bots' ? !g.speed : g.speed === mode));
      // signed out, the account's games are not here: the ratings noted on this device still draw the line
      const pts = mode === 'puzzle' ? puzzlePoints(log) : gamePoints(mine).length ? gamePoints(mine) : old.filter((r) => r.mode === mode).map((r) => ({ at: r.at, rating: r.rating }));
      return { mode, icon, games: mine, pts, n: mode === 'puzzle' ? log.length : mine.length || pts.length };
    });
  }, [games, log, old]);
  const asked = params.get('m');
  const now = all && (all.find((m) => m.mode === asked) ?? [...all].sort((a, b) => b.n - a.n)[0]);

  return (
    <section className="rt" data-open={!!asked}>
      <div className="rt-nav">
        <TopBack to="/me" title={t('ratings.title')} />
        {!all || !now ? <Waiting /> : (
          <nav className="list-rows" aria-label={t('ratings.mode')}>
            {all.map((m) => (
              <Link key={m.mode} to={`/me/ratings?m=${m.mode}`} replace={!!asked} className={m === now ? 'on' : undefined} aria-current={m === now ? 'page' : undefined}>
                <Icon name={m.icon} size={30} /><strong>{t(`ratings.m.${m.mode}`)}</strong>
                {m.pts.length ? <><Change by={change(m.pts)} /><b className="num rt-now">{m.pts[m.pts.length - 1].rating}</b></> : <span className="muted" aria-hidden="true">–</span>}
              </Link>
            ))}
          </nav>
        )}
        <Link className="small rt-more" to={imported ? `/start/import/${imported.site}` : '/start'}>{t(imported ? 'me.reimport' : 'me.findLevel')} ›</Link>
      </div>
      {all && now && (
        <div className="rt-main">
          <div className="rt-back"><TopBack to="/me/ratings" title={t(`ratings.m.${now.mode}`)} /></div>
          {now.n === 0
            ? <Empty><p>{t(`ratings.empty.${now.mode}`)}</p><Link className="btn btn-ico" to={now.mode === 'puzzle' ? '/train/puzzle' : now.mode === 'bots' ? '/play/game' : '/play'}><Ico name="play" /><span>{t(now.mode === 'puzzle' ? 'rt.solve' : 'rt.play')}</span></Link></Empty>
            : <Detail key={now.mode} mode={now.mode} games={now.games} pts={now.pts} log={log ?? []} period={period} onPeriod={setPeriod} />}
        </div>
      )}
    </section>
  );
}

function Detail({ mode, games, pts, log, period, onPeriod }: { mode: RatingMode; games: PastGame[]; pts: Point[]; log: PuzzleLogRow[]; period: Period; onPeriod: (p: Period) => void }) {
  const { t } = useTranslation();
  const since = useMemo(() => (period ? new Date(new Date().setHours(0, 0, 0, 0) - (period - 1) * 864e5).toISOString() : ''), [period]);
  // the line starts from where you stood when the period began
  const from = pts.findIndex((p) => p.at >= since);
  const shown = from < 0 ? [] : pts.slice(Math.max(0, period ? from - 1 : 0)).map((p) => (p.at < since ? { ...p, at: since } : p));
  const inside = useMemo(() => games.filter((g) => g.at >= since), [games, since]);
  const best = pts.length ? Math.max(...pts.map((p) => p.rating)) : null;
  const graph = (
    <>
      {shown.length > 1 && <LineChart points={shown} label={t('ratings.chart', { mode: t(`ratings.m.${mode}`) })} max={400} axis />}
      {mode === 'bots' && <p className="muted tiny">{t('ratings.noteBots')}</p>}
    </>
  );
  return (
    <>
      <div className="rt-head">
        {pts.length > 0 && <span className="num rv-acc">{pts[pts.length - 1].rating}</span>}<Change by={change(shown)} />
        <select className="input" value={period} onChange={(e) => onPeriod(Number(e.target.value) as Period)} aria-label={t('rt.period')}>{PERIODS.map((p) => <option key={p} value={p}>{t(`rt.p.${p}`)}</option>)}</select>
      </div>
      {mode === 'puzzle' ? <PuzzlePart log={log.filter((r) => r.at >= since)} best={best} graph={graph} /> : <GamePart mode={mode} games={inside} best={best} graph={graph} />}
    </>
  );
}

function PuzzlePart({ log, best, graph }: { log: PuzzleLogRow[]; best: number | null; graph: ReactNode }) {
  const { t } = useTranslation();
  const s = useMemo(() => puzzleStats(log, THEMES), [log]);
  return (
    <Parts className="always" label={t('ratings.title')} parts={[
      { id: 'rating', tab: t('ratings.title'), body: (
        <>
          {graph}
          <div className="grid3 rt-cards">
            <StatCard label={t('ratings.peak')} value={best ?? '–'} />
            <StatCard label={t('rt.solved')} value={`${s.right}/${s.n}`} />
            <StatCard label={t('rt.run')} value={s.bestRun} />
          </div>
          {s.n > 0 && <div className="card rt-rows"><ResultBar tally={{ n: s.n, won: s.right, drew: 0, lost: s.n - s.right }} /><div className="row-between small"><span className="muted">{t('rt.form')}</span><Form form={s.form} /></div></div>}
        </>
      ) },
      ...(s.themes.length ? [{ id: 'themes', tab: t('rt.themes'), body: <div className="card rt-rows two">{s.themes.map((x) => <Line key={x.theme} label={t(`ptheme.${x.theme}`)} tally={x} />)}</div> }] : []),
    ]} />
  );
}

function GamePart({ mode, games, best, graph }: { mode: RatingMode; games: PastGame[]; best: number | null; graph: ReactNode }) {
  const { t } = useTranslation();
  const [side, setSide] = useState<'both' | 'w' | 'b'>('both');
  const { data } = useOpenings();
  const open = useOpenReview();
  const place = usePlace(mode);
  const [all, s] = useMemo(() => {
    const of = (list: PastGame[]) => statsOf(list, (g) => (data ? openingOf(data, g.moves) : null), endOf);
    const both = of(games);
    return [both, side === 'both' ? both : of(games.filter((g) => g.you === side))];
  }, [games, side, data]);
  const versus = (['stronger', 'even', 'weaker'] as const).filter((k) => s.versus[k].n > 0);
  const sides = (
    <div className="presets" role="group" aria-label={t('hist.side')}>
      {([['both', 'hist.all'], ['w', 'hist.white'], ['b', 'hist.black']] as const).map(([v, k]) => <button key={v} type="button" className="chip" aria-pressed={side === v} onClick={() => setSide(v)}>{t(k)}</button>)}
    </div>
  );
  return (
    <Parts className="always" label={t('ratings.title')} parts={[
      { id: 'rating', tab: t('ratings.title'), body: (
        <>
          {graph}
          <div className="grid3 rt-cards">
            <StatCard label={t('ratings.peak')} value={best ?? '–'} />
            <StatCard label={t('insights.games')} value={all.all.n} />
            <StatCard label={t('insights.score')} value={all.all.n ? `${scoreOf(all.all)}%` : '–'} />
            <StatCard label={t('rt.run')} value={all.bestRun} />
            <StatCard label={t('insights.avgMoves')} value={all.avgMoves || '–'} />
            <StatCard label={t(place ? 'rt.friends' : 'rt.opponent')} value={place ?? all.avgOpponent ?? '–'} />
          </div>
        </>
      ) },
      { id: 'results', tab: t('rt.results'), body: (
        <>
          {sides}
          {s.all.n === 0 ? <p className="muted">{t('hist.none')}</p> : (
            <div className="card rt-rows">
              <ResultBar tally={s.all} counts />
              <div className="row-between small"><span className="muted">{t('rt.form')}</span><Form form={s.form} /></div>
              {s.bestWin && <button type="button" className="row-between small rt-best" onClick={() => open(s.bestWin as PastGame)}><span className="muted">{t('rt.bestWin')}</span><span>{nameOf(s.bestWin, t)} <b className="num">{s.bestWin.botRating}</b> ›</span></button>}
            </div>
          )}
          <div className="rt-panels">
            {versus.length > 0 && <Panel title={t('rt.versus')}>{versus.map((k) => <Line key={k} label={t(`rt.${k}`)} tally={s.versus[k]} />)}</Panel>}
            {s.ends.length > 0 && <Panel title={t('rt.ends')}>{s.ends.map((e) => <Line key={e.reason} label={t(`end.${e.reason}`)} tally={e} />)}</Panel>}
            {s.accuracy && <Panel title={t('review.accuracy')}>{(['all', ...PARTS] as const).map((k) => s.accuracy?.[k] != null && <SkillBar key={k} label={t(k === 'all' ? 'rt.reviewed' : `rv.phase.${k}`, { count: s.accuracy.n })} pct={s.accuracy[k]} low={50} />)}</Panel>}
          </div>
        </>
      ) },
      { id: 'openings', tab: t('rt.openings'), body: (
        <>
          {sides}
          {s.openings.length === 0 ? <p className="muted">{t('hist.none')}</p> : <div className="card rt-rows two">{s.openings.map((o) => <Line key={o.name} label={o.name} tally={o} />)}</div>}
        </>
      ) },
    ]} />
  );
}

/** Your place among your friends at this speed, such as "2/7". Null for bots, signed out, or with nobody to compare with. */
function usePlace(mode: RatingMode): string | null {
  const { signedIn } = useAccount();
  const [place, setPlace] = useState<string | null>(null);
  const online = signedIn && mode !== 'bots';
  useEffect(() => {
    if (!online) return;
    let live = true;
    void fetch(`/api/leaderboard?scope=friends&speed=${mode}`).then((r) => (r.ok ? (r.json() as Promise<{ players?: { you: boolean }[] }>) : null)).catch(() => null).then((d) => {
      const at = d?.players?.findIndex((p) => p.you) ?? -1;
      if (live && d?.players && at >= 0 && d.players.length > 1) setPlace(`${at + 1}/${d.players.length}`);
    });
    return () => { live = false; };
  }, [online, mode]);
  return place;
}
