import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { nameOf, useGames, useOpenReview } from '../games/past';
import { usePrefs } from '../prefs/prefs';
import { finalBoard, outcomeOf } from '../games/store';
import { useKeptQuery } from '../ui/useKeptQuery';
import { db } from '../progress/db';
import { useCoach } from '../coach/useCoach';
import { stepFen, stepIcon, useStepName } from '../coach/words';
import { today as todayDate } from '../progress/clock';
import { localDate, showDate } from '../progress/dates';
import { dayCounts } from '../progress/week';
import { useInbox } from '../live/inbox';
import { useAccount } from '../sync/account';
import { useStats } from '../progress/useStats';
import { usePuzzleStats } from '../puzzles/rating';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { dailyChoice } from '../puzzles/daily';
import { dueCount } from '../review/queue';
import { loadMistakes, toFix } from '../coach/mistakes';
import { useSelfRating } from '../rating/self';
import { SHERU_LEVELS, sheruRating } from '../engine/bots';
import { Avatar, useProfile } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { MiniBoard } from '../openings/MiniBoard';
import { SHERU_IMG, START_BOARD } from '../ui/Stage';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { QUICK, tcLabel } from './quick';

// remembered between visits, like the reads below
let lastStepBoard = START_BOARD;
const pools = new Map<number, PuzzleItem[]>();

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** The seven dates, Monday first, of the week holding `day`. */
function weekOf(day: string): string[] {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return DAYS.map(() => { const out = localDate(d); d.setDate(d.getDate() + 1); return out; });
}

/** One thing to do next: a board, what it is, and the button. The whole card is the link. */
function Card({ to, fen, art, title, stat, cta, done }: { to: string; fen: string; art: ReactNode; title: string; stat?: ReactNode; cta: string; done?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link className="h-card" to={to}>
      <MiniBoard board={fen.split(' ')[0]} flip={fen.split(' ')[1] === 'b'} />
      <span className="h-info">{art}<span className="grow"><strong>{title}</strong>{stat}</span>{done && <span className="h-done" role="img" aria-label={t('td.done')}><Ico name="check" size={16} /></span>}</span>
      <span className="btn h-cta secondary">{cta}</span>
    </Link>
  );
}

/** A hand-drawn flame wide enough to hold a four-digit day count. */
function StreakBadge({ days }: { days: number }) {
  return (
    <svg className="streak-badge" width="68" height="68" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <g filter="url(#sketch)">
        <path d="M34 2c2 11 27 17 27 36 0 15-13 24-29 24S3 53 3 39c0-10 6-15 10-21 1 6 4 9 7 9 5-7 5-17 14-25z" fill="#E4793A" fillOpacity="0.9" stroke="var(--text)" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="32" cy="43" rx="23" ry="14" fill="var(--surface)" />
      </g>
      <text x="32" y="43" textAnchor="middle" dominantBaseline="central" fill="var(--text)" fontSize={days > 999 ? 15 : 19} fontWeight="700">{days}</text>
    </svg>
  );
}

/** Home: ways to play beside a puzzle, your lesson and a bot; below, your games, a friend, today's puzzle and your week. */
export default function Today() {
  const { t, i18n } = useTranslation();
  const review = useOpenReview();
  const prefs = usePrefs();
  const [tc, setTc] = useState(3);
  const profile = useProfile();
  const self = useSelfRating();
  const stats = useStats();
  const puzzles = usePuzzleStats();
  const coach = useCoach();
  const stepName = useStepName();
  const [stepBoard, setStepBoard] = useState(lastStepBoard);
  const day = useKeptQuery('home.day', () => db.daily.get(todayDate()));
  const due = useKeptQuery('home.due', dueCount) ?? 0;
  const wrong = useKeptQuery('home.wrong', async () => toFix(await loadMistakes()).length) ?? 0;
  const gamesToday = useKeptQuery('home.played', () => db.games.where('at').aboveOrEqual(new Date(`${todayDate()}T00:00:00`).toISOString()).count()) ?? 0;
  const recent = useGames()?.slice(0, 5) ?? [];
  const { signedIn } = useAccount();
  const friend = useInbox(signedIn)?.friends?.[0];
  const week = weekOf(todayDate());
  const kept = useKeptQuery(`home.week.${week[0]}`, async () => (await db.daily.bulkGet(week)).map(dayCounts), [week[0]]) ?? [];
  const [pool, setPool] = useState<PuzzleItem[]>(() => pools.get(self.level) ?? []);
  useEffect(() => {
    let live = true;
    loadPlacement().then((p) => { const list = p[self.level] ?? p[1] ?? []; pools.set(self.level, list); if (live) setPool(list); }).catch(() => undefined);
    return () => { live = false; };
  }, [self.level]);
  const daily = useKeptQuery('home.daily', () => dailyChoice(pool, todayDate()), [pool]) ?? null;
  const dailyDone = useKeptQuery(`home.solved.${daily?.id}`, async () => (daily ? (await db.puzzleLog.where('puzzleId').equals(daily.id).count()) > 0 : false), [daily?.id]) ?? false;

  const next = coach?.next ?? null;
  const to = next?.to;
  useEffect(() => { let gone = false; void stepFen(next).then((f) => !gone && setStepBoard((lastStepBoard = f))); return () => { gone = true; }; // the step is the same as long as its address is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);

  const puzzleCard = (
    <Card
      to={`/train/level/${self.level}`} fen={pool[1]?.fen ?? START_BOARD} art={<Icon name="puzzle" size={36} />}
      title={t('h.puzzle')} cta={t('h.puzzles')}
      stat={puzzles && <span className="h-num"><b className="num">{puzzles.rating}</b>{puzzles.streak > 0 && <><Icon name="flame" size={18} /><b className="num">{puzzles.streak}</b></>}</span>}
    />
  );
  const behind = coach?.done.filter(Boolean).length ?? 0;
  // what waits for you, unless the training card below already starts with it
  const waiting = ([['fix', wrong, 'alert', '/analyze/mistakes'], ['review', due, 'eye', '/train/review']] as [string, number, IconName, string][]).filter(([kind, n]) => n > 0 && !!coach && next?.kind !== kind);
  const lessonCard = (
    <Card
      to={to ?? '/learn'} fen={stepBoard} art={<Icon name={next ? stepIcon(next) : 'cap'} size={36} />} title={next?.kind === 'lesson' ? t(`unit.${next.what!.slice(0, 6)}.title`) : next ? stepName(next) : t('h.training')} done={!!coach && !next} cta={t(!next ? 'h.training' : behind ? 'learn.continue' : 'coach.start')}
      stat={coach && next && <span className="h-num"><b className="num">{behind + 1}/{coach.done.length}</b></span>}
    />
  );

  return (
    <section className="home" aria-labelledby="screen-title">
      <h1 id="screen-title" className="sr-only">{t('app.name')}</h1>
      <div className="h-head">
        <Link className="h-me" to="/me"><Avatar avatar={profile.avatar} size={44} /><span className="h-who"><strong>{profile.name || t('me.guest')} <Flair id={profile.flair} size={18} /></strong>{day?.goalMet && <span className="muted small">{t('h.met')}</span>}</span></Link>
        <Link className="h-streak" to="/me/streak" aria-label={t('h.dayStreak', { count: stats.streak })} title={t('h.dayStreak', { count: stats.streak })}><StreakBadge days={stats.streak} /></Link>
      </div>
      {waiting.length > 0 && <div className="h-dues">
        {waiting.map(([kind, n, icon, to]) => <Link key={kind} className="h-due" to={to}><Icon name={icon} size={26} /><strong>{t(`h.${kind}`, { count: n })}</strong><Ico name="fwd" /></Link>)}
      </div>}
      <div className="panel h-hero">
        {prefs.homePlay && <div className="h-play">
          <h2>{t('pl.online')}</h2>
          <div className="qm" role="group" aria-label={t('live.time')}>
            {QUICK.map((i) => <button key={i} type="button" className="seg" aria-pressed={tc === i} onClick={() => setTc(i)}>{tcLabel(i)}</button>)}
          </div>
          <Link className="btn" to={`/play/online?tc=${tc}&go=1`}>{t('pl.start')}</Link>
          <div className="h-ways">
            <Link className="big-row" to="/play/online"><Icon name="ghoda" size={28} />{t('pl.online')}</Link>
            <Link className="big-row" to="/play/clubs"><Icon name="crown" size={28} />{t('club.title')}</Link>
            <Link className="big-row" to="/play/game"><img className="sheru-av" src={SHERU_IMG} alt="" width="28" height="28" />{t('h.coach')}</Link>
            <Link className="big-row" to="/play/friend"><Icon name="people" size={28} />{t('pl.friend')}</Link>
          </div>
        </div>}
        {puzzleCard}
        {lessonCard}
        <Card to="/play/game?bot=rohan" fen="r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w" art={<img className="sheru-av" src={SHERU_IMG} alt="" width="36" height="36" />} title={t('bot.sheru')} stat={<span className="h-num"><b className="num">{sheruRating(1)}–{sheruRating(SHERU_LEVELS)}</b></span>} done={gamesToday > 0} cta={t('pl.bots')} />
      </div>
      <div className="h-low">
        <div className="h-col">
          <section className="card h-box">
            <h2>{t('friends.challenge')}</h2>
            {friend
              ? <div className="h-match"><Avatar avatar={friend.avatar} size={48} /><strong className="grow">{friend.displayName || friend.username}</strong><Link className="btn compact" to={`/play/friend?to=${encodeURIComponent(friend.username)}`}>{t('friends.challenge')}</Link></div>
              : <Link className="btn secondary" to="/play/friends">{t('friends.find')}</Link>}
          </section>
          <Link className="card h-box h-week" to="/me/streak">
            <span className="h-row"><Icon name="flame" size={32} /><strong>{t('h.dayStreak', { count: stats.streak })}</strong></span>
            <span className="h-days">{DAYS.map((d, i) => <span key={d}><small className="muted">{t(`day.${d}`)}</small><i className={kept[i] ? 'on' : week[i] === todayDate() ? 'now' : ''} /></span>)}</span>
          </Link>
          <Link className="card h-box h-row" to="/play/leaderboard"><Icon name="chart" size={32} /><strong className="grow">{t('h.board')}</strong><Ico name="fwd" /></Link>
        </div>
        <section className="card h-box h-today">
          <div className="h-row"><Icon name="puzzle" size={40} /><span><h2>{t('train.daily.title')}</h2>{daily && <span className="muted">{t(daily.fen.split(' ')[1] === 'b' ? 'editor.blackMoves' : 'editor.whiteMoves')}</span>}</span></div>
          <Link className="h-daily" to="/train/puzzle" aria-label={t('train.daily.title')}><MiniBoard board={(daily?.fen ?? START_BOARD).split(' ')[0]} flip={daily?.fen.split(' ')[1] === 'b'} /></Link>
          <Link className="btn secondary h-cta" to="/train/puzzle">{dailyDone ? t('td.done') : t('h.puzzles')}</Link>
        </section>
        {prefs.homeRecent && recent.length > 0 && (
          <section className="card h-box">
            <h2>{t('hist.title')}</h2>
            <ul className="h-hist">
              {recent.map((g) => (
                <li key={g.id}><button type="button" onClick={() => review(g)}>
                  <MiniBoard board={finalBoard(g.moves)} flip={g.you === 'b'} />
                  <span className="grow"><strong>{nameOf(g, t)} {g.botRating > 0 && <span className="muted small num">{g.botRating}</span>}</strong><span className="muted small num">{t('h.moves', { count: Math.ceil(g.moves.length / 2) })} · {showDate(g.at, i18n.language, { day: 'numeric', month: 'short' })}{g.acc?.all != null && ` · ${g.acc.all}%`}</span></span>
                  <span className={`result-chip ${outcomeOf(g)}`}>{t(`hist.r.${outcomeOf(g)}`)}</span>
                </button></li>
              ))}
            </ul>
            <Link className="h-all" to="/play/history">{t('h.allGames')} ›</Link>
          </section>
        )}
      </div>
    </section>
  );
}
