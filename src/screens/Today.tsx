import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { setLastGame } from '../engine/lastGame';
import { usePrefs } from '../prefs/prefs';
import { finalBoard, outcomeOf } from '../games/store';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { LEVELS, MAX_GUIDED_LEVEL } from '../content/levels';
import { getLesson } from '../content/loadLesson';
import { loadPath } from '../progress/facts';
import { currentUnitId } from '../progress/unlocks';
import { loadSkills, nextFocus } from '../progress/skills';
import { today as todayDate } from '../progress/clock';
import { useStats } from '../progress/useStats';
import { usePuzzleStats } from '../puzzles/rating';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { pickDaily } from '../puzzles/daily';
import { dueCount } from '../review/queue';
import { useSelfRating } from '../rating/self';
import { Avatar, useProfile } from '../profile/profile';
import { Flair } from '../profile/Flair';
import { MiniBoard } from '../openings/MiniBoard';
import { SHERU_IMG, START_BOARD } from '../ui/Stage';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { QUICK, tcLabel } from './quick';

/** One thing to do next: a board, what it is, and the button. The whole card is the link. */
function Card({ to, fen, art, title, stat, cta, done }: { to: string; fen: string; art: ReactNode; title: string; stat?: ReactNode; cta: string; done?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link className="h-card" to={to}>
      <MiniBoard board={fen.split(' ')[0]} flip={fen.split(' ')[1] === 'b'} />
      <span className="h-info">{art}<span className="grow"><strong>{title}</strong>{stat}</span>{done && <span className="h-done" role="img" aria-label={t('td.done')}><Ico name="check" size={16} /></span>}</span>
      <span className="btn secondary h-cta">{cta}</span>
    </Link>
  );
}

/** Home: play now, or carry on with puzzles, a lesson or a game with Sheru. */
export default function Today() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const prefs = usePrefs();
  const [tc, setTc] = useState(3);
  const profile = useProfile();
  const self = useSelfRating();
  const stats = useStats();
  const puzzles = usePuzzleStats();
  const path = useLiveQuery(loadPath, []);
  const skills = useLiveQuery(loadSkills, []);
  const day = useLiveQuery(() => db.daily.get(todayDate()), []);
  const due = useLiveQuery(dueCount, []) ?? 0;
  const gamesToday = useLiveQuery(() => db.games.where('at').aboveOrEqual(new Date(`${todayDate()}T00:00:00`).toISOString()).count(), []) ?? 0;
  const recent = useLiveQuery(() => db.games.orderBy('at').reverse().limit(3).toArray(), []) ?? [];
  const [pool, setPool] = useState<PuzzleItem[]>([]);
  useEffect(() => {
    let live = true;
    loadPlacement().then((p) => live && setPool(p[self.level] ?? p[1] ?? [])).catch(() => undefined);
    return () => { live = false; };
  }, [self.level]);
  const daily = pool.length ? pickDaily(pool, todayDate()) : null;
  const dailyDone = useLiveQuery(async () => (daily ? (await db.puzzleLog.where('puzzleId').equals(daily.id).count()) > 0 : false), [daily?.id]) ?? false;

  const units = LEVELS.flatMap((l) => l.units);
  const unit = units.find((u) => u.id === (path && currentUnitId(units, path.statuses, path.startLevel))) ?? units[0];
  const lessonId = unit.lessonIds.find((id) => !path?.completedLessons.has(id)) ?? unit.lessonIds[0];
  const first = getLesson(lessonId)?.exercises[0];
  // past the guided lessons, the lesson card trains your weakest skill instead
  const focus = self.level > MAX_GUIDED_LEVEL && skills ? nextFocus(skills) : null;

  // on Level 1 the lesson comes before the puzzle: learn the moves first
  const puzzleCard = (
    <Card
      to={daily && !dailyDone ? '/train/puzzle' : `/train/level/${self.level}`} fen={daily?.fen ?? START_BOARD} art={<Icon name="goti" size={36} />}
      title={t('train.daily.title')} done={dailyDone} cta={t('h.puzzles')}
      stat={puzzles && <span className="h-num"><b className="num">{puzzles.rating}</b>{puzzles.streak > 0 && <><Icon name="diya" size={18} /><b className="num">{puzzles.streak}</b></>}</span>}
    />
  );
  const lessonCard = focus
      ? <Card to={focus.to} fen={pool[1]?.fen ?? START_BOARD} art={<Icon name="kitaab" size={36} />} title={t(`sk.${focus.id}`)} cta={t('h.train')} />
      : <Card to={`/lesson/${lessonId}`} fen={first && 'fen' in first ? first.fen : START_BOARD} art={<Icon name="kitaab" size={36} />} title={t(`lesson.${lessonId}.title`)} done={(day?.lessons ?? 0) > 0} cta={t('h.lesson')} />;

  return (
    <section className="home" aria-labelledby="screen-title">
      <h1 id="screen-title" className="sr-only">{t('app.name')}</h1>
      <div className="h-head">
        <Link className="h-me" to="/me"><Avatar avatar={profile.avatar} size={44} /><span className="h-who"><strong>{profile.name || t('me.guest')} <Flair id={profile.flair} size={18} /></strong>{(day?.goalMet || stats.streak > 0) && <span className="muted small">{day?.goalMet ? t('h.met') : t('h.keep', { count: stats.streak })}</span>}</span></Link>
        <Link className="h-streak" to="/me/streak"><Icon name="diya" size={34} /><strong>{t('today.streak', { count: stats.streak })}</strong></Link>
      </div>
      {due > 0 && <Link className="h-due" to="/train/review"><Icon name="eye" size={26} /><strong>{t('h.due', { count: due })}</strong><Ico name="fwd" /></Link>}
      <div className="h-grid">
        {prefs.homePlay && <div className="h-play">
          <h2>{t('pl.online')}</h2>
          <div className="qm" role="group" aria-label={t('live.time')}>
            {QUICK.map((i) => <button key={i} type="button" className="seg" aria-pressed={tc === i} onClick={() => setTc(i)}>{tcLabel(i)}</button>)}
          </div>
          <Link className="btn" to={`/play/online?tc=${tc}&go=1`}>{t('pl.start')}</Link>
          <div className="big-rows">
            <Link className="big-row" to="/play/game?bot=rohan"><Icon name="ghoda" size={28} />{t('pl.bots')}</Link>
            <Link className="big-row" to="/play/friend"><Icon name="people" size={28} />{t('pl.friend')}</Link>
          </div>
        </div>}
        {self.level === 1 ? <>{lessonCard}{puzzleCard}</> : <>{puzzleCard}{lessonCard}</>}
        <Card to="/play/game" fen="r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w" art={<img className="sheru-av" src={SHERU_IMG} alt="" width="40" height="40" />} title={t('bot.sheru')} done={gamesToday > 0} cta={t('pl.sheru')} />
      </div>
      {prefs.homeRecent && recent.length > 0 && (
        <section className="stack">
          <h2>{t('h.recent')}</h2>
          <div className="list-rows card-rows h-recent">
            {recent.map((g) => (
              <button key={g.id} type="button" onClick={() => { setLastGame({ moves: g.moves, you: g.you, botId: g.botId, botRating: g.botRating, result: g.result, times: g.times }); navigate('/play/review'); }}>
                <MiniBoard board={finalBoard(g.moves)} flip={g.you === 'b'} />
                <strong className="grow">{t(`bot.${g.botId}`, { defaultValue: g.botId })} <span className="muted small">{g.botRating}</span></strong>
                <span className={`result-chip ${outcomeOf(g)}`}>{t(`hist.r.${outcomeOf(g)}`)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
