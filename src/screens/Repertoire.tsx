import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TopBack } from '../ui/TopBack';
import { Empty } from '../ui/Empty';
import { Ico } from '../ui/Ico';
import { MiniBoard } from '../openings/MiniBoard';
import { useOpenings } from '../openings/useOpenings';
import { countCards, type Card } from '../openings/srs';
import { db } from '../progress/db';
import { today } from '../progress/clock';

/** The openings you chose to play, White and Black, with what is due. */
export default function Repertoire() {
  const { t } = useTranslation();
  const { data, failed, retry } = useOpenings();
  const cards = useLiveQuery(() => db.openingCards.toArray(), []);
  const all = countCards(cards ?? [], today());
  const n = all.due + all.fresh;
  const fams = [...new Set((cards ?? []).map((c) => c.famId))];
  const group = (side: 'w' | 'b') => fams.map((id) => ({ fam: data?.famById.get(id), cards: (cards as Card[]).filter((c) => c.famId === id && c.side === side) })).filter((x) => x.fam && x.cards.length);
  return (
    <div className="pg">
      <TopBack to="/train/openings" title={t('train.openings')} />
      <div className="row-between"><h2 className="display" style={{ fontSize: 26 }}>{t('openings.rep.title')}</h2>{all.due > 0 && <span className="badge brand">{t('rp.due', { count: all.due })}</span>}</div>
      {failed && <div className="card stack"><p>{t('train.loadError')}</p><button type="button" className="btn secondary btn-ico" onClick={retry}><Ico name="retry" /><span>{t('train.retry')}</span></button></div>}
      {!failed && (!data || !cards) && <p className="muted" role="status">{t('train.loading')}</p>}
      {data && cards && fams.length === 0 && <Empty pose="thoughtful"><p>{t('openings.rep.empty')}</p></Empty>}
      <div className="two-up">
        {data && (['w', 'b'] as const).map((side) => {
          const list = group(side);
          return list.length > 0 && (
            <div key={side} style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
              <h3 className="eyebrow">{t(side === 'w' ? 'rp.white' : 'rp.black')}</h3>
              <div className="panel">
                {list.map(({ fam, cards: cs }) => {
                  const c = countCards(cs, today());
                  return (
                    <Link key={fam!.id} className="panel-row" to={`/train/openings/${fam!.id}`}>
                      <span className="rp-thumb"><MiniBoard board={fam!.base.board} flip={side === 'b'} /></span>
                      <span className="grow"><strong>{fam!.name}</strong><span className="muted small">{t('rp.learned', { n: c.learned, total: c.total })}</span></span>
                      {c.due + c.fresh > 0 ? <span className="badge brand">{t('rp.due', { count: c.due + c.fresh })}</span> : <span className="chev" aria-hidden="true">›</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="pg-foot">
        {n > 0 && <Link className="btn btn-ico" to="/train/openings/drill"><Ico name="train" /><span>{t('rp.drill', { count: n })}</span></Link>}
        <Link className={`btn btn-ico${n > 0 ? ' secondary' : ''}`} to="/train/openings"><Ico name="search" /><span>{t('trainer.browse')}</span></Link>
      </div>
    </div>
  );
}
