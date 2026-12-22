/** How hard each bot plays. Stockfish's UCI_Elo only goes down to 1320, so weaker bots use Skill Level,
 *  a tiny search and a deliberate slip chance picked from the engine's other candidate moves. */
export interface BotConfig {
  options: Record<string, string | number | boolean>;
  movetime: number;
  multiPv: number;
  /** Chance of playing one of the engine's weaker candidates instead of its best. */
  slipChance: number;
}

export function botConfig(rating: number): BotConfig {
  if (rating >= 1320) {
    return {
      options: { UCI_LimitStrength: true, UCI_Elo: Math.min(3190, rating), 'Skill Level': 20 },
      movetime: rating < 1800 ? 150 : rating < 2400 ? 300 : 600,
      multiPv: 1,
      slipChance: 0,
    };
  }
  const skill = Math.max(0, Math.min(8, Math.round((rating - 600) / 90)));
  return {
    options: { UCI_LimitStrength: false, 'Skill Level': skill },
    movetime: 40 + skill * 8,
    multiPv: 4,
    slipChance: Math.max(0.1, Math.min(0.45, (1320 - rating) / 1300)),
  };
}

export interface Candidate {
  uci: string;
  cp: number;
}

/** Choose the bot's move from candidates sorted best-first. `rand` is injected so tests are deterministic. */
export function pickBotMove(cands: Candidate[], slipChance: number, rand: () => number): string | null {
  if (!cands.length) return null;
  if (cands.length === 1 || rand() >= slipChance) return cands[0].uci;
  // A slip: choose among the others, but never a move that throws away more than ~3 pawns.
  const ok = cands.slice(1).filter((c) => cands[0].cp - c.cp <= 300);
  const pool = ok.length ? ok : [cands[0]];
  return pool[Math.floor(rand() * pool.length) % pool.length].uci;
}

/** The bot's level in plain words; the i18n key is `bot.level.<name>`. */
export function levelWords(rating: number): 'new' | 'basics' | 'club' | 'sharp' {
  return rating < 900 ? 'new' : rating < 1250 ? 'basics' : rating < 1550 ? 'club' : 'sharp';
}

/** Sheru plays at 25 levels, 100 points apart. */
export const SHERU_LEVELS = 25;
export const sheruRating = (level: number): number => 300 + 100 * Math.max(1, Math.min(SHERU_LEVELS, level));
export const sheruLevel = (rating: number): number => Math.max(1, Math.min(SHERU_LEVELS, Math.round((rating - 300) / 100)));
