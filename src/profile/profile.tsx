import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { updateSettings } from '../progress/settings';
import { Icon, type IconName } from '../app/Icon';

/** Icons a player can pick as their picture. */
export const AVATAR_ICONS: IconName[] = ['kamal', 'ghoda', 'diya', 'patang', 'chai', 'kitaab', 'crown', 'rook', 'bishop', 'pawn', 'surya', 'chand', 'kalash', 'talwar'];

export const NAME_MAX = 30;
export const validUsername = (u: string): boolean => /^[a-z0-9_]{3,20}$/.test(u);

export interface Profile { name: string; username: string; avatar: string; flair: string }

export function useProfile(): Profile {
  const s = useLiveQuery(() => db.settings.get('main'), []);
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

/** A picked photo, cropped square and shrunk to 160px so it stays tiny (about 10 KB) in storage and sync. */
export async function resizePhoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  c.getContext('2d')!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 160, 160);
  bmp.close();
  return c.toDataURL('image/jpeg', 0.8);
}

export function Avatar({ avatar, size = 72 }: { avatar: string; size?: number }) {
  const photo = avatar.startsWith('data:image/') || avatar.startsWith('/api/avatar/');
  const icon = (AVATAR_ICONS as string[]).includes(avatar) ? (avatar as IconName) : 'kamal';
  return (
    <span className="avatar big" style={{ width: size, height: size }} aria-hidden="true">
      {photo ? <img src={avatar} alt="" width={size} height={size} /> : <Icon name={icon} size={Math.round(size * 0.6)} />}
    </span>
  );
}
