import { Chess } from 'chess.js';
import type { TFunction } from 'i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { describeMove } from '../../src/chess/speak';
import { announce } from '../../src/ui/announce';
import en from '../../src/i18n/en.json';

const dict = en as Record<string, string>;
const t = ((k: string, o: Record<string, unknown> = {}) => (dict[k] ?? k).replace(/\{\{(\w+)\}\}/g, (_, n) => String(o[n]))) as unknown as TFunction;
const play = (fen: string, from: string, to: string, promotion?: string) => new Chess(fen).move({ from, to, promotion });

describe('describeMove', () => {
  it('says a plain move, a capture, castling, promotion, check and mate', () => {
    expect(describeMove(play(new Chess().fen(), 'g1', 'f3'), t)).toBe('White played knight to f3.');
    expect(describeMove(play('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1', 'e4', 'd5'), t)).toBe('White played pawn takes pawn on d5.');
    expect(describeMove(play('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1', 'g1'), t)).toBe('White castled short.');
    expect(describeMove(play('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1', 'c1'), t)).toBe('White castled long.');
    expect(describeMove(play('7k/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7', 'a8', 'q'), t)).toBe('White promoted to queen on a8. Check.');
    expect(describeMove(play('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1', 'a8'), t)).toBe('White played rook to a8. Checkmate.');
  });
});

describe('announce', () => {
  afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); });
  it('writes to one hidden live region, clearing it first so repeats are read', () => {
    vi.useFakeTimers();
    announce('one');
    announce('two');
    vi.advanceTimersByTime(100);
    const el = document.getElementById('sr-live')!;
    expect(document.querySelectorAll('#sr-live')).toHaveLength(1);
    expect(el.getAttribute('aria-live')).toBe('polite');
    expect(el.textContent).toBe('two');
  });
});
