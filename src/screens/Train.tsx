import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { Scribble } from '../ui/Scribble';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { loadIndex, type PuzzleIndex, type PuzzleItem } from '../puzzles/store';
import { missedCount } from '../puzzles/missed';
import { dueCount } from '../review/queue';
import { loadDaily } from './DailyPuzzle';
import { puzzleLevelOf } from '../puzzles/levels';
import { useSelfRating } from '../rating/self';
import { CATEGORY_ICON, CATEGORY_WASH, THEME_CATEGORIES, THEME_ICON } from '../puzzles/themes';

const SOON: { id: string; icon: IconName }[] = [
];

/** Train: real puzzle themes from the Lichess database. */
export default function Train() {
  const { t } = useTranslation();
  const [index, setIndex] = useState<PuzzleIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    loadIndex().then((i) => live && setIndex(i)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [attempt]);
  const [daily, setDaily] = useState<PuzzleItem | null>(null);
  useEffect(() => {
    let live = true;
    loadDaily().then((p) => live && setDaily(p)).catch(() => undefined);
    return () => { live = false; };
  }, []);
  const self = useSelfRating();
  const yourLevel = puzzleLevelOf(self.rating);
  const missed = useLiveQuery(missedCount, []) ?? 0;
  const due = useLiveQuery(dueCount, []) ?? 0;
  const dailySolved = useLiveQuery(async () => (daily ? (await db.puzzleLog.where('puzzleId').equals(daily.id).toArray()).some((r) => r.correct) : false), [daily?.id]) ?? false;
  const counts = new Map((index?.themes ?? []).map((th) => [th.id, th.count]));

  return (
    <section className="page" aria-labelledby="screen-title">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('train.eyebrow')}</p>
          <h1 id="screen-title" className="display">{t('train.title')}</h1>
          <Scribble />
        </div>
      </div>

      <div className="rows">
        <div className="cell r1c1 train-start">
          <h2>{t('train.start')}</h2>
          <div className="panel">
            <Link className="panel-row hero-row" to="/train/puzzle">
              <span className="grow">
                <span className="eyebrow block">{t('train.daily')}</span>
                <strong className="hero-title block">{t('train.daily.title')}</strong>
                <span className="muted small">{daily ? t('train.daily.sub', { n: daily.rating }) : t('train.loading')}</span>
              </span>
              <span className={dailySolved ? 'count-chip' : 'btn compact'}>{dailySolved ? `✓ ${t('train.daily.done')}` : t('train.solve')}</span>
            </Link>
            <Link className="panel-row" to={`/train/level/${yourLevel}`}>
              <Icon name="goti" size={36} />
              <span className="grow">
                <strong>{t('train.forYou')}</strong>
                <span className="muted small block">{t('train.forYou.sub', { n: yourLevel, rating: self.rating })}</span>
              </span>
              <span className="go" aria-hidden="true">›</span>
            </Link>
            <Link className="panel-row" to="/train/review">
              <Icon name="eye" size={36} />
              <span className="grow">
                <strong>{t('train.review')}</strong>
                <span className="muted small block">{due ? t('train.review.sub', { n: due }) : t('train.review.none')}</span>
              </span>
              <span className="count-chip">{due}</span>
            </Link>
            <Link className="panel-row" to="/train/missed">
              <Icon name="goti" size={36} />
              <span className="grow">
                <strong>{t('train.missed')}</strong>
                <span className="muted small block">{missed ? t('train.missed.sub', { count: missed }) : t('train.missed.none')}</span>
              </span>
              <span className="count-chip">{missed}</span>
            </Link>
          </div>
        </div>

        <div className="cell r1c2">
          <h2>{t('train.more')}</h2>
          <div className="panel">
            <Link className="panel-row" to="/play/mini">
              <Icon name="patang" size={36} />
              <span className="grow">
                <strong>{t('mini.title')}</strong>
                <span className="muted small block">{t('mini.sub')}</span>
              </span>
            </Link>
            <Link className="panel-row" to="/train/endgames">
              <Icon name="ghoda" size={36} />
              <span className="grow">
                <strong>{t('train.endgames')}</strong>
                <span className="muted small block">{t('train.endgames.sub')}</span>
              </span>
            </Link>
            {(['storm', 'streak'] as const).map((m) => (
              <Link key={m} className="panel-row" to={`/train/mode/${m}`}>
                <Icon name={m === 'storm' ? 'patang' : 'diya'} size={36} />
                <span className="grow">
                  <strong>{t(`modes.${m}.title`)}</strong>
                  <span className="muted small block">{t(`modes.${m}.sub`)}</span>
                </span>
                </Link>
            ))}
            <Link className="panel-row" to="/train/openings">
              <Icon name="kitaab" size={36} />
              <span className="grow">
                <strong>{t('train.openings')}</strong>
                <span className="muted small block">{t('train.openings.sub')}</span>
              </span>
            </Link>
            {([['woodpecker', '/train/woodpecker', 'patang'], ['calculation', '/train/calculation', 'eye'], ['vision', '/train/vision', 'board'], ['clock', '/train/clock', 'hourglass']] as const).map(([id, to, icon]) => (
              <Link key={id} className="panel-row" to={to}>
                <Icon name={icon} size={36} />
                <span className="grow">
                  <strong>{t(`train.${id}`)}</strong>
                  <span className="muted small block">{t(`train.${id}.sub`)}</span>
                </span>
              </Link>
            ))}
            {SOON.map((s) => (
              <div key={s.id} className="panel-row is-soon" aria-disabled="true">
                <Icon name={s.icon} size={36} />
                <span className="grow">
                  <strong>{t(`train.${s.id}`)}</strong>
                  <span className="muted small block">{t(`train.${s.id}.sub`)}</span>
                </span>
                <span className="soon-chip">{t('common.soon')}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="cell rfull">
          <h2>{t('train.allThemes')}</h2>
          {failed && (
            <div className="card stack">
              <p>{t('train.loadError')}</p>
              <button type="button" className="btn secondary" onClick={() => { setFailed(false); setAttempt((a) => a + 1); }}>{t('train.retry')}</button>
            </div>
          )}
          {!failed && !index && <p className="muted" role="status">{t('train.loading')}</p>}
          {index && THEME_CATEGORIES.map((cat) => {
            const ids = cat.themes.filter((id) => counts.has(id));
            const total = ids.reduce((n, id) => n + (counts.get(id) ?? 0), 0);
            return (
              <div key={cat.id} className="theme-cat">
                <div className="cat-banner" style={{ ['--wash' as string]: CATEGORY_WASH[cat.id] }}>
                  <Icon name={CATEGORY_ICON[cat.id]} size={56} />
                  <div>
                    <h3 className="display">{t(`pcat.${cat.id}`)}</h3>
                    <p className="muted small">{t('train.catStats', { themes: ids.length, puzzles: total })}</p>
                  </div>
                </div>
                <div className="panel tiles theme-tiles">
                  {ids.map((id) => (
                    <Link key={id} className="tile with-icon" to={`/train/${id}`}>
                      <Icon name={THEME_ICON[id] ?? 'board'} size={40} />
                      <span className="tile-text">
                        <strong>{t(`ptheme.${id}`)}</strong>
                        <span className="muted small">{t('train.puzzlesN', { count: counts.get(id) ?? 0 })}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
          <p className="muted small">{t('puzzle.credit')}</p>
        </div>
      </div>
    </section>
  );
}
