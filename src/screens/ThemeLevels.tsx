import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { THEME_CATEGORIES } from '../puzzles/themes';
import { PUZZLE_BANDS, PUZZLE_LEVELS, puzzleLevelOf } from '../puzzles/levels';
import { THEME_LESSONS } from '../content/themeLessons';
import { useSelfRating } from '../rating/self';
import { inLevel, loadTheme, solvedIds, type PuzzleItem } from '../puzzles/store';
import { LoadFailed, Wait } from '../ui/Loading';

/** Pick a level for one puzzle theme. */
export default function ThemeLevels() {
  const { theme = '' } = useParams();
  const { t } = useTranslation();
  const [items, setItems] = useState<PuzzleItem[] | null>(null);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState(false);
  const self = useSelfRating();
  const startAt = puzzleLevelOf(self.rating);

  useEffect(() => {
    let live = true;
    Promise.all([loadTheme(theme), solvedIds()])
      .then(([p, s]) => { if (live) { setItems(p); setSolved(s); } })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [theme]);

  const cat = THEME_CATEGORIES.find((c) => (c.themes as readonly string[]).includes(theme));
  if (!cat) return <Navigate to="/train" replace />; // an old or mistyped address
  const rows = items ? PUZZLE_LEVELS.map((lv) => {
    const list = inLevel(items, lv);
    return { lv, total: list.length, done: list.filter((p) => solved.has(p.id)).length };
  }) : [];
  const start = rows.find((r) => r.lv >= startAt && r.done < r.total) ?? rows.find((r) => r.done < r.total);
  return (
    <div className="pg">
      <TopBack to={`/train/themes/${cat.id}`} title={t(`ptheme.${theme}`)}>{items && <span className="muted small num">{t('train.puzzlesN', { count: items.length })}</span>}</TopBack>
      {THEME_LESSONS[theme] && (
        <Link className="panel-row card" to={`/train/${theme}/learn`}>
          <Icon name="kitaab" size={34} />
          <span className="grow"><strong>{t('tl.card')}</strong><span className="muted small">{t('tl.card.sub')}</span></span>
          <span className="chev"><Ico name="fwd" size={18} /></span>
        </Link>
      )}
      {failed && <LoadFailed />}
      {!failed && !items && <Wait />}
      {items && (
        <>
          <div className="lv-tiles" role="group" aria-label={t('train.pickLevel')}>
            {rows.map(({ lv, total, done }) => {
              const [from, to] = PUZZLE_BANDS[lv - 1];
              const all = total > 0 && done === total;
              const name = [t('train.levelN', { n: lv }), to >= 9999 ? t('train.ratingFrom', { from }) : t('train.ratingRange', { from, to }), total ? `${done}/${total}` : t('train.noneShort'), ...(lv === startAt ? [t('tr.yourLevel')] : [])].join(', ');
              const body = <><strong className="num">{all ? <Ico name="check" size={18} /> : lv}</strong><span className="muted tiny num">{from}+</span><span className="bar"><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span></>;
              return total
                ? <Link key={lv} className={lv === startAt ? 'is-here' : undefined} to={`/train/${theme}/${lv}`} aria-label={name} title={name}>{body}</Link>
                : <span key={lv} role="img" aria-label={name} title={name}>{body}</span>;
            })}
          </div>
          {start && <div className="pg-foot"><Link className="btn btn-ico" to={`/train/${theme}/${start.lv}`}><Ico name="play" /><span>{t('tr.startLevel', { n: start.lv })}</span></Link></div>}
        </>
      )}
    </div>
  );
}
