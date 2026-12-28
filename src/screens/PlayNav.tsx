import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { Scribble } from '../ui/Scribble';
import { PlayerTag, Stage } from '../ui/Stage';
import { useProfile } from '../profile/profile';
import { useSelfRating } from '../rating/self';
import type { ReactNode } from 'react';

const MORE: [string, IconName, string][] = [
  ['/play/games', 'calendar', 'dg.title'], ['/play/races', 'bolt', 'race.title0'], ['/play/otb', 'board', 'pl.otb'],
  ['/play/leaderboard', 'crown', 'lb.title'], ['/play/history', 'history', 'play.history'], ['/play/mini', 'pawn', 'mini.title'],
];

type Tab = 'play' | 'friends' | 'clubs';
const TABS: [Tab, string, IconName, string][] = [['play', '/play', 'plus', 'pl.new'], ['friends', '/play/friends', 'people', 'friends.title'], ['clubs', '/play/clubs', 'shield', 'club.title']];

/** Play, Friends and Clubs: one board, one panel, three tabs, and the other ways to play below. */
export function PlayStage({ at, clock, foot, children }: { at: Tab; clock?: string; foot?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  const me = useProfile();
  const self = useSelfRating();
  return (
    <div className="play-page"><Stage
      label={t('an.boardAlt')}
      top={<PlayerTag name={t('live.opponent')} clock={clock} />}
      bottom={<PlayerTag avatar={me.avatar} name={me.name || t('game.you')} rating={self.rating} flair={me.flair} clock={clock} />}
      head={<>
        <h1 id="screen-title" className="side-title"><Icon name="ghoda" size={28} /><span>{t('tab.play')}<Scribble /></span></h1>
        <nav className="side-tabs" data-swipe aria-label={t('play.title')}>
          {TABS.map(([id, to, icon, label]) => <Link key={id} to={to} aria-current={at === id ? 'page' : undefined}><Icon name={icon} size={26} /><span>{t(label)}</span></Link>)}
        </nav>
      </>}
      foot={foot}
    >
      {children}
    </Stage>
    {at === 'play' && <nav className="play-more icon-tiles" aria-label={t('pl.more')}>
      {MORE.map(([to, icon, label]) => <Link key={to} to={to}><Icon name={icon} size={34} /><span>{t(label)}</span></Link>)}
    </nav>}</div>
  );
}
