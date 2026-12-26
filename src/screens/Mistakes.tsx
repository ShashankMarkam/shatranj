import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Chess } from 'chess.js';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { sanOf } from '../chess/moves';
import { momentKey } from '../chess/reason';
import { useReading } from '../coach/useCoach';
import { AREAS, type Area } from '../coach/diagnose';
import { TRAIN } from '../coach/trainFor';
import { SOURCES, SPEEDS, filterMistakes, letGo, loadMistakes, type DrillItem, type Filter, type MistakeGame, type Source } from '../coach/mistakes';
import { PHASES } from '../engine/grade';
import { loadMissed } from '../puzzles/missed';
import { dueCount } from '../review/queue';

const PRACTISE = 10;

/** Every mistake from your games and your puzzles, by game, narrowed however you like, and one button to practise them. */
export default function Mistakes() {
  const { t, i18n } = useTranslation();
  const go = useNavigate();
  const [params, setParams] = useSearchParams();
  const games = useLiveQuery(loadMistakes, []);
  const missed = useLiveQuery(async () => (await loadMissed()).length, []);
  const due = useLiveQuery(dueCount, []);
  const reading = useReading();
  const [sheet, setSheet] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, []);

  const pick = <T extends string>(key: string, among: readonly T[]) => among.find((x) => x === params.get(key));
  const tab = pick('tab', ['games', 'puzzles'] as const) ?? 'games';
  const filter: Filter = { source: pick('source', SOURCES), speed: pick('speed', SPEEDS), area: pick('area', AREAS), phase: pick('phase', PHASES) };
  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  const oppName = (g: MistakeGame) => (g.source === 'bot' ? t(`bot.${g.name}`, { defaultValue: g.name }) : g.name);
  const label = (key: string, value: string) => (key === 'source' ? t(`mk.source.${value as Source}`) : key === 'speed' ? t(`mk.speed.${value}`) : key === 'area' ? t(`coach.area.${value as Area}`) : t(`rv.phase.${value}`));
  const chosen = (Object.entries(filter) as [string, string | undefined][]).filter((x): x is [string, string] => !!x[1]);

  const shown = games ? filterMistakes(games, filter) : [];
  const items: DrillItem[] = shown.flatMap((g) => g.slips.map((slip) => ({ key: g.key, you: g.you, slip })));
  const unfixed = items.filter((x) => !x.slip.fixed);
  const queue = (unfixed.length ? unfixed : items).slice(0, PRACTISE);
  const wins = letGo(shown).filter((x) => !x.slip.fixed);
  const practise = (list: DrillItem[]) => void go('/analyze/mistakes/drill', { state: { items: list } });

  const san = (fen: string, uci: string) => { try { new Chess(fen); return sanOf(fen, uci); } catch { return uci; } };
  const day = (at: string) => { const d = new Date(at); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' }); };

  const group = <K extends string>(key: string, values: readonly K[], now?: K) => (
    <div className="mk-group">
      <span className="field-label">{t(`mk.by.${key}`)}</span>
      <div className="mk-chips">
        {values.map((v) => <button key={v} type="button" className="seg" aria-pressed={now === v} onClick={() => set(key, now === v ? undefined : v)}>{label(key, v)}</button>)}
      </div>
    </div>
  );

  return (
    <div className="pg mk">
      <TopBack to="/analyze" title={t('mk.title')}>
        {tab === 'games' && <button type="button" className="icon-btn" aria-label={t('mk.filter')} title={t('mk.filter')} aria-pressed={chosen.length > 0} onClick={() => setSheet(true)}><Ico name="filter" /></button>}
      </TopBack>
      <Segmented<'games' | 'puzzles'> label={t('mk.title')} value={tab} onChange={(v) => set('tab', v === 'games' ? undefined : v)} options={[{ value: 'games', label: t('mk.games') }, { value: 'puzzles', label: t('mk.puzzles') }]} />

      {tab === 'puzzles' ? (
        <div className="list-rows card-rows">
          {([['/train/missed', 'blast', 'train.missed', missed], ['/train/review', 'eye', 'mk.cards', due]] as [string, IconName, string, number | undefined][]).map(([to, icon, key, n]) => (
            <Link key={to} to={to}><Icon name={icon} size={30} /><strong className="grow">{t(key)}</strong>{n ? <span className="count-chip">{n}</span> : null}<Ico name="fwd" /></Link>
          ))}
        </div>
      ) : (
        <>
          {chosen.length > 0 && (
            <div className="mk-chips">
              {chosen.map(([k, v]) => <button key={k} type="button" className="seg" aria-pressed="true" aria-label={t('mk.clear', { what: label(k, v) })} onClick={() => set(k)}>{label(k, v)} <Ico name="x" size={14} /></button>)}
              {filter.area && <Link className="seg" to={TRAIN[filter.area]}>{t('mk.train')}</Link>}
            </div>
          )}
          {wins.length > 0 && <Link className="h-due" to={`/analyze/win?g=${encodeURIComponent(wins[0].key)}`}><Icon name="trophy" size={26} /><strong>{t('win.title')}</strong><span className="count-chip">{wins.length}</span><Ico name="fwd" /></Link>}
          {!games ? <Waiting rows={4} /> : !shown.length ? (
            <Empty>
              <p>{t(games.length ? 'mk.noMatch' : 'mk.empty')}</p>
              {!games.length && <Link className="btn btn-ico" to="/play/import"><Ico name="download" /><span>{t('coach.import')}</span></Link>}
            </Empty>
          ) : shown.map((g) => (
            <section key={g.key} className="mk-game">
              <button type="button" className="mk-head" onClick={() => practise(g.slips.map((slip) => ({ key: g.key, you: g.you, slip })))}>
                <span className={`result-chip ${g.result}`}>{t(`hist.r.${g.result}`)}</span>
                <strong className="grow">{t('gimport.vs', { name: oppName(g) })}</strong>
                <span className="muted small">{[t(`mk.source.${g.source}`), day(g.at)].filter(Boolean).join(' · ')}</span>
              </button>
              <div className="list-rows">
                {g.slips.map((s) => (
                  <button key={s.ply} type="button" onClick={() => practise([{ key: g.key, you: g.you, slip: s }])}>
                    <b className="num">{Math.floor(s.ply / 2) + 1}{g.you === 'w' ? '.' : '…'} {san(s.fen!, s.played!)}</b>
                    <span className="grow muted small">{t(`moment.${momentKey(s.key, s.piece)}`)}</span>
                    {s.fixed ? <span className="h-done" role="img" aria-label={t('mk.fixed')}><Ico name="check" size={16} /></span> : <Ico name="fwd" />}
                  </button>
                ))}
              </div>
            </section>
          ))}
          <div className="pg-foot">
            {reading && <p className="muted small" role="status">{t('coach.reading', { n: reading.done + 1, of: reading.of })}</p>}
            {queue.length > 0
              ? <button type="button" className="btn btn-ico" onClick={() => practise(queue)}><Ico name="target" /><span>{t('mk.practise', { count: queue.length })}</span></button>
              : games?.length && chosen.length ? <button type="button" className="btn btn-ico" onClick={() => setParams({}, { replace: true })}><Ico name="x" /><span>{t('mk.clearAll')}</span></button>
              : games?.length ? <Link className="btn btn-ico" to="/play/import"><Ico name="download" /><span>{t('coach.import')}</span></Link> : null}
          </div>
        </>
      )}

      {sheet && (
        <Sheet title={t('mk.filter')} onClose={() => setSheet(false)} tall>
          <div className="lf-scroll">
          {group('source', SOURCES, filter.source)}
          {group('speed', SPEEDS, filter.speed)}
          {group('area', AREAS, filter.area)}
          {group('phase', PHASES, filter.phase)}
          </div>
          <button type="button" className="btn" onClick={() => setSheet(false)}>{t('mk.show', { count: items.length })}</button>
        </Sheet>
      )}
    </div>
  );
}
