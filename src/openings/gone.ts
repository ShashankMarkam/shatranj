import { db } from '../progress/db';

/** The last time each opening line ('<line id>') or family ('fam:<id>') was added or removed, so a removal survives sync. */
export type Marks = Record<string, { at: string; gone: boolean }>;
const KEY = 'openings:marks';

export async function loadMarks(): Promise<Marks> {
  try { return JSON.parse((await db.meta.get(KEY))?.value ?? '{}') as Marks; } catch { return {}; }
}

export const mergeMarks = (a: Marks = {}, b: Marks = {}): Marks => {
  const out: Marks = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || v.at > out[k].at || (v.at === out[k].at && v.gone)) out[k] = v;
  return out;
};

export async function mark(ids: string[], gone: boolean): Promise<void> {
  const at = new Date().toISOString();
  await saveMarks(mergeMarks(await loadMarks(), Object.fromEntries(ids.map((id) => [id, { at, gone }]))));
}

export const saveMarks = (marks: Marks) => db.meta.put({ key: KEY, value: JSON.stringify(marks) });
