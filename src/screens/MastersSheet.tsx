import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Sheet } from '../ui/Sheet';
import { Waiting } from '../ui/Waiting';
import { mastersAt, type Masters } from '../library/masters';

/** What strong players did from this very position, and the games they did it in. */
export function MastersSheet({ fen, onClose }: { fen: string; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<Masters | 'none' | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    mastersAt(fen, stop.signal).then(setData, () => !stop.signal.aborted && setData('none'));
    return () => stop.abort();
  }, [fen]);
  const pct = (a: number, all: number) => Math.round((a / all) * 100);
  return (
    <Sheet title={t('lib.masters')} onClose={onClose} tall>
      {!data ? <Waiting rows={6} /> : data === 'none' ? <p className="muted center" role="status">{t('lib.offline')}</p> : !data.total ? <p className="muted center">{t('lib.new')}</p> : (
        <>
          <p className="muted small" style={{ margin: 0 }}>{t('lib.total', { n: data.total.toLocaleString(i18n.language) })}</p>
          <ul className="ms-moves">
            {data.moves.map((m) => {
              const all = m.white + m.draws + m.black;
              const w = pct(m.white, all), b = pct(m.black, all);
              return (
                <li key={m.uci}><strong>{m.san}</strong><span className="muted small num">{pct(all, data.total)}%</span>
                  <span className="ms-bar" role="img" aria-label={t('lib.split', { w, d: 100 - w - b, b })}><i style={{ width: `${w}%` }}>{w > 14 && `${w}%`}</i><i className="d" style={{ width: `${100 - w - b}%` }}>{100 - w - b > 14 && `${100 - w - b}%`}</i><i className="b" style={{ width: `${b}%` }}>{b > 14 && `${b}%`}</i></span>
                </li>
              );
            })}
          </ul>
          <div className="list-rows">
            {data.games.map((g) => (
              <Link key={g.id} to={`/analyze/classics?g=m:${g.id}`} onClick={onClose}>
                <strong>{g.white} <b className="num">{t(`lib.r.${g.winner === 'white' ? 'w' : g.winner === 'black' ? 'b' : 'd'}`)}</b> {g.black}</strong><span className="muted small num">{g.year}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </Sheet>
  );
}
