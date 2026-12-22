import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { SHERU_IMG } from '../ui/Stage';
import { TIME_CONTROLS } from '../live/game';
import { PlayStage } from './PlayNav';
import { QUICK, tcLabel } from './quick';

/** Play: pick a time and start, or play Sheru, a bot or a friend. */
export default function Play() {
  const { t } = useTranslation();
  const [tc, setTc] = useState(3);
  return (
    <section aria-labelledby="screen-title">
      <h1 id="screen-title" className="sr-only">{t('play.title')}</h1>
      <PlayStage at="play" clock={`${TIME_CONTROLS[tc].base / 60}:00`}>
        <div className="qm" role="group" aria-label={t('live.time')}>
          {QUICK.map((i) => <button key={i} type="button" className="seg" aria-pressed={tc === i} onClick={() => setTc(i)}>{tcLabel(i)}</button>)}
        </div>
        <Link className="btn" to={`/play/online?tc=${tc}&go=1`}>{t('pl.start')}</Link>
        <div className="big-rows">
          <Link className="big-row" to="/play/game"><img className="sheru-av" src={SHERU_IMG} alt="" width="32" height="32" />{t('pl.sheru')}</Link>
          <Link className="big-row" to="/play/game?bot=rohan"><Icon name="ghoda" size={30} />{t('pl.bots')}</Link>
          <Link className="big-row" to="/play/friend"><Icon name="people" size={30} />{t('pl.friend')}</Link>
          <Link className="big-row" to="/play/online"><Icon name="clock" size={30} />{t('pl.custom')}</Link>
        </div>
      </PlayStage>
    </section>
  );
}
