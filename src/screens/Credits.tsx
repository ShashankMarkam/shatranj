import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { ENGINE_NAME, ENGINE_SOURCE_URL, SOURCE_URL } from '../app/about';

const ITEMS = ['stockfish', 'maia', 'puzzles', 'openings', 'games', 'tablebase', 'capablanca', 'chessboard', 'chessjs', 'fonts', 'lucide', 'art'] as const;

export default function Credits() {
  const { t } = useTranslation();
  const [photos, setPhotos] = useState<string[][]>([]);
  useEffect(() => { void fetch(`${import.meta.env.BASE_URL}library/people-v1/faces/credits.json`).then((r) => r.json()).then(setPhotos, () => undefined); }, []);
  return (
    <div className="stack doc">
      <TopBack to="/me?tab=settings" title={t('credits.title')} />
      <p className="muted">{t('credits.intro')}</p>
      <div className="panel">
        {ITEMS.map((k) => <div key={k} className="panel-row"><span className="grow"><strong>{t(`credits.${k}.name`)}</strong><span className="muted small">{t(`credits.${k}.licence`)} · {t(`credits.${k}.what`)}</span></span></div>)}
      </div>
      {photos.length > 0 && <details className="card">
        <summary><strong>{t('credits.photos')}</strong></summary>
        <p className="small">{t('credits.photos.p')}</p>
        <ul className="small">{photos.map(([name, by, licence, url, page]) => <li key={name}><a href={page} target="_blank" rel="noreferrer">{name}</a>{by && `, ${by}`}, {url ? <a href={url} target="_blank" rel="noreferrer">{licence}</a> : licence}</li>)}</ul>
      </details>}
      <section className="card stack">
        <h2>{t('credits.source')}</h2>
        <p className="small">{t('credits.source.p')}</p>
        {SOURCE_URL ? <a href={SOURCE_URL} target="_blank" rel="noreferrer">{SOURCE_URL}</a> : <p className="muted small">{t('credits.source.soon')}</p>}
        <a className="small" href={ENGINE_SOURCE_URL} target="_blank" rel="noreferrer">{ENGINE_NAME}</a>
      </section>
    </div>
  );
}
