import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LEVELS } from '../content/levels';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { availableLessons } from '../content/loadLesson';
import { Icon, type IconName } from '../app/Icon';
import { Sheet } from '../ui/Sheet';
import { PreviewTag } from '../ui/PreviewTag';
import { MOCK } from '../preview/mock';
import type { Unit } from '../chess/exercise/types';

type NodeState = 'done' | 'current' | 'open' | 'locked';

/** The unit path for the levels that have content. Placeholder progress until Phase 4. */
function stateOf(unit: Unit): NodeState {
  if (unit.level < MOCK.level) return 'done';
  if (unit.level > MOCK.level) return 'locked';
  if ((MOCK.doneUnits as readonly string[]).includes(unit.id)) return 'done';
  if (unit.id === MOCK.currentUnit) return 'current';
  return 'locked';
}

const ICON: Record<NodeState, IconName> = { done: 'tick', current: 'kitaab', open: 'kitaab', locked: 'lock' };
const OFFSETS = [0, 38, 58, 38, 0, -38, -58, -38];

export default function Learn() {
  const { t } = useTranslation();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const [picked, setPicked] = useState<number | null>(null);
  const levelId = picked ?? settings?.startLevel ?? MOCK.level;
  const setLevelId = setPicked;
  const [open, setOpen] = useState<Unit | null>(null);
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[2];
  const real = new Set(availableLessons().map((l) => l.id));
  const doneCount = level.units.filter((u) => stateOf(u) === 'done').length;

  return (
    <section className="learn" aria-labelledby="screen-title">
      <div className="learn-side stack">
      <div className="level-head card">
        <p className="eyebrow">{t('learn.level', { n: level.id })} <PreviewTag /></p>
        <h1 id="screen-title">{t(level.nameKey)}</h1>
        <p className="muted">{t(level.goalKey)}</p>
        {level.units.length > 0 && (
          <div className="meter" role="img" aria-label={t('learn.unitsDone', { done: doneCount, total: level.units.length })}>
            <i style={{ width: `${(doneCount / level.units.length) * 100}%` }} />
          </div>
        )}
      </div>

      <div className="chips" role="group" aria-label={t('learn.switch')}>
        {LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            className="chip"
            aria-pressed={l.id === levelId}
            disabled={l.units.length === 0}
            aria-label={t('learn.level', { n: l.id })}
            onClick={() => setLevelId(l.id)}
          >
            {l.units.length === 0 && <Icon name="lock" size={14} width={4} />}{l.id}
          </button>
        ))}
      </div>

      </div>

      <div className="learn-main">
      {level.units.length === 0 ? (
        <div className="card center stack">
          <Icon name="kamal" size={48} />
          <p>{t('learn.soonLevel', { n: level.id })}</p>
          <Link className="btn" to={`/train/level/${level.id}`}>{t('learn.practiceLevel')}</Link>
          <button type="button" className="btn secondary" onClick={() => setLevelId(1)}>{t('learn.reviewLow')}</button>
        </div>
      ) : (
        <ol className="path" aria-label={t(level.nameKey)}>
          {level.units.map((u, i) => {
            const st = stateOf(u);
            return (
              <li key={u.id} style={{ ['--dx' as string]: `${OFFSETS[i % OFFSETS.length]}px`, ['--n' as string]: i }}>
                <button type="button" className={`node ${st}`} onClick={() => setOpen(u)} aria-label={`${t(u.titleKey)}, ${t(`learn.state.${st}`)}`}>
                  <Icon name={ICON[st]} size={34} width={3.2} draw />
                </button>
                <span className="node-label">{t(u.titleKey)}</span>
              </li>
            );
          })}
        </ol>
      )}

      </div>

      {open && <UnitSheet unit={open} real={real} onClose={() => setOpen(null)} />}
    </section>
  );
}

function UnitSheet({ unit, real, onClose }: { unit: Unit; real: Set<string>; onClose: () => void }) {
  const { t } = useTranslation();
  const st = stateOf(unit);
  const first = unit.lessonIds.find((id) => real.has(id)) ?? unit.lessonIds[0];
  const ready = real.has(first);
  const doneLessons = st === 'done' ? 5 : st === 'current' ? 1 : 0;
  return (
    <Sheet title={t(unit.titleKey)} onClose={onClose}>
      <p className="muted">{t(`learn.state.${st}`)} · {t('learn.lessonsDone', { done: doneLessons })}</p>
      <ol className="lesson-list">
        {unit.lessonIds.map((id, i) => (
          <li key={id} className={i < doneLessons ? 'done' : ''}>
            <span className="plan-no">{i < doneLessons ? '✓' : i + 1}</span>
            <span>{t('learn.lesson', { n: i + 1 })}</span>
          </li>
        ))}
      </ol>
      {st !== 'locked' ? (
        ready ? (
          <Link className="btn" to={`/lesson/${first}`}>{st === 'current' ? t('learn.continue') : t('learn.start')}</Link>
        ) : (
          <button type="button" className="btn" disabled>{t('learn.lessonsSoon')}</button>
        )
      ) : null}
      <Link className="btn secondary" to={`/unit/${unit.id}/test`}>{st === 'locked' ? t('learn.testOut') : t('learn.unitTest')}</Link>
    </Sheet>
  );
}
