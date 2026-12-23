import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { TopBack } from '../ui/TopBack';
import { StatCard } from '../ui/bits';
import { byOpening, insightsOf, type Tally } from '../games/insights';
import { useOpenings } from '../openings/useOpenings';
import { nameAt } from '../openings/data';

const pct = (t: Tally) => (t.n ? Math.round(((t.won + t.drew / 2) / t.n) * 100) : 0);

/** What your bot games say about you: results by colour, favourite first move, toughest bot beaten. Computed on this device. */
export default function Insights() {
  const { t } = useTranslation();
  const games = useLiveQuery(() => db.games.toArray(), []);
  const r = insightsOf(games ?? []);
  const { data } = useOpenings();
  // the family name is enough: "Sicilian Defense", not every variation of it
  const openings = data ? byOpening(games ?? [], (moves) => nameAt(data, moves)?.split(':')[0] ?? null) : [];
  const row = (label: string, x: Tally, c: 'w' | 'b') => (
    <div className="panel-row"><span aria-hidden="true" style={{ width: 24, height: 24, flex: 'none', borderRadius: '50%', border: '2px solid var(--edge)', background: c === 'w' ? '#fff' : '#23242C' }} /><span className="grow"><strong>{label}</strong><span className="bar" style={{ display: 'block', marginTop: 6 }}><i style={{ width: `${pct(x)}%`, background: 'var(--hl-right)' }} /></span></span><span className="num small" aria-label={t('insights.record', { won: x.won, drew: x.drew, lost: x.lost })}>{x.won} · {x.drew} · {x.lost}</span></div>
  );
  return (
    <section className="stack">
      <TopBack to="/me" title={t('insights.title')} />
      {games && r.total === 0 ? (
        <div className="card stack center">
          <p>{t('insights.empty')}</p>
          <Link className="btn" to="/play">{t('hist.play')}</Link>
        </div>
      ) : (
        <>
          <div className="grid3">{([['insights.games', r.total], ['insights.score', `${pct(r.all)}%`], ['insights.avgMoves', r.avgMoves]] as const).map(([k, v]) => <StatCard key={k} label={t(k)} value={v} />)}</div>
          <div className="two-up">
          <div className="stack">
          <h2>{t('insights.byColour')}</h2>
          <div className="panel">{row(t('hist.white'), r.white, 'w')}{row(t('hist.black'), r.black, 'b')}</div>
          </div>
          {r.openings.length > 0 && (
            <div className="stack">
              <h2>{t('insights.firstMove')}</h2>
              <div className="panel">
                {r.openings.map((o) => (
                  <div key={o.san} className="panel-row"><span className="grow"><b>{o.san}</b> <span className="muted small">{t('insights.times', { count: o.n })}</span></span><b>{Math.round((o.points / o.n) * 100)}%</b></div>
                ))}
              </div>
            </div>
          )}
          </div>
          {openings.length > 0 && (
            <div className="stack">
              <h2>{t('insights.byOpening')}</h2>
              <div className="panel">
                {openings.map((o) => (
                  <div key={o.name} className="panel-row"><span className="grow"><b>{o.name}</b> <span className="muted small">{t('insights.times', { count: o.n })}</span></span><b>{Math.round((o.points / o.n) * 100)}%</b></div>
                ))}
              </div>
            </div>
          )}
          {r.bestWin && <p className="card">{t('insights.bestWin', { bot: t(`bot.${r.bestWin.botId}`, { defaultValue: r.bestWin.botId }), rating: r.bestWin.rating })}</p>}
          <p className="muted small center">{t('insights.note')}</p>
        </>
      )}
    </section>
  );
}
