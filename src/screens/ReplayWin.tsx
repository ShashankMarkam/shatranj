import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { sanOf } from '../chess/moves';
import { letGo, loadMistakes, markFixed, type DrillItem } from '../coach/mistakes';
import { finishStep } from '../coach/steps';
import { PlayOut } from '../endgames/PlayOut';
import { Ico } from '../ui/Ico';
import { Loading } from '../ui/Loading';

/** The games you were winning and did not win: you play on from the moment before it slipped. */
export default function ReplayWin() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const [items, setItems] = useState<DrillItem[]>();
  // read once: winning one back changes the list, and the button under it should still lead to the next
  useEffect(() => { let live = true; void loadMistakes().then((g) => live && setItems(letGo(g))); return () => { live = false; }; }, []);
  if (!items) return <Loading to="/analyze/mistakes" title={t('win.title')} />;
  if (!items.length) return <Navigate to="/analyze/mistakes" replace />;
  const at = Math.max(0, items.findIndex((x) => x.key === params.get('g')));
  const { key, you, slip } = items[at];
  const next = items[at + 1];
  return (
    <PlayOut
      key={key}
      task={{ fen: slip.fen!, you, goal: 'keep', title: t('win.title'), idea: t('win.last', { san: sanOf(slip.fen!, slip.played!) }), won: t('win.done') }}
      back="/analyze/mistakes"
      onWon={() => { void markFixed(slip.fen!, slip.played!).catch(() => undefined); void finishStep('drill','win'); }}
      next={<Link className="btn btn-ico" to={next ? `/analyze/win?g=${encodeURIComponent(next.key)}` : '/analyze/mistakes'}><Ico name="next" /><span>{t(next ? 'win.next' : 'mk.title')}</span></Link>}
    />
  );
}
