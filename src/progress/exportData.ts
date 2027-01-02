import { db } from './db';
import { syncOnline } from '../games/online';

/** Everything saved on this device, plus the online profile and games when signed in, as one object. */
export async function buildExport(): Promise<Record<string, unknown>> {
  await syncOnline();
  const tables = {
    settings: db.settings, rating: db.rating, progress: db.progress, units: db.units, daily: db.daily, streak: db.streak,
    badges: db.badges, puzzleLog: db.puzzleLog, openingRep: db.openingRep, openingCards: db.openingCards,
    games: db.games, ratingLog: db.ratingLog, studies: db.studies, onlineGames: db.online, gameNotes: db.notes, importedGames: db.imports, reviewCards: db.reviewCards, meta: db.meta,
  };
  const out: Record<string, unknown> = { app: 'Shatranj', exportedAt: new Date().toISOString(), onThisDevice: {} };
  const device = out.onThisDevice as Record<string, unknown>;
  for (const [name, table] of Object.entries(tables)) device[name] = await table.toArray();
  // The server copies exist only for signed-in players; a failure here must never block the download.
  const server: Record<string, unknown> = {};
  for (const [name, url] of [['profile', '/api/me'], ['dailyGamesInPlay', '/api/games']] as const) {
    try {
      const res = await fetch(url, { credentials: 'include' });
      if (res.ok) server[name] = await res.json();
    } catch { /* offline or signed out */ }
  }
  if (Object.keys(server).length) out.online = server;
  return out;
}

/** Saves the export as a file the player keeps. */
export async function exportMyData(): Promise<void> {
  const data = await buildExport();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shatranj-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
