import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import en from '../i18n/admin.en.json';
import hi from '../i18n/admin.hi.json';

export interface Day { day: string; active: number; lessons: number; puzzles: number; games: number; joined: number }
export interface Person { id: string; username: string | null; name: string; avatar: string; joined: number; seen: number; strikes: number; xp: number; lessons: number; puzzles: number; solved: number; streak: number; rating: number | null; games: number }
export interface GameLine { id: string; white: string; black: string; base: number; inc: number; result: string; reason: string; plies: number; rated: number; at: number; asWhite?: number }
export interface Count { k: string; n: number }
export interface Theme { id: string; n: number; solved: number }
type Total = 'accounts' | 'profiles' | 'online' | 'day' | 'week' | 'month' | 'friends' | 'requests' | 'clubs' | 'messages' | 'races' | 'live' | 'reports' | 'games' | 'opens';
export interface Overview {
  at: number; days: number; owner: { name: string; avatar: string }; totals: Record<Total, number>; series: Day[]; previous: Omit<Day, 'day'>; active: number; kept: number;
  answers: { solved: number; tried: number }; players: Person[]; speeds: Record<string, number>; results: Count[]; reasons: Count[]; hours: { h: number; n: number }[]; recent: GameLine[];
  lessons: { id: string; n: number; mistakes: number; perfect: number }[]; themes: Theme[]; levels: { level: number | null; n: number }[];
  reports: { id: number; reason: string; note: string | null; game: string | null; at: number; reporter: string; reported: string; total: number }[];
  clubs: { id: number; name: string; private: number; members: number; posts: number }[];
}
export interface Detail {
  id: string; username: string | null; name: string; avatar: string; joined: number; seen: number; strikes: number; ban: number; daily: { day: string; xp: number; lessons: number; puzzles: number }[];
  streak: number; best: number; stamps: number; puzzles: number; solved: number; lessons: { id: string; mistakes: number }[]; themes: Theme[]; ratings: { speed: string; rating: number; games: number }[];
  games: GameLine[]; record: { games: number; won: number; drawn: number }; friends: number; reports: number; clubs: string[];
}

export type Fail = 'signin' | 'forbidden' | 'error';
/** Reads the owner's data. The last good answer stays on screen while a new one loads. */
export function useAdmin<T>(query: string): { data: T | null; fail: Fail | null; busy: boolean; again: () => void } {
  const [state, setState] = useState<{ data: T | null; fail: Fail | null; done: string }>({ data: null, fail: null, done: '' });
  const [n, setN] = useState(0);
  const key = `${query}#${n}`;
  useEffect(() => {
    let live = true;
    fetch(`/api/admin?${query}`)
      .then(async (r) => (r.ok ? { data: (await r.json()) as T, fail: null } : { data: null, fail: (r.status === 401 ? 'signin' : r.status === 403 ? 'forbidden' : 'error') as Fail }))
      .catch(() => ({ data: null, fail: 'error' as Fail }))
      .then((x) => { if (live) setState((s) => ({ data: x.data ?? (x.fail === 'error' ? s.data : null), fail: x.fail, done: key })); });
    return () => { live = false; };
  }, [query, key]);
  return { data: state.data, fail: state.fail, busy: state.done !== key, again: useCallback(() => setN((x) => x + 1), []) };
}

/** The dashboard's own words: in their own files, so players never download them. */
export function useTx() {
  const { i18n } = useTranslation();
  const words = (i18n.language.startsWith('hi') ? hi : en) as Record<string, string>;
  return (key: string, v: Record<string, string | number> = {}) => (words[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(v[k] ?? ''));
}

export const nice = (n: number): string => (n >= 10_000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}K` : n.toLocaleString('en-IN'));
export const percent = (a: number, b: number): string => (b ? `${Math.round((100 * a) / b)}%` : '–');

/** Whole-number axis marks from 0 to just past the largest value. */
export function ticks(max: number): number[] {
  const raw = Math.max(max, 1) / 4;
  const ten = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const step = [1, 2, 5, 10].map((m) => m * ten).find((s) => s >= raw)!;
  return Array.from({ length: Math.max(Math.ceil(Math.max(max, 1) / step), 1) + 1 }, (_, i) => i * step);
}

export interface Bucket { from: string; to: string; n: number }
/** Daily numbers joined into a few equal bars. */
export function buckets(days: Day[], pick: (d: Day) => number): Bucket[] {
  const count = { 1: 1, 7: 7, 30: 6, 90: 9 }[days.length] ?? 12;
  const out: Bucket[] = [];
  days.forEach((d, i) => {
    const b = Math.floor((i * count) / days.length);
    if (!out[b]) out[b] = { from: d.day, to: d.day, n: 0 };
    out[b].to = d.day;
    out[b].n += pick(d);
  });
  return out;
}
