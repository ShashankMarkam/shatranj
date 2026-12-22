import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import { ALL_UNITS, LEVELS } from '../../src/content/levels';
import { SUPPORTED_LANGUAGES } from '../../src/i18n';
import { STAMP_IDS } from '../../src/stamps/catalog';

// Keys built with template strings are invisible to scripts/check-i18n.mjs, so check them here.
const dynamicKeys = [
  ...LEVELS.flatMap((l) => [l.nameKey, l.goalKey]),
  ...ALL_UNITS.map((u) => u.titleKey),
  ...['k', 'q', 'r', 'b', 'n', 'p'].map((p) => `piece.${p}`),
  ...SUPPORTED_LANGUAGES.map((l) => `lang.${l}`),
  ...['chesscom', 'lichess'].map((s) => `site.${s}`),
  ...['invalid', 'notFound', 'closed', 'rateLimited', 'offline', 'unknown'].map((c) => `import.err.${c}`),
  ...['rapid', 'blitz'].map((u) => `import.used.${u}`),
  ...['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => `day.${d}`),
  ...['warm', 'skill', 'apply', 'game'].flatMap((p) => [`today.plan.${p}`, `today.plan.${p}.sub`]),
  ...['done', 'current', 'open', 'locked'].map((s) => `learn.state.${s}`),
  ...['fork', 'pin', 'skewer', 'mateIn1', 'mateIn2', 'hangingPiece'].map((x) => `theme.${x}`),
  ...['openings', 'endgames', 'editor'].flatMap((x) => [`train.${x}`, `train.${x}.sub`]),
  ...['meera', 'rohan', 'dev', 'anaya'].flatMap((b) => [`bot.${b}`, `bot.${b}.style`]),
  ...['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'].map((r) => `rank.${r}`),
  ...STAMP_IDS.flatMap((id) => [`stamp.${id}.name`, `stamp.${id}.how`]),
  ...['top', 'good', 'slips', 'mistake', 'blunder'].map((q) => `review.${q}`),
  ...['top', 'good', 'inaccuracy', 'mistake', 'blunder'].map((q) => `review.class.${q}`),
  ...['by.checkmate', 'by.resign', 'by.time', 'by.stalemate', 'by.repetition', 'by.fifty', 'by.material', 'by.agreement'].map((q) => `game.${q}`),
];

describe('dynamic i18n keys', () => {
  it.each(dynamicKeys)('%s exists in en.json and hi.json', (key) => {
    expect((en as Record<string, unknown>)[key], `en: ${key}`).toBeTypeOf('string');
    expect((hi as Record<string, unknown>)[key], `hi: ${key}`).toBeTypeOf('string');
  });
});
