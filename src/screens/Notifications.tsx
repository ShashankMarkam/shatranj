import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '../app/Icon';
import { inboxCount, refreshInbox, type Inbox } from '../live/inbox';
import { Avatar } from '../profile/profile';
import { Ico } from '../ui/Ico';
import { Sheet } from '../ui/Sheet';

// where the newest thing in a club can be read
const VIEW: Record<string, string> = { news: '?v=news', note: '?v=note', topic: '?v=forum', event: '?v=events' };

/** The bell's list: everything waiting for you, each with its answer beside it. */
export default function Notifications({ inbox, due, signedIn, onClose }: { inbox: Inbox | null; due: number; signedIn: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const act = async (body: unknown) => {
    await fetch('/api/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => undefined);
    await refreshInbox();
  };
  const races = inbox?.races ?? 0;
  const games = (inbox?.turns ?? 0) - races;
  const waiting: [number, string, IconName, string][] = [[games, '/play/games', 'calendar', 'nt.games'], [races, '/play/races', 'blast', 'nt.races'], [due, '/train/review', 'eye', 'h.review']];
  return (
    <Sheet title={t('nt.title')} onClose={onClose}>
      {inboxCount(inbox) + due === 0 && <p className="muted">{t('topbar.bellNone')}</p>}
      <div className="panel">
        {inbox?.challenges.map((c) => (
          <div key={c.gameId} className="panel-row friend-row">
            <Avatar avatar={c.avatar} size={40} />
            <span className="grow"><strong>{c.displayName || c.username}</strong><span className="muted small">{t('nt.challenge', { tc: `${c.base / 60}+${c.inc}` })}</span></span>
            <Link className="btn compact icon-only" to={`/g/${c.gameId}`} aria-label={t('friends.join')} title={t('friends.join')} onClick={() => { void act({ action: 'dismiss', gameId: c.gameId }); onClose(); }}><Ico name="play" size={22} /></Link>
            <button type="button" className="ico-btn" aria-label={t('live.decline')} title={t('live.decline')} onClick={() => void act({ action: 'dismiss', gameId: c.gameId })}><Ico name="x" size={22} /></button>
          </div>
        ))}
        {inbox?.incoming.map((p) => (
          <div key={p.username} className="panel-row friend-row">
            <Avatar avatar={p.avatar} size={40} />
            <span className="grow"><strong>{p.displayName || p.username}</strong><span className="muted small">{t('nt.request')}</span></span>
            <button type="button" className="ico-btn" aria-label={t('friends.accept')} title={t('friends.accept')} onClick={() => void act({ action: 'accept', username: p.username })}><Ico name="check" size={22} /></button>
            <button type="button" className="ico-btn" aria-label={t('live.decline')} title={t('live.decline')} onClick={() => void act({ action: 'remove', username: p.username })}><Ico name="x" size={22} /></button>
          </div>
        ))}
        {inbox?.clubs?.map((c) => (
          <Link key={`${c.type}${c.id}`} className="panel-row" to={`/play/clubs/${c.id}${c.type === 'request' ? '?v=members' : VIEW[c.newest ?? ''] ?? ''}`} onClick={onClose}>
            <Icon name={c.icon as IconName} size={28} /><span className="grow"><strong>{c.name}</strong><span className="muted small block">{t(`nt.club.${c.type}`, { count: c.n })}</span></span><Ico name="fwd" />
          </Link>
        ))}
        {waiting.filter(([n]) => n > 0).map(([n, to, icon, key]) => (
          <Link key={to} className="panel-row" to={to} onClick={onClose}><Icon name={icon} size={28} /><strong className="grow">{t(key, { count: n })}</strong><Ico name="fwd" /></Link>
        ))}
      </div>
      {!signedIn && <Link className="btn secondary" to="/me/account" onClick={onClose}>{t('nt.signIn')}</Link>}
    </Sheet>
  );
}
