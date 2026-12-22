import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

/** Play, Friends and Clubs: the three halves of playing with people, one tap apart. */
export function PlayNav({ at }: { at: 'play' | 'friends' | 'clubs' }) {
  const { t } = useTranslation();
  const tab = (id: typeof at, to: string, label: string) => <Link className="seg" aria-current={at === id ? 'page' : undefined} to={to}>{label}</Link>;
  return (
    <>
    <p className="display hub-title" aria-hidden="true">{t('play.title')}</p>
    <nav className="segmented pl-nav" aria-label={t('play.title')}>
      {tab('play', '/play', t('play.title'))}
      {tab('friends', '/play/friends', t('friends.title'))}
      {tab('clubs', '/play/clubs', t('club.title'))}
    </nav>
    </>
  );
}
