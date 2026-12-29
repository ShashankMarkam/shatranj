import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Bubble, START_BOARD } from '../ui/Stage';
import { Waiting } from '../ui/Waiting';
import { minutesOf, type Coach } from '../coach/steps';
import { MIN_GAMES } from '../coach/diagnose';
import type { Reading } from '../coach/scan';
import { stepFen, stepIcon, useCoachSays, useStepName } from '../coach/words';

let lastFen = START_BOARD; // coming back shows the same position at once, not the start position for a blink

/** Today's session, one step after another, chosen from how you really play: the board's position and the panel's parts. */
export function useCoachToday(coach: Coach | undefined, reading: Reading | null, onCourse: () => void) {
  const { t } = useTranslation();
  const says = useCoachSays();
  const name = useStepName();
  const next = coach?.next ?? null;
  const [fen, setFen] = useState(lastFen);
  const to = next?.to;
  useEffect(() => { let gone = false; void stepFen(next).then((f) => !gone && setFen((lastFen = f))); return () => { gone = true; }; // the step is the same as long as its address is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  const started = coach?.done.some(Boolean);
  return {
    fen,
    to,
    label: next ? name(next) : t('coach.finished'),
    foot: next ? <Link className="btn btn-ico" to={next.to}><Ico name="play" /><span>{t(started ? 'learn.continue' : 'coach.start')}</span></Link>
      : <button type="button" className="btn btn-ico" disabled={!coach} onClick={onCourse}><Ico name="book" /><span>{t('coach.extra')}</span></button>,
    body: (
      <>
        {!coach ? <Waiting rows={4} /> : (
        <>
          <Bubble>{next ? says(coach) : t('coach.finished')}</Bubble>
          <ol className="list-rows coach-steps">
            {coach.plan.steps.map((s, i) => (
              <li key={s.kind} className={coach.done[i] ? 'done' : s === next ? 'now' : ''}>
                <Link to={s.to} aria-current={s === next ? 'step' : undefined}>
                  <Icon name={stepIcon(s)} size={30} />
                  <strong>{name(s)}</strong>
                  {coach.done[i] ? <span className="h-done" role="img" aria-label={t('td.done')}><Ico name="check" size={16} /></span> : <span className="muted small num">{t('plan.min', { n: minutesOf([s]) })}</span>}
                </Link>
              </li>
            ))}
          </ol>
          {coach.diagnosis.games < MIN_GAMES && <Link className="h-due bring" to="/play/import"><Icon name="tray" size={26} /><strong>{t('coach.import')}</strong><Ico name="fwd" /></Link>}
          {reading && <p className="muted small coach-reading" role="status">{t('coach.reading', { n: reading.done + 1, of: reading.of })}</p>}
        </>
      )}
      </>
    ),
  };
}
