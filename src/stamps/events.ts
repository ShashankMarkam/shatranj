type Listener = (ids: string[]) => void;
const listeners = new Set<Listener>();

/** Tell the app that stamps were just earned (shows the toast). */
export function announceStamps(ids: string[]): void {
  if (ids.length) listeners.forEach((l) => l(ids));
}

export function onStampsEarned(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
