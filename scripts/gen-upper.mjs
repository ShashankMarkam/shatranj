// Levels 3 to 7 from the Lichess puzzle data in public/puzzles/. Each unit climbs the same ladder: the idea (easy ones), spot it,
// look deeper (longer lines), mixed with what came before, and harder ones without a clue. Texts are shared per theme, never per exercise;
// what is said after an answer comes from the position itself (src/chess/story.ts).
// Usage: node scripts/gen-upper.mjs. Rewrites src/content/lessons/L3..L7, src/content/upperIntros.json and the texts it owns.
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { ANY, STEPS, THEMES, UNITS } from './content/upper.mjs';
import { LEVELS } from '../src/content/levels.ts';

const DIR = 'src/content/lessons/';
const EACH = 6;
const pool = {};
const used = new Set();
const puzzles = (theme) => (pool[theme] ??= JSON.parse(readFileSync(`public/puzzles/theme-${theme}.json`, 'utf8')).sort((a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1)));
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
const men = (c) => c.board().flat().filter(Boolean);
/** Each of the solver's moves in a line: the position before, the move, the position after and the reply. */
function plies(p) {
  const c = new Chess(p.fen); const out = [];
  p.solution.forEach((uci, i) => {
    const before = new Chess(c.fen());
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (i % 2 === 0) out.push({ before, m, after: new Chess(c.fen()), reply: p.solution[i + 1] });
  });
  return out;
}
const foe = (m) => (m.color === 'w' ? 'b' : 'w');
const kingOf = (c, color) => c.findPiece({ type: 'k', color })[0];
/** Pairs of enemy pieces on one line of ours: the front one attacked, the back one only once it steps aside. */
function pairs(c, me) {
  const enemy = men(c).filter((x) => x.color !== me);
  return enemy.flatMap((front) => {
    const lines = c.attackers(front.square, me).filter((s) => 'brq'.includes(c.get(s).type));
    if (!lines.length) return [];
    const bare = new Chess(c.fen(), { skipValidation: true }); bare.remove(front.square);
    return enemy.filter((back) => back !== front && lines.some((s) => bare.attackers(back.square, me).includes(s) && !c.attackers(back.square, me).includes(s))).map((back) => [front, back]);
  });
}
/** What a theme's question says about one move. Themes without a line here are asked in words that fit any line of that theme. */
const TRUE_OF = {
  fork: ({ m, after }) => men(after).filter((x) => x.color === foe(m) && x.type !== 'p' && after.attackers(x.square, m.color).includes(m.to)).length > 1,
  pin: ({ m, after }) => pairs(after, m.color).some(([a, b]) => a.type !== 'k' && V[b.type] > V[a.type]),
  skewer: ({ m, after }) => pairs(after, m.color).some(([a, b]) => b.type !== 'p' && V[a.type] >= V[b.type]),
  discoveredAttack: ({ before, m, after }) => men(after).some((x) => x.color === foe(m) && after.attackers(x.square, m.color).some((s) => s !== m.to && !before.attackers(x.square, m.color).includes(s))),
  doubleCheck: ({ m, after }) => after.attackers(kingOf(after, foe(m)), m.color).length > 1,
  hangingPiece: ({ m, after }) => m.captured && !after.moves({ verbose: true }).some((r) => r.to === m.to),
  capturingDefender: ({ m }) => m.captured,
  attraction: ({ m, after, reply }) => reply?.slice(2, 4) === m.to && 'kq'.includes(after.get(reply.slice(0, 2)).type),
  sacrifice: ({ m, after, reply }) => reply && after.get(reply.slice(2, 4)) && V[after.get(reply.slice(2, 4)).type] > (m.captured ? V[m.captured] : 0) + 1,
  quietMove: ({ m, after }) => !m.captured && !m.promotion && !after.inCheck(),
  advancedPawn: ({ m }) => m.piece === 'p' && (m.color === 'w' ? m.to[1] >= '6' : m.to[1] <= '3'),
  promotion: ({ m }) => m.promotion,
  kingsideAttack: ({ m, before }) => 'efgh'.includes(kingOf(before, foe(m))[0]),
  queensideAttack: ({ m, before }) => 'abcd'.includes(kingOf(before, foe(m))[0]),
};
const seen = {};
/** `first`: the very first move has to show the idea (while it is being taught); later on, any move of the line may. */
function shows(theme, p, first) {
  if (!TRUE_OF[theme]) return true;
  const list = plies(p);
  const ok = (first && !['promotion', 'advancedPawn'].includes(theme) ? list.slice(0, 1) : list).some((x) => TRUE_OF[theme](x));
  const n = (seen[theme] ??= [0, 0]); n[0] += ok ? 1 : 0; n[1]++;
  return ok;
}
/** The next `n` unused puzzles of a theme with a rating and a length in range, best liked first and then easiest first. */
function take(theme, n, [lo, hi], [short, long], first = false) {
  let list = [];
  // a theme without enough lines of that length or strength opens up a little: first the length, then the rating
  for (const [slack, any] of [[0, false], [0, true], [100, true], [250, true]]) {
    list = puzzles(theme).filter((p) => !used.has(p.id) && p.rating >= lo - slack && p.rating <= hi + slack && (any || p.solution.length >= short && p.solution.length <= long) && shows(theme, p, first));
    if (list.length >= n) break;
  }
  if (list.length < n) throw new Error(`${theme}: only ${list.length} of ${n}`);
  list = list.sort((a, b) => b.popularity - a.popularity || b.nbPlays - a.nbPlays).slice(0, n).sort((a, b) => a.rating - b.rating);
  list.forEach((p) => used.add(p.id));
  return list.map((p) => ({ ...p, theme }));
}

const endsInMate = (p) => plies(p).at(-1).after.isCheckmate();

const text = { en: {}, hi: {} };
const say = (key, [en, hi]) => { text.en[key] = en; text.hi[key] = hi; };
for (const [theme, [ask, hint, why]] of Object.entries(THEMES)) { say(`up.${theme}.ask`, ask); say(`up.${theme}.hint`, hint); say(`up.${theme}.why`, why); }
say('up.any.ask', ANY[0]); say('up.any.hint', ANY[1]);

const pictures = {};
for (const f of readdirSync(DIR)) if (/^L[3-7]-/.test(f)) unlinkSync(DIR + f);
const before = []; // themes taught so far, for the mixed lesson
for (const [id, u] of Object.entries(UNITS)) {
  const level = Number(id[1]);
  const [lo, hi] = LEVELS.find((l) => l.id === level).puzzleBand;
  const third = (hi - lo) / 3;
  const cycle = (n, band, len, first) => { const per = u.themes.map((_, i) => Math.floor((n + u.themes.length - 1 - i) / u.themes.length)); return u.themes.flatMap((th, i) => take(th, per[i], band, len, first)).sort((a, b) => a.rating - b.rating); };
  if (u.intro) {
    const [p] = take(u.themes[0], 1, [level === 4 ? 800 : lo - 400, lo - 1], [1, 5], true);
    pictures[id] = { fen: p.fen, move: p.solution[0] };
    say(`intro.${id}`, u.intro); say(`recap.${id}`, u.recap); say(`unit.${id}.title`, u.title);
  }
  const old = before.slice(-6).reverse();
  // half this unit, half what came before, in no telling order
  const mix = (own, theirs, len) => [...cycle(3, own, len), ...Array.from({ length: EACH - 3 }, (_, i) => take(old.length ? old[i % old.length] : 'advantage', 1, theirs, [1, 5])[0])].sort((a, b) => (a.id < b.id ? -1 : 1));
  const sets = [cycle(EACH, [lo, lo + third], [1, 3], true), cycle(EACH, [lo + third / 2, hi - third / 2], [1, 5], true), cycle(EACH, [lo + third, hi], [5, 11]), mix([lo + third, hi], [lo, hi - third], [1, 7]), mix([hi - third, hi], [lo + third, hi], [3, 9])];
  sets.forEach((list, i) => {
    const lesson = `${id}-0${i + 1}`;
    say(`lesson.${lesson}.title`, lesson === 'L3-U01-01' ? ['Your first fork', 'आपका पहला फ़ोर्क'] : STEPS[i].map((s, k) => s.replace('{u}', u.title[k])));
    const open = i >= 3;
    writeFileSync(`${DIR}${lesson}.json`, JSON.stringify({
      id: lesson, level, unitId: id, order: i + 1, titleKey: `lesson.${lesson}.title`,
      exercises: list.map((p, n) => ({ id: `e${n + 1}`, type: 'puzzle', fen: p.fen, line: p.solution, ...(endsInMate(p) && { acceptAltMates: true }), promptKey: `up.${open ? 'any' : p.theme}.ask`, hintKey: `up.${open ? 'any' : p.theme}.hint`, explainKey: `up.${p.theme}.why` })),
    }) + '\n');
  });
  before.push(...u.themes.filter((th) => !before.includes(th)));
}
writeFileSync('src/content/upperIntros.json', JSON.stringify(pictures, null, 1) + '\n');

for (const lang of ['en', 'hi']) {
  const path = `src/i18n/${lang}.json`;
  const all = JSON.parse(readFileSync(path, 'utf8'));
  const mine = (k) => /^lesson\.L[3-7]-/.test(k) || k.startsWith('up.') || /^(intro|recap|unit)\.L[4-7]-/.test(k);
  for (const k of Object.keys(all)) if (mine(k) && !(k in text[lang])) delete all[k];
  Object.assign(all, text[lang]);
  if (all._review) all._review = [...all._review.filter((k) => !mine(k)), ...Object.keys(text.hi)];
  writeFileSync(path, JSON.stringify(all, null, 2) + '\n');
}
console.log(Object.keys(UNITS).length * 5, 'lessons,', used.size, 'puzzles');
console.log('themes proven on the board:', Object.entries(seen).map(([k, [a, b]]) => `${k} ${Math.round((100 * a) / b)}%`).join(', '));
