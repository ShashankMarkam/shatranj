import type { FirstMove, OpeningFamily, OpeningLine, Side } from './data';

export type SortBy = 'featured' | 'name' | 'eco' | 'shortest' | 'longest' | 'variations';
export type ViewKind = 'openings' | 'variations';

export interface Filters {
  query: string;
  side: 'all' | Side;
  first: 'all' | FirstMove;
  eco: 'all' | 'A' | 'B' | 'C' | 'D' | 'E';
  /** Only openings that are in my repertoire. */
  mine: boolean;
  /** Only the best-known openings. */
  featured: boolean;
}

export const DEFAULT_FILTERS: Filters = { query: '', side: 'all', first: 'all', eco: 'all', mine: false, featured: false };

export function activeFilterCount(f: Filters): number {
  return (f.side !== 'all' ? 1 : 0) + (f.first !== 'all' ? 1 : 0) + (f.eco !== 'all' ? 1 : 0) + (f.mine ? 1 : 0) + (f.featured ? 1 : 0);
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '');

/** Every word of the query must appear in the name or the ECO code. */
export function matchesQuery(name: string, eco: string, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const hay = `${fold(name)} ${eco.toLowerCase()}`;
  return words.every((w) => hay.includes(w));
}

function famPasses(fam: OpeningFamily, f: Filters, mine: ReadonlySet<string>): boolean {
  if (f.side !== 'all' && fam.side !== f.side) return false;
  if (f.first !== 'all' && fam.first !== f.first) return false;
  if (f.featured && fam.featured === 0) return false;
  if (f.mine && !mine.has(fam.id)) return false;
  return true;
}

export function filterFamilies(all: OpeningFamily[], f: Filters, mine: ReadonlySet<string>): OpeningFamily[] {
  return all.filter((fam) => {
    if (!famPasses(fam, f, mine)) return false;
    if (f.eco !== 'all' && !fam.lines.some((l) => l.eco[0] === f.eco)) return false;
    return matchesQuery(fam.name, fam.lines.map((l) => l.eco).join(' '), f.query) || fam.lines.some((l) => matchesQuery(l.name, l.eco, f.query));
  });
}

export function sortFamilies(list: OpeningFamily[], key: SortBy): OpeningFamily[] {
  const featuredFirst = (a: OpeningFamily, b: OpeningFamily) => (a.featured || 999) - (b.featured || 999);
  const byName = (a: OpeningFamily, b: OpeningFamily) => a.name.localeCompare(b.name);
  const cmp: Record<SortBy, (a: OpeningFamily, b: OpeningFamily) => number> = {
    featured: (a, b) => featuredFirst(a, b) || byName(a, b),
    name: byName,
    eco: (a, b) => a.eco.localeCompare(b.eco) || byName(a, b),
    shortest: (a, b) => a.base.plies - b.base.plies || byName(a, b),
    longest: (a, b) => b.base.plies - a.base.plies || byName(a, b),
    variations: (a, b) => b.lines.length - a.lines.length || byName(a, b),
  };
  return [...list].sort(cmp[key]);
}

export interface LineEntry { line: OpeningLine; fam: OpeningFamily }

export function filterLines(all: OpeningFamily[], f: Filters, mine: ReadonlySet<string>, mineLines: ReadonlySet<string>): LineEntry[] {
  const out: LineEntry[] = [];
  for (const fam of all) {
    if (!famPasses({ ...fam }, { ...f, mine: false }, mine)) continue;
    for (const line of fam.lines) {
      if (f.eco !== 'all' && line.eco[0] !== f.eco) continue;
      if (f.mine && !mineLines.has(line.id)) continue;
      if (!matchesQuery(line.name, line.eco, f.query)) continue;
      out.push({ line, fam });
    }
  }
  return out;
}

export function sortLines(list: LineEntry[], key: SortBy): LineEntry[] {
  const byName = (a: LineEntry, b: LineEntry) => a.line.name.localeCompare(b.line.name);
  const cmp: Record<SortBy, (a: LineEntry, b: LineEntry) => number> = {
    featured: (a, b) => (a.fam.featured || 999) - (b.fam.featured || 999) || a.line.plies - b.line.plies || byName(a, b),
    name: byName,
    eco: (a, b) => a.line.eco.localeCompare(b.line.eco) || a.line.plies - b.line.plies || byName(a, b),
    shortest: (a, b) => a.line.plies - b.line.plies || byName(a, b),
    longest: (a, b) => b.line.plies - a.line.plies || byName(a, b),
    variations: byName,
  };
  return [...list].sort(cmp[key]);
}
