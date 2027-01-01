import { FirstUseTip } from '../ui/FirstUseTip';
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

/** Home: play online first, then the next step in your training, puzzles and a game with Sheru. */
export default function Today() {
  const { t } = useTranslation();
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
  const recent = useGames()?.slice(0, 3) ?? [];
  const [pool, setPool] = useState<PuzzleItem[]>(() => pools.get(self.level) ?? []);
  useEffect(() => {
    let live = true;
    loadPlacement().then((p) => { const list = p[self.level] ?? p[1] ?? []; pools.set(self.level, list); if (live) setPool(list); }).catch(() => undefined);
    return () => { live = false; };
  }, [self.level]);
  const daily = useKeptQuery('home.daily', () => dailyChoice(pool,todayDate()), [pool]) ?? null;
  const dailyDone = useKeptQuery(`home.solved.${daily?.id}`, async () => (daily ? (await db.puzzleLog.where('puzzleId').equals(daily.id).count()) > 0 : false), [daily?.id]) ?? false;

  const next = coach?.next ?? null;
  const to = next?.to;
  useEffect(() => { let gone = false; void stepFen(next).then((f) => !gone && setStepBoard((lastStepBoard = f))); return () => { gone = true; }; // the step is the same as long as its address is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);

  const puzzleCard = (
    <Card
      to={daily && !dailyDone ? '/train/puzzle' : `/train/level/${self.level}`} fen={daily?.fen ?? START_BOARD} art={<Icon name="puzzle" size={36} />}
      title={t('train.daily.title')} done={dailyDone} cta={t('h.puzzles')}
      stat={puzzles && <span className="h-num"><b className="num">{puzzles.rating}</b>{puzzles.streak > 0 && <><Icon name="flame" size={18} /><b className="num">{puzzles.streak}</b></>}</span>}
    />
  );
  const behind = coach?.done.filter(Boolean).length ?? 0;
  // what waits for you, unless the training card below already starts with it
  const waiting = ([['fix', wrong, 'alert', '/analyze/mistakes'], ['review', due, 'eye', '/train/review']] as [string, number, IconName, string][]).filter(([, n]) => n > 0);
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
        <Link className="h-me" to="/me"><Avatar avatar={profile.avatar} size={44} /><span className="h-who"><strong>{profile.name || t('me.guest')} <Flair id={profile.flair} size={18} /></strong>{(day?.goalMet || stats.streak > 0) && <span className="muted small">{day?.goalMet ? t('h.met') : t('h.keep', { count: stats.streak })}</span>}</span></Link>
      </div>
      {waiting.length > 0 && <div className="h-dues">
        {waiting.map(([kind, n, icon, to]) => <Link key={kind} className={`h-due h-due-priority ${kind}`} to={to}><Icon name={icon} size={34} /><span className="grow"><strong>{t(`h.${kind}`, { count: n })}</strong><span className="small">{t(kind === "fix" ? "overhaul.fixNow" : "go.review")}</span></span><Ico name="fwd" /></Link>)}
      </div>}
      {recent.length > 0 && <Link className="h-due" to="/play/review" state={{newest:true}}><Icon name="lupa" size={28}/><strong className="grow">{t("analyze.review")}</strong><Ico name="fwd"/></Link>}
      <FirstUseTip feature="learning" />
      <div className="h-grid overhaul-home">
        {!(next?.kind==="fix" && wrong>0 || next?.kind==="review" && due>0) && lessonCard}
        {puzzleCard}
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
        <Card to="/play/game" fen="r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w" art={<img className="sheru-av" src={SHERU_IMG} alt="" width="36" height="36" style={{ width: 36, height: 36 }} />} title={t('bot.sheru')} stat={<span className="h-num"><b className="num">{sheruRating(1)}–{sheruRating(SHERU_LEVELS)}</b></span>} done={gamesToday > 0} cta={t('pl.sheru')} />
      </div>
      {prefs.homeRecent && recent.length > 0 && (
        <section className="stack h-last">
          <h2>{t('h.recent')}</h2>
          <div className="list-rows card-rows h-recent">
            {recent.map((g) => (
              <button key={g.id} type="button" onClick={() => review(g)}>
                <MiniBoard board={finalBoard(g.moves)} flip={g.you === 'b'} />
                <strong className="grow">{nameOf(g, t)} {g.botRating > 0 && <span className="muted small">{g.botRating}</span>}</strong>
                <span className={`result-chip ${outcomeOf(g)}`}>{t(`hist.r.${outcomeOf(g)}`)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
