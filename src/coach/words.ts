import { useTranslation } from 'react-i18next';
import type { Coach } from './steps';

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
