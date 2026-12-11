import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { CATEGORY_WASH, LEVEL_ICON, THEME_CATEGORIES, THEME_ICON } from '../puzzles/themes';
import { PUZZLE_BANDS, PUZZLE_LEVELS } from '../puzzles/levels';
import { inLevel, loadTheme, solvedIds, type PuzzleItem } from '../puzzles/store';

/** Pick a level for one puzzle theme. */
export default function ThemeLevels() {
  const { theme = '' } = useParams();
  const { t } = useTranslation();
  const [items, setItems] = useState<PuzzleItem[] | null>(null);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([loadTheme(theme), solvedIds()])
      .then(([p, s]) => { if (live) { setItems(p); setSolved(s); } })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [theme, attempt]);

  return (
    <div className="fit-screen">
      <TopBack to="/train" title={t(`ptheme.${theme}`)} preview={false} />
      <div className="cat-banner" style={{ ['--wash' as string]: CATEGORY_WASH[THEME_CATEGORIES.find((c) => c.themes.includes(theme))?.id ?? 'tactics'] }}>
        <Icon name={THEME_ICON[theme] ?? 'board'} size={56} />
        <div>
          <h2 className="display">{t(`ptheme.${theme}`)}</h2>
          <p className="muted small">{items ? t('train.puzzlesN', { count: items.length }) : t('train.pickLevel')}</p>
        </div>
      </div>
      <p className="muted">{t('train.pickLevel')}</p>
      {failed && (
        <div className="card stack">
          <p>{t('train.loadError')}</p>
          <button type="button" className="btn secondary" onClick={() => { setFailed(false); setAttempt((a) => a + 1); }}>{t('train.retry')}</button>
        </div>
      )}
      {!failed && !items && <p className="muted" role="status">{t('train.loading')}</p>}
      {items && (
        <div className="panel tiles level-tiles">
          {PUZZLE_LEVELS.map((lv) => {
            const list = inLevel(items, lv);
            const [from, to] = PUZZLE_BANDS[lv - 1];
            const done = list.filter((p) => solved.has(p.id)).length;
            const range = to >= 9999 ? t('train.ratingFrom', { from }) : t('train.ratingRange', { from, to });
            const inner = (
              <>
                <Icon name={LEVEL_ICON[lv - 1]} size={36} />
                <strong>{t('train.levelN', { n: lv })}</strong>
                <span className="muted small">{range}</span>
                <span className="muted small">{list.length ? t('train.solvedOf', { done, total: list.length }) : t('train.noneAtLevel')}</span>
              </>
            );
            return list.length ? (
              <Link key={lv} className="tile level-tile" to={`/train/${theme}/${lv}`}>{inner}</Link>
            ) : (
              <div key={lv} className="tile level-tile is-soon" aria-disabled="true">{inner}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
