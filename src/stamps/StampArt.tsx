import { lazy, Suspense } from 'react';

// the pictures load on their own, so the first page stays light
const StampPicture = lazy(() => import('./StampPicture'));

/** A postage stamp. Earned: full colour. Not earned yet: the same picture, faded, so you can see what you are going for. */
export function StampArt({ id, earned, size = 96, thump = false }: { id: string; earned: boolean; size?: number; thump?: boolean }) {
  return (
    <span className={`stamp-art${earned ? ' earned' : ' locked'}${thump ? ' thump' : ''}`} style={{ width: size, height: size * 1.24 }}>
      <Suspense fallback={null}><StampPicture id={id} /></Suspense>
    </span>
  );
}
