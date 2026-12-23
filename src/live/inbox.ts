import { useSyncExternalStore } from 'react';

export interface InboxPerson { username: string; displayName: string; avatar: string; flair?: string }
export interface Friend extends InboxPerson { lastSeen: number }
/** Everything /api/friends sends, with when it was read. The bell and the Friends page share it. */
export interface Inbox {
  friends?: Friend[];
  /** False when you have turned friend requests off. */
  acceptRequests?: boolean;
  /** Your own, for the friend link. */
  username?: string;
  outgoing?: InboxPerson[];
  at?: number;
  incoming: InboxPerson[];
  challenges: (InboxPerson & { gameId: string; base: number; inc: number })[];
  /** Daily games and puzzle races waiting for you, together (`races` says how many of them are races). */
  turns?: number;
  races?: number;
  /** Something new in one of your clubs. */
  clubs?: { id: number; name: string; icon: string; type: 'invite' | 'request' | 'news'; n: number; newest?: string }[];
}

export const inboxCount = (x: Inbox | null): number => (x ? x.incoming.length + x.challenges.length + (x.turns ?? 0) + (x.clubs?.length ?? 0) : 0);

let data: Inbox | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
const subs = new Set<() => void>();

/** Look again now: after you answer something, or every minute while the app is open. False when it could not be read. */
export async function refreshInbox(): Promise<boolean> {
  if (!subs.size || document.visibilityState !== 'visible') return true;
  try {
    const r = await fetch('/api/friends');
    if (!r.ok) return false;
    data = { ...((await r.json()) as Inbox), at: Date.now() };
    subs.forEach((f) => f());
    return true;
  } catch { return false; /* offline: keep the last list */ }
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
