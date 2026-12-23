import { useTranslation } from 'react-i18next';
import { flagOf, nameOf, photoOf } from './players';

/** Cached for good, like the games: changed pictures go in a new folder. */
const BASE = `${import.meta.env.BASE_URL}library/people-v1/`;

/** A player's portrait. The first letter sits underneath, for the players nobody photographed and for a photo that will not load. */
export function Face({ name, size }: { name: string; size: number }) {
  const photo = photoOf(name);
  return (
    <span className="face" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">
      {nameOf(name)[0]}
      {photo && <img key={photo} src={`${BASE}faces/${photo}.webp`} alt="" width={size} height={size} loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />}
    </span>
  );
}

/** Countries that no longer exist, or are not on the usual list. */
const OWN = ['eng', 'su', 'yu', 'dd', 'cs'];
export function Flag({ name, year }: { name: string; year?: number }) {
  const { t, i18n } = useTranslation();
  const code = flagOf(name, year);
  if (!code) return null;
  const land = code === 'cz' && year && year < 1993 ? 'cs' : code; // the Czech flag was Czechoslovakia's
  const label = OWN.includes(land) ? t(`flag.${land}`) : new Intl.DisplayNames([i18n.language], { type: 'region' }).of(land.toUpperCase());
  return <img className="flag" src={`${BASE}flags/${code}.webp`} alt={label} title={label} width={21} height={14} />;
}
