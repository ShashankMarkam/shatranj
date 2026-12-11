// Pure lesson checks (brief section 8.4), shared by validate-lessons.mjs and the unit tests.
import { Chess } from 'chess.js';

const SQUARE = /^[a-h][1-8]$/;
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

/** Try to load a FEN. Returns a Chess instance or an error string. */
export function loadFen(fen) {
  if (typeof fen !== 'string') return 'FEN missing';
  const board = fen.split(' ')[0] ?? '';
  const whiteKings = (board.match(/K/g) ?? []).length;
  const blackKings = (board.match(/k/g) ?? []).length;
  if (whiteKings !== 1 || blackKings !== 1) return `needs exactly one king per side (found ${whiteKings} white, ${blackKings} black)`;
  try {
    return new Chess(fen);
  } catch (e) {
    return `illegal FEN (${e.message})`;
  }
}

export function toUci(m) {
  return m.from + m.to + (m.promotion ?? '');
}

/** Play one UCI move; returns the chess.js move or null if illegal. */
export function playUci(chess, uci) {
  if (!UCI.test(uci)) return null;
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

function sameSet(a, b) {
  const sa = new Set(a);
  const sb = new Set(b);
  return sa.size === sb.size && [...sa].every((x) => sb.has(x));
}

/**
 * @param lesson parsed lesson JSON
 * @param ctx { fileId, findUnit(unitId), hasKey(key) }
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function checkLesson(lesson, ctx) {
  const errors = [];
  const warnings = [];
  const err = (msg) => errors.push(`${ctx.fileId}: ${msg}`);

  // 1. shape
  if (lesson.id !== ctx.fileId) err(`id "${lesson.id}" does not match file name`);
  for (const field of ['level', 'unitId', 'order', 'titleKey', 'exercises']) {
    if (lesson[field] === undefined) err(`missing field "${field}"`);
  }
  if (!Array.isArray(lesson.exercises)) return { errors, warnings };

  // 2. unit
  const unit = ctx.findUnit(lesson.unitId);
  if (!unit) err(`unitId "${lesson.unitId}" is not in levels.ts`);
  else {
    if (!unit.lessonIds.includes(lesson.id)) err(`lesson id is not listed in unit ${unit.id}`);
    if (unit.level !== lesson.level) err(`level ${lesson.level} does not match unit level ${unit.level}`);
  }

  const keys = [lesson.titleKey];
  const ids = new Set();
  for (const ex of lesson.exercises) {
    const where = `exercise ${ex.id ?? '?'}`;
    const exErr = (msg) => err(`${where}: ${msg}`);
    if (!ex.id) exErr('missing id');
    else if (ids.has(ex.id)) exErr('duplicate id');
    ids.add(ex.id);
    for (const field of ['type', 'fen', 'promptKey', 'explainKey']) {
      if (ex[field] === undefined) exErr(`missing field "${field}"`);
    }
    keys.push(ex.promptKey, ex.explainKey);
    if (ex.hintKey) keys.push(ex.hintKey);

    // 3. FEN
    const chess = loadFen(ex.fen);
    if (typeof chess === 'string') {
      exErr(chess);
      continue;
    }
    const legal = chess.moves({ verbose: true });
    if (legal.length === 0) exErr('the player has no legal moves in this position');

    switch (ex.type) {
      case 'tapSquare': {
        if (!['legalMoves', 'custom'].includes(ex.kind)) exErr(`unknown kind "${ex.kind}"`);
        if (!Array.isArray(ex.targets) || ex.targets.length === 0) {
          exErr('targets must be a non-empty list');
          break;
        }
        for (const sq of ex.targets) if (!SQUARE.test(sq)) exErr(`bad square "${sq}"`);
        if (ex.kind === 'legalMoves') {
          // 4. targets = legal destinations of fromSquare
          if (!SQUARE.test(ex.fromSquare ?? '')) {
            exErr('fromSquare is required for kind legalMoves');
            break;
          }
          const piece = chess.get(ex.fromSquare);
          if (!piece || piece.color !== chess.turn()) exErr(`no piece of the side to move on ${ex.fromSquare}`);
          const dests = chess.moves({ square: ex.fromSquare, verbose: true }).map((m) => m.to);
          if (!sameSet(dests, ex.targets)) {
            exErr(`targets [${[...ex.targets].sort()}] != legal moves of ${ex.fromSquare} [${[...new Set(dests)].sort()}]`);
          }
        }
        break;
      }
      case 'makeMove': {
        // 5.
        if (!['specific', 'mateInOne', 'capture'].includes(ex.goal)) exErr(`unknown goal "${ex.goal}"`);
        if (!Array.isArray(ex.correct) || ex.correct.length === 0) {
          exErr('correct must be a non-empty list');
          break;
        }
        for (const uci of ex.correct) {
          const c = new Chess(ex.fen);
          const move = playUci(c, uci);
          if (!move) {
            exErr(`correct move ${uci} is illegal`);
            continue;
          }
          if (ex.goal === 'mateInOne' && !c.isCheckmate()) exErr(`${uci} is not checkmate`);
          if (ex.goal === 'capture' && !move.captured) exErr(`${uci} is not a capture`);
        }
        if (ex.goal === 'mateInOne') {
          const mates = legal
            .filter((m) => {
              const c = new Chess(ex.fen);
              c.move(m);
              return c.isCheckmate();
            })
            .map(toUci);
          const missing = mates.filter((m) => !ex.correct.includes(m));
          if (missing.length) exErr(`mateInOne list is missing mating moves: ${missing.join(', ')}`);
        }
        break;
      }
      case 'puzzle': {
        // 6.
        if (!Array.isArray(ex.line) || ex.line.length === 0) {
          exErr('line must be a non-empty list');
          break;
        }
        if (ex.line.length % 2 === 0) exErr('line must have odd length (end on the player\'s move)');
        const c = new Chess(ex.fen);
        let ok = true;
        for (const [i, uci] of ex.line.entries()) {
          if (!playUci(c, uci)) {
            exErr(`line move ${i + 1} (${uci}) is illegal`);
            ok = false;
            break;
          }
        }
        if (ok && ex.acceptAltMates && !c.isCheckmate()) exErr('acceptAltMates is set but the line does not end in checkmate');
        break;
      }
      case 'whichIsBetter': {
        // 7.
        if (!Array.isArray(ex.options) || ex.options.length !== 2) {
          exErr('needs exactly 2 options');
          break;
        }
        if (ex.correctIndex !== 0 && ex.correctIndex !== 1) exErr('correctIndex must be 0 or 1');
        if (ex.options[0].move === ex.options[1].move) exErr('the two options are the same move');
        for (const opt of ex.options) {
          if (!playUci(new Chess(ex.fen), opt.move)) exErr(`option ${opt.move} is illegal`);
          keys.push(opt.reasonKey);
        }
        break;
      }
      default:
        exErr(`unknown exercise type "${ex.type}"`);
    }
  }

  // 8. keys
  for (const k of keys) if (k && !ctx.hasKey(k)) err(`i18n key missing in en.json or hi.json: ${k}`);

  if (lesson.exercises.length < 8) warnings.push(`${ctx.fileId}: only ${lesson.exercises.length} exercises (a finished lesson has 8–12)`);
  return { errors, warnings };
}
