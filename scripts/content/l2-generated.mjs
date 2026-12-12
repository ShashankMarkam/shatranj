// Level 2, all seven units. Positions are generated with a fixed seed and every answer is computed with chess.js
// (material counts, mate searches), so nothing here is a hand-written "correct move".
// U01 piece values, U02 hanging pieces, U03 mate in 1 (Lichess puzzles), U04 K+Q v K, U05 K+R v K,
// U06 opening rules and U07 reading notation (both from the opening lines in public/openings/).
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { better, lessonDef, mate, mv, pos, tapC, tapSafe } from '../content-dsl.mjs';

const T = (en, hi) => [en, hi];
const FILES = 'abcdefgh';
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const NAME = { p: T('pawn', 'प्यादा'), n: T('knight', 'घोड़ा'), b: T('bishop', 'ऊँट'), r: T('rook', 'हाथी'), q: T('queen', 'रानी'), k: T('king', 'राजा') };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const rndSq = (r) => FILES[Math.floor(r() * 8)] + (1 + Math.floor(r() * 8));
const dist = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));
const uci = (m) => m.from + m.to + (m.promotion ?? '');
const tryFen = (spec) => {
  try {
    const fen = pos(spec);
    const c = new Chess(fen);
    return { fen, c };
  } catch {
    return null;
  }
};
const blackInCheckAtWhiteMove = (c) => {
  const bk = c.board().flat().find((x) => x && x.type === 'k' && x.color === 'b');
  return c.attackers(bk.square, 'w').length > 0;
};

// ---------------------------------------------------------------- U03: mate in 1 from puzzles
const mate1Pool = JSON.parse(readFileSync(new URL('../../public/puzzles/theme-mateIn1.json', import.meta.url), 'utf8'))
  .filter((p) => p.solution.length === 1)
  .sort((a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1));
let m1Next = 0;
const nextMate1 = () => {
  for (;;) {
    const p = mate1Pool[m1Next++];
    const c = new Chess(p.fen);
    const ways = c.moves().filter((s) => s.includes('#')).length;
    if (ways >= 1 && ways <= 3) return p;
  }
};

// ---------------------------------------------------------------- U04 / U05: K+Q v K and K+R v K
function mateIn2Firsts(fen) {
  const c = new Chess(fen);
  const out = [];
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    if (!c.isGameOver()) {
      const replies = c.moves({ verbose: true });
      let ok = replies.length > 0;
      for (const rp of replies) {
        c.move(rp);
        const wins = c.moves().some((s) => s.includes('#'));
        c.undo();
        if (!wins) { ok = false; break; }
      }
      if (ok) out.push(uci(m));
    }
    c.undo();
  }
  return out;
}
function endgamePool(piece, seed) {
  const r = rng(seed);
  const m1 = [];
  const m2 = [];
  const seen = new Set();
  let tries = 0;
  while ((m1.length < 22 || m2.length < 22) && tries++ < 400000) {
    const wk = rndSq(r), bk = rndSq(r), wp = rndSq(r);
    if (new Set([wk, bk, wp]).size < 3 || dist(wk, bk) < 2) continue;
    const edge = bk[0] === 'a' || bk[0] === 'h' || bk[1] === '1' || bk[1] === '8';
    if (!edge || dist(wk, bk) > 3) continue;
    const built = tryFen(`K${wk} k${bk} ${piece}${wp}`);
    if (!built || blackInCheckAtWhiteMove(built.c) || seen.has(built.fen)) continue;
    const ways = built.c.moves().filter((s) => s.includes('#')).length;
    if (ways >= 1 && ways <= 3) {
      if (m1.length < 22) { seen.add(built.fen); m1.push(built.fen); }
    } else if (ways === 0 && m2.length < 22) {
      const firsts = mateIn2Firsts(built.fen);
      if (firsts.length >= 1 && firsts.length <= 4) { seen.add(built.fen); m2.push({ fen: built.fen, firsts }); }
    }
  }
  if (m1.length < 20 || m2.length < 20) throw new Error(`endgame pool for ${piece} too small: ${m1.length}/${m2.length}`);
  return { m1, m2 };
}
const mate2 = (item, hintText) => {
  const san = new Chess(item.fen).move({ from: item.firsts[0].slice(0, 2), to: item.firsts[0].slice(2, 4) }).san;
  const many = item.firsts.length > 1;
  return mv(
    item.fen,
    item.firsts,
    T('Mate in two. Find the first move.', 'दो चाल में मात। पहली चाल ढूँढें।'),
    hintText,
    T(`${san} leaves Black one move, then you mate.${many ? ' Other moves work too.' : ''}`, `${san} के बाद काले के पास एक चाल बचती है, फिर आप मात देते हैं।${many ? ' दूसरी चालें भी चलती हैं।' : ''}`),
  );
};
const QHINT = T('Shrink the box. Do not give stalemate.', 'डिब्बा छोटा करें। स्टेलमेट न होने दें।');
const RHINT = T('Cut the king off, bring your own king close.', 'राजा को काट दें और अपना राजा पास लाएँ।');
const QEXTRA = T('Your king protects the queen.', 'आपका राजा रानी की रक्षा करता है।');
const REXTRA = T('Your king protects the rook.', 'आपका राजा हाथी की रक्षा करता है।');

// ---------------------------------------------------------------- U01 / U02: material counting
const MIN_DIFF = 2;
function describe(fen, u) {
  const d = new Chess(fen);
  const m = d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  let lost = null;
  let best = 0;
  for (const o of d.moves({ verbose: true })) if (o.captured && VALUE[o.captured] > best) { best = VALUE[o.captured]; lost = o.captured; }
  return { san: m.san, gain: m.captured ?? null, lost };
}
const reason = (fen, u) => {
  const { san, gain, lost } = describe(fen, u);
  return T(
    `${san} wins a ${NAME[gain][0]}${lost ? ` but loses a ${NAME[lost][0]}` : ''}.`,
    `${san} से ${NAME[gain][1]} जीतते हैं${lost ? ` पर ${NAME[lost][1]} खो देते हैं` : ''}।`,
  );
};
const netOf = (fen, u) => {
  const d = new Chess(fen);
  const m = d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  let opp = 0;
  for (const o of d.moves({ verbose: true })) if (o.captured) opp = Math.max(opp, VALUE[o.captured]);
  return VALUE[m.captured ?? 'p'] * (m.captured ? 1 : 0) - opp;
};
/** White attacker, black pieces; optional black pawn defenders. */
function randomCapturePosition(r, cfg) {
  const attacker = pick(r, cfg.attackers);
  const wk = rndSq(r), bk = rndSq(r), at = rndSq(r);
  const used = [wk, bk, at];
  const victims = [];
  for (let i = 0; i < 2; i++) {
    const s = rndSq(r);
    used.push(s);
    victims.push(`${pick(r, cfg.victims)}${s}`);
  }
  const extra = [];
  if (cfg.defend) {
    const base = victims[Math.floor(r() * 2)];
    const f = base[1].charCodeAt(0) - 97, rk = Number(base[2]);
    const dfile = f + (r() < 0.5 ? -1 : 1), drank = rk + 1;
    if (dfile >= 0 && dfile < 8 && drank <= 7 && drank >= 2) extra.push(`p${FILES[dfile]}${drank}`);
  }
  if (new Set([...used, ...extra.map((e) => e.slice(1))]).size !== used.length + extra.length) return null;
  if (dist(wk, bk) < 2) return null;
  const spec = `K${wk} k${bk} ${attacker.toUpperCase()}${at} ${victims.map((v) => v).join(' ')} ${extra.join(' ')}`;
  const built = tryFen(spec);
  if (!built || blackInCheckAtWhiteMove(built.c) || built.c.isCheck()) return null;
  const caps = built.c.moves({ verbose: true }).filter((m) => m.captured && m.piece !== 'k');
  if (caps.length < 2) return null;
  return { fen: built.fen, caps };
}
function captureChoice(r, cfg, seen) {
  for (let t = 0; t < 200000; t++) {
    const p = randomCapturePosition(r, cfg);
    if (!p || seen.has(p.fen)) continue;
    const scored = p.caps.map((m) => ({ u: uci(m), n: netOf(p.fen, uci(m)) })).sort((a, b) => b.n - a.n);
    if (scored[0].n - scored[1].n < MIN_DIFF || scored[0].n < 1) continue;
    if (scored[1].n === scored[scored.length - 1].n && scored.length > 2 && scored[0].n - scored[2].n < MIN_DIFF) continue;
    seen.add(p.fen);
    const [good, bad] = [scored[0].u, scored[1].u];
    const flip = r() < 0.5;
    const A = flip ? bad : good;
    const B = flip ? good : bad;
    return better(p.fen, [A, B], flip ? 1 : 0, reason(p.fen, A), reason(p.fen, B), cfg.explain);
  }
  throw new Error('no capture position found');
}
const VALUES = T('Remember: pawn 1, knight and bishop 3, rook 5, queen 9.', 'याद रखें: प्यादा 1, घोड़ा और ऊँट 3, हाथी 5, रानी 9।');
const COUNT = T('Count what you win and what you lose.', 'गिनें कि आप क्या जीतते हैं और क्या खोते हैं।');

/** Pieces White can take for free versus pieces that are protected. */
function safeCapturePosition(r, cfg) {
  for (let t = 0; t < 300000; t++) {
    const wk = rndSq(r), bk = rndSq(r), at = rndSq(r);
    const squares = [wk, bk, at];
    const blacks = [];
    const n = 2 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) { const s = rndSq(r); squares.push(s); blacks.push(`${pick(r, ['p', 'n', 'b', 'r'])}${s}`); }
    const defs = [];
    if (r() < 0.9) {
      const b = pick(r, blacks);
      const f = b[1].charCodeAt(0) - 97, rk = Number(b[2]);
      const df = f + (r() < 0.5 ? -1 : 1);
      if (df >= 0 && df < 8 && rk + 1 <= 7) { squares.push(FILES[df] + (rk + 1)); defs.push(`p${FILES[df]}${rk + 1}`); }
    }
    if (new Set(squares).size !== squares.length || dist(wk, bk) < 2) continue;
    const built = tryFen(`K${wk} k${bk} ${pick(r, cfg.attackers).toUpperCase()}${at} ${blacks.join(' ')} ${defs.join(' ')}`);
    if (!built || blackInCheckAtWhiteMove(built.c) || built.c.isCheck()) continue;
    try {
      return { fen: built.fen, ex: tapSafe(built.fen, [
        T('Tap every black piece you can take safely.', 'काले के हर उस मोहरे पर टैप करें जिसे आप सुरक्षित मार सकें।'),
        T('Safe means nothing can take your piece back.', 'सुरक्षित का मतलब है कि आपका मोहरा कोई वापस नहीं मार सकता।'),
        T('A protected piece is not free. Only the others are.', 'जिसकी रक्षा हो वह मुफ़्त नहीं है। सिर्फ़ बाक़ी हैं।'),
      ]) };
    } catch {
      /* needs both safe and protected targets */
    }
  }
  throw new Error('no safe-capture position');
}
const danger = (c) => {
  const out = [];
  for (const row of c.board()) for (const x of row) {
    if (!x || x.color !== 'w' || x.type === 'k') continue;
    const att = c.attackers(x.square, 'b');
    if (!att.length) continue;
    const defended = c.attackers(x.square, 'w').length > 0;
    const lowest = Math.min(...att.map((s) => VALUE[c.get(s).type]));
    if (!defended || lowest < VALUE[x.type]) out.push(x.square);
  }
  return out;
};
function dangerPosition(r) {
  for (let t = 0; t < 300000; t++) {
    const wk = rndSq(r), bk = rndSq(r);
    const squares = [wk, bk];
    const whites = [], blacks = [];
    for (let i = 0; i < 2 + Math.floor(r() * 2); i++) { const s = rndSq(r); squares.push(s); whites.push(`${pick(r, ['P', 'N', 'B', 'R'])}${s}`); }
    for (let i = 0; i < 2; i++) { const s = rndSq(r); squares.push(s); blacks.push(`${pick(r, ['p', 'n', 'b', 'r'])}${s}`); }
    if (new Set(squares).size !== squares.length || dist(wk, bk) < 2) continue;
    if (whites.some((w) => w[0] === 'P' && (w[2] === '1' || w[2] === '8')) || blacks.some((b) => b[0] === 'p' && (b[2] === '1' || b[2] === '8'))) continue;
    const built = tryFen(`K${wk} k${bk} ${whites.join(' ')} ${blacks.join(' ')}`);
    if (!built || blackInCheckAtWhiteMove(built.c) || built.c.isCheck()) continue;
    const d = danger(built.c);
    const total = whites.length;
    if (d.length >= 1 && d.length < total) {
      const named = d.join(', ');
      return tapC(built.fen, d,
        T('Tap every white piece that is in danger.', 'सफ़ेद के हर उस मोहरे पर टैप करें जो ख़तरे में है।'),
        T('In danger: it can be taken and has no protector, or a smaller piece attacks it.', 'ख़तरा: वह मारा जा सकता है और उसकी रक्षा नहीं, या छोटा मोहरा उस पर हमला करता है।'),
        T(`In danger: ${named}.`, `ख़तरे में: ${named}।`));
    }
  }
  throw new Error('no danger position');
}

// ---------------------------------------------------------------- U06 / U07: from the opening lines
const raw = JSON.parse(readFileSync(new URL('../../public/openings/openings.json', import.meta.url), 'utf8'));
const POPULAR = /italian|ruy-lopez|sicilian|french|caro|queens-gambit|kings-indian|english|scotch|petrov|four-knights|pirc|scandinavian|slav|nimzo|vienna|catalan|dutch|queens-pawn|kings-gambit|philidor|london|grunfeld|benoni/;
const lines = raw.lines.filter((l) => POPULAR.test(l[1]) && l[4].split(' ').length >= 4).map((l) => l[4].split(' '));
/** Every (fen, move) step of every popular line, once. */
function steps() {
  const seen = new Set();
  const out = [];
  for (const moves of lines) {
    const c = new Chess();
    for (let i = 0; i < moves.length; i++) {
      const u = moves[i];
      const fen = c.fen();
      let m;
      try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
      const key = `${fen}|${u}`;
      if (!seen.has(key)) { seen.add(key); out.push({ fen, u, san: m.san, ply: i, piece: m.piece, color: m.color, to: m.to, from: m.from, captured: m.captured }); }
    }
  }
  return out;
}
const STEPS = steps();
const shuffle = (r, arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const HOME = { w: ['b1', 'g1', 'c1', 'f1'], b: ['b8', 'g8', 'c8', 'f8'] };
const isCentrePawn = (s) => s.piece === 'p' && ['d4', 'e4', 'c4', 'd5', 'e5', 'c5'].includes(s.to) && s.ply <= 3;
const isDevelop = (s) => (s.piece === 'n' || s.piece === 'b') && HOME[s.color].includes(s.from) && !s.captured && s.ply <= 12;
const isCastle = (s) => s.san === 'O-O' || s.san === 'O-O-O';
const legalList = (fen) => new Chess(fen).moves({ verbose: true });
const rimPawn = (fen) => legalList(fen).find((m) => m.piece === 'p' && (m.from[0] === 'a' || m.from[0] === 'h') && !m.captured && Math.abs(Number(m.to[1]) - Number(m.from[1])) === 1);
const earlyQueen = (fen) => legalList(fen).find((m) => m.piece === 'q' && !m.captured);
const kingStep = (fen) => legalList(fen).find((m) => m.piece === 'k' && !m.captured);
const movedMinor = (fen, color) => legalList(fen).find((m) => (m.piece === 'n' || m.piece === 'b') && !m.captured && !HOME[color].includes(m.from) && !HOME[color].includes(m.to));
const ruleExercise = (s, kind) => {
  let alt;
  if (kind === 'centre') alt = rimPawn(s.fen);
  else if (kind === 'develop') alt = earlyQueen(s.fen) ?? rimPawn(s.fen);
  else if (kind === 'castle') alt = rimPawn(s.fen) ?? kingStep(s.fen);
  else alt = movedMinor(s.fen, s.color);
  if (!alt) return null;
  const A = [s.u, uci(alt)];
  const text = {
    centre: { good: T(`${s.san} puts a pawn in the centre.`, `${s.san} प्यादे को बीच में रखता है।`), bad: T(`${alt.san} is a slow move on the edge.`, `${alt.san} किनारे की धीमी चाल है।`), why: T('Fight for the centre with pawns early.', 'शुरू में प्यादों से बीच के लिए लड़ें।') },
    develop: { good: T(`${s.san} brings a piece into play.`, `${s.san} एक मोहरे को खेल में लाता है।`), bad: T(`${alt.san} does not develop a piece.`, `${alt.san} कोई मोहरा खेल में नहीं लाता।`), why: T('Develop your knights and bishops first.', 'पहले अपने घोड़े और ऊँट निकालें।') },
    castle: { good: T(`${s.san} protects the king and wakes the rook.`, `${s.san} राजा को बचाता है और हाथी को जगाता है।`), bad: T(`${alt.san} leaves the king in the middle.`, `${alt.san} राजा को बीच में छोड़ देता है।`), why: T('Castle early: a safe king and an active rook.', 'जल्दी कैसल करें: सुरक्षित राजा और सक्रिय हाथी।') },
    again: { good: T(`${s.san} develops a new piece.`, `${s.san} एक नया मोहरा निकालता है।`), bad: T(`${alt.san} moves a piece a second time.`, `${alt.san} एक मोहरे को दूसरी बार चलाता है।`), why: T('Do not move the same piece twice early.', 'शुरू में एक ही मोहरे को दो बार न चलाएँ।') },
  }[kind];
  const flip = (s.ply + s.u.charCodeAt(1)) % 2 === 0;
  const opts = flip ? [A[1], A[0]] : A;
  return better(s.fen, opts, flip ? 1 : 0, flip ? text.bad : text.good, flip ? text.good : text.bad, text.why, { noCheck: true, hint: null });
};
function ruleSet(r, kind, n, taken) {
  const filt = { centre: isCentrePawn, develop: isDevelop, castle: isCastle, again: (s) => isDevelop(s) && s.ply >= 4 }[kind];
  const out = [];
  for (const s of shuffle(r, STEPS.filter(filt))) {
    if (taken.has(s.fen)) continue;
    const ex = ruleExercise(s, kind);
    if (!ex) continue;
    taken.add(s.fen);
    out.push(ex);
    if (out.length === n) return out;
  }
  throw new Error(`not enough ${kind} steps`);
}

/** U07: "Play <san>" from real positions, grouped by the kind of notation. */
const SAN_KIND = {
  quiet: (s) => !/[x+#=]/.test(s.san) && !isCastle(s) && !/^[NBRQK][a-h1-8][a-h][1-8]/.test(s.san),
  capture: (s) => s.san.includes('x') && !/[+#=]/.test(s.san) && !/^[NBRQK][a-h1-8]x/.test(s.san),
  check: (s) => /[+#]/.test(s.san),
  castle: isCastle,
  which: (s) => /^[NBRQ][a-h1-8]x?[a-h][1-8]/.test(s.san),
};
const EXPLAIN = (s) => {
  const p = s.piece;
  const bits = [];
  const bitsHi = [];
  if (isCastle(s)) return T(`${s.san} means castling: the king and rook move together.`, `${s.san} का मतलब कैसलिंग: राजा और हाथी साथ चलते हैं।`);
  if (p === 'p') { bits.push('A move with no capital letter is a pawn move.'); bitsHi.push('बिना बड़े अक्षर वाली चाल प्यादे की चाल है।'); }
  else { bits.push(`${s.san[0]} stands for the ${NAME[p][0]}.`); bitsHi.push(`${s.san[0]} यानी ${NAME[p][1]}।`); }
  if (s.san.includes('x')) { bits.push('The x means a capture.'); bitsHi.push('x का मतलब मारना।'); }
  if (s.san.includes('+')) { bits.push('The + means check.'); bitsHi.push('+ का मतलब शह।'); }
  if (/^[NBRQ][a-h1-8]x?[a-h][1-8]/.test(s.san)) { bits.push('The extra letter says which piece moves.'); bitsHi.push('अतिरिक्त अक्षर बताता है कि कौन-सा मोहरा चलता है।'); }
  bits.push(`The last two characters name the square, ${s.to}.`); bitsHi.push(`आख़िरी दो अक्षर खाने का नाम बताते हैं, ${s.to}।`);
  return T(bits.join(' ').slice(0, 120), bitsHi.join(' '));
};
function sanSet(r, kind, n, taken) {
  const out = [];
  for (const s of shuffle(r, STEPS.filter(SAN_KIND[kind]))) {
    if (taken.has(s.fen)) continue;
    taken.add(s.fen);
    out.push(mv(s.fen, [s.u], T(`Play ${s.san} on the board.`, `${s.san} बोर्ड पर चलें।`), T('Read the letters: piece, then the square.', 'अक्षर पढ़ें: पहले मोहरा, फिर खाना।'), EXPLAIN(s)));
    if (out.length === n) return out;
  }
  throw new Error(`not enough ${kind} notation steps`);
}
// a few classic finishes, so the lesson has real "#" and promotion moves
const FINISH = [
  ['rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'd8h4', 'Qh4#'],
  ['r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'h5f7', 'Qxf7#'],
  ['r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', 'g8f6', 'Nf6'],
  [pos('Ra1 Kg1 kg8 pf7 pg7 ph7'), 'a1a8', 'Ra8#'],
  [pos('Pe7 Kc1 ka8'), 'e7e8q', 'e8=Q'],
  [pos('Pa7 Kh1 ke6'), 'a7a8q', 'a8=Q'],
];
const finishExercise = ([fen, u, san]) => {
  const c = new Chess(fen);
  const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const s = { san: m.san, piece: m.piece, to: m.to };
  return mv(fen, [u], T(`Play ${m.san} on the board.`, `${m.san} बोर्ड पर चलें।`), T('Read the letters: piece, then the square.', 'अक्षर पढ़ें: पहले मोहरा, फिर खाना।'),
    m.san.includes('#') ? T(`${m.san}: the # means checkmate. The game ends.`, `${m.san}: # का मतलब शह और मात। खेल ख़त्म।`)
      : m.san.includes('=') ? T(`${m.san}: the = shows the pawn promotes to a queen.`, `${m.san}: = बताता है कि प्यादा रानी बनता है।`) : EXPLAIN(s));
};

// ---------------------------------------------------------------- build the lessons
const q = endgamePool('Q', 4242);
const rk = endgamePool('R', 2424);
const takeM1 = (pool, n, extra) => Array.from({ length: n }, () => mate(pool.m1.shift(), extra));
const takeM2 = (pool, n, hint) => Array.from({ length: n }, () => mate2(pool.m2.shift(), hint));

const L = [];
const add = (id, title, ex) => L.push(lessonDef(id, title, ex));
const r1 = rng(101);
const cfgs = [
  { attackers: ['n', 'b'], victims: ['p', 'n', 'b', 'r'], explain: VALUES },
  { attackers: ['r'], victims: ['p', 'n', 'b', 'r'], explain: VALUES },
  { attackers: ['q'], victims: ['p', 'n', 'b', 'r', 'q'], explain: VALUES },
  { attackers: ['n', 'b', 'r'], victims: ['p', 'n', 'b', 'r'], defend: true, explain: COUNT },
  { attackers: ['n', 'b', 'r', 'q'], victims: ['p', 'n', 'b', 'r', 'q'], defend: true, explain: COUNT },
];
const seen1 = new Set();
const titles1 = [T('Which piece is worth more?', 'कौन-सा मोहरा ज़्यादा क़ीमती है?'), T('Rook and the minor pieces', 'हाथी और छोटे मोहरे'), T('The queen is worth 9', 'रानी की क़ीमत 9 है'), T('Protected pieces', 'रक्षा वाले मोहरे'), T('Count the trade', 'सौदा गिनें')];
cfgs.forEach((cfg, i) => add(`L2-U01-0${i + 1}`, titles1[i], Array.from({ length: 8 }, () => captureChoice(r1, cfg, seen1))));

const r2 = rng(202);
const seen2 = new Set();
const titles2 = [T('Spot the free piece', 'मुफ़्त का मोहरा पहचानें'), T('Is it protected?', 'क्या उसकी रक्षा है?'), T('Is my piece in danger?', 'क्या मेरा मोहरा ख़तरे में है?'), T('Safe or hanging?', 'सुरक्षित या ख़तरे में?'), T('Hanging pieces practice', 'ख़तरे वाले मोहरों का अभ्यास')];
for (let i = 0; i < 5; i++) {
  const ex = [];
  for (let k = 0; k < 3; k++) ex.push(dangerPosition(r2));
  for (let k = 0; k < 3; k++) ex.push(safeCapturePosition(r2, { attackers: ['n', 'b', 'r', 'q'] }).ex);
  for (let k = 0; k < 2; k++) ex.push(captureChoice(r2, { attackers: ['n', 'b', 'r', 'q'], victims: ['p', 'n', 'b', 'r', 'q'], defend: true, explain: COUNT }, seen2));
  add(`L2-U02-0${i + 1}`, titles2[i], ex);
}

add('L2-U03-01', T('Mate in one', 'एक चाल में मात'), Array.from({ length: 8 }, () => mate(nextMate1().fen)));
const titles3 = [T('Mate in one: set 2', 'एक चाल में मात: सेट 2'), T('Mate in one: set 3', 'एक चाल में मात: सेट 3'), T('Mate in one: set 4', 'एक चाल में मात: सेट 4'), T('Mate in one: set 5', 'एक चाल में मात: सेट 5')];
for (let i = 0; i < 4; i++) add(`L2-U03-0${i + 2}`, titles3[i], Array.from({ length: 8 }, () => mate(nextMate1().fen)));

add('L2-U04-01', T('Queen: one move to mate', 'रानी: एक चाल में मात'), takeM1(q, 8, QEXTRA));
add('L2-U04-02', T('Queen: spot the mate', 'रानी: मात पहचानें'), takeM1(q, 8, QEXTRA));
add('L2-U04-03', T('Queen: mate in one or two', 'रानी: एक या दो चाल में मात'), [...takeM1(q, 4, QEXTRA), ...takeM2(q, 4, QHINT)]);
add('L2-U04-04', T('Queen: mate in two', 'रानी: दो चाल में मात'), takeM2(q, 8, QHINT));
add('L2-U04-05', T('Queen: more mates in two', 'रानी: दो चाल में और मात'), takeM2(q, 8, QHINT));
add('L2-U05-01', T('Rook: one move to mate', 'हाथी: एक चाल में मात'), takeM1(rk, 8, REXTRA));
add('L2-U05-02', T('Rook: spot the mate', 'हाथी: मात पहचानें'), takeM1(rk, 8, REXTRA));
add('L2-U05-03', T('Rook: mate in one or two', 'हाथी: एक या दो चाल में मात'), [...takeM1(rk, 4, REXTRA), ...takeM2(rk, 4, RHINT)]);
add('L2-U05-04', T('Rook: mate in two', 'हाथी: दो चाल में मात'), takeM2(rk, 8, RHINT));
add('L2-U05-05', T('Rook: more mates in two', 'हाथी: दो चाल में और मात'), takeM2(rk, 8, RHINT));

const r6 = rng(606);
const taken6 = new Set();
add('L2-U06-01', T('Fight for the centre', 'बीच के लिए लड़ें'), ruleSet(r6, 'centre', 8, taken6));
add('L2-U06-02', T('Develop your pieces', 'अपने मोहरे निकालें'), ruleSet(r6, 'develop', 8, taken6));
add('L2-U06-03', T('Knights and bishops out', 'घोड़े और ऊँट बाहर'), ruleSet(r6, 'develop', 8, taken6));
add('L2-U06-04', T('Castle early', 'जल्दी कैसल करें'), ruleSet(r6, 'castle', 8, taken6));
add('L2-U06-05', T('The opening rules together', 'शुरुआत के नियम साथ में'), [...ruleSet(r6, 'centre', 2, taken6), ...ruleSet(r6, 'develop', 2, taken6), ...ruleSet(r6, 'castle', 2, taken6), ...ruleSet(r6, 'again', 2, taken6)]);

const r7 = rng(707);
const taken7 = new Set();
add('L2-U07-01', T('Pawn and piece moves', 'प्यादे और मोहरे की चालें'), sanSet(r7, 'quiet', 8, taken7));
add('L2-U07-02', T('Captures with x', 'x से मारना'), sanSet(r7, 'capture', 8, taken7));
add('L2-U07-03', T('Check and checkmate', 'शह और मात'), [...sanSet(r7, 'check', 4, taken7), ...FINISH.slice(0, 4).map(finishExercise)]);
add('L2-U07-04', T('Castling and promotion', 'कैसलिंग और प्रमोशन'), [...sanSet(r7, 'castle', 6, taken7), ...FINISH.slice(4).map(finishExercise)]);
add('L2-U07-05', T('Which piece moves?', 'कौन-सा मोहरा चलता है?'), [...sanSet(r7, 'which', 5, taken7), ...sanSet(r7, 'quiet', 3, taken7)]);

export const lessons = L;
