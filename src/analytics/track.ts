import { features } from '../app/features';
import { db } from '../progress/db';

export type EventName = 'app_open' | 'lesson_done' | 'puzzle_done' | 'game_done';

/**
 * Count one thing, anonymously. Sends nothing unless the player switched it on in Me > Access and data.
 * No id, no cookie and no text goes out, only the event name and a small key such as a lesson id. Never throws.
 */
export async function track(name: EventName, key = ''): Promise<void> {
  try {
    if (!features.analytics) return;
    if (!(await db.settings.get('main'))?.analyticsOptIn) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    await fetch('/api/events', { method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, key }), keepalive: true });
  } catch { /* counting must never break the app */ }
}
