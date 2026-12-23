import { Icon } from '../app/Icon';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { MiniBoard } from '../openings/MiniBoard';
import { Ico } from '../ui/Ico';
import { setLastGame } from '../engine/lastGame';
import { finalBoard, outcomeOf, type Outcome } from '../games/store';

type Filter = 'all' | Outcome;

/** Your finished bot games. They live on this device only. */
export default function GameHistory() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const games = useLiveQuery(() => db.games.orderBy('at').reverse().toArray(), []);
  const [filter, setFilter] = useState<Filter>('all');
  const [armed, setArmed] = useState(false);
  const all = games ?? [];
  const count = (f: Filter) => (f === 'all' ? all.length : all.filter((g) => outcomeOf(g) === f).length);
  const shown = filter === 'all' ? all : all.filter((g) => outcomeOf(g) === filter);

  return (
    <section className="stack">
      <TopBack to="/play" title={t('hist.title')} />
      {games && all.length === 0 ? (
        <div className="pg fin" style={{ justifyContent: 'center', alignItems: 'center' }}>
          <img className="sheru-av" src="/art/sheru-avatar.png" alt="" width="96" height="96" />
          <h2 className="display" style={{ fontSize: 26 }}>{t('hist.none')}</h2>
          <p className="muted">{t('hist.noneSub')}</p>
          <Link className="btn btn-ico" to="/play/game"><Ico name="play" /><span>{t('pl.sheru')}</span></Link>
          <Link className="btn secondary btn-ico" to="/play/friend"><Ico name="invite" /><span>{t('pl.invite')}</span></Link>
        </div>
      ) : (
        <>
          <Segmented<Filter> label={t('hist.filter')} value={filter} onChange={setFilter}
            options={(['all', 'won', 'lost', 'drew'] as const).map((f) => ({ value: f, label: `${t(`hist.${f}`)} ${count(f)}` }))} />
          <ul className="game-list">
            {shown.map((g) => {
              const o = outcomeOf(g);
              return (
                <li key={g.id} className="game-row">
                  <div className="game-thumb"><MiniBoard board={finalBoard(g.moves)} flip={g.you === 'b'} /></div>
                  <div className="grow">
                    <strong>{t(`bot.${g.botId}`, { defaultValue: g.botId })} <span className="muted small">{g.botRating}</span></strong>
                    <span className="muted small block">{t('hist.meta', { colour: t(g.you === 'w' ? 'hist.white' : 'hist.black'), moves: Math.ceil(g.moves.length / 2), tc: g.tc === 'none' ? t('bs.noClock') : g.tc })}</span>
                    <span className="muted small block">{new Date(g.at).toLocaleDateString()}</span>
                  </div>
                  <div className="game-actions">
                    <span className={`result-chip ${o}`}>{t(`hist.r.${o}`)}</span>
                    <button type="button" className="btn compact" onClick={() => { setLastGame({ moves: g.moves, you: g.you, botId: g.botId, botRating: g.botRating, result: g.result, times: g.times }); navigate('/play/review'); }}>{t('hist.review')}</button>
                    <button type="button" className="btn secondary compact" aria-label={t('hist.delete')} onClick={() => g.id != null && void db.games.delete(g.id)}><Icon name="close" size={20} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="muted small center">{t('hist.note')}</p>
          <button type="button" className={`btn secondary danger${armed ? ' armed' : ''}`} onClick={() => { if (!armed) { setArmed(true); return; } void db.games.clear().then(() => setArmed(false)); }}>
            {armed ? t('hist.clear.confirm') : t('hist.clear')}
          </button>
        </>
      )}
    </section>
  );
}
