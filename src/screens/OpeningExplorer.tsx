import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Board } from '../chess/Board';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Segmented } from '../ui/Segmented';
import { useOpenings } from '../openings/useOpenings';
import { nameAt } from '../openings/data';
import { bookMoves, buildTree, nodeAt } from '../openings/tree';
import { sanAt, tallyNext, uciOf } from '../openings/explore';
import { moveText, replay } from '../openings/replay';
import { db } from '../progress/db';

/** Walk through the opening book move by move, and see how each move went in your own games. */
export default function OpeningExplorer() {
  const { t } = useTranslation();
  const { data, failed, retry } = useOpenings();
  const [path, setPath] = useState<string[]>([]);
  const [view, setView] = useState<'book' | 'mine'>('book');
  const [flip, setFlip] = useState(false);
  const games = useLiveQuery(() => db.games.toArray(), []);
  const tree = useMemo(() => (data ? buildTree(data.families.flatMap((f) => f.lines)) : null), [data]);
  const rp = useMemo(() => replay(path), [path]);
  const fen = rp.fens[path.length];
  const mine = useMemo(() => tallyNext(games ?? [], rp.sans), [games, rp]);
  const book = tree ? bookMoves(tree, path) : [];
  const no = `${Math.floor(path.length / 2) + 1}${path.length % 2 ? '…' : '.'}`;
  const name = data ? nameAt(data, path) : null;
  const fam = data && [...data.families].reverse().find((f) => f.base.uci.length <= path.length && f.base.uci.every((m, i) => m === path[i]));
  const rows = view === 'book'
    ? book.map((uci) => ({ uci, san: sanAt(fen, uci) ?? uci, label: data ? nameAt(data, [...path, uci]) : null, lines: nodeAt(tree!, [...path, uci])?.lines ?? 0 }))
    : [...mine.entries()].sort((a, b) => sum(b[1]) - sum(a[1])).map(([san, n]) => ({ uci: '', san, label: null, lines: sum(n) }));
  function play(uci: string) { if (sanAt(fen, uci)) setPath([...path, uci]); }
  function playSan(san: string) {
    const c = uciOf(fen, san);
    if (c) setPath([...path, c]);
  }
  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '360px' }}>
      <TopBack to="/train/openings" title={t('ox.title')} />
      <div className="px-board"><Board fen={fen} orientation={flip ? 'black' : 'white'} interactive onMove={play} highlights={path.length ? { [path.at(-1)!.slice(0, 2)]: ['last'], [path.at(-1)!.slice(2, 4)]: ['last'] } : {}} /></div>
      <div className="lesson-foot flow">
        <div>
          <strong>{name ?? t(path.length ? 'ox.off' : 'openings.startPos')}</strong>
          <p className="muted small" style={{ margin: 0 }}>{moveText(rp.sans) || t('ox.help')}</p>
        </div>
        <div className="btn-row">
          <button type="button" className="btn secondary compact btn-ico" disabled={!path.length} onClick={() => setPath(path.slice(0, -1))}><Ico name="undo" /><span>{t('ox.back')}</span></button>
          <button type="button" className="btn secondary compact btn-ico" disabled={!path.length} onClick={() => setPath([])}><Ico name="refresh" /><span>{t('ox.start')}</span></button>
          <button type="button" className="btn secondary compact btn-ico" onClick={() => setFlip(!flip)}><Ico name="flip" /><span>{t('ox.flip')}</span></button>
        </div>
        <Segmented label={t('ox.view')} value={view} onChange={setView} options={[{ value: 'book', label: t('ox.book') }, { value: 'mine', label: t('ox.mine') }]} />
        {failed && <div className="card stack"><p>{t('train.loadError')}</p><button type="button" className="btn secondary btn-ico" onClick={retry}><Ico name="retry" /><span>{t('train.retry')}</span></button></div>}
        {!failed && !data && <p className="muted" role="status">{t('train.loading')}</p>}
        {data && rows.length === 0 && <p className="muted small">{t(view === 'book' ? 'ox.noBook' : 'ox.noMine')}</p>}
        {rows.length > 0 && (
          <div className="panel ox-rows">
            {rows.slice(0, 12).map((r) => {
              const tally = mine.get(r.san);
              const n = tally ? sum(tally) : 0;
              return (
                <button key={r.san} type="button" className="panel-row slim" onClick={() => (r.uci ? play(r.uci) : playSan(r.san))}>
                  <span className="num" style={{ width: 64, flex: 'none' }}>{no}{r.san}</span>
                  <span className="grow">
                    {view === 'book' && <span className="small">{r.label ?? t('ox.book')}</span>}
                    {tally && <><span className="wdl" aria-hidden="true"><i style={{ width: `${(tally.white / n) * 100}%` }} /><i style={{ width: `${(tally.draw / n) * 100}%` }} /><i style={{ width: `${(tally.black / n) * 100}%` }} /></span><span className="muted tiny num">{t('ox.wdl', { w: tally.white, d: tally.draw, b: tally.black })}</span></>}
                  </span>
                  <span className="muted tiny num">{view === 'book' ? t('openings.card.lines', { count: r.lines }) : t('ox.games', { count: n })}</span>
                </button>
              );
            })}
          </div>
        )}
        {fam && <Link className="btn btn-ico" to={`/train/openings/${fam.id}`}><Ico name="book" /><span>{t('ox.open', { name: fam.name })}</span></Link>}
        <p className="muted tiny" style={{ margin: 0 }}>{t('ox.note')}</p>
      </div>
    </div>
  );
}

const sum = (n: { white: number; draw: number; black: number }) => n.white + n.draw + n.black;
