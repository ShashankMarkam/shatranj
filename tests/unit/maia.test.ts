import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { parseNet, type MaiaNet } from '../../src/engine/maia/pb';
import { policyLogits } from '../../src/engine/maia/net';
import { MOVE_INDEX, encodePlanes, moveNames } from '../../src/engine/maia/encode';
import { historyOf, maiaLevel, pickFromLogits } from '../../src/engine/maia/maia';

// These run the real Maia networks. The numbers are frozen from this code (a guard against regressions); they were also checked by eye as
// human: 1.e4 about 65%, 1...e5 about 50%. They were NOT compared with lc0's own output.
const load = (r: number): MaiaNet => parseNet(new Uint8Array(gunzipSync(readFileSync(`public/engine/maia-${r}.pb.gz`))));
const nets: Record<number, MaiaNet> = {};
const net = (r: number) => (nets[r] ??= load(r));

/** Probability in percent of each legal move, best first. */
function probs(r: number, history: string[]) {
  const logits = policyLogits(net(r), encodePlanes(history, true));
  const names = moveNames(history[history.length - 1]);
  const top = Math.max(...names.map((m) => logits[m.index]));
  const ex = names.map((m) => Math.exp(logits[m.index] - top));
  const sum = ex.reduce((a, b) => a + b, 0);
  return names.map((m, i) => ({ uci: m.uci, p: (ex[i] / sum) * 100 })).sort((a, b) => b.p - a.p);
}
const p = (list: { uci: string; p: number }[], uci: string) => list.find((m) => m.uci === uci)?.p ?? 0;
const game = (sans: string[]) => { const c = new Chess(); const h = [c.fen()]; for (const s of sans) { c.move(s); h.push(c.fen()); } return h; };

describe('Maia networks', () => {
  it('load, with the structure this code expects', () => {
    for (const r of [1100, 1500, 1900]) {
      const n = net(r);
      expect(n.filters).toBe(64);
      expect(n.blocks).toHaveLength(6);
      expect(n.blocks.every((b) => b.se && b.se.b1.length === 8)).toBe(true);
      expect(n.policy.out).toBe(80);
    }
    expect(() => parseNet(new Uint8Array([8, 1]))).toThrow();
  });

  it('play the opening like people', () => {
    const start = probs(1500, game([]));
    expect(start[0].uci).toBe('e2e4');
    expect(p(start, 'e2e4')).toBeGreaterThan(60);
    expect(p(start, 'e2e4')).toBeLessThan(70);
    expect(p(start, 'd2d4')).toBeGreaterThan(15);
    const reply = probs(1500, game(['e4']));
    expect(reply[0].uci).toBe('e7e5');
    expect(p(reply, 'e7e5')).toBeGreaterThan(44);
    expect(p(reply, 'e7e5')).toBeLessThan(55);
    expect(p(reply, 'c7c5')).toBeGreaterThan(12);
  });

  it('only ever name legal moves, and the probabilities add up', () => {
    const h = game(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
    const list = probs(1100, h);
    const legal = new Set(new Chess(h[h.length - 1]).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? '')));
    expect(list.every((m) => legal.has(m.uci))).toBe(true);
    expect(list.reduce((a, m) => a + m.p, 0)).toBeCloseTo(100, 3);
  });

  it('name castling as king to rook, and a queen promotion with a q', () => {
    // the network puts its weight on e1h1 and e1a1, not e1g1 and e1c1 (white, and black seen from its own side)
    const cases: [string[], string, string][] = [
      [['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], 'e1h1', 'e1g1'],
      [['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3'], 'e1h1', 'e1g1'],
      [['d4', 'd5', 'Nc3', 'Nf6', 'Bf4', 'e6', 'Qd2', 'Be7'], 'e1a1', 'e1c1'],
    ];
    for (const [sans, used, unused] of cases) {
      const l = policyLogits(net(1500), encodePlanes(game(sans), true));
      expect(l[MOVE_INDEX.get(used)!]).toBeGreaterThan(l[MOVE_INDEX.get(unused)!] + 5);
    }
    expect(p(probs(1500, game(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'])), 'e1g1')).toBeGreaterThan(15);
    expect(p(probs(1500, game(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3'])), 'e8g8')).toBeGreaterThan(25);
    expect(p(probs(1500, ['4k3/P7/8/8/8/8/8/4K3 w - - 0 1']), 'a7a8q')).toBeGreaterThan(95);
  });
});

describe('encoding', () => {
  const mirror = (fen: string) => {
    const [place, side, castle, , half] = fen.split(' ');
    const swap = (s: string) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
    const rows = place.split('/').reverse().map(swap).join('/');
    return `${rows} ${side === 'w' ? 'b' : 'w'} ${castle === '-' ? '-' : swap(castle)} - ${half} 1`;
  };
  it('draws a position and its colour mirror identically, except the plane that says Black is to move', () => {
    const h = game(['e4', 'e5', 'Nf3', 'Nc6']);
    const a = encodePlanes(h, true);
    const b = encodePlanes(h.map(mirror), true);
    expect(b.slice(108 * 64, 109 * 64).every((v) => v === 1)).toBe(true);
    expect(a.slice(108 * 64, 109 * 64).every((v) => v === 0)).toBe(true);
    a.fill(0, 108 * 64, 109 * 64);
    b.fill(0, 108 * 64, 109 * 64);
    expect(b).toEqual(a);
  });
  it('leaves older slots empty from the standard start, and repeats the first position after a custom start', () => {
    const one = encodePlanes([new Chess().fen()], true);
    expect(one.slice(13 * 64, 26 * 64).every((v) => v === 0)).toBe(true);
    const custom = encodePlanes(['4k3/8/8/8/8/8/8/4K3 w - - 0 1'], false);
    expect(custom.slice(13 * 64, 26 * 64)).toEqual(custom.slice(0, 13 * 64));
  });
});

describe('choosing a move', () => {
  it('maps a bot rating to the nearest network, and none for the weakest bots', () => {
    expect([800, 999].map(maiaLevel)).toEqual([null, null]);
    expect([1100, 1400, 1700, 1900, 2400].map(maiaLevel)).toEqual([1100, 1500, 1500, 1900, 1900]);
  });
  it('draws by probability and never plays a move under one percent', () => {
    const logits = new Float32Array(1858);
    logits[0] = Math.log(70); logits[1] = Math.log(29.5); logits[2] = Math.log(0.5);
    const names = [{ uci: 'a', index: 0 }, { uci: 'b', index: 1 }, { uci: 'c', index: 2 }];
    expect(pickFromLogits(logits, names, () => 0)).toBe('a');
    expect(pickFromLogits(logits, names, () => 0.99)).toBe('b');
    for (let i = 0; i < 200; i++) expect(pickFromLogits(logits, names, () => i / 200)).not.toBe('c');
    expect(pickFromLogits(logits, [], () => 0)).toBeNull();
  });
  it('rebuilds every position of a game from its moves', () => {
    const h = historyOf(['e2e4', 'e7e5', 'g1f3']);
    expect(h).toHaveLength(4);
    expect(h[3]).toBe(game(['e4', 'e5', 'Nf3'])[3]);
  });
});
