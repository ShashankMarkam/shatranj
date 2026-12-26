import { db, type ImportRow } from '../progress/db';

/** Games already downloaded from Chess.com or Lichess, so the next visit only asks for what is new. */
export interface Keep { parts: (who: string) => Promise<ImportRow[]>; put: (row: ImportRow) => Promise<unknown> }
export const whoIs = (site: string, name: string): string => `${site}:${name.trim().toLowerCase()}`;
/** On this device only. Storage that is full or blocked just means downloading again. */
export const onDevice: Keep = {
  parts: async (who) => { try { return await db.imports.where('who').equals(who).toArray(); } catch { return []; } },
  put: async (row) => { try { await db.imports.put(row); } catch { /* not kept */ } },
};
export async function forgetGames(site: string, name: string): Promise<void> {
  try { await db.imports.where('who').equals(whoIs(site, name)).delete(); } catch { /* nothing was kept */ }
}
