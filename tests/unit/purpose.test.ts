import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { purposeOf } from '../../src/chess/purpose';
import { playUci } from '../../src/chess/moves';
import { GREATS } from '../../src/content/greats';
import choices from '../../src/content/greats/choices.json';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';

const CHOICES = choices as unknown as Record<string, string[][]>;
const after = (...sans: string[]) => { const c = new Chess(); for (const s of sans) c.move(s); return c.fen(); };
const keys = (fen: string, uci: string, about = {}) => purposeOf(fen, uci, about).map((p) => p.key);

describe('what a move is for', () => {
  it('reads the purpose from the board', () => {
    expect(keys(after('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'), 'e1g1')[0]).toBe('castle');
    expect(keys(after('e4', 'e5', 'Nf3', 'd6', 'd4'), 'c8g4')[0]).toBe('pin'); // the knight stands before the queen
    expect(keys(after('e4', 'e5', 'Nf3'), 'b8c6')).toContain('guard'); // e5 was attacked
    expect(keys(after('e4', 'd5', 'exd5'), 'd8d5', { took: 'd5' })[0]).toBe('takeBack');
    expect(keys(after('e4', 'e5', 'Nf3', 'Nc6', 'Bb5'), 'a7a6')[0]).toBe('attack');
    expect(keys(after('f3', 'e5', 'g4'), 'd8h4')).toEqual(['mate']);
  });
  it('tells a trade from a gift, and names a capture first', () => {
    expect(keys(after('e4', 'e5', 'Nf3', 'Nc6', 'd4'), 'e5d4')[0]).toBe('swap');
    const trade = after('e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'd3', 'd6');
    expect(keys(trade, 'b5c6', { next: 'b7c6' })[0]).toBe('trade');
    expect(keys(after('e4', 'd5', 'Bd3'), 'd5e4', { next: 'd3e4' })).not.toContain('offer');
    expect(keys(after('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'h6'), 'c4f7', { next: 'e8f7' })[0]).toBe('offer');
    // a real gift, but not when nobody has scored it or when it lost something
    expect(keys(after('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'h6'), 'c4f7', { next: 'e8f7', slip: true })).not.toContain('offer');
    // a king that only steps back and forth is not on its way anywhere
    expect(keys('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'g1f1', { later: 'f1g1' })).not.toContain('route');
  });
  it('never calls a slip a sacrifice', () => {
    const fen = after('e4', 'e5');
    expect(keys(fen, 'd1h5', { next: 'b8c6' })).not.toContain('offer');
    expect(keys(after('e4', 'e5', 'Qh5', 'Nc6'), 'h5e5', { next: 'c6e5', slip: true })).not.toContain('offer');
  });

  // in four parts, so no one test runs long
  it.each([0, 1, 2, 3])('has something to say about every move of the famous games, and true choices beside it (%i)', (part) => {
    const text = (lang: Record<string, string>, key: string) => lang[`think.${key}`] ?? lang[`think.${key}_other`];
    for (const g of GREATS.filter((_, i) => i % 4 === part)) {
      const c = new Chess();
      const best = g.best.split(' ');
      const sans = g.moves.split(' ');
      expect(CHOICES[g.id], g.id).toHaveLength(sans.length);
      sans.forEach((san, k) => {
        const at = `${g.id} ${k + 1}`;
        const fen = c.fen();
        const m = c.move(san);
        const uci = m.from + m.to + (m.promotion ?? '');
        const said = purposeOf(fen, uci);
        expect(said.length, at).toBeGreaterThan(0);
        for (const { key } of said) { expect(text(en as unknown as Record<string, string>, key), key).toBeTruthy(); expect(text(hi as unknown as Record<string, string>, key), key).toBeTruthy(); }
        const rows = CHOICES[g.id][k].map((x) => { const [line, cp] = x.split('|'); return { line: line.split(','), cp: Number(cp) }; });
        expect(rows[0].line[0], at).toBe(best[k]);
        expect(new Set(rows.map((r) => r.line[0])).size, at).toBe(rows.length); // no move twice
        for (const r of rows) {
          const b = new Chess(fen);
          for (const u of r.line) expect(playUci(b, u), `${at} ${u}`).toBeTruthy();
          expect((k % 2 ? -1 : 1) * (r.cp - rows[0].cp), at).toBeLessThanOrEqual(0); // nothing beats the best
        }
      });
    }
  });
});
