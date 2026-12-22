import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { FLAIRS } from './flairs';

// the drawings load on their own, so the first page stays light
const FlairArt = lazy(() => import('./FlairArt'));

/** The small picture a player wears, with its name for screen readers. Draws nothing for an empty or unknown flair. */
export function Flair({ id, size = 20 }: { id?: string | null; size?: number }) {
  const { t } = useTranslation();
  if (!id || !(FLAIRS as readonly string[]).includes(id)) return null;
  const name = t(`flair.${id}`);
  return <svg className="flair" viewBox="0 0 48 48" width={size} height={size} role="img" aria-label={name}><title>{name}</title><Suspense fallback={null}><FlairArt id={id as (typeof FLAIRS)[number]} /></Suspense></svg>;
}
