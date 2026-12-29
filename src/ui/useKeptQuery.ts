import { useLiveQuery } from 'dexie-react-hooks';

const kept = new Map<string, unknown>();

/** A live database read that is remembered, so a page you come back to is drawn right at once instead of filling in and jumping. */
export function useKeptQuery<T>(key: string, query: () => T | Promise<T>, deps: unknown[] = []): T | undefined {
  return useLiveQuery(async () => {
    const value = await query();
    kept.set(key, value);
    return value;
  }, deps, kept.get(key) as T | undefined);
}
