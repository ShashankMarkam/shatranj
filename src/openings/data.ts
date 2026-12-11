// Opening library data: Lichess chess-openings (CC0), built by scripts/build-openings.mjs.

export type Side = 'w' | 'b';
export type FirstMove = 'e4' | 'd4' | 'c4' | 'Nf3' | 'other';

export interface OpeningLine {
  id: string;
  famId: string;
  eco: string;
  /** The part of the name after the family, '' for the family's own line. */
  variation: string;
  /** Full name, "Sicilian Defense: Najdorf Variation". */
  name: string;
  uci: string[];
  /** FEN board part only, for thumbnails. */
  board: string;
  plies: number;
}

export interface OpeningFamily {
  id: string;
  name: string;
  /** The side that chooses this opening (Black for defences). */
  side: Side;
  /** 1 = best known; 0 = not featured. */
  featured: number;
  eco: string;
  first: FirstMove;
  lines: OpeningLine[];
  /** The family's own line, or its shortest line. */
  base: OpeningLine;
}

export interface OpeningsData {
  families: OpeningFamily[];
  famById: Map<string, OpeningFamily>;
  lineById: Map<string, OpeningLine>;
  /** uci prefix ("e2e4 c7c5") -> full name of the longest named line with exactly those moves. */
  nameByPrefix: Map<string, string>;
}

export interface RawOpenings {
  v: number;
  families: [string, string, Side, number, string][];
  lines: [string, string, string, string, string, string][];
}

const FIRST: Record<string, FirstMove> = { e2e4: 'e4', d2d4: 'd4', c2c4: 'c4', g1f3: 'Nf3' };

export function parseOpenings(raw: RawOpenings): OpeningsData {
  const famById = new Map<string, OpeningFamily>();
  const families: OpeningFamily[] = raw.families.map(([id, name, side, featured, eco]) => {
    const f = { id, name, side, featured, eco, first: 'other', lines: [] } as unknown as OpeningFamily;
    famById.set(id, f);
    return f;
  });
  const lineById = new Map<string, OpeningLine>();
  const nameByPrefix = new Map<string, string>();
  for (const [id, famId, eco, variation, uci, board] of raw.lines) {
    const fam = famById.get(famId);
    if (!fam) throw new Error(`unknown family ${famId}`);
    const moves = uci.split(' ');
    const line: OpeningLine = {
      id, famId, eco, variation, name: variation ? `${fam.name}: ${variation}` : fam.name,
      uci: moves, board, plies: moves.length,
    };
    fam.lines.push(line);
    lineById.set(id, line);
    const key = uci;
    const known = nameByPrefix.get(key);
    // Same moves under two names: keep the shorter name (usually the cleaner one).
    if (!known || line.name.length < known.length) nameByPrefix.set(key, line.name);
  }
  for (const fam of families) {
    fam.lines.sort((a, b) => a.plies - b.plies || a.name.localeCompare(b.name));
    fam.base = fam.lines.find((l) => l.variation === '') ?? fam.lines[0];
    fam.first = FIRST[fam.base.uci[0]] ?? 'other';
    fam.eco = fam.base.eco;
  }
  return { families, famById, lineById, nameByPrefix };
}

/** Name of the longest known line that the moves played so far still follow. */
export function nameAt(data: OpeningsData, moves: string[]): string | null {
  for (let k = moves.length; k >= 1; k--) {
    const n = data.nameByPrefix.get(moves.slice(0, k).join(' '));
    if (n) return n;
  }
  return null;
}

let cached: Promise<OpeningsData> | null = null;
export function loadOpenings(): Promise<OpeningsData> {
  if (!cached) {
    cached = fetch('/openings/openings.json')
      .then((r) => {
        if (!r.ok) throw new Error(`openings: ${r.status}`);
        return r.json() as Promise<RawOpenings>;
      })
      .then(parseOpenings)
      .catch((e) => {
        cached = null;
        throw e;
      });
  }
  return cached;
}
