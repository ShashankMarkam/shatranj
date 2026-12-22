import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { db, type GameRow } from '../progress/db';
import { Ico } from '../ui/Ico';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { useSelfRating } from '../rating/self';
import { MOCK } from '../preview/mock';
import { slowestPair, youTimes } from '../train/clockTimes';

const PACES = ['3+2', '5+3', '10+0', '15+10'] as const;

/** Clock trainer: pick a pace, play a game, then see where your time went on each of your moves. */
export default function ClockTrainer() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const self = useSelfRating();
  const [pace, setPace] = useState<(typeof PACES)[number]>('10+0');
  const game = useLiveQuery(async (): Promise<GameRow | null> => (await db.games.orderBy('at').reverse().filter((g) => !!g.times?.length).first()) ?? null, []);
  const mine = game ? youTimes(game.times ?? [], game.you) : [];
  const max = Math.max(1, ...mine);
  const pair = slowestPair(mine);
  const bot = MOCK.bots.find((b) => b.rating >= self.rating) ?? MOCK.bots[MOCK.bots.length - 1];
  return (
    <div className="pg">
      <TopBack to="/train" title={t('clock.title')} />
      <p className="muted small">{t('clock.sub')}</p>
      <div className="field"><span className="field-label">{t('clock.pace')}</span>
        <Segmented label={t('clock.pace')} value={pace} onChange={setPace} options={PACES.map((p) => ({ value: p, label: p }))} />
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        <span className="field-label">{t('clock.last')}</span>
        {mine.length < 2 && <p className="muted">{t('clock.none')}</p>}
        {mine.length >= 2 && (
          <>
            <svg className="time-bars" viewBox={`0 0 ${mine.length * 8} 60`} preserveAspectRatio="none" role="img" aria-label={t('clock.chart')}>
              {mine.map((s, i) => <rect key={i} x={i * 8 + 1} y={60 - (s / max) * 56} width="6" height={Math.max(1, (s / max) * 56)} className={pair && (i === pair.at || i === pair.at + 1) ? 'bar-hot' : 'bar'} />)}
            </svg>
            <div className="row-between muted small"><span>{t('clock.move', { n: 1 })}</span><span>{t('clock.move', { n: mine.length })}</span></div>
            {pair && <p className="hint small"><span className="hint-tag">{t('ck.tag')}</span>{t('clock.where', { time: pair.seconds, a: pair.at + 1, b: pair.at + 2 })}</p>}
          </>
        )}
      </div>
      <div className="pg-foot">
        <button type="button" className="btn btn-ico" onClick={() => navigate(`/play/game?bot=${bot.id}&tc=${encodeURIComponent(pace)}`)}><Ico name="play" /><span>{t('clock.start')}</span></button>
      </div>
    </div>
  );
}
