import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Bubble, Stage } from '../ui/Stage';
import { SkillBar } from '../ui/bits';
import { Waiting } from '../ui/Waiting';
import { AREAS, MIN_GAMES, type Area } from '../coach/diagnose';
import type { Coach } from '../coach/steps';
import type { Reading } from '../coach/scan';
import { useCoachSays } from '../coach/words';
import { loadSkills } from '../progress/skills';

const ICON: Record<Area, IconName> = { loose: 'goti', missed: 'fork', opening: 'kitaab', convert: 'crown', middlegame: 'board', endgame: 'chand', rush: 'clock' };
const TO: Record<Area, string> = { loose: '/train/hangingPiece', missed: '/train/fork', opening: '/train/openings', convert: '/train/endgames', middlegame: '/imbalances', endgame: '/train/endgames', rush: '/train/clock' };

/** What the coach sees in your play: habits from your games, and how sure you are of each skill. */
export function CoachReport({ tabs, coach, reading }: { tabs: ReactNode; coach: Coach | undefined; reading: Reading | null }) {
  const { t } = useTranslation();
  const says = useCoachSays();
  const skills = useLiveQuery(loadSkills, []);
  const d = coach?.diagnosis;
  const rows = d ? AREAS.map((area) => ({ area, games: d.found.find((f) => f.area === area)?.games ?? 0 })).sort((a, b) => b.games - a.games) : [];
  return (
    <Stage label={t('coach.tab.report')} head={tabs} foot={<Link className="btn secondary btn-ico" to="/play/import"><Ico name="download" /><span>{t('coach.import')}</span></Link>}>
      {!coach || !d ? <Waiting rows={5} /> : (
        <>
          <Bubble>{d.games < MIN_GAMES ? t('coach.few', { count: MIN_GAMES - d.games }) : says(coach)}{d.good && d.good !== coach.focus ? ` ${t(`coach.good.${d.good}`)}` : ''}</Bubble>
          {reading && <p className="muted small coach-reading" role="status">{t('coach.reading', { n: reading.done + 1, of: reading.of })}</p>}
          {d.games >= MIN_GAMES && (
            <section>
              <h2 className="coach-h">{t('coach.games', { count: d.games })}</h2>
              <div className="list-rows">
                {rows.map(({ area, games }) => (
                  <Link key={area} to={TO[area]}><Icon name={ICON[area]} size={28} /><span className="grow coach-area"><strong>{t(`coach.area.${area}`)}</strong><span className="bar"><i style={{ width: `${(games / d.games) * 100}%`, background: games / d.games >= 0.5 ? 'var(--hl-wrong)' : undefined }} /></span></span><span className="num small">{games}/{d.games}</span></Link>
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="coach-h">{t('sk.title')}</h2>
            <div className="coach-skills">
              {skills?.map((s) => <Link key={s.id} to={s.to}>{s.pct === null ? <span className="row-between small"><span>{t(`sk.${s.id}`)}</span><span className="muted">{t('coach.unknown')}</span></span> : <SkillBar label={t(`sk.${s.id}`)} pct={s.pct} low={50} />}</Link>)}
            </div>
          </section>
          <div className="list-rows">
            {([['/me/plan', 'chand', 'plan.title'], ['/me/week', 'surya', 'week.title'], ['/me/ratings', 'patang', 'me.c.rating']] as const).map(([to, icon, k]) => <Link key={to} to={to}><Icon name={icon} size={28} /><strong>{t(k)}</strong></Link>)}
          </div>
        </>
      )}
    </Stage>
  );
}
