import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { SkillBar } from '../ui/bits';
import { MIN_ANSWERS, loadSkills, nextFocus } from '../progress/skills';

/** How sure you are of each skill, from your own answers, and what to work on next. */
export default function SkillMap() {
  const { t } = useTranslation();
  const skills = useLiveQuery(loadSkills, []);
  const next = skills && nextFocus(skills);
  return (
    <section className="pg">
      <TopBack to="/me" title={t('sk.title')} />
      <p className="muted small">{t('sk.sub')}</p>
      <div className="two-up">
      <div className="card" style={{ display: 'grid', gap: 14 }}>
        {skills?.map((s) => s.pct === null
          ? <Link key={s.id} className="row-between small" to={s.to} style={{ minHeight: 36, color: 'inherit' }}><span>{t(`sk.${s.id}`)}</span><span className="muted">{t('sk.few', { n: s.n, need: MIN_ANSWERS })}</span></Link>
          : <Link key={s.id} to={s.to} style={{ color: 'inherit', textDecoration: 'none' }}><SkillBar label={t(`sk.${s.id}`)} pct={s.pct} low={50} /></Link>)}
      </div>
      <div className="stack">
      {next && <p className="hint small"><span className="hint-tag">{t('sk.next')}</span>{t(`sk.${next.id}`)}. {t(next.pct === null ? 'sk.next.new' : 'sk.next.weak')}</p>}
      <Link className="small" to="/concepts">{t('sk.all')} ›</Link>
        {next && <div className="pg-foot"><Link className="btn btn-ico" to={next.to}><Ico name="train" /><span>{t('sk.start')}</span></Link></div>}
      </div>
      </div>
    </section>
  );
}
