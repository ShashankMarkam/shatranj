import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Bubble, START_BOARD, Stage } from '../ui/Stage';
import { Waiting } from '../ui/Waiting';
import { getLesson } from '../content/loadLesson';
import { greatById, loadGreatText, notesOf, plyOf } from '../content/greats';
import { DRILLS } from '../endgames/drills';
import { dueCards } from '../review/queue';
import { THEME_ICON } from '../puzzles/themes';
import { minutesOf, type Coach, type Step } from '../coach/steps';
import type { Reading } from '../coach/scan';
import { useCoachSays } from '../coach/words';
import { Chess } from 'chess.js';

const ICON: Record<Step['kind'], IconName> = { review: 'eye', lesson: 'kitaab', solve: 'goti', master: 'kamal', drill: 'crown', play: 'ghoda' };

/** The position a step starts from, for the board beside it. */
async function fenOf(s: Step | null): Promise<string> {
  if (s?.kind === 'lesson') { const e = getLesson(s.what!)?.exercises[0]; return e ? e.fen : START_BOARD; }
  if (s?.kind === 'review') return (await dueCards(1))[0]?.fen ?? START_BOARD;
  if (s?.kind === 'drill') return DRILLS.find((d) => d.id === s.what)?.fen ?? START_BOARD;
  if (s?.kind === 'master') {
    const c = new Chess();
    const at = notesOf(s.what!)?.moments[0]?.at;
    greatById(s.what!)?.moves.split(' ').slice(0, at ? plyOf(at) - 1 : 20).forEach((m) => c.move(m));
    return c.fen();
  }
  return START_BOARD;
}

/** What today's step is called. */
function useStepName(): (s: Step) => string {
  const { t, i18n } = useTranslation();
  const [titles, setTitles] = useState<Record<string, string>>({});
  useEffect(() => { void loadGreatText(i18n.language).then((x) => setTitles(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v.title])))); }, [i18n.language]);
  return (s) => (s.kind === 'lesson' ? t(`lesson.${s.what}.title`)
    : s.kind === 'review' ? t('coach.step.review', { count: s.need })
      : s.kind === 'solve' ? t('coach.step.solve', { n: s.need, theme: t(`ptheme.${s.what}`) })
        : s.kind === 'master' ? t('coach.step.master', { title: titles[s.what!] ?? '' })
          : s.kind === 'drill' ? (s.to.startsWith('/play/mini') ? t('mini.unitCta') : t(`endgame.${s.what}.title`)) : t('coach.step.play'));
}

/** Today's session, one step after another, chosen from how you really play. */
export function CoachToday({ tabs, coach, reading, onCourse }: { tabs: ReactNode; coach: Coach | undefined; reading: Reading | null; onCourse: () => void }) {
  const { t } = useTranslation();
  const says = useCoachSays();
  const name = useStepName();
  const next = coach?.next ?? null;
  const [fen, setFen] = useState(START_BOARD);
  const to = next?.to;
  useEffect(() => { let gone = false; void fenOf(next).then((f) => !gone && setFen(f)); return () => { gone = true; }; // the step is the same as long as its address is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  const started = coach?.done.some(Boolean);
  return (
    <Stage fen={fen} flip={fen.split(' ')[1] === 'b'} to={to} label={next ? name(next) : t('coach.finished')} head={tabs}
      foot={next ? <Link className="btn btn-ico" to={next.to}><Ico name="play" /><span>{t(started ? 'learn.continue' : 'coach.start')}</span></Link>
        : <button type="button" className="btn btn-ico" disabled={!coach} onClick={onCourse}><Ico name="book" /><span>{t('coach.extra')}</span></button>}
    >
      {!coach ? <Waiting rows={4} /> : (
        <>
          <Bubble>{next ? says(coach) : t('coach.finished')}</Bubble>
          <ol className="list-rows coach-steps">
            {coach.plan.steps.map((s, i) => (
              <li key={s.kind} className={coach.done[i] ? 'done' : s === next ? 'now' : ''}>
                <Link to={s.to} aria-current={s === next ? 'step' : undefined}>
                  <Icon name={s.kind === 'solve' ? THEME_ICON[s.what!] ?? 'goti' : ICON[s.kind]} size={30} />
                  <strong>{name(s)}</strong>
                  {coach.done[i] ? <span className="h-done" role="img" aria-label={t('td.done')}><Ico name="check" size={16} /></span> : <span className="muted small num">{t('plan.min', { n: minutesOf([s]) })}</span>}
                </Link>
              </li>
            ))}
          </ol>
          {reading && <p className="muted small coach-reading" role="status">{t('coach.reading', { n: reading.done + 1, of: reading.of })}</p>}
        </>
      )}
    </Stage>
  );
}
