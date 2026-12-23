// Lists every English line Sheru says and which recordings are missing.
//   node scripts/voice-lines.mjs           writes the lines still to record to D:/shatranj-shala-data/voice/todo.json
//   node scripts/voice-lines.mjs --index   lists the finished recordings in public/voice/index.json and removes unused ones
// The recording itself is made by scripts/voice-record.py (the voice model is not in the repo).
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { sentences, voiceKey } from '../src/voice/lines.ts';

const en = JSON.parse(readFileSync('src/i18n/en.json', 'utf8'));
const OUT = 'public/voice/'; // run from the project folder, like every npm script
const PIECES = { n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

/** Texts Sheru says, by key. A sentence with a {{blank}} is skipped unless it is filled in below. */
const SAYS = [
  /^lesson\..+\.(prompt|hint|explain|r\d+)$/, /^intro\..+\.\d+$/, /^what\.\d+\.(title|\d+)$/, /^recap\.L/, /^endgame\..+\.idea$/, /^drill\.close\./, /^modes\.rules\./,
  /^vision\.\w+\.rule$/, /^qm\.long$/, /^pf\.how$/, /^go\.sheru/, /^puzzle\.(one|set)\./, /^puzzle\.(tryAgain|right|shown|illegal|look|whiteToMove|blackToMove)$/, /^idea\./, /^why\./, /^habit\./,
  /^coach\.(top|good|inaccuracy|mistake|blunder)$/, /^cm\./, /^rv\.(clean|begin|big|tryAlso|drillAll|stopped|like|say\.|them\.)/, /^review\.(fail|say|why|theme)/, /^mini\.(rook|bishop|knight|queen|king|goal)$/,
  /^cl\.(look|find)$/, /^calc\.(right|wrong)$/, /^screen\.lesson\.(right|tryAgain|answerShown|answerShownAgain|illegal)$/, /^look\.intro$/, /^lp\.intro$/, /^nudge\./,
];

export function lines() {
  const all = new Set();
  const add = (text) => { for (const s of sentences(text)) if (!s.includes('{{')) all.add(s); };
  const fill = (key, params) => add(en[key].replace(/\{\{(\w+)\}\}/g, (_, p) => params[p]));
  for (const [key, text] of Object.entries(en)) if (SAYS.some((re) => re.test(key))) add(text);
  for (const key in en) if (/^intro\..+\.1$/.test(key)) add(en[`unit.${key.split('.')[1]}.title`]);
  for (const key in en) if (/^endgame\..+\.idea$/.test(key)) add(`${en['endgame.ideaLabel']} ${en[key]}`);
  for (let n = 0; n <= 5; n++) fill('mini.goal', { n });
  fill('lp.intro', { max: 3 }); // MAX_GUIDED_LEVEL
  for (const mode of ['storm', 'rush', 'survival', 'streak']) fill(`modes.rules.${mode}`, { penalty: 10 }); // STORM_PENALTY
  // hints, and what is worth hearing during a game: a warning and every capture. Plain moves stay silent.
  for (const p of 'kqrbnp') for (const f of 'abcdefgh') for (let r = p === 'p' ? 2 : 1; r <= (p === 'p' ? 7 : 8); r++) {
    const [name, square] = [en[`piece.${p}`], f + r];
    fill('hint.piece', { piece: name, from: square });
    if (p === 'k') continue;
    fill('cm.threat', { target: name, square });
    fill('cm.you.capture', { taken: name, square });
    fill('cm.them.capture', { taken: name, square });
  }
  for (const f of 'abcdefgh') for (let r = 1; r <= 8; r++) fill('hint.square', { to: f + r });
  for (const p of 'kqrbn') fill('cm.you.develop', { piece: en[`piece.${p}`] });
  for (const p of 'qrbn') fill('cm.you.promote', { piece: en[`piece.${p}`] });
  return [...all].filter((s) => /[a-z]{2}/i.test(s));
}

const sq = (s) => `${s[0] === 'a' ? '‹A›' : s[0].toUpperCase()} ${s[1]}`;
/** Chess notation as a person says it. ‹word› marks a word the recorder has its own pronunciation for. */
export function spoken(line) {
  const named = /\b(check|checks|mate|checkmate)\b/i.test(line);
  const mark = (m) => (m === '+' ? (named ? '' : ', check,') : m === '#' ? (named ? '' : ', checkmate,') : '');
  return line
    .replace(/(^|\s)\+(?=\s|$|[.,])/g, '$1plus').replace(/(^|\s)#(?=\s|$|[.,])/g, '$1hash').replace(/(^|\s)=(?=\s|$|[.,])/g, '$1equals')
    .replace(/\b(the|an?|your|his|open|closed|on|each) a-?(?=(file|pawn)\b)/gi, '$1 ‹A› ').replace(/\b([b-h])-(?=(file|pawn)\b)/g, (_, f) => `${f.toUpperCase()} `)
    .replace(/([KQRBN][a-h1-8]?)x(?=[a-h][1-8][+#]? takes\b)/g, '$1').replace(/\b([a-h])x([a-h][1-8])(?= takes\b)/g, (_, f, to) => `${f === 'a' ? '‹A›' : f.toUpperCase()} pawn to ${sq(to)}`)
    .replace(/letters a to h/g, 'letters ‹A› to H')
    .replace(/\b(\d+)\.\.\.\s*/g, 'move $1, ').replace(/(?<!rank )\b(\d+)\. ?(?=[KQRBNO]?[a-hx-]?[a-h]?[1-8]?[a-hO-])/g, 'move $1, ')
    .replace(/\bO-O-O([+#])?/g, (_, m) => `castles long${mark(m)}`).replace(/\bO-O([+#])?/g, (_, m) => `castles short${mark(m)}`)
    .replace(/\b([KQRBN])([a-h])?([1-8])?(x)?([a-h][1-8])([+#])?/g, (_, p, f, r, x, to, m) => `${PIECES[p.toLowerCase()]}${f ? ` on the ${f === 'a' ? '‹A›' : f.toUpperCase()} file` : r ? ` on rank ${r}` : ''} ${x ? 'takes' : 'to'} ${sq(to)}${mark(m)}`)
    .replace(/\b([a-h])x([a-h][1-8])(?:=([QRBN]))?([+#])?/g, (_, f, to, q, m) => `${f === 'a' ? '‹A›' : f.toUpperCase()} pawn takes ${sq(to)}${q ? ` and becomes a ${PIECES[q.toLowerCase()]}` : ''}${mark(m)}`)
    .replace(/\b([a-h][1-8])=([QRBN])([+#])?/g, (_, to, q, m) => `${sq(to)}, making a ${PIECES[q.toLowerCase()]}${mark(m)}`)
    .replace(/\b([a-h][1-8])([+#])?(?![a-z0-9])/g, (_, s, m) => sq(s) + mark(m))
    .replace(/\ben passant\b/gi, '‹en passant›').replace(/\b(Shatranj|Sheru)\b/g, '‹$1›')
    .replace(/,+\s*([.,:;!?])/g, '$1').replace(/^[a-z]/, (c) => c.toUpperCase());
}

if (process.argv[1]?.endsWith('voice-lines.mjs')) {
  mkdirSync(OUT, { recursive: true });
  const want = new Map(lines().map((s) => [voiceKey(s), s]));
  const have = readdirSync(OUT).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4));
  const todo = [...want].filter(([k]) => !have.includes(k)).map(([key, text]) => ({ key, text, say: spoken(text) }));
  console.log(`${want.size} lines, ${want.size - todo.length} recorded, ${todo.length} to record (${todo.reduce((n, x) => n + x.text.length, 0)} letters)`);
  if (process.argv.includes('--index')) {
    for (const k of have) if (!want.has(k)) unlinkSync(`${OUT}${k}.mp3`);
    writeFileSync(`${OUT}index.json`, JSON.stringify(have.filter((k) => want.has(k)).sort()));
  } else if (existsSync('D:/shatranj-shala-data')) {
    mkdirSync('D:/shatranj-shala-data/voice', { recursive: true });
    writeFileSync('D:/shatranj-shala-data/voice/todo.json', JSON.stringify(todo, null, 1));
  }
}
