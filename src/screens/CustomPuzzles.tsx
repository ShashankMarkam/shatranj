import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Toggle } from '../ui/Toggle';
import { Ico } from '../ui/Ico';
import { Sheet } from '../ui/Sheet';
import { Icon } from '../app/Icon';
import { Loading } from '../ui/Loading';
import { db } from '../progress/db';
import { missedIds } from '../puzzles/missed';
import { seenIds, type PuzzleItem } from '../puzzles/store';
import { RATINGS, loadCustom, loadPool, pickCustom, saveCustom, type CustomSet } from '../puzzles/custom';
import { CATEGORY_ICON, THEME_CATEGORIES } from '../puzzles/themes';
import { Session } from './PuzzlePlay';

const GROUPS = THEME_CATEGORIES.filter((c) => c.id === 'tactics' || c.id === 'mates' || c.id === 'endgames');

/** Build your own set: which ideas, how hard, or only the ones you missed. */
export default function CustomPuzzles() {
  const { t } = useTranslation();
  const [choice, setChoice] = useState(loadCustom);
  const [run, setRun] = useState<{ set: PuzzleItem[]; round: number } | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'none' | 'failed'>('idle');
  const [open, setOpen] = useState<(typeof GROUPS)[number] | null>(null);
  const title = t('custom.title');
  const change = (patch: Partial<CustomSet>) => {
    const next = { ...choice, ...patch };
    setChoice(next);
    saveCustom(next);
    setState('idle');
  };
  async function start(round = 0) {
    setState('busy');
    try {
      const [pool, solved, log] = await Promise.all([loadPool(choice.themes), seenIds(), db.puzzleLog.toArray()]);
      const set = pickCustom(pool, choice, solved, new Set(missedIds(log, Infinity)));
      if (!set.length) { setRun(null); setState('none'); return; }
      setRun({ set, round });
      setState('idle');
    } catch {
      setRun(null);
      setState('failed');
    }
  }
  if (run && state === 'busy') return <Loading to="/train" title={title} />;
  if (run) return <Session key={run.round} backTo="/train" backLabel={t('puzzle.backTrain')} title={title} set={run.set} review={choice.missed} onMore={() => void start(run.round + 1)} />;
  const toggle = (th: string) => change({ themes: choice.themes.includes(th) ? choice.themes.filter((x) => x !== th) : [...choice.themes, th] });
  return (
    <div className="pg">
      <TopBack to="/train" title={title} />
      <div className="panel" role="group" aria-label={t('tr.themes')}>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" className="panel-row" aria-haspopup="dialog" onClick={() => setOpen(g)}>
            <Icon name={CATEGORY_ICON[g.id]} size={30} />
            <span className="grow"><strong>{t(`pcat.${g.id}`)}</strong><span className="muted small custom-picks">{g.themes.filter((th) => choice.themes.includes(th)).map((th) => t(`ptheme.${th}`)).join(', ') || t('train.noneShort')}</span></span>
            <span className="chev"><Ico name="fwd" size={18} /></span>
          </button>
        ))}
      </div>
      {open && (
        <Sheet title={t(`pcat.${open.id}`)} onClose={() => setOpen(null)}>
          <div className="chip-wrap">
            {open.themes.map((th) => <button key={th} type="button" className="chip" aria-pressed={choice.themes.includes(th)} onClick={() => toggle(th)}>{t(`ptheme.${th}`)}</button>)}
          </div>
        </Sheet>
      )}
      <div className="g-tools range">
        {(['from', 'to'] as const).map((k) => (
          <label key={k}><span className="muted small">{t(`custom.${k}`)}</span>
            <select className="input" value={choice[k]} onChange={(e) => change(k === 'from' ? { from: Number(e.target.value), to: Math.max(choice.to, Number(e.target.value)) } : { to: Number(e.target.value), from: Math.min(choice.from, Number(e.target.value)) })}>
              {RATINGS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="panel"><Toggle label={t('custom.missed')} on={choice.missed} onChange={(missed) => change({ missed })} /></div>
      {(state === 'none' || state === 'failed') && <p role="status">{t(state === 'none' ? 'custom.none' : 'train.loadError')}</p>}
      <div className="pg-foot">
        <button type="button" className="btn btn-ico" disabled={!choice.themes.length || state === 'busy'} onClick={() => void start()}><Ico name="play" /><span>{t('modes.start')}</span></button>
      </div>
    </div>
  );
}
