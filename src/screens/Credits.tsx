import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { ENGINE_NAME, ENGINE_SOURCE_URL, SOURCE_URL } from '../app/about';

const ITEMS = ['stockfish', 'puzzles', 'openings', 'chessboard', 'chessjs', 'fonts', 'art'] as const;

export default function Credits() {
  const { t } = useTranslation();
  return (
    <div className="stack doc">
      <TopBack to="/me" title={t('credits.title')} preview={false} />
      <p className="muted">{t('credits.intro')}</p>
      <ul className="stack credits-list">
        {ITEMS.map((k) => (
          <li key={k} className="card">
            <strong>{t(`credits.${k}.name`)}</strong>
            <span className="muted small block">{t(`credits.${k}.licence`)}</span>
            <span className="small block">{t(`credits.${k}.what`)}</span>
          </li>
        ))}
      </ul>
      <section className="card stack">
        <h2>{t('credits.source')}</h2>
        <p className="small">{t('credits.source.p')}</p>
        {SOURCE_URL ? <a href={SOURCE_URL} target="_blank" rel="noreferrer">{SOURCE_URL}</a> : <p className="muted small">{t('credits.source.soon')}</p>}
        <a className="small" href={ENGINE_SOURCE_URL} target="_blank" rel="noreferrer">{ENGINE_NAME}</a>
      </section>
    </div>
  );
}
