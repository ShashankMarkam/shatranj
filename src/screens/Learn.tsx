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
import { LEVEL_ICON } from '../puzzles/themes';
import { Sheru } from '../ui/Sheru';
import { Empty } from '../ui/Empty';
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

const WIDE = '(min-width: 1100px)';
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

const ICON: Record<NodeState, IconName> = { done: 'tick', current: 'kitaab', open: 'kitaab', locked: 'lock' };
const OFFSETS = [0, 30, 44, 30, 0, -30, -44, -30];

export default function Learn() {
  const { t } = useTranslation();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const self = useSelfRating();
  const [picked, setPicked] = useState<number | null>(null);
  const path = useLiveQuery(loadPath, []);
  const beyond = (settings?.startLevel ?? 1) > MAX_GUIDED_LEVEL;
  const levelId = picked ?? Math.min(settings?.startLevel ?? 1, MAX_GUIDED_LEVEL);
  const setLevelId = setPicked;
  const [open, setOpen] = useState<Unit | null>(null);
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[2];
  const real = new Set(availableLessons().map((l) => l.id));
  const doneCount = level.units.filter((u) => stateOf(u, path) === 'done').length;
  const wide = useWide();
  // Nothing finished yet: offer the story of what chess is, before the first lesson.
  const newPlayer = levelId === 1 && !!path && [...path.statuses.values()].every((s) => s !== 'done' && s !== 'testedOut');
  const current = level.units.find((u) => stateOf(u, path) === 'current') ?? level.units[0];
  const selected = open && level.units.includes(open) ? open : current;
  // On a wide screen the concept index, study plan and imbalances sit in the left panel; on a phone they follow the path.
  const guides = (
    <div className="panel">
      {([['/concepts', 'kitaab', 'concepts'], ['/study-plan', 'chand', 'plan'], ['/imbalances', 'eye', 'imb'], ['/me/path', 'kalash', 'path']] as const).map(([to, icon, k]) => (
        <Link key={to} className="panel-row" to={to}>
          <Icon name={icon} size={36} />
          <span className="grow"><strong>{t(`${k}.title`)}</strong><span className="muted small block">{t(`${k}.sub`)}</span></span>
          <span className="go" aria-hidden="true">›</span>
        </Link>
      ))}
    </div>
  );

  return (
    <section className="learn" aria-labelledby="screen-title">
      <div className="learn-side stack">
      <div className="cat-banner level-banner" style={{ ['--wash' as string]: '#F2B04C' }}>
        <span className="level-emblem" aria-hidden="true"><Icon name={LEVEL_ICON[level.id - 1] ?? 'pawn'} size={48} /></span>
        <div className="level-head">
          <p className="eyebrow">{t('learn.level', { n: level.id })}</p>
          <h1 id="screen-title" className="display">{t(level.nameKey)}</h1>
          <p className="muted small">{t(level.goalKey)}</p>
          {level.id === Math.min(settings?.startLevel ?? 1, MAX_GUIDED_LEVEL) && <p className="count-chip">{t('learn.yours', { rating: self.rating })}</p>}
          {level.units.length > 0 && (
            <div className="meter" role="img" aria-label={t('learn.unitsDone', { done: doneCount, total: level.units.length })}>
              <i style={{ width: `${(doneCount / level.units.length) * 100}%` }} />
            </div>
          )}
        </div>
      </div>

      <h2 className="side-h">{t('learn.switch')}</h2>
      <div className="level-grid" role="group" aria-label={t('learn.switch')}>
        {LEVELS.map((l) => {
          const empty = l.units.length === 0;
          const finished = !empty && l.units.every((u) => ['done', 'testedOut'].includes(path?.statuses.get(u.id) ?? ''));
          return (
            <button key={l.id} type="button" className={`level-btn${empty ? ' soon' : ''}${finished ? ' finished' : ''}`} aria-pressed={l.id === levelId}
              aria-label={`${t('learn.level', { n: l.id })}, ${t(l.nameKey)}`} onClick={() => setLevelId(l.id)}>
              <b>{l.id}</b>
              <span className="level-mark" aria-hidden="true">{empty ? <Icon name="lock" size={14} width={4} /> : finished ? '✓' : '●'}</span>
            </button>
          );
        })}
      </div>

      {wide && guides}

      </div>

      <div className="learn-main">
      {newPlayer && (
        <Link className="panel-row card" to="/what-is-chess">
          <Sheru pose="happy" size={44} />
          <span className="grow"><strong>{t('what.card')}</strong><span className="muted small block">{t('what.card.sub')}</span></span>
          <span className="go" aria-hidden="true">›</span>
        </Link>
      )}
      {beyond && (
        <Link className="panel-row card" to={`/train/level/${settings?.startLevel}`}>
          <Icon name="goti" size={36} />
          <span className="grow"><strong>{t('learn.beyond', { max: MAX_GUIDED_LEVEL })}</strong><span className="muted small block">{t('learn.beyond.sub', { n: settings?.startLevel })}</span></span>
          <span className="go" aria-hidden="true">›</span>
        </Link>
      )}
      {level.units.length === 0 ? (
        <Empty>
          <p>{t('learn.soonLevel', { n: level.id })}</p>
          <Link className="btn" to={`/train/level/${level.id}`}>{t('learn.practiceLevel')}</Link>
          <button type="button" className="btn secondary" onClick={() => setLevelId(1)}>{t('learn.reviewLow')}</button>
        </Empty>
      ) : (
        <div className="festive">
          <ol className="path" aria-label={t(level.nameKey)}>
            {level.units.map((u, i) => {
              const st = stateOf(u, path);
              const dx = OFFSETS[i % OFFSETS.length];
              const next = i + 1 < level.units.length ? OFFSETS[(i + 1) % OFFSETS.length] : null;
              return (
                <li key={u.id} style={{ ['--dx' as string]: `${dx}px`, ['--n' as string]: i }}>
                  {next !== null && (
                    <svg className={`trail ${st === 'done' ? 'walked' : ''}`} viewBox="0 0 240 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <path d={`M120 0C120 48 ${120 + next - dx} 52 ${120 + next - dx} 100`} vectorEffect="non-scaling-stroke" />
                    </svg>
                  )}
                  <button type="button" className={`node ${st}${wide && u === selected ? ' picked' : ''}`} onClick={() => setOpen(u)} aria-label={`${t(u.titleKey)}, ${t(`learn.state.${st}`)}`}>
                    <Icon name={ICON[st]} size={34} width={3.2} draw />
                  </button>
                  <span className="node-label"><small>{t('learn.unitN', { n: i + 1 })}</small>{t(u.titleKey)}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {!wide && guides}

      </div>

      {wide && selected && (
        <aside className="learn-panel card stack" aria-label={t(selected.titleKey)}>
          <p className="eyebrow">{t('learn.unitN', { n: level.units.indexOf(selected) + 1 })}</p>
          <h2>{t(selected.titleKey)}</h2>
          <UnitBody unit={selected} real={real} path={path} />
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
