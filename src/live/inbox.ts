import { useSyncExternalStore } from 'react';

export interface InboxPerson { username: string; displayName: string; avatar: string; flair?: string }
export interface Inbox {
  incoming: InboxPerson[];
  challenges: (InboxPerson & { gameId: string; base: number; inc: number })[];
  /** Daily games and puzzle races waiting for you, together (`races` says how many of them are races). */
  turns?: number;
  races?: number;
}

export const inboxCount = (x: Inbox | null): number => (x ? x.incoming.length + x.challenges.length + (x.turns ?? 0) : 0);

let data: Inbox | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
const subs = new Set<() => void>();

/** Look again now: after you answer something, or every minute while the app is open. */
export async function refreshInbox(): Promise<void> {
  if (!subs.size || document.visibilityState !== 'visible') return;
  try {
    const r = await fetch('/api/friends');
    if (!r.ok) return;
    data = (await r.json()) as Inbox;
    subs.forEach((f) => f());
  } catch { /* offline: keep the last list */ }
}

function subscribe(f: () => void): () => void {
  subs.add(f);
  if (subs.size === 1) {
    void refreshInbox();
    timer = setInterval(() => void refreshInbox(), 60_000);
  }
  return () => {
    subs.delete(f);
    if (!subs.size) { clearInterval(timer); data = null; }
  };
}
const off = () => () => undefined;

/** What is waiting for you online. The top bar and the side menu share one copy, so it is fetched once. */
export const useInbox = (on: boolean): Inbox | null => useSyncExternalStore(on ? subscribe : off, () => (on ? data : null));
