import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LEVELS, MAX_GUIDED_LEVEL } from '../content/levels';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { availableLessons } from '../content/loadLesson';
import { Icon, type IconName } from '../app/Icon';
import { Sheet } from '../ui/Sheet';
import { loadPath, type PathState } from '../progress/facts';
import { currentUnitId } from '../progress/unlocks';
import { canStartLesson } from '../progress/hearts';
import type { Unit } from '../chess/exercise/types';
import { stageOf } from '../progress/stages';
import { dueCount } from '../review/queue';
import { Sheru } from '../ui/Sheru';
import { loadSkills, nextFocus } from '../progress/skills';
import { useSelfRating } from '../rating/self';

type NodeState = 'done' | 'current' | 'open' | 'locked';

/** Node look: finished, the unit to continue, open for practice or review, or locked. */
function stateOf(unit: Unit, path: PathState | undefined): NodeState {
  const st = path?.statuses.get(unit.id) ?? 'locked';
  if (st === 'done' || st === 'testedOut') return 'done';
  if (st === 'locked') return 'locked';
  return unit.id === currentUnitId(LEVELS.flatMap((l) => l.units), path!.statuses, path!.startLevel) ? 'current' : 'open';
}

/** Units that teach one piece also have a mini-game with that piece. */
const MINI: Record<string, string> = { 'L1-U02': 'rook', 'L1-U03': 'bishop', 'L1-U04': 'queen', 'L1-U05': 'knight', 'L1-U06': 'king' };

const WIDE = '(min-width: 900px)';
/** True on wide screens, where the picked unit shows beside the path instead of in a sheet. */
function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof matchMedia !== 'function') return () => {};
      const m = matchMedia(WIDE);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => typeof matchMedia === 'function' && matchMedia(WIDE).matches,
    () => false,
  );
}

export default function Learn() {
  const { t } = useTranslation();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const self = useSelfRating();
  const [picked, setPicked] = useState<number | null>(null);
  const path = useLiveQuery(loadPath, []);
  const levelId = picked ?? settings?.startLevel ?? 1;
  const skills = useLiveQuery(loadSkills, []);
  const focus = skills && nextFocus(skills);
  const setLevelId = setPicked;
  const [open, setOpen] = useState<Unit | null>(null);
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[2];
  const real = new Set(availableLessons().map((l) => l.id));
  const doneCount = level.units.filter((u) => stateOf(u, path) === 'done').length;
  const wide = useWide();
  const due = useLiveQuery(dueCount, []) ?? 0;
  const stage = stageOf(self.rating);
  const mini = level.units.find((u) => MINI[u.id] && stateOf(u, path) !== 'locked');
  // Nothing finished yet: offer the story of what chess is, before the first lesson.
  const newPlayer = levelId === 1 && !!path && [...path.statuses.values()].every((s) => s !== 'done' && s !== 'testedOut');
  const current = level.units.find((u) => stateOf(u, path) === 'current') ?? level.units[0];
  const selected = open && level.units.includes(open) ? open : current;
  // Levels without lessons yet get a training list instead, so every level has a clear first step.
  const atLevel: { id: string; to: string; icon: IconName; title?: string }[] = [
    { id: 'puzzles', to: `/train/level/${level.id}`, icon: 'talwar' },
    ...(focus ? [{ id: 'focus', to: focus.to, icon: 'eye' as const, title: t(`sk.${focus.id}`) }] : []),
    { id: 'game', to: '/play/game', icon: 'ghoda' },
    { id: 'endgames', to: '/train/endgames', icon: 'crown' },
    { id: 'openings', to: '/train/openings', icon: 'kitaab' },
  ];
  // On a wide screen the concept index, study plan and imbalances sit in the right column; on a phone they follow the path.
  const guides = (
    <div className="panel">
      {([['/concepts', 'kitaab', 'concepts'], ['/study-plan', 'chand', 'plan'], ['/imbalances', 'eye', 'imb']] as const).map(([to, icon, k]) => (
        <Link key={to} className="panel-row" to={to}>
          <Icon name={icon} size={36} />
          <span className="grow"><strong>{t(`${k}.title`)}</strong><span className="muted small block">{t(`${k}.sub`)}</span></span>
          <span className="go" aria-hidden="true">›</span>
        </Link>
      ))}
    </div>
  );

  const switcher = (
    <div className="stack">
      <h2 className="side-h">{t('learn.switch')}</h2>
      <div className="level-grid" role="group" aria-label={t('learn.switch')}>
        {LEVELS.map((l) => {
          const finished = l.units.length > 0 && l.units.every((u) => ['done', 'testedOut'].includes(path?.statuses.get(u.id) ?? ''));
          return (
            <button key={l.id} type="button" className={`level-btn${finished ? ' finished' : ''}`} aria-pressed={l.id === levelId}
              aria-label={`${t('learn.level', { n: l.id })}, ${t(l.nameKey)}`} onClick={() => setLevelId(l.id)}>
              <b>{l.id}</b>
              <span className="level-mark" aria-hidden="true">{finished ? '✓' : l.id === (settings?.startLevel ?? 1) ? t('lp.you') : ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section className="learn" aria-labelledby="screen-title">
      <header className="learn-head">
      <div className="ln-head">
        <div>
          <p className="eyebrow">{t('plan1.stage', { n: stage.id, name: t(`stage.${stage.key}`) })} · {t('learn.level', { n: level.id })}</p>
          <h1 id="screen-title" className="display">{t(level.nameKey)}</h1>
        </div>
        <Link className="btn secondary compact btn-ico" to="/me/path/exam">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 17 5-5-5-5" /><path d="m13 17 5-5-5-5" /></svg>
          <span>{t('ln.skip')}</span>
        </Link>
      </div>
      {level.units.length > 0 && (
        <div className="meter" role="img" aria-label={t('learn.unitsDone', { done: doneCount, total: level.units.length })}>
          <i style={{ width: `${(doneCount / level.units.length) * 100}%` }} />
        </div>
      )}

      {wide && switcher}
      </header>

      <div className="learn-main">
      {due > 0 && (
        <div className="hint small ln-weak" role="status">
          <span className="hint-tag">{t('ln.weak')}</span>{t('ln.weak.body', { count: due })} <Link to="/train/review">{t('ln.do')}</Link>
        </div>
      )}
      {newPlayer && (
        <Link className="panel-row card" to="/what-is-chess">
          <Sheru pose="happy" size={44} />
          <span className="grow"><strong>{t('what.card')}</strong><span className="muted small block">{t('what.card.sub')}</span></span>
          <span className="go" aria-hidden="true">›</span>
        </Link>
      )}
      {level.units.length === 0 ? (
        <>
          <p className="muted" style={{ margin: 0 }}>{t('lp.intro', { max: MAX_GUIDED_LEVEL })}</p>
          <div className="td-plan">
            {atLevel.map((x, i) => (
              <Link key={x.id} className={`td-row${i === 0 ? ' now' : ''}`} to={x.to}>
                <Icon name={x.icon} size={32} />
                <span className="td-body"><strong>{x.title ?? t(`lp.${x.id}`)}</strong><span className="muted small">{t(`lp.${x.id}.sub`)}</span></span>
                <span className="chev" aria-hidden="true">›</span>
              </Link>
            ))}
          </div>
          <button type="button" className="btn secondary" onClick={() => setLevelId(MAX_GUIDED_LEVEL)}>{t('learn.reviewLow')}</button>
        </>
      ) : (
        <div className="td-plan" role="list" aria-label={t(level.nameKey)}>
          {level.units.map((u, i) => {
            const st = stateOf(u, path);
            const sub = st === 'done' ? t('ln.mastered') : st === 'current' ? t('ln.next') : st === 'locked' ? t('ln.locked') : t('ln.lessonsN', { count: u.lessonIds.length });
            return (
              <button key={u.id} type="button" role="listitem" className={`td-row ${st === 'done' ? 'done' : st === 'current' ? 'now' : ''}${st === 'locked' ? ' dim' : ''}${wide && u === selected ? ' picked' : ''}`} onClick={() => setOpen(u)}
                aria-label={`${t(u.titleKey)}, ${t(`learn.state.${st}`)}`}>
                <span className="td-no">{st === 'done' ? '✓' : st === 'locked' ? <Icon name="lock" size={16} width={3.4} /> : i + 1}</span>
                <span className="td-body"><strong>{t(u.titleKey)}</strong><span className={`small ${st === 'done' ? 'td-ok' : 'muted'}`}>{sub}</span></span>
                <span className="chev" aria-hidden="true">›</span>
              </button>
            );
          })}
          {mini && (
            <Link className="td-row" to={`/play/mini/${MINI[mini.id]}`}>
              <span className="td-no"><Icon name="goti" size={18} width={3.2} /></span>
              <span className="td-body"><strong>{t('ln.break')}</strong><span className="muted small">{t('ln.break.sub')}</span></span>
              <span className="chev" aria-hidden="true">›</span>
            </Link>
          )}
        </div>
      )}

      <Link className="td-card" to="/me/path">
        <span className="td-body"><strong style={{ fontSize: 16 }}>{t('ln.whole')}</strong><span className="muted small">{t('ln.whole.sub')}</span></span>
        <span className="chev" aria-hidden="true">›</span>
      </Link>

      {!wide && switcher}

      {!wide && guides}

      </div>

      {wide && (
        <aside className="learn-aside">
          {selected && (
            <section className="learn-panel card stack" aria-label={t(selected.titleKey)}>
              <p className="eyebrow">{t('learn.unitN', { n: level.units.indexOf(selected) + 1 })}</p>
              <h2>{t(selected.titleKey)}</h2>
              <UnitBody unit={selected} real={real} path={path} />
            </section>
          )}
          {guides}
        </aside>
      )}
      {open && !wide && (
        <Sheet title={t(open.titleKey)} onClose={() => setOpen(null)}>
          <UnitBody unit={open} real={real} path={path} />
        </Sheet>
      )}
    </section>
  );
}

function UnitBody({ unit, real, path }: { unit: Unit; real: Set<string>; path: PathState | undefined }): ReactNode {
  const { t } = useTranslation();
  const st = stateOf(unit, path);
  const doneIds = path?.completedLessons ?? new Set<string>();
  const doneLessons = unit.lessonIds.filter((id) => doneIds.has(id)).length;
  // The next lesson to do: the first unfinished one, or the first of all when everything is finished (to replay).
  const next = unit.lessonIds.find((id) => !doneIds.has(id)) ?? unit.lessonIds[0];
  const ready = real.has(next) && canStartLesson();
  const started = doneLessons > 0 && doneLessons < unit.lessonIds.length;
  return (
    <>
      <p className="muted">{t(`learn.state.${st}`)} · {t('learn.lessonsDone', { done: doneLessons })}</p>
      <ol className="lesson-list">
        {unit.lessonIds.map((id, i) => (
          <li key={id} className={doneIds.has(id) ? 'done' : ''}>
            {st !== 'locked' && real.has(id) ? (
              <Link className="lesson-row" to={`/lesson/${id}`}>
                <span className="plan-no">{doneIds.has(id) ? '✓' : i + 1}</span>
                <span className="grow">{t('learn.lesson', { n: i + 1 })}</span>
                <span className="lesson-state">{doneIds.has(id) ? t('learn.lessonDone') : t('learn.lessonTodo')}</span>
              </Link>
            ) : (
              <span className="lesson-row">
                <span className="plan-no">{doneIds.has(id) ? '✓' : i + 1}</span>
                <span className="grow">{t('learn.lesson', { n: i + 1 })}</span>
                <span className="lesson-state">{doneIds.has(id) ? t('learn.lessonDone') : ''}</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      {st !== 'locked' ? (
        ready ? (
          <Link className="btn" to={`/lesson/${next}`}>{started ? t('learn.continue') : t('learn.start')}</Link>
        ) : (
          <button type="button" className="btn" disabled>{t('learn.lessonsSoon')}</button>
        )
      ) : null}
      {st !== 'locked' && MINI[unit.id] && <Link className="btn secondary" to={`/play/mini/${MINI[unit.id]}`}>{t('mini.unitCta')}</Link>}
      <Link className="btn secondary" to={`/unit/${unit.id}/test`}>{st === 'locked' ? t('learn.testOut') : t('learn.unitTest')}</Link>
    </>
  );
}
