import { Icon } from '../app/Icon';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ratingOfLevel } from '../rating/self';
import { STAGES, stageOf } from '../progress/stages';

const CONFETTI = ['#5DB39A', '#B07CC6', '#C0C6CF', '#F2B04C', '#E57B6B', '#6FA8DC'];
const PIECE: Record<string, string> = { knight: '/art/rank-knight.svg', bishop: '/art/piece-wb.svg', rook: '/art/rank-rook.svg', queen: '/art/rank-queen.svg', king: '/art/rank-king.svg', master: '/art/rank-master.svg' };

/** Where a level starts: an honest range around its rating, rounded to 50. */
export function rangeOf(level: number): { lo: number; hi: number } {
  const c = ratingOfLevel(level);
  return { lo: Math.max(0, Math.round((c - 100) / 50) * 50), hi: Math.round((c + 100) / 50) * 50 };
}

/** Placement result (canvas W05): a gold postage stamp for the stage you start at. */
export default function PlacementResult() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const level = Math.max(1, Math.min(10, Number(params.get('l')) || 1));
  const solved = Number(params.get('s')) || 0;
  const total = Number(params.get('t')) || 6;
  const stage = stageOf(ratingOfLevel(level));
  const { lo, hi } = rangeOf(level);
  const name = t(`stage.${stage.key}`);
  return (
    <div className="cv" style={{ padding: 0, gap: 0 }}>
      <header className="pr-top"><Link to="/start/check" className="icon-btn" aria-label={t('common.back')}><Icon name="back" size={22} /></Link></header>
      <div className="cv" style={{ padding: 'max(24px, calc(calc(0.2 * var(--vh)) - 93px)) 24px 28px', gap: 14, textAlign: 'center', alignItems: 'center' }}>
        <div className="st-wrap">
          <div className="st">
            <div className="st-in">
              <img src={PIECE[stage.key]} alt={name} />
              {Array.from({ length: 36 }, (_, i) => {
                const a = (i / 36) * Math.PI * 2 + (i % 3) * 0.3;
                const r = 70 + ((i * 37) % 60);
                return <span key={i} className="cf" aria-hidden="true" style={{ ['--dx' as string]: `${Math.round(Math.cos(a) * r)}px`, ['--dy' as string]: `${Math.round(Math.sin(a) * r)}px`, ['--rot' as string]: `${(i % 2 ? 1 : -1) * (340 + ((i * 53) % 120))}deg`, background: CONFETTI[i % CONFETTI.length], animationDelay: `${0.28 + (i % 12) * 0.02}s` }} />;
              })}
            </div>
          </div>
        </div>
        <p className="eyebrow" style={{ marginTop: 10 }}>{t('pres.solved', { n: solved, total })} · {t('pres.stage', { n: stage.id, total: STAGES.length })}</p>
        <h1 className="display" style={{ fontSize: 'var(--fs-xl)', margin: 0 }}>{t('pres.start', { name })}</h1>
        <p className="num" style={{ fontSize: 'var(--fs-l)', margin: 0, fontWeight: 500 }}>{t('pres.range', { lo, hi })}</p>
        <p className="muted" style={{ margin: 0, maxWidth: 300 }}>{t('pres.honest')}</p>
        <div className="stack cv-foot" style={{ marginTop: 'auto', width: '100%' }}>
          <Link className="btn btn-ico" to={`/start/plan?l=${level}`}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="m9 15 2 2 4-4" /></svg>
            <span>{t('pres.plan')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
