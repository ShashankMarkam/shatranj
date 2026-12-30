import { Scribble } from '../ui/Scribble';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Parts } from '../ui/Parts';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { type PuzzleItem } from '../puzzles/store';
import { dueCount } from '../review/queue';
import { loadDaily } from './DailyPuzzle';
import { useSelfRating } from '../rating/self';
import { usePuzzleStats } from '../puzzles/rating';
import { CATEGORY_ICON, THEME_CATEGORIES } from '../puzzles/themes';

/** Train: real puzzle themes from the Lichess database. */
export default function Train() {
  const { t } = useTranslation();
  const [daily, setDaily] = useState<PuzzleItem | null>(null);
  useEffect(() => {
    let live = true;
    loadDaily().then((p) => live && setDaily(p)).catch(() => undefined);
    return () => { live = false; };
  }, []);
  const self = useSelfRating();
  const puzzles = usePuzzleStats();
  const due = useLiveQuery(dueCount, []) ?? 0;
  const dailySolved = useLiveQuery(async () => (daily ? (await db.puzzleLog.where('puzzleId').equals(daily.id).toArray()).some((r) => r.correct) : false), [daily?.id]) ?? false;

  const sections: { h: string; tiles: { to: string; icon: IconName; label: string; n?: number; done?: boolean }[] }[] = [
    { h: 'tr.puzzles', tiles: [
      { to: `/train/level/${self.level}`, icon: 'puzzle', label: t('tr.rated') },
      { to: '/train/puzzle', icon: 'surya', label: t('train.daily.title'), done: dailySolved },
      { to: '/train/review', icon: 'eye', label: t('train.review'), n: due },
      { to: '/train/mode/storm', icon: 'bolt', label: t('tr.quick') },
      { to: '/train/woodpecker', icon: 'repeat', label: t('train.woodpecker') },
      { to: '/train/missed', icon: 'alert', label: t('tr.mistakes') },
      { to: '/train/custom', icon: 'sliders', label: t('custom.title') },
      { to: '/train/daily', icon: 'calendar', label: t('daily.past') },
    ] },
    { h: 'tr.themes', tiles: [...THEME_CATEGORIES.map((c) => ({ to: `/train/themes/${c.id}`, icon: CATEGORY_ICON[c.id], label: t(`pcat.${c.id}`) })), { to: '/concepts', icon: 'scroll', label: t('concepts.title') }] },
    { h: 'tr.skills', tiles: [
      { to: '/train/openings', icon: 'kitaab', label: t('train.openings') },
      { to: '/train/endgames', icon: 'ghoda', label: t('lp.endgames') },
      { to: '/train/calculation', icon: 'hourglass', label: t('train.calculation') },
      { to: '/train/vision', icon: 'board', label: t('train.vision') },
      { to: '/play/mini', icon: 'pawn', label: t('mini.title') },
      { to: '/train/solo', icon: 'rook', label: t('solo.title') },
      { to: '/train/clock', icon: 'clock', label: t('clock.title') },
    ] },
  ];
  return (
    <section className="page train" aria-labelledby="screen-title">
      <header className="page-title">
        <h1 id="screen-title" className="display">{t('train.title')}<Scribble /></h1>
        {puzzles && <Link className="pz-rate" to="/me/ratings?m=puzzle" title={t('puzzle.yourRating', { n: puzzles.rating })}><Icon name="puzzle" size={28} /><b className="num">{puzzles.rating}</b></Link>}
      </header>
      <Parts label={t('train.title')} parts={sections.map((s) => ({ id: s.h, tab: t(s.h), body: (
        <>
          <h2>{t(s.h)}</h2>
          <div className="big-tiles low" style={{ ['--n' as string]: s.tiles.length, ['--cols' as string]: Math.ceil(s.tiles.length / 2) }}>
            {s.tiles.map((x) => (
              <Link key={x.to} to={x.to}>
                <Icon name={x.icon} size={48} /><strong>{x.label}</strong>
                {x.n ? <span className="count-chip">{x.n}</span> : null}
                {x.done && <span className="h-done" role="img" aria-label={t('td.done')}><Ico name="check" size={14} /></span>}
              </Link>
            ))}
          </div>
        </>
      ) }))} />
    </section>
  );
}
