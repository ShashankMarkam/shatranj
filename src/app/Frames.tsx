import { Link, Outlet, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from './Icon';
import { MiniBoard } from '../openings/MiniBoard';
import { START_BOARD } from '../ui/Stage';

const EMPTY = '8/8/8/8/8/8/8/8';

/** The position beside a page: an example of what it is about, or an empty board while its own board is being set up. */
function boardFor(path: string): string {
  if (path === '/analyze/win' || /^\/train\/(puzzle|calculation|missed|review|level|openings|endgames\/|[^/]+\/\d)/.test(path)) return EMPTY;
  if (/^\/train\/(studies|clock|vision|woodpecker|mode)/.test(path) || !path.startsWith('/train/')) return START_BOARD;
  return 'r2qk2r/ppN2ppp/2n2n2/3p4/8/8/PPPP1PPP/R1BQKB1R'; // a knight forks king and rook
}

/** Drills and Play pages: on a wide screen a board on the left and the page in the panel beside it. The board stays put when
    the drill starts, because the drill's own board takes the same place. Phones show the page alone. */
export function Desk() {
  const { pathname } = useLocation();
  return (
    <div className="desk">
      <div className="desk-board"><MiniBoard board={boardFor(pathname)} /></div>
      <Outlet />
    </div>
  );
}

const SETTINGS: [string, IconName, string][] = [
  ['/me/account', 'person', 'account.h'], ['/me/privacy', 'lock', 'me.privacy'], ['/me/board', 'board', 'bset.title'], ['/me/display', 'palette', 'me.row.display'],
  ['/me/language', 'globe', 'me.row.language'], ['/me/data', 'cloud', 'me.row.data'], ['/me/play', 'gear', 'gp.page'], ['/me/access', 'keys', 'acc.title'], ['/donate', 'heart', 'donate.title'],
];

/** The links to some (or all) settings pages, for a list of the caller's own. */
export function SettingsLinks({ only, here }: { only?: string[]; here?: string }) {
  const { t } = useTranslation();
  return SETTINGS.filter(([to]) => !only || only.includes(to)).map(([to, icon, k]) => (
    <Link key={to} to={to} aria-current={to === here ? 'page' : undefined}><Icon name={icon} size={30} /><strong>{t(k)}</strong></Link>
  ));
}

/** Every settings page, as one list. */
export function SettingsList({ here }: { here?: string }) {
  const { t } = useTranslation();
  return (
    <nav className="list-rows card-rows" aria-label={t('me.settings')}>
      <SettingsLinks here={here} />
    </nav>
  );
}

/** Settings pages: on a wide screen the list stays on the left. */
export function Settings() {
  const { pathname } = useLocation();
  return <div className="set"><SettingsList here={pathname === '/me/chat' ? '/me/privacy' : pathname} /><Outlet /></div>;
}
