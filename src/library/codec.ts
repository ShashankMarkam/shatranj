// Two characters a move (from, to), so a whole world championship match is a small file.
// Kept free of non-erasable TypeScript so scripts/build-library.mjs can import it directly.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const FILES = 'abcdefgh';
const sq = (s: string): string => ABC[FILES.indexOf(s[0]) + 8 * (Number(s[1]) - 1)];
const un = (c: string): string => { const i = ABC.indexOf(c); return FILES[i % 8] + (Math.floor(i / 8) + 1); };

/** UCI moves to text. A promotion puts `!` and the piece in front of its move. */
export const pack = (moves: string[]): string => moves.map((m) => (m[4] ? `!${m[4]}` : '') + sq(m.slice(0, 2)) + sq(m.slice(2, 4))).join('');

export function unpack(text: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length;) {
    let promo = '';
    if (text[i] === '!') { promo = text[i + 1]; i += 2; }
    out.push(un(text[i]) + un(text[i + 1]) + promo);
    i += 2;
  }
  return out;
}
