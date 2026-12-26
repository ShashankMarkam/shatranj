// Lesson authoring helpers. A lesson is written as a list of small exercise descriptions; every answer
// (targets, correct moves, mating moves) is COMPUTED with chess.js, so a hand-written move can never be wrong.
// Text is [english, hindi]. The Hindi is machine-drafted and goes into hi.json's "_review" list.
import { Chess } from 'chess.js';

export const PIECE = {
  k: { en: 'king', hi: 'राजा', g: 'm' },
  q: { en: 'queen', hi: 'रानी', g: 'f' },
  r: { en: 'rook', hi: 'हाथी', g: 'm' },
  b: { en: 'bishop', hi: 'ऊँट', g: 'm' },
  n: { en: 'knight', hi: 'घोड़ा', g: 'm' },
  p: { en: 'pawn', hi: 'प्यादा', g: 'm' },
};
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const COLOR_EN = { w: 'white', b: 'black' };
const hiColor = (color, g) => (color === 'w' ? 'सफ़ेद' : g === 'f' ? 'काली' : 'काले');
const hiCan = (g) => (g === 'f' ? 'सकती' : 'सकता');
const hiPassive = (g) => (g === 'f' ? 'मारी जाती है' : 'मारा जाता है');

const HINT = {
  r: ['A rook moves in straight lines: up, down, left or right, as far as it likes.', 'हाथी सीधी रेखा में चलता है: ऊपर, नीचे, बाएँ या दाएँ, जितने खाने चाहे।'],
  b: ['A bishop moves on diagonals, as far as it likes.', 'ऊँट तिरछा चलता है, जितने खाने चाहे।'],
  q: ['The queen moves like a rook and a bishop together.', 'रानी हाथी और ऊँट की तरह एक साथ चलती है।'],
  n: ['The knight jumps in an L: two squares one way, then one to the side.', 'घोड़ा L की तरह कूदता है: एक तरफ़ दो खाने, फिर बगल में एक खाना।'],
  k: ['The king moves one square in any direction.', 'राजा किसी भी दिशा में एक खाना चलता है।'],
  p: [
    'A pawn moves forward. From its starting square it may go one or two squares. It captures one square diagonally forward.',
    'प्यादा आगे चलता है। अपनी शुरुआती जगह से वह एक या दो खाने जा सकता है। वह तिरछा आगे एक खाना मारता है।',
  ],
};

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

/** Build a FEN from "Ke1 ke8 Nd4" (capital = White, small = Black). */
export function pos(spec, { turn = 'w', castle = '-', ep = '-' } = {}) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (const tok of spec.trim().split(/\s+/)) {
    const m = /^([KQRBNPkqrbnp])([a-h])([1-8])$/.exec(tok);
    assert(m, `bad piece token "${tok}"`);
    const file = m[2].charCodeAt(0) - 97;
    const row = 8 - Number(m[3]);
    assert(!board[row][file], `square used twice: ${tok} in "${spec}"`);
    board[row][file] = m[1];
  }
  const rows = board.map((r) => {
    let s = '';
    let e = 0;
    for (const c of r) {
      if (c) {
        if (e) s += e;
        e = 0;
        s += c;
      } else e++;
    }
    return e ? s + e : s;
  });
  const fen = `${rows.join('/')} ${turn} ${castle} ${ep} 0 1`;
  load(fen, spec);
  return fen;
}

function load(fen, label = fen) {
  let c;
  try {
    c = new Chess(fen);
  } catch (e) {
    throw new Error(`illegal position "${label}": ${e.message}`, { cause: e });
  }
  // the side NOT to move must not be in check
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  try {
    assert(!new Chess(parts.join(' ')).inCheck(), `the side not to move is in check in "${label}"`);
  } catch (e) {
    if (String(e.message).includes('not to move')) throw e;
  }
  return c;
}

const uci = (m) => m.from + m.to + (m.promotion ?? '');

// --- exercise builders. Each returns { json, text } where text is { prompt, hint, explain, r0, r1 } of [en, hi]. ---

/** Tap every square the piece on `from` can move to. */
export function legal(fen, from, extra) {
  const c = load(fen);
  const piece = c.get(from);
  assert(piece && piece.color === c.turn(), `no piece of the side to move on ${from}`);
  const mvs = c.moves({ square: from, verbose: true });
  const targets = [...new Set(mvs.map((m) => m.to))].sort();
  assert(targets.length >= 1, `piece on ${from} has no moves`);
  const caps = new Set(mvs.filter((m) => m.captured).map((m) => m.to)).size;
  const p = PIECE[piece.type];
  const n = targets.length;
  const en =
    `This ${p.en} has ${n} legal ${n === 1 ? 'move' : 'moves'}.` +
    (caps ? ` ${caps} of them ${caps === 1 ? 'is a capture' : 'are captures'}.` : '') +
    (extra ? ` ${extra[0]}` : '');
  const hi =
    `इस ${p.hi} के पास ${n} ${n === 1 ? 'चाल है' : 'चालें हैं'}।` +
    (caps ? ` इनमें से ${caps} ${caps === 1 ? 'चाल मारने वाली है' : 'चालें मारने वाली हैं'}।` : '') +
    (extra ? ` ${extra[1]}` : '');
  return {
    json: { type: 'tapSquare', kind: 'legalMoves', fen, fromSquare: from, targets },
    text: {
      prompt: [`Tap every square this ${p.en} can move to.`, `हर उस खाने पर टैप करें जहाँ यह ${p.hi} जा ${hiCan(p.g)} है।`],
      hint: HINT[piece.type],
      explain: [en, hi],
    },
  };
}

/** Tap a named square. */
export function tapSq(fen, square, extra) {
  load(fen);
  const f = square[0];
  const r = square[1];
  return {
    json: { type: 'tapSquare', kind: 'custom', fen, targets: [square] },
    text: {
      prompt: [`Tap the square ${square}.`, `खाना ${square} पर टैप करें।`],
      hint: ['The letter is the file (the column) and the number is the rank (the row).', 'अक्षर फ़ाइल (खड़ी पंक्ति) बताता है और अंक रैंक (आड़ी पंक्ति) बताता है।'],
      explain: [
        `${square} is on file ${f}, rank ${r}.${extra ? ` ${extra[0]}` : ''}`,
        `${square} फ़ाइल ${f} और रैंक ${r} पर है।${extra ? ` ${extra[1]}` : ''}`,
      ],
    },
  };
}

/** Tap a set of squares: you write the texts. */
export function tapC(fen, targets, prompt, hint, explain) {
  load(fen);
  assert(targets.length >= 1, 'tapC needs targets');
  return { json: { type: 'tapSquare', kind: 'custom', fen, targets: [...targets].sort() }, text: { prompt, hint, explain } };
}

/** Tap every black piece White can take without being taken back (computed). texts: [prompt, hint, explain]. */
export function tapSafe(fen, texts) {
  const c = load(fen);
  const caps = c.moves({ verbose: true }).filter((m) => m.captured);
  const all = new Set(caps.map((m) => m.to));
  const safe = new Set();
  for (const m of caps) {
    const d = new Chess(fen);
    d.move(m);
    const recapture = d.moves({ verbose: true }).some((o) => o.to === m.to && o.captured);
    if (!recapture) safe.add(m.to);
  }
  assert(safe.size >= 1 && safe.size < all.size, `tapSafe needs both safe and protected pieces in "${fen}"`);
  return tapC(fen, [...safe], ...texts);
}

/** Tap every white pawn that can move / capture / jump two squares (computed). */
export function tapPawns(fen, kind, texts) {
  const c = load(fen);
  const all = c.moves({ verbose: true }).filter((m) => m.piece === 'p');
  const pick = {
    move: () => true,
    capture: (m) => Boolean(m.captured),
    double: (m) => m.flags.includes('b'),
  }[kind];
  const targets = [...new Set(all.filter(pick).map((m) => m.from))];
  const pawns = [...new Set(all.map((m) => m.from))];
  assert(targets.length >= 1 && targets.length < 8, `no targets for ${kind} in "${fen}"`);
  assert(kind === 'move' ? true : targets.length < pawns.length, `every pawn qualifies for ${kind} in "${fen}"`);
  return tapC(fen, targets, ...texts);
}

/** Capture the piece on `to` (every legal capture that lands there is accepted). */
export function cap(fen, to, opts = {}) {
  const c = load(fen);
  const victim = c.get(to);
  const mvs = c.moves({ verbose: true }).filter((m) => m.to === to && m.captured);
  assert(mvs.length >= 1, `nothing can capture on ${to}`);
  const correct = mvs.map(uci);
  const vp = victim ? PIECE[victim.type] : PIECE.p;
  const color = victim ? victim.color : c.turn() === 'w' ? 'b' : 'w';
  const san = mvs[0].san;
  const many = mvs.length > 1;
  return {
    json: { type: 'makeMove', goal: 'capture', fen, correct },
    text: {
      prompt: opts.prompt ?? [`Capture the ${COLOR_EN[color]} ${vp.en}.`, `${hiColor(color, vp.g)} ${vp.hi} को मारें।`],
      hint: opts.hint ?? ['Find the piece of yours that can reach it.', 'देखें आपका कौन-सा मोहरा वहाँ पहुँच सकता है।'],
      explain: opts.explain ?? [
        `${san} takes the ${COLOR_EN[color]} ${vp.en}.${many ? ' Several pieces can take it; any of them is fine.' : ''}${opts.extra ? ` ${opts.extra[0]}` : ''}`,
        `चाल ${san} से ${COLOR_EN[color] === 'white' ? 'सफ़ेद' : vp.g === 'f' ? 'काली' : 'काला'} ${vp.hi} ${hiPassive(vp.g)}।${many ? ' कई मोहरे इसे मार सकते हैं; कोई भी चलेगा।' : ''}${opts.extra ? ` ${opts.extra[1]}` : ''}`,
      ],
    },
  };
}

/** Checkmate in one: every mating move is accepted. */
export function mate(fen, extra, hint) {
  const c = load(fen);
  const mvs = c.moves({ verbose: true }).filter((m) => m.san.includes('#'));
  assert(mvs.length >= 1, `no mate in one in "${fen}"`);
  const n = mvs.length;
  const san = mvs[0].san;
  return {
    json: { type: 'makeMove', goal: 'mateInOne', fen, correct: mvs.map(uci) },
    text: {
      prompt: [
        n === 1 ? 'Checkmate in one move.' : `Checkmate in one move. There are ${n} ways; find any one.`,
        n === 1 ? 'एक चाल में शह और मात दें।' : `एक चाल में शह और मात दें। इसके ${n} तरीके हैं; कोई एक ढूँढें।`,
      ],
      hint: hint ?? ['Look for a check where the king has no escape.', 'ऐसी शह ढूँढें जिसमें राजा के पास भागने की कोई जगह न हो।'],
      explain: [`${san} is checkmate.${extra ? ` ${extra[0]}` : ''}`, `${san} शह और मात है।${extra ? ` ${extra[1]}` : ''}`],
    },
  };
}

/** Give check: every checking move is accepted. */
export function chk(fen, extra) {
  const c = load(fen);
  const mvs = c.moves({ verbose: true }).filter((m) => m.san.includes('+') || m.san.includes('#'));
  assert(mvs.length >= 1 && mvs.length <= 8, `checking moves: ${mvs.length} in "${fen}"`);
  const san = mvs[0].san;
  return {
    json: { type: 'makeMove', goal: 'specific', fen, correct: mvs.map(uci) },
    text: {
      prompt: ['Give check to the black king.', 'काले राजा को शह दें।'],
      hint: ['A check attacks the king. Look along the lines from your pieces to the king.', 'शह में राजा पर हमला होता है। अपने मोहरों से राजा तक की रेखाएँ देखें।'],
      explain: [
        `${san} attacks the king, so Black has to answer the check.${extra ? ` ${extra[0]}` : ''}`,
        `${san} राजा पर हमला करता है, इसलिए काले को शह का जवाब देना पड़ेगा।${extra ? ` ${extra[1]}` : ''}`,
      ],
    },
  };
}

/** You are in check: any legal move (they all get out of check) is accepted. */
export function esc(fen, extra) {
  const c = load(fen);
  assert(c.inCheck(), `side to move is not in check in "${fen}"`);
  const mvs = c.moves({ verbose: true });
  assert(mvs.length >= 1 && mvs.length <= 5, `escape moves: ${mvs.length} in "${fen}"`);
  const n = mvs.length;
  return {
    json: { type: 'makeMove', goal: 'specific', fen, correct: mvs.map(uci) },
    text: {
      prompt: ['Your king is in check! Make a move that gets out of check.', 'आपका राजा शह में है! ऐसी चाल चलें जिससे शह हट जाए।'],
      hint: [
        'You can move the king, block the check, or capture the piece giving check.',
        'आप राजा हटा सकते हैं, बीच में कोई मोहरा ला सकते हैं, या शह देने वाले मोहरे को मार सकते हैं।',
      ],
      explain: [
        `${n === 1 ? 'Only one move gets' : `Only ${n} moves get`} out of check here.${extra ? ` ${extra[0]}` : ''}`,
        `यहाँ शह से बचने की ${n === 1 ? 'सिर्फ़ एक चाल है' : `सिर्फ़ ${n} चालें हैं`}।${extra ? ` ${extra[1]}` : ''}`,
      ],
    },
  };
}

/** A move you choose, with your own texts. goal: specific | capture. */
export function mv(fen, correct, prompt, hint, explain, goal = 'specific') {
  const c = load(fen);
  const legalSet = new Set(c.moves({ verbose: true }).map(uci));
  for (const u of correct) assert(legalSet.has(u), `illegal move ${u} in "${fen}"`);
  if (goal === 'capture') {
    for (const u of correct) assert(c.moves({ verbose: true }).find((m) => uci(m) === u).captured, `${u} is not a capture`);
  }
  return { json: { type: 'makeMove', goal, fen, correct }, text: { prompt, hint, explain } };
}

function net(fen, u) {
  const d = new Chess(fen);
  const m = d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const gain = m.captured ? VALUE[m.captured] : 0;
  let opp = 0;
  for (const o of d.moves({ verbose: true })) if (o.captured) opp = Math.max(opp, VALUE[o.captured]);
  return { gain, opp, net: gain - opp, mate: d.isCheckmate(), stalemate: d.isStalemate() };
}

/**
 * Which move is better? opts.claims = ['mate'|'stalemate'|…, …] is verified; without claims the correct option
 * must win more material over two plies (gain minus the opponent's best recapture).
 */
export function better(fen, [a, b], correctIndex, reasonA, reasonB, explain, opts = {}) {
  const c = load(fen);
  const legalSet = new Set(c.moves({ verbose: true }).map(uci));
  assert(legalSet.has(a) && legalSet.has(b), `illegal option in "${fen}"`);
  const [na, nb] = [net(fen, a), net(fen, b)];
  if (opts.claims) {
    [na, nb].forEach((x, i) => {
      const want = opts.claims[i];
      if (want === 'mate') assert(x.mate, `option ${i} should be mate in "${fen}"`);
      if (want === 'stalemate') assert(x.stalemate, `option ${i} should be stalemate in "${fen}"`);
    });
  } else if (!opts.noCheck) {
    const good = correctIndex === 0 ? na : nb;
    const bad = correctIndex === 0 ? nb : na;
    assert(good.net > bad.net, `option ${correctIndex} is not clearly better in "${fen}" (${na.net} vs ${nb.net})`);
  }
  return {
    json: { type: 'whichIsBetter', fen, options: [{ move: a }, { move: b }], correctIndex },
    text: {
      prompt: opts.prompt ?? ['Which move is better?', 'कौन-सी चाल बेहतर है?'],
      hint: opts.hint ?? null,
      explain,
      r0: reasonA,
      r1: reasonB,
    },
  };
}

/** Turn a lesson description into the lesson JSON plus its text keys. */
export function buildLesson(def) {
  const { id, unit, level, order, title, exercises } = def;
  const text = { [`lesson.${id}.title`]: title };
  const outEx = exercises.map((ex, i) => {
    const eid = `e${i + 1}`;
    const base = `lesson.${id}.${eid}`;
    const j = { id: eid, ...ex.json };
    j.promptKey = `${base}.prompt`;
    text[j.promptKey] = ex.text.prompt;
    if (ex.text.hint) {
      j.hintKey = `${base}.hint`;
      text[j.hintKey] = ex.text.hint;
    }
    j.explainKey = `${base}.explain`;
    text[j.explainKey] = ex.text.explain;
    if (j.type === 'whichIsBetter') {
      j.options[0].reasonKey = `${base}.r0`;
      j.options[1].reasonKey = `${base}.r1`;
      text[`${base}.r0`] = ex.text.r0;
      text[`${base}.r1`] = ex.text.r1;
    }
    // key order like the samples: id, type, kind/goal, fen, …, keys
    const { type, kind, goal, fen, ...rest } = j;
    return { id: eid, type, ...(kind ? { kind } : {}), ...(goal ? { goal } : {}), fen, ...rest };
  });
  for (const [k, v] of Object.entries(text)) {
    assert(Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string' && v[0] && v[1], `text for ${k} must be [english, hindi]`);
  }
  return {
    lesson: { id, level, unitId: unit, order, titleKey: `lesson.${id}.title`, exercises: outEx },
    text,
  };
}

export const lessonDef = (id, title, exercises) => {
  const m = /^L(\d+)-(U\d+)-(\d+)$/.exec(id);
  assert(m, `bad lesson id ${id}`);
  return { id, unit: `L${m[1]}-${m[2]}`, level: Number(m[1]), order: Number(m[3]), title, exercises };
};
