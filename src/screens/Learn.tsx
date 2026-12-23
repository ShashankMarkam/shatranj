import { useSettings } from '../progress/settings';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LEVELS, MAX_GUIDED_LEVEL } from '../content/levels';
import { useLiveQuery } from 'dexie-react-hooks';
import { availableLessons, getLesson } from '../content/loadLesson';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Piece } from '../ui/Piece';
import { Bubble, Stage } from '../ui/Stage';
import { Sheet } from '../ui/Sheet';
import { loadPath, type PathState } from '../progress/facts';
import { currentUnitId } from '../progress/unlocks';
import { canStartLesson } from '../progress/hearts';
import type { Unit } from '../chess/exercise/types';
import { loadSkills, nextFocus } from '../progress/skills';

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

/** What each unit's circle shows: the piece it teaches, or a drawing of the idea. */
const NODE_PIECE: Record<string, string> = { 'L1-U02': 'wR', 'L1-U03': 'wB', 'L1-U04': 'wQ', 'L1-U05': 'wN', 'L1-U06': 'wK', 'L1-U07': 'wP' };
const NODE_ICON: Record<string, IconName> = {
  'L1-U01': 'board', 'L1-U08': 'talwar', 'L1-U09': 'ghanti', 'L1-U10': 'crown', 'L1-U11': 'cage', 'L1-U12': 'link',
  'L2-U01': 'stamp', 'L2-U02': 'shield', 'L2-U03': 'goti', 'L2-U04': 'crown', 'L2-U05': 'cage', 'L2-U06': 'surya', 'L2-U07': 'kitaab',
  'L3-U01': 'fork', 'L3-U02': 'pin', 'L3-U03': 'skewer', 'L3-U04': 'eye', 'L3-U05': 'blast', 'L3-U06': 'hourglass', 'L3-U07': 'magnet',
};
const ROW = 92;
/** How far each circle sits from the left, so the path winds. */
const xAt = (i: number) => 40 + Math.round(46 * (1 - Math.cos((i * Math.PI) / 3)));

export default function Learn() {
  const { t } = useTranslation();
  const settings = useSettings();
  const [picked, setPicked] = useState<number | null>(null);
  const path = useLiveQuery(loadPath, []);
  const skills = useLiveQuery(loadSkills, []);
  const focus = skills && nextFocus(skills);
  const [open, setOpen] = useState<Unit | null>(null);
  const [menu, setMenu] = useState(false);
  const levelId = picked ?? settings?.startLevel ?? 1;
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[2];
  const real = new Set(availableLessons().map((l) => l.id));
  const current = level.units.find((u) => stateOf(u, path) === 'current') ?? level.units.find((u) => stateOf(u, path) !== 'done') ?? level.units[0];
  const shown = open ?? current;
  const nextLesson = current?.lessonIds.find((id) => !path?.completedLessons.has(id)) ?? current?.lessonIds[0];
  const first = shown && getLesson(shown.lessonIds.find((id) => !path?.completedLessons.has(id)) ?? shown.lessonIds[0])?.exercises[0];
  // Levels without lessons yet get a training list instead, so every level has a clear first step.
  const atLevel: { to: string; icon: IconName; title: string }[] = [
    { to: `/train/level/${level.id}`, icon: 'goti', title: t('lp.puzzles') },
    ...(focus ? [{ to: focus.to, icon: 'eye' as const, title: t(`sk.${focus.id}`) }] : []),
    { to: '/play/game', icon: 'ghoda', title: t('lp.game') },
    { to: '/train/endgames', icon: 'crown', title: t('lp.endgames') },
    { to: '/train/openings', icon: 'kitaab', title: t('lp.openings') },
  ];
  const finished = (l: (typeof LEVELS)[number]) => l.units.length > 0 && l.units.every((u) => stateOf(u, path) === 'done');
  const pick = (id: number) => { setPicked(id); setOpen(null); setMenu(false); };
  const line = level.units.map((_, i) => {
    const [x, y] = [xAt(i), ROW * i + ROW / 2];
    return i === 0 ? `M${x} ${y}` : `C${xAt(i - 1)} ${y - ROW / 2} ${x} ${y - ROW / 2} ${x} ${y}`;
  }).join('');

  return (
    <section aria-labelledby="screen-title">
      <Stage
        fen={first && 'fen' in first ? first.fen : undefined}
        to={nextLesson && canStartLesson() ? `/lesson/${nextLesson}` : `/train/level/${level.id}`}
        label={t('learn.start')}
        head={
          <div className="lv-step">
            <button type="button" className="ico-btn" aria-label={t('learn.prevLevel')} title={t('learn.prevLevel')} disabled={levelId === 1} onClick={() => pick(levelId - 1)}><Ico name="prev" /></button>
            <button type="button" className="lv-name" aria-haspopup="dialog" onClick={() => setMenu(true)}>
              <span className="muted small">{t('learn.level', { n: level.id })}</span>
              <h1 id="screen-title">{t(level.nameKey)}</h1>
            </button>
            <button type="button" className="ico-btn" aria-label={t('learn.nextLevel')} title={t('learn.nextLevel')} disabled={levelId === LEVELS.length} onClick={() => pick(levelId + 1)}><Ico name="fwd" /></button>
          </div>
        }
        foot={
          <div className="foot-row">
            {nextLesson
              ? <Link className="btn" to={`/lesson/${nextLesson}`}>{t('h.lesson')}</Link>
              : <Link className="btn" to={`/train/level/${level.id}`}>{t('h.train')}</Link>}
            <button type="button" className="btn secondary sq" aria-label={t('learn.switch')} title={t('learn.switch')} onClick={() => setMenu(true)}><Ico name="list" size={24} /></button>
          </div>
        }
      >
        <Bubble>{current ? t(`recap.${shown!.id}`) : t('lp.intro', { max: MAX_GUIDED_LEVEL })}</Bubble>
        {level.units.length === 0 ? (
          <div className="list-rows">
            {atLevel.map((x) => <Link key={x.title} to={x.to}><Icon name={x.icon} size={30} /><strong>{x.title}</strong></Link>)}
          </div>
        ) : (
          <div className="lp" style={{ height: ROW * level.units.length }}>
            <svg className="lp-line" width="180" height={ROW * level.units.length} aria-hidden="true"><path d={line} /></svg>
            <ul>
              {level.units.map((u, i) => {
                const st = stateOf(u, path);
                return (
                  <li key={u.id} style={{ top: ROW * i, height: ROW, paddingLeft: xAt(i) - 32 }}>
                    <button type="button" className={`lp-node ${st}${u === shown ? ' on' : ''}`} aria-label={`${t(u.titleKey)}, ${t(`learn.state.${st}`)}`} onClick={() => setOpen(u)}>
                      <span className="lp-disc">
                        {NODE_PIECE[u.id] ? <Piece code={NODE_PIECE[u.id]} size={44} /> : <Icon name={NODE_ICON[u.id] ?? 'board'} size={36} />}
                        {st === 'done' && <span className="lp-mark ok"><Ico name="check" size={14} /></span>}
                        {st === 'locked' && <span className="lp-mark"><Icon name="lock" size={14} width={4} /></span>}
                      </span>
                      <span className="lp-label">{u === current && st !== 'done' && <span className="lp-next">{t('ln.nextTag')}</span>}<strong>{t(u.titleKey)}</strong></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Stage>
      {open && <Sheet title={t(open.titleKey)} onClose={() => setOpen(null)}><UnitBody unit={open} real={real} path={path} /></Sheet>}
      {menu && (
        <Sheet title={t('learn.switch')} onClose={() => setMenu(false)}>
          <div className="lv-list" role="group" aria-label={t('learn.switch')}>
            {LEVELS.map((l) => (
              <button key={l.id} type="button" aria-pressed={l.id === levelId} onClick={() => pick(l.id)}>
                <b className="num">{l.id}</b><span className="grow">{t(l.nameKey)}</span>{finished(l) && <Ico name="check" size={18} />}
              </button>
            ))}
          </div>
          <div className="list-rows">
            {([['/what-is-chess', 'board', 'what.card'], ['/start', 'bulb', 'me.findLevel'], ['/me/path/exam', 'goti', 'ln.skip'], ['/concepts', 'kitaab', 'concepts.title'], ['/study-plan', 'chand', 'plan.title'], ['/imbalances', 'eye', 'imb.title']] as const).map(([to, icon, k]) => (
              <Link key={to} to={to}><Icon name={icon} size={28} /><strong>{t(k)}</strong></Link>
            ))}
          </div>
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
                <span className="grow">{t(`lesson.${id}.title`)}</span>
              </Link>
            ) : (
              <span className="lesson-row">
                <span className="plan-no">{doneIds.has(id) ? '✓' : i + 1}</span>
                <span className="grow">{t(`lesson.${id}.title`)}</span>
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
