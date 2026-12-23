import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { THEME_ICON, THEME_CATEGORIES } from '../puzzles/themes';
import { PUZZLE_BANDS, PUZZLE_LEVELS, puzzleLevelOf } from '../puzzles/levels';
import { THEME_LESSONS } from '../content/themeLessons';
import { useSelfRating } from '../rating/self';
import { inLevel, loadTheme, solvedIds, type PuzzleItem } from '../puzzles/store';

/** Pick a level for one puzzle theme. */
export default function ThemeLevels() {
  const { theme = '' } = useParams();
  const { t } = useTranslation();
  const [items, setItems] = useState<PuzzleItem[] | null>(null);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const self = useSelfRating();
  const startAt = puzzleLevelOf(self.rating);

  useEffect(() => {
    let live = true;
    Promise.all([loadTheme(theme), solvedIds()])
      .then(([p, s]) => { if (live) { setItems(p); setSolved(s); } })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [theme, attempt]);

  const cat = THEME_CATEGORIES.find((c) => (c.themes as readonly string[]).includes(theme));
  if (!cat) return <Navigate to="/train" replace />; // an old or mistyped address
  const rows = items ? PUZZLE_LEVELS.map((lv) => {
    const list = inLevel(items, lv);
    return { lv, total: list.length, done: list.filter((p) => solved.has(p.id)).length };
  }) : [];
  const start = rows.find((r) => r.lv >= startAt && r.done < r.total) ?? rows.find((r) => r.done < r.total);
  return (
    <div className="pg">
      <TopBack to={`/train/themes/${cat.id}`} title={t(`pcat.${cat.id}`)} />
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <Icon name={THEME_ICON[theme] ?? 'board'} size={56} />
        <div>
          <h2 className="display">{t(`ptheme.${theme}`)}</h2>
          <p className="muted small">{items ? t('train.puzzlesN', { count: items.length }) : t('train.loading')}</p>
        </div>
      </div>
      {THEME_LESSONS[theme] && (
        <Link className="panel-row card" to={`/train/${theme}/learn`}>
          <Icon name="kitaab" size={28} />
          <span className="grow"><strong>{t('tl.card', { theme: t(`ptheme.${theme}`) })}</strong><span className="muted small">{t('tl.card.sub')}</span></span>
          <span className="chev" aria-hidden="true">›</span>
        </Link>
      )}
      {failed && (
        <div className="card stack">
          <p>{t('train.loadError')}</p>
          <button type="button" className="btn secondary btn-ico" onClick={() => { setFailed(false); setAttempt((a) => a + 1); }}><Ico name="retry" /><span>{t('train.retry')}</span></button>
        </div>
      )}
      {!failed && !items && <p className="muted" role="status">{t('train.loading')}</p>}
      {items && (
        <>
          <p className="muted small">{t('train.pickLevel')}</p>
          <div className="panel">
            {rows.map(({ lv, total, done }) => {
              const [from, to] = PUZZLE_BANDS[lv - 1];
              const body = (
                <>
                  <span className={`plan-no${total > 0 && done === total ? ' done' : lv === startAt ? ' now' : ''}`} aria-hidden="true">{total > 0 && done === total ? '✓' : lv}</span>
                  <span className="grow">
                    <strong>{t('train.levelN', { n: lv })}{lv === startAt && <span className="badge brand" style={{ marginLeft: 8 }}>{t('tr.yourLevel')}</span>}</strong>
                    <span className="muted small">{to >= 9999 ? t('train.ratingFrom', { from }) : t('train.ratingRange', { from, to })}</span>
                  </span>
                  <span className="muted small num">{total ? `${done}/${total}` : t('train.noneShort')}</span>
                </>
              );
              return total ? <Link key={lv} className={`panel-row${lv === startAt ? ' is-here' : ''}`} to={`/train/${theme}/${lv}`}>{body}</Link> : <div key={lv} className="panel-row">{body}</div>;
            })}
          </div>
          <p className="muted tiny">{t('puzzle.credit')}</p>
          {start && <div className="pg-foot"><Link className="btn btn-ico" to={`/train/${theme}/${start.lv}`}><Ico name="play" /><span>{t('tr.startLevel', { n: start.lv })}</span></Link></div>}
        </>
      )}
    </div>
  );
}
