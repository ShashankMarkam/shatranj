import { Icon } from '../app/Icon';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

const RULES = [
  { id: 'castling', img: '/art/rule-castling.webp' },
  { id: 'enpassant', img: '/art/rule-enpassant.webp' },
  { id: 'promotion', img: '/art/rule-promotion.webp' },
  { id: 'draws', img: '/art/rule-draws.webp' },
  { id: 'touchmove', img: '/art/rule-touchmove.webp' },
] as const;

/** Rules refresher (canvas W03): the five rules people forget, then on to finding your level. */
export default function RulesCheck() {
  const { t } = useTranslation();
  return (
    <div className="cv" style={{ padding: 0, gap: 0 }}>
      <header className="cv-top" style={{ paddingBottom: 0 }}>
        <Link to="/start" className="icon-btn back" aria-label={t('common.back')}><Icon name="back" size={22} /></Link>
        <span style={{ flex: 1 }} />
      </header>
      <div className="cv" style={{ paddingTop: 0, gap: 10 }}>
        <p className="eyebrow">
          {t('rules.eyebrow')}
          <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: -2, marginLeft: 6 }}><circle cx="8" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M8 9V6.5M6.5 1.8h3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        </p>
        <h1 className="display">{t('rules.title')}</h1>
        <p className="muted small" style={{ margin: '0 0 4px' }}>{t('rules.intro')}</p>
        <div style={{ display: 'grid', gap: 10 }}>
          {RULES.map((r) => (
            <div key={r.id} className="card" style={{ display: 'grid', gridTemplateColumns: '48px minmax(0, 1fr)', columnGap: 14, alignItems: 'center', padding: '14px 16px' }}>
              <img src={r.img} alt="" style={{ width: 48, height: 48, display: 'block' }} />
              <span style={{ display: 'grid', gap: 3 }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--fs-m)', lineHeight: 1.15 }}>{t(`rules.${r.id}`)}</strong>
                <span style={{ fontSize: 'var(--fs-s)', lineHeight: 1.4, color: 'var(--text-2)' }}>{t(`rules.${r.id}.sub`)}</span>
              </span>
            </div>
          ))}
        </div>
        <div className="stack cv-foot" style={{ marginTop: 'auto', width: '100%' }}>
          <Link className="btn btn-ico" to="/start/check">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="22" x2="18" y1="12" y2="12" /><line x1="6" x2="2" y1="12" y2="12" /><line x1="12" x2="12" y1="6" y2="2" /><line x1="12" x2="12" y1="22" y2="18" /></svg>
            <span>{t('rules.find')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
