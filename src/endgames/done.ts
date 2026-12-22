import { checkStamps } from '../stamps/award';

const KEY = 'shatranj-endgames-done';

export function doneDrills(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]); } catch { return new Set(); }
}
export function markDone(id: string) {
  const s = doneDrills();
  s.add(id);
  try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch { /* storage full or blocked: the tick just isn't kept */ }
  void checkStamps();
}
