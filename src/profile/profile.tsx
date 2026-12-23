import { updateSettings, useSettings } from '../progress/settings';
import { Icon, type IconName } from '../app/Icon';

/** Icons a player can pick as their picture. */
export const AVATAR_ICONS: IconName[] = ['kamal', 'ghoda', 'diya', 'patang', 'chai', 'kitaab', 'crown', 'rook', 'bishop', 'pawn', 'surya', 'chand', 'kalash', 'talwar'];

export const NAME_MAX = 30;
export const validUsername = (u: string): boolean => /^[a-z0-9_]{3,20}$/.test(u);

export interface Profile { name: string; username: string; avatar: string; flair: string }

export function useProfile(): Profile {
  const s = useSettings();
  return { name: s?.displayName ?? '', username: s?.username ?? '', avatar: s?.avatar ?? '', flair: s?.flair ?? '' };
}

/** Stamps the edit time so the newest edit wins when devices sync. */
export const saveProfile = (p: Partial<Profile>): Promise<void> =>
  updateSettings({
    ...(p.name !== undefined && { displayName: p.name }),
    ...(p.username !== undefined && { username: p.username }),
    ...(p.avatar !== undefined && { avatar: p.avatar }),
    ...(p.flair !== undefined && { flair: p.flair }),
    profileAt: new Date().toISOString(),
  });

export function Avatar({ avatar, size = 72 }: { avatar: string; size?: number }) {
  const photo = avatar.startsWith('data:image/') || avatar.startsWith('/api/avatar/');
  const icon = (AVATAR_ICONS as string[]).includes(avatar) ? (avatar as IconName) : 'kamal';
  return (
    <span className="avatar big" style={{ width: size, height: size }} aria-hidden="true">
      {photo ? <img src={avatar} alt="" width={size} height={size} /> : <Icon name={icon} size={Math.round(size * 0.6)} />}
    </span>
  );
}
