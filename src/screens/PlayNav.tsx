import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Ico, type IcoName } from '../ui/Ico';
import { PlayerTag, Stage } from '../ui/Stage';
import { useProfile } from '../profile/profile';
import { useSelfRating } from '../rating/self';
import type { ReactNode } from 'react';

type Tab = 'play' | 'friends' | 'clubs';
const TABS: [Tab, string, IcoName, string][] = [['play', '/play', 'plus', 'pl.new'], ['friends', '/play/friends', 'invite', 'friends.title'], ['clubs', '/play/clubs', 'users', 'club.title']];

/** Play, Friends and Clubs: one board, one panel, three tabs. */
export function PlayStage({ at, clock, foot, children }: { at: Tab; clock?: string; foot?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  const me = useProfile();
  const self = useSelfRating();
  return (
    <Stage
      label={t('an.boardAlt')}
      top={<PlayerTag name={t('live.opponent')} clock={clock} />}
      bottom={<PlayerTag avatar={me.avatar} name={me.name || t('game.you')} rating={self.rating} flair={me.flair} clock={clock} />}
      head={
        <nav className="side-tabs" aria-label={t('play.title')}>
          {TABS.map(([id, to, icon, label]) => <Link key={id} to={to} aria-current={at === id ? 'page' : undefined}><Ico name={icon} size={22} /><span>{t(label)}</span></Link>)}
        </nav>
      }
      foot={foot}
    >
      {children}
    </Stage>
  );
}
