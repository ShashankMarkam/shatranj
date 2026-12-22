// Glicko-2 (Mark Glickman's paper, the same system Lichess uses). One game is treated as one rating period.
export interface Rating { rating: number; rd: number; vol: number }
export const START: Rating = { rating: 1500, rd: 500, vol: 0.06 };
const TAU = 0.5;
const SCALE = 173.7178;
const EPS = 1e-6;

const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
const E = (mu: number, muJ: number, phiJ: number) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

/** The new rating after games against `opponents` (score 1 win, 0.5 draw, 0 loss). */
export function update(p: Rating, opponents: { r: Rating; score: number }[]): Rating {
  const mu = (p.rating - 1500) / SCALE;
  const phi = p.rd / SCALE;
  if (!opponents.length) return { ...p, rd: Math.min(Math.sqrt(phi * phi + p.vol * p.vol) * SCALE, 500) };
  let vInv = 0;
  let delta = 0;
  for (const { r, score } of opponents) {
    const muJ = (r.rating - 1500) / SCALE;
    const phiJ = r.rd / SCALE;
    const e = E(mu, muJ, phiJ);
    vInv += g(phiJ) ** 2 * e * (1 - e);
    delta += g(phiJ) * (score - e);
  }
  const v = 1 / vInv;
  delta *= v;
  // new volatility (the Illinois algorithm from the paper)
  const a = Math.log(p.vol * p.vol);
  const f = (x: number) => (Math.exp(x) * (delta * delta - phi * phi - v - Math.exp(x))) / (2 * (phi * phi + v + Math.exp(x)) ** 2) - (x - a) / (TAU * TAU);
  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else {
    let k = 1;
    while (f(a - k * TAU) < 0) k++;
    B = a - k * TAU;
  }
  let fA = f(A);
  let fB = f(B);
  while (Math.abs(B - A) > EPS) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
    B = C;
    fB = fC;
  }
  const vol = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + vol * vol);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muNew = mu + phiNew * phiNew * (delta / v);
  return { rating: muNew * SCALE + 1500, rd: Math.min(phiNew * SCALE, 500), vol };
}

/** Lichess shows a "?" until the rating is settled. */
export const provisional = (rd: number): boolean => rd > 110;

/** "blitz=1523:80,rapid=1500:500": the ratings the site passes to the game server in a header. */
export const ratingsHeader = (rows: { speed: string; rating: number; rd: number }[]): string => rows.map((r) => `${r.speed}=${Math.round(r.rating)}:${Math.round(r.rd)}`).join(',');
export function ratingFromHeader(header: string | null, speed: string): { rating: number; prov: boolean } {
  const hit = header?.split(',').map((x) => x.split(/[=:]/)).find((a) => a[0] === speed);
  return { rating: hit ? Number(hit[1]) : START.rating, prov: provisional(hit ? Number(hit[2]) : START.rd) };
}

/** Both players' new ratings after a finished game. */
export function rateGame(result: '1-0' | '0-1' | '1/2-1/2', w: Rating, b: Rating): { w: Rating; b: Rating } {
  const score = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
  return { w: update(w, [{ r: b, score }]), b: update(b, [{ r: w, score: 1 - score }]) };
}

export interface Stake { win: number; draw: number; loss: number }
/** What each player's rating would gain or lose for every result, worked out before the game. */
export function stakes(w: Rating, b: Rating): { w: Stake; b: Stake } {
  const by = (r: '1-0' | '0-1' | '1/2-1/2') => { const n = rateGame(r, w, b); return { w: Math.round(n.w.rating - w.rating) || 0, b: Math.round(n.b.rating - b.rating) || 0 }; };
  const [white, draw, black] = [by('1-0'), by('1/2-1/2'), by('0-1')];
  return { w: { win: white.w, draw: draw.w, loss: black.w }, b: { win: black.b, draw: draw.b, loss: white.b } };
}
