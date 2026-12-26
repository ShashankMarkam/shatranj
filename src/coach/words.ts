import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { loadGreatText } from '../content/greatsText';
import { DRILLS } from '../endgames/drills';
import { THEME_ICON } from '../puzzles/themes';
import { dueCards } from '../review/queue';
import { START_BOARD } from '../ui/Stage';
import type { IconName } from '../app/Icon';
import type { Coach, Step } from './steps';
import { letGo, loadMistakes, toFix } from './mistakes';
import type { Area } from './diagnose';

const STEP_ICON: Record<Step['kind'], IconName> = { review: 'eye', fix: 'blast', lesson: 'kitaab', solve: 'goti', master: 'kamal', drill: 'crown', play: 'ghoda' };
export const stepIcon = (s: Step): IconName => (s.kind === 'solve' && THEME_ICON[s.what!]) || STEP_ICON[s.kind];

/** The one thing Sheru would tell you today, with the reason: from your games, else your puzzles, else the course. */
export function useCoachSays(): (c: Coach) => string {
  const { t } = useTranslation();
  return ({ diagnosis, skill, focus, plan }) => {
    const top = diagnosis.found[0];
    if (top && top.area === focus) return `${t(`coach.saw.${top.area}`, { n: top.games, of: top.of })} ${t('coach.first')}`;
    if (skill) return t(`coach.skill.${skill.area}`, { pct: skill.pct });
    return t(plan.level <= 3 ? 'coach.new' : 'coach.newStrong');
  };
}

/** The position a step starts from, for the board beside it. */
export async function stepFen(s: Step | null): Promise<string> {
  if (s?.kind === 'lesson') return (await import('../content/loadLesson')).getLesson(s.what!)?.exercises[0]?.fen ?? START_BOARD;
  if (s?.kind === 'review') return (await dueCards(1))[0]?.fen ?? START_BOARD;
  if (s?.kind === 'fix') return toFix(await loadMistakes(), s.what as Area | undefined)[0]?.slip.fen ?? START_BOARD;
  if (s?.what === 'win') return letGo(await loadMistakes())[0]?.slip.fen ?? START_BOARD;
  if (s?.kind === 'drill') return DRILLS.find((d) => d.id === s.what)?.fen ?? START_BOARD;
  if (s?.kind === 'master') {
    const [{ Chess }, { greatById, notesOf, plyOf }] = await Promise.all([import('chess.js'), import('../content/greats')]);
    const c = new Chess();
    const at = notesOf(s.what!)?.moments[0]?.at;
    greatById(s.what!)?.moves.split(' ').slice(0, at ? plyOf(at) - 1 : 20).forEach((m) => c.move(m));
    return c.fen();
  }
  return START_BOARD;
}

/** What today's step is called. */
export function useStepName(): (s: Step) => string {
  const { t, i18n } = useTranslation();
  const [titles, setTitles] = useState<Record<string, string>>({});
  useEffect(() => { void loadGreatText(i18n.language).then((x) => setTitles(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v.title])))); }, [i18n.language]);
  return (s) => (s.kind === 'lesson' ? t(`lesson.${s.what}.title`)
    : s.kind === 'review' || s.kind === 'fix' ? t(`coach.step.${s.kind}`, { count: s.need })
      : s.kind === 'solve' ? t('coach.step.solve', { n: s.need, theme: s.name ?? t(`ptheme.${s.what}`) })
        : s.kind === 'master' ? t('coach.step.master', { title: titles[s.what!] ?? '' })
          : s.kind === 'drill' ? (s.to.startsWith('/play/mini') ? t('mini.unitCta') : s.what === 'win' ? t('win.title') : t(`endgame.${s.what}.title`)) : t('coach.step.play'));
}
