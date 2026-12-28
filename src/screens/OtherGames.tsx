import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';
import { Waiting } from '../ui/Waiting';
import { sanAt } from '../openings/explore';
import { loadAll } from '../library/library';
import { mastersAt, type MasterMove, type MasterRow } from '../library/masters';
import { nameOf } from '../library/players';
import { find, modelFirst, nextMoves } from '../library/search';
import { SplitBar } from '../library/SplitBar';

type Source = 'here' | 'pawns' | 'masters';
interface Found { total: number; white: number; draws: number; black: number; moves: MasterMove[]; games: (Pick<MasterRow, 'id' | 'white' | 'black' | 'winner'> & { year: number | string; at: number })[] }
const SHOWN = 12;

async function look(fen: string, source: Source, signal: AbortSignal): Promise<Found> {
  if (source === 'masters') {
    const m = await mastersAt(fen, signal);
    const [, turn, , , , no] = fen.split(' ');
    const at = (Number(no) - 1) * 2 + (turn === 'b' ? 1 : 0);
    const sum = (k: 'white' | 'draws' | 'black') => m.moves.reduce((n, x) => n + x[k], 0);
    return { ...m, white: sum('white'), draws: sum('draws'), black: sum('black'), games: m.games.map((g) => ({ ...g, id: `m:${g.id}`, at })) };
  }
  const all = await loadAll();
  const hits = find(all, fen, source === 'pawns');
  const won = (r: string) => hits.filter((h) => h.game.result === r).length;
  return {
    total: hits.length, white: won('w'), draws: won('d'), black: won('b'),
    moves: source === 'here' ? nextMoves(hits).slice(0, 5).map((m) => ({ ...m, san: sanAt(fen, m.uci) ?? m.uci })) : [],
    games: (source === 'here' ? modelFirst(all, hits) : hits).slice(0, SHOWN).map(({ game: g, at }) => ({ id: g.id, white: nameOf(g.white), black: nameOf(g.black), winner: g.result === 'w' ? 'white' : g.result === 'b' ? 'black' : null, year: g.year, at })),
  };
}

/** Where else this position was on a board: in the library, in the library with the same pawns, and in all master games. */
export function OtherGames({ fen, from, onClose }: { fen: string; /** Where the back arrow of a game opened here leads. */ from: string; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const [source, setSource] = useState<Source>('here');
  const [got, setGot] = useState<{ source: Source; data: Found | 'none' } | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    const set = (data: Found | 'none') => { if (!stop.signal.aborted) setGot({ source, data }); };
    look(fen, source, stop.signal).then(set, () => set('none'));
    return () => stop.abort();
  }, [fen, source]);
  const data = got?.source === source ? got.data : null;
  const parts = (x: { white: number; draws: number; black: number }) => [x.white, x.draws, x.black] as const;
  return (
    <Sheet title={t('lib.masters')} onClose={onClose} tall>
      <Segmented<Source> swipe label={t('lib.masters')} value={source} onChange={setSource} options={(['here', 'pawns', 'masters'] as const).map((value) => ({ value, label: t(`lib.from.${value}`) }))} />
      <div className="lf-scroll og">
        {!data ? <Waiting rows={6} /> : data === 'none' ? <p className="muted center" role="status">{t(source === 'masters' ? 'lib.offline' : 'lib.offlineLib')}</p> : !data.total ? <p className="muted center" role="status">{t(`lib.nothing.${source}`)}</p> : (
          <>
            <div className="og-all">
              <strong>{t('lib.games', { count: data.total, n: data.total.toLocaleString(i18n.language) })}</strong>
              <SplitBar parts={parts(data)} />
            </div>
            {data.moves.length > 0 && (
              <ul className="ms-moves">
                {data.moves.map((m) => (
                  <li key={m.uci}><strong>{m.san}</strong><span className="muted small num">{Math.round(((m.white + m.draws + m.black) / data.total) * 100)}%</span><SplitBar parts={parts(m)} /></li>
                ))}
              </ul>
            )}
            <div className="list-rows">
              {data.games.map((g) => (
                <Link key={g.id} to={`/analyze/classics?g=${g.id}&at=${g.at}`} state={{ from }} onClick={onClose}>
                  <strong className="grow">{g.white} <b className="num">{t(`lib.r.${g.winner === 'white' ? 'w' : g.winner === 'black' ? 'b' : 'd'}`)}</b> {g.black}</strong><span className="muted small num">{g.year}</span>
                </Link>
              ))}
            </div>
            {source !== 'masters' && data.total > SHOWN && <Link className="btn secondary" to={`/analyze/classics?${new URLSearchParams({ fen, ...(source === 'pawns' && { pawns: '1' }) })}`} onClick={onClose}>{t('lib.all', { count: data.total })}</Link>}
          </>
        )}
      </div>
    </Sheet>
  );
}
