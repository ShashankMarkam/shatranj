// Level 3, units U01 to U07: the tactics lessons are built from the Lichess puzzle data in public/puzzles/.
// Puzzles are picked easiest first (lowest rating, short solutions), never reused, and every line is checked by the validator.
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { lessonDef } from '../content-dsl.mjs';

const THEMES = {
  fork: {
    prompt: ['Find the best move. Look for a fork.', 'सबसे अच्छी चाल ढूँढें। फ़ोर्क देखें।'],
    hint: ['One piece can attack two targets at once.', 'एक मोहरा एक साथ दो निशानों पर हमला कर सकता है।'],
    why: ['One move attacks two pieces. Only one can be saved.', 'एक चाल दो मोहरों पर हमला करती है। सिर्फ़ एक बचेगा।'],
  },
  pin: {
    prompt: ['Find the best move. Look for a pin.', 'सबसे अच्छी चाल ढूँढें। पिन देखें।'],
    hint: ['A piece that cannot move without losing more is pinned.', 'जो मोहरा चले तो और बड़ा नुक़सान हो, वह पिन हुआ है।'],
    why: ['The pinned piece cannot move without losing more.', 'पिन किया मोहरा चले तो और बड़ा नुक़सान होता है।'],
  },
  skewer: {
    prompt: ['Find the best move. Look for a skewer.', 'सबसे अच्छी चाल ढूँढें। स्क्युअर देखें।'],
    hint: ['Attack the big piece so the piece behind it is exposed.', 'बड़े मोहरे पर हमला करें ताकि उसके पीछे वाला खुल जाए।'],
    why: ['The big piece must move, and the one behind it falls.', 'बड़े मोहरे को हटना पड़ता है और पीछे वाला गिर जाता है।'],
  },
  discoveredAttack: {
    prompt: ['Find the best move. Uncover an attack.', 'सबसे अच्छी चाल ढूँढें। खुला हमला देखें।'],
    hint: ['Moving one piece can open a line for another.', 'एक मोहरा हटने से दूसरे के लिए रेखा खुल सकती है।'],
    why: ['Moving one piece uncovers an attack from another.', 'एक मोहरा हटने से दूसरे का हमला खुल जाता है।'],
  },
  doubleCheck: {
    prompt: ['Find the best move. Look for a double check.', 'सबसे अच्छी चाल ढूँढें। दोहरी शह देखें।'],
    hint: ['Two pieces give check at the same moment.', 'दो मोहरे एक ही समय पर शह देते हैं।'],
    why: ['Two checks at once: the king has to move.', 'एक साथ दो शह: राजा को हटना ही होगा।'],
  },
  mateIn2: {
    prompt: ['Find the best move. Mate comes in two.', 'सबसे अच्छी चाल ढूँढें। दो चाल में मात है।'],
    hint: ['Look at checks and forcing moves first.', 'पहले शह और ज़ोर डालने वाली चालें देखें।'],
    why: ['Forcing moves lead to checkmate.', 'ज़ोर डालने वाली चालें मात तक ले जाती हैं।'],
  },
  mateIn1: {
    prompt: ['Find the checkmate.', 'शह और मात ढूँढें।'],
    hint: ['Check every check. One of them is mate.', 'हर शह देखें। उनमें से एक मात है।'],
    why: ['A checkmate ends the game on the spot.', 'शह और मात खेल को वहीं ख़त्म कर देती है।'],
  },
  hangingPiece: {
    prompt: ['Find the best move. Take what is free.', 'सबसे अच्छी चाल ढूँढें। मुफ़्त वाला मोहरा लें।'],
    hint: ['Which piece has no protector?', 'किस मोहरे की कोई रक्षा नहीं कर रहा?'],
    why: ['A piece with no protector can be taken for free.', 'जिस मोहरे की रक्षा नहीं, वह मुफ़्त में लिया जा सकता है।'],
  },
  capturingDefender: {
    prompt: ['Find the best move. Remove the defender.', 'सबसे अच्छी चाल ढूँढें। रक्षक को हटाएँ।'],
    hint: ['Take the piece that guards the target.', 'जो मोहरा निशाने की रक्षा करता है, उसे लें।'],
    why: ['Remove the defender and the piece it guarded falls.', 'रक्षक को हटाएँ तो उसका बचाया मोहरा गिर जाता है।'],
  },
  advantage: {
    prompt: ['Find the best move.', 'सबसे अच्छी चाल ढूँढें।'],
    hint: ['Look for checks, captures and threats.', 'शह, मारना और धमकियाँ देखें।'],
    why: ['The best move wins material or a lasting edge.', 'सबसे अच्छी चाल मोहरा या टिकाऊ बढ़त जीतती है।'],
  },
  crushing: {
    prompt: ['Find the best move. Win big.', 'सबसे अच्छी चाल ढूँढें। बड़ी जीत लें।'],
    hint: ['Look for the move that wins the most.', 'ऐसी चाल ढूँढें जो सबसे ज़्यादा जीते।'],
    why: ['The best move wins a lot of material.', 'सबसे अच्छी चाल बहुत सारा सामान जीतती है।'],
  },
};

const UNITS = {
  'L3-U01': { en: 'Forks', hi: 'फ़ोर्क', themes: ['fork', 'fork', 'fork', 'fork', 'fork'] },
  'L3-U02': { en: 'Pins', hi: 'पिन', themes: ['pin', 'pin', 'pin', 'pin', 'pin'] },
  'L3-U03': { en: 'Skewers', hi: 'स्क्युअर', themes: ['skewer', 'skewer', 'skewer', 'skewer', 'skewer'] },
  'L3-U04': { en: 'Discovered attacks', hi: 'खुले हमले', themes: ['discoveredAttack', 'discoveredAttack', 'discoveredAttack', 'discoveredAttack', 'discoveredAttack'] },
  'L3-U05': { en: 'Double check', hi: 'दोहरी शह', themes: ['doubleCheck', 'doubleCheck', 'doubleCheck', 'doubleCheck', 'doubleCheck'] },
  'L3-U06': { en: 'Mate in 2', hi: '2 चाल में मात', themes: ['mateIn2', 'mateIn2', 'mateIn2', 'mateIn2', 'mateIn2'] },
  'L3-U07': { en: 'Checks, captures, threats', hi: 'शह, मारना, धमकियाँ', themes: ['mateIn1', 'hangingPiece', 'capturingDefender', 'advantage', 'crushing'] },
};
const PER_LESSON = 8;

const pool = new Map();
const used = new Set();
const next = (theme) => {
  if (!pool.has(theme)) {
    const all = JSON.parse(readFileSync(new URL(`../../public/puzzles/theme-${theme}.json`, import.meta.url), 'utf8'));
    pool.set(theme, all.filter((p) => p.solution.length <= 5).sort((a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1)));
  }
  const p = pool.get(theme).find((x) => !used.has(x.id));
  used.add(p.id);
  return p;
};

const exercise = (theme, p) => {
  const t = THEMES[theme];
  const san = new Chess(p.fen).move({ from: p.solution[0].slice(0, 2), to: p.solution[0].slice(2, 4), promotion: p.solution[0][4] }).san;
  return {
    json: { type: 'puzzle', fen: p.fen, line: p.solution },
    text: { prompt: t.prompt, hint: t.hint, explain: [`${san}: ${t.why[0]}`, `${san}: ${t.why[1]}`] },
  };
};

export const lessons = [];
for (const [unit, u] of Object.entries(UNITS)) {
  for (let n = 1; n <= 5; n++) {
    const theme = u.themes[n - 1];
    const ex = Array.from({ length: PER_LESSON }, () => exercise(theme, next(theme)));
    const title = unit === 'L3-U01' && n === 1 ? ['Your first fork', 'आपका पहला फ़ोर्क'] : [`${u.en}: set ${n}`, `${u.hi}: सेट ${n}`];
    lessons.push(lessonDef(`${unit}-0${n}`, title, ex));
  }
}
