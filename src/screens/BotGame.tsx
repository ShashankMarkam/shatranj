import { useProfile } from '../profile/profile';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type HighlightKind } from '../chess/Board';
import { playUci, parseUci } from '../chess/moves';
import { TopBack } from '../ui/TopBack';
import { Segmented } from '../ui/Segmented';
import { MOCK } from '../preview/mock';
import { Engine } from '../engine/engine';
import { SHERU_LEVELS, botConfig, sheruLevel, sheruRating } from '../engine/bots';
import { CONTROLS, isControl, loadBotOptions, repertoireLines, repertoireMove, saveBotOptions, type BotOptions, type Control } from '../engine/botGame';
import { useSelfRating } from '../rating/self';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { Confirm } from '../ui/Confirm';
import { LeaveGuard } from '../ui/LeaveGuard';
import { Icon, type IconName } from '../app/Icon';
import { GameOver } from './GameOver';
import { pickStyled, styleOf, thinkDelay } from '../engine/style';
import { announce } from '../ui/announce';
import { Maia, historyOf, maiaLevel } from '../engine/maia/maia';
import { track } from '../analytics/track';
import { describeMove } from '../chess/speak';
import { looseAfter, type Loose } from '../chess/nudge';
import { Nudge } from '../ui/Nudge';
import { usePrefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';
import { scoreToCp, toWhite } from '../engine/score';
import { classify, winLoss, type MoveClass } from '../engine/review';
import { useFitBoard } from '../ui/useFitBoard';
import { setLastGame } from '../engine/lastGame';
import { saveGame } from '../games/store';
import { Act, BoardCtls, Ctl, MoveStrip, OptRow, Turn, MoveList, OpeningRow, PlayerBar, fenAt, fmtClock, useOpeningName } from './gameParts';
import { seeMove, type Seen } from '../chess/comment';
import { Bubble, PlayerTag, SHERU_IMG, Stage } from '../ui/Stage';
import { Piece } from '../ui/Piece';
import { LookFirstButton } from '../ui/LookFirstButton';
import { LookFirst } from './LookFirst';
import { Sheet } from '../ui/Sheet';

type Colour = 'w' | 'b';
type Reason = 'checkmate' | 'resign' | 'time' | 'stalemate' | 'repetition' | 'fifty' | 'material' | 'agreement';
interface Over { winner: Colour | null; reason: Reason }

const FULL_STRENGTH = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
/** The coach is a player preference kept on this device: after each of your moves it says how good it was. */
const COACH_KEY = 'shatranj-coach';
const COACH_MS = 350;
/** Sheru talks unless you switched him off. */
const coachWanted = () => localStorage.getItem(COACH_KEY) !== '0';

interface BotInfo { id: string; rating: number; level?: number }
const nameKey = (b: BotInfo) => `bot.${b.id}`;

/** Play a bot. Setup first (level, colour, time, help), then the game; Stockfish runs in a Web Worker.
 *  `?fen=` starts from that position: "play on from here" in a review or the analysis board. */
export default function BotGame() {
  const [params, setParams] = useSearchParams();
  const self = useSelfRating();
  const ladder = MOCK.bots.find((b) => b.id === params.get('bot'));
  const level = Number(params.get('level')) || sheruLevel(self.rating);
  const bot: BotInfo = ladder ?? { id: 'sheru', rating: sheruRating(level), level };
  const start = useMemo(() => { const f = params.get('fen'); try { return f ? new Chess(f).fen() : undefined; } catch { return undefined; } }, [params]);
  const tcParam = params.get('tc');
  const [colour, setColour] = useState<'w' | 'b' | 'r'>(start ? (start.split(' ')[1] as Colour) : 'w');
  const [control, setControl] = useState<Control>(isControl(tcParam) ? tcParam : start ? 'none' : '10+0');
  const [options, setOptions] = useState(loadBotOptions);
  const [run, setRun] = useState<{ you: Colour; key: number } | null>(null);

  if (run) return <Game key={run.key} bot={bot} you={run.you} control={control} start={start} options={options} onNew={() => setRun(null)} onRematch={() => setRun({ you: run.you === 'w' ? 'b' : 'w', key: Date.now() })} />;
  return (
    <Setup
      bot={bot} start={start} colour={colour} control={control} options={options}
      onBot={(q) => setParams((p) => { const n = new URLSearchParams(p); n.delete('bot'); n.delete('level'); Object.entries(q).forEach(([k, v]) => n.set(k, v)); return n; }, { replace: true })}
      onColour={setColour} onControl={setControl}
      onOptions={(o) => { setOptions(o); saveBotOptions(o); }}
      onStart={() => setRun({ you: colour === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : colour, key: Date.now() })}
    />
  );
}

function Setup({ bot, start, colour, control, options, onBot, onColour, onControl, onOptions, onStart }: {
  bot: BotInfo; start?: string; colour: 'w' | 'b' | 'r'; control: Control; options: BotOptions;
  onBot: (q: Record<string, string>) => void; onColour: (c: 'w' | 'b' | 'r') => void; onControl: (c: Control) => void; onOptions: (o: BotOptions) => void; onStart: () => void;
}) {
  const { t } = useTranslation();
  const [coach, setCoach] = useState(coachWanted);
  const prefs = usePrefs();
  const lines = useLiveQuery(() => db.openingCards.count(), []) ?? 0;
  const isSheru = bot.id === 'sheru';
  const me = useProfile();
  return (
    <Stage
      fen={start} flip={colour === 'b'} label={t('an.boardAlt')}
      top={<PlayerTag img={isSheru ? SHERU_IMG : undefined} name={t(nameKey(bot))} rating={bot.rating} />}
      bottom={<PlayerTag avatar={me.avatar} name={me.name || t('game.you')} flair={me.flair} />}
      head={<div className="side-title"><TopBack to="/play" title={t('bs.title', { name: t(nameKey(bot)) })} /></div>}
      foot={<button type="button" className="btn" onClick={onStart}>{t('game.start')}</button>}
    >
      <div className="bot-row" role="group" aria-label={t('pl.bots')}>
        <button type="button" aria-pressed={isSheru} onClick={() => onBot({})}><img className="sheru-av" src={SHERU_IMG} alt="" width="48" height="48" /><strong>{t('bot.sheru')}</strong><span className="muted num">{isSheru ? bot.rating : ''}</span></button>
        {MOCK.bots.map((b, i) => (
          <button key={b.id} type="button" aria-pressed={b.id === bot.id} title={t(`bot.${b.id}.style`)} onClick={() => onBot({ bot: b.id })}><span className="bot-pc"><Piece code={['wP', 'wN', 'wR', 'wQ'][i]} size={40} /></span><strong>{t(`bot.${b.id}`)}</strong><span className="muted num">{b.rating}</span></button>
        ))}
      </div>
      {isSheru && (
        <label className="str-row"><span className="field-label">{t('bs.strength')}</span>
          <input type="range" min={1} max={SHERU_LEVELS} value={bot.level} aria-label={t('bs.slider')} aria-valuetext={t('bs.level', { n: bot.level, rating: bot.rating })} onChange={(e) => onBot({ level: e.target.value })} />
          <b className="num">{bot.rating}</b>
        </label>
      )}
      <div className="col-row" role="group" aria-label={t('game.colour')}>
        {([['w', 'game.white'], ['r', 'game.random'], ['b', 'game.black']] as const).map(([v, k]) => (
          <button key={v} type="button" aria-pressed={colour === v} aria-label={t(k)} title={t(k)} onClick={() => onColour(v)}>{v === 'r' ? <><Piece code="wK" size={34} /><Piece code="bK" size={34} /></> : <Piece code={v === 'w' ? 'wK' : 'bK'} size={42} />}</button>
        ))}
      </div>
      <Segmented label={t('game.time')} value={control} onChange={onControl} options={(Object.keys(CONTROLS) as Control[]).map((c) => ({ value: c, label: c === 'none' ? '∞' : c }))} />
      <div className="opt-row" role="group" aria-label={t('bs.options')}>
        <Opt icon="chat" label={t('coach.label')} on={coach} onChange={(v) => { setCoach(v); localStorage.setItem(COACH_KEY, v ? '1' : '0'); }} />
        <Opt icon="bulb" label={t('bs.hints')} on={options.hints} onChange={(hints) => onOptions({ ...options, hints })} />
        <Opt icon="undo" label={t('bs.takeback')} on={options.takeback} onChange={(takeback) => onOptions({ ...options, takeback })} />
        <Opt icon="shield" label={t('nudge.label')} on={prefs.nudge} onChange={(v) => void updateSettings({ nudge: v })} />
        {!start && lines > 0 && <Opt icon="kitaab" label={t('bs.rep')} on={options.repertoire} onChange={(repertoire) => onOptions({ ...options, repertoire })} />}
      </div>
    </Stage>
  );
}

/** An on or off choice as a picture tile: coloured when on. */
function Opt({ icon, label, on, onChange }: { icon: IconName; label: string; on: boolean; onChange: (on: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}><Icon name={icon} size={30} /><span>{label}</span></button>;
}

function kingSquare(chess: Chess, colour: Colour): string | null {
  for (const row of chess.board()) for (const p of row) if (p && p.type === 'k' && p.color === colour) return p.square;
  return null;
}

function Game({ bot, you, control, start, options, onNew, onRematch }: { bot: BotInfo; you: Colour; control: Control; start?: string; options: BotOptions; onNew: () => void; onRematch: () => void }) {
  const timed = control !== 'none';
  const firstTurn = (start?.split(' ')[1] ?? 'w') as Colour;
  const { t } = useTranslation();
  const { flair, avatar, name: myName } = useProfile();
  const navigate = useNavigate();
  const botName = t(`bot.${bot.id}`);
  const cfg = useMemo(() => botConfig(bot.rating), [bot.rating]);
  const chess = useRef(new Chess(start));
  const engine = useRef<Engine | null>(null);
  const searchId = useRef(0);
  const ucis = useRef<string[]>([]);
  const times = useRef<number[]>([]);
  const moveClock = useRef(0);
  useEffect(() => { moveClock.current = performance.now(); }, []);
  const baseMs = CONTROLS[control].base * 60000;
  const clocks = useRef({ w: baseMs, b: baseMs });
  const lastTick = useRef(0);
  const ended = useRef(false);
  const [engineState, setEngineState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [fen, setFen] = useState(() => new Chess(start).fen());
  const [sans, setSans] = useState<string[]>([]);
  const [last, setLast] = useState<{ from: string; to: string } | null>(null);
  const [over, setOver] = useState<Over | null>(null);
  const [thinking, setThinking] = useState(false);
  const [view, setView] = useState({ w: baseMs, b: baseMs });
  const [note, setNote] = useState<string | null>(null);
  const [hint, setHint] = useState<{ from: string; to: string } | null>(null);
  const [asking, setAsking] = useState(false); // the resign sheet
  const [seeBoard, setSeeBoard] = useState(false);
  const [at, setAt] = useState<number | null>(null); // looking back at an earlier position
  const [flipped, setFlipped] = useState(false);
  const [menu, setMenu] = useState(false); // a phone's Options sheet
  const [looking, setLooking] = useState(false);
  const [uciList, setUciList] = useState<string[]>([]); // the moves so far, for drawing (`ucis` is the engine's copy)
  const [mineSeen, setMineSeen] = useState<Seen | null>(null);
  const [theirSeen, setTheirSeen] = useState<Seen | null>(null);
  const lines = useRef<Promise<string[][]>>(Promise.resolve([]));
  useEffect(() => { if (options.repertoire && !start) lines.current = repertoireLines(you).catch(() => []); }, [options.repertoire, start, you]);
  const { nudge: nudgeOn, humanBots } = usePrefs();
  const [warn, setWarn] = useState<{ uci: string; loose: Loose } | null>(null);
  // Bots near 1100 to 1700 play from a network trained on human games, when it can be downloaded; otherwise Stockfish plays for them.
  const level = maiaLevel(bot.rating);
  const wantMaia = humanBots && level !== null && !start && bot.rating <= 2000; // the networks need the game from move 1, and top out near 1900
  const maia = useRef<Maia | null>(null);
  const [maiaState, setMaiaState] = useState<'off' | 'loading' | 'ready' | 'failed'>(wantMaia ? 'loading' : 'off');
  useEffect(() => {
    if (!wantMaia || level === null) return;
    let dead = false;
    let m: Maia | undefined;
    Maia.load(level).then((x) => { if (dead) x.destroy(); else { m = x; maia.current = x; setMaiaState('ready'); } }, () => { if (!dead) setMaiaState('failed'); });
    return () => { dead = true; maia.current = null; m?.destroy(); };
  }, [wantMaia, level]);
  const bots = you === 'w' ? 'b' : 'w';
  const pos = useMemo(() => new Chess(fen), [fen]);
  const turn = pos.turn();

  const finish = useCallback((o: Over) => {
    if (ended.current) return;
    ended.current = true;
    searchId.current++;
    setThinking(false);
    setOver(o);
    const result = o.winner === 'w' ? '1-0' : o.winner === 'b' ? '0-1' : '1/2-1/2';
    setLastGame({ moves: [...ucis.current], you, botId: bot.id, botRating: bot.rating, result, times: timed ? [...times.current] : undefined, start });
    if (!start) void saveGame({ moves: [...ucis.current], you, botId: bot.id, botRating: bot.rating, result, tc: control, ...(timed && { times: [...times.current] }) });
    void track('game_done', 'bot');
  }, [you, bot.id, bot.rating, control, start, timed]);

  const applyMove = useCallback((uci: string) => {
    const c = chess.current;
    const mover = c.turn();
    const seen = seeMove(c.fen(), uci);
    const m = playUci(c, uci);
    if (!m) return false;
    if (mover === you) { setMineSeen(seen); setTheirSeen(null); } else setTheirSeen(seen);
    setAt(null);
    ucis.current.push(uci);
    const tick = performance.now();
    times.current.push(Math.round((tick - moveClock.current) / 100) / 10);
    moveClock.current = tick;
    // The clock only runs once both sides have a move on the board, and the mover earns the increment.
    if (ucis.current.length >= 2) clocks.current[mover] += CONTROLS[control].inc * 1000;
    lastTick.current = performance.now();
    setSans((s) => [...s, m.san]);
    setUciList([...ucis.current]);
    announce(describeMove(m, t));
    setLast({ from: m.from, to: m.to });
    setHint(null);
    setNote(null);
    setWarn(null);
    setFen(c.fen());
    if (c.isCheckmate()) finish({ winner: mover, reason: 'checkmate' });
    else if (c.isStalemate()) finish({ winner: null, reason: 'stalemate' });
    else if (c.isInsufficientMaterial()) finish({ winner: null, reason: 'material' });
    else if (c.isThreefoldRepetition()) finish({ winner: null, reason: 'repetition' });
    else if (c.isDraw()) finish({ winner: null, reason: 'fifty' });
    return true;
  }, [control, finish, setWarn, t, you]);

  // Start the engine; stop it when the screen closes.
  useEffect(() => {
    let dead = false;
    let e: Engine;
    try {
      e = new Engine();
    } catch {
      void Promise.resolve().then(() => !dead && setEngineState('failed'));
      return;
    }
    engine.current = e;
    e.ready.then(() => e.newGame()).then(() => !dead && setEngineState('ready'), () => !dead && setEngineState('failed'));
    return () => {
      dead = true;
      // eslint-disable-next-line react-hooks/exhaustive-deps -- a plain counter, not a DOM node
      searchId.current++;
      engine.current = null;
      e.destroy();
    };
  }, []);

  // The bot's turn.
  useEffect(() => {
    if (engineState !== 'ready' || maiaState === 'loading' || over || chess.current.turn() !== bots) return;
    const id = ++searchId.current;
    const started = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    setThinking(true);
    const fenNow = chess.current.fen();
    const style = styleOf(bot.id);
    const lowClock = timed && clocks.current[bots] < 30000;
    // three candidates at least, so the bot's style has real moves to choose between
    const fromStockfish = () =>
      engine.current!.search(fenNow, { movetime: cfg.movetime, multiPv: Math.max(3, cfg.multiPv), options: cfg.options }).then((lines) =>
        pickStyled(fenNow, lines.map((l) => ({ uci: l.uci, cp: scoreToCp(l.score) })), cfg.slipChance, style, ucis.current.length, Math.random, lowClock));
    const own = () => maia.current ? maia.current.move(historyOf(ucis.current), Math.random).then((u) => u ?? fromStockfish(), fromStockfish) : fromStockfish();
    const pick = lines.current.then((l) => repertoireMove(l, ucis.current, Math.random) ?? own());
    pick.then((uci) => {
      if (id !== searchId.current) return;
      const wait = thinkDelay(style, fenNow, uci, ucis.current.at(-1), Math.random, lowClock);
      timer = setTimeout(() => {
        if (id !== searchId.current) return;
        setThinking(false);
        if (uci) applyMove(uci);
      }, Math.max(0, wait - (performance.now() - started)));
    }, () => setEngineState('failed'));
    return () => clearTimeout(timer);
  }, [engineState, maiaState, fen, over, bots, cfg, applyMove, bot.id, timed]);

  // Clocks.
  useEffect(() => {
    if (over || !timed) return;
    const iv = setInterval(() => {
      const now = performance.now();
      if (ucis.current.length >= 2 && !ended.current) {
        const who = chess.current.turn();
        clocks.current[who] -= now - lastTick.current;
        if (clocks.current[who] <= 0) {
          clocks.current[who] = 0;
          const other = who === 'w' ? 'b' : 'w';
          // Flag fall is a draw if the other side could never mate.
          const bare = new Chess(chess.current.fen());
          bare.setTurn(other);
          finish(bare.isInsufficientMaterial() ? { winner: null, reason: 'material' } : { winner: other, reason: 'time' });
        }
      }
      lastTick.current = now;
      setView({ w: clocks.current.w, b: clocks.current.b });
    }, 200);
    return () => clearInterval(iv);
  }, [over, finish, timed]);

  const myTurn = !over && turn === you && engineState === 'ready';
  const gameRoot = useRef<HTMLDivElement>(null);
  useFitBoard(gameRoot);

  // Coach: a second engine (so the bot is never slowed) rates each of your moves against the best one.
  const [coachOn] = useState(coachWanted);
  const coachEng = useRef<Engine | null>(null);
  const coachBefore = useRef<Promise<{ fen: string; best: string; score: ReturnType<typeof toWhite> } | null> | null>(null);
  const coachRun = useRef(0);
  const [tip, setTip] = useState<{ cls: MoveClass; san: string } | null>(null);
  useEffect(() => {
    if (!coachOn) return;
    let e: Engine;
    try {
      e = new Engine();
    } catch {
      return;
    }
    coachEng.current = e;
    return () => {
      coachEng.current = null;
      e.destroy();
    };
  }, [coachOn]);
  // at the start of your turn: what was the best move here?
  useEffect(() => {
    const e = coachEng.current;
    if (!coachOn || !e || over || engineState !== 'ready' || chess.current.turn() !== you) return;
    const f = chess.current.fen();
    coachBefore.current = e.search(f, { movetime: COACH_MS, options: FULL_STRENGTH }).then((l) => (l[0] ? { fen: f, best: l[0].uci, score: toWhite(l[0].score, you) } : null), () => null);
  }, [coachOn, fen, over, engineState, you]);
  // right after your move: how did it compare?
  useEffect(() => {
    const e = coachEng.current;
    if (!coachOn || !e || sans.length === 0 || ((sans.length % 2 === 1) === (firstTurn === 'w') ? 'w' : 'b') !== you) return;
    setTip(null);
    if (chess.current.isGameOver()) return;
    const run = ++coachRun.current;
    const uci = ucis.current[ucis.current.length - 1];
    const after = chess.current.fen();
    void (async () => {
      const before = await coachBefore.current;
      if (!before) return;
      const lines = await e.search(after, { movetime: COACH_MS, options: FULL_STRENGTH });
      if (run !== coachRun.current || !lines[0]) return;
      const cls = classify(winLoss(before.score, toWhite(lines[0].score, you === 'w' ? 'b' : 'w'), you), uci === before.best);
      const best = parseUci(before.best);
      const san = new Chess(before.fen).move({ from: best.from, to: best.to, promotion: before.best[4] }).san;
      setTip({ cls, san });
    })().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per move you make, keyed on the move count
  }, [sans.length]);

  // Your move goes through the nudge first: if it gives a piece away, ask once before it sticks.
  function tryMove(uci: string) {
    const loose = nudgeOn ? looseAfter(chess.current.fen(), uci) : null;
    if (loose) setWarn({ uci, loose });
    else applyMove(uci);
  }

  async function askHint() {
    if (!myTurn || !engine.current) return;
    const id = ++searchId.current;
    const lines = await engine.current.search(chess.current.fen(), { movetime: 350, options: FULL_STRENGTH });
    if (id !== searchId.current || !lines[0]) return;
    const m = parseUci(lines[0].uci);
    const probe = new Chess(chess.current.fen());
    const mv = playUci(probe, lines[0].uci);
    setHint({ from: m.from, to: m.to });
    setNote(t('game.hintShown', { san: mv?.san ?? lines[0].uci }));
  }

  async function offerDraw() {
    if (!myTurn || !engine.current || ucis.current.length < 2) return;
    const id = ++searchId.current;
    const lines = await engine.current.search(chess.current.fen(), { movetime: 250, options: FULL_STRENGTH });
    if (id !== searchId.current || !lines[0]) return;
    // The bot judges from its own side (you are the side to move), and accepts only if it is not clearly better.
    const botCp = -scoreToCp(lines[0].score);
    if (botCp <= 30) finish({ winner: null, reason: 'agreement' });
    else setNote(t('game.drawDeclined', { name: botName }));
  }

  /** Takes back the bot's reply and your move (or only your move, while the bot is still thinking). */
  function takeBack() {
    const c = chess.current;
    const n = c.turn() === you ? 2 : 1;
    if (over || ucis.current.length < n) return;
    searchId.current++;
    for (let i = 0; i < n; i++) { c.undo(); ucis.current.pop(); times.current.pop(); }
    setThinking(false); setHint(null); setNote(null); setWarn(null); setTip(null); setMineSeen(null); setTheirSeen(null); setAt(null);
    setSans((x) => x.slice(0, -n));
    setUciList([...ucis.current]);
    const prev = ucis.current.at(-1);
    setLast(prev ? { from: prev.slice(0, 2), to: prev.slice(2, 4) } : null);
    setFen(c.fen());
  }

  function review() {
    navigate('/play/review');
  }

  const highlights = useMemo(() => {
    const h: Record<string, HighlightKind[]> = {};
    if (last) { h[last.from] = ['last']; h[last.to] = ['last']; }
    if (pos.isCheck()) { const k = kingSquare(pos, pos.turn()); if (k) h[k] = [...(h[k] ?? []), 'wrong']; }
    return h;
  }, [last, pos]);

  const opening = useOpeningName(uciList);
  const mineList = useMemo(() => (theirSeen ? uciList.slice(0, -1) : uciList), [uciList, theirSeen]);
  const mineOpening = useOpeningName(mineList);
  const oldFen = useMemo(() => fenAt(uciList, at, start), [uciList, at, start]);
  const arrows = hint && at === null ? [{ from: hint.from, to: hint.to, tone: 'right' as const }] : [];
  const moves = sans.map((san) => ({ san }));
  const status = (() => {
    if (engineState === 'failed') return t('game.engineFail');
    if (engineState === 'loading') return t('game.starting');
    if (over) return null;
    if (thinking) return t('game.thinking', { name: botName });
    if (note) return note;
    return pos.isCheck() && turn === you ? t('game.check') : t('game.yourMove');
  })();
  const lowOf = (c: Colour) => timed && !over && view[c] < 30000 && sans.length >= 2;
  const clockOf = (c: Colour) => (timed ? fmtClock(view[c]) : undefined);
  const nMoves = Math.ceil(sans.length / 2);

  const overTitle = !over ? '' : over.winner === null ? t('go.draw') : over.winner === you ? t('go.won') : t('go.lost');
  const done = over && !seeBoard;
  // Sheru's words: your last move first (once it has been checked), then what the reply does
  const say = (who: 'you' | 'them', x: Seen) => t(`cm.${who}.${x.did}`, { piece: t(`piece.${x.piece}`), square: x.square, taken: x.taken ? t(`piece.${x.taken}`) : '' });
  const talk: string[] = [];
  const theirBook = theirSeen && !theirSeen.threat && opening?.book; // one line names the opening for both moves
  if (coachOn && !over) {
    if (mineSeen) {
      const bad = tip && ['inaccuracy', 'mistake', 'blunder'].includes(tip.cls);
      if (bad) talk.push(t(`coach.${tip.cls}`, { san: tip.san }));
      else if (mineOpening?.book) { if (!theirBook) talk.push(t('cm.book', { name: mineOpening.name })); }
      else talk.push(`${tip ? `${t(`coach.${tip.cls}`)} ` : ''}${say('you', mineSeen)}`);
    }
    if (theirSeen) talk.push(theirSeen.threat ? t('cm.threat', { target: t(`piece.${theirSeen.threat.target}`), square: theirSeen.threat.square }) : theirBook ? t('cm.book', { name: opening.name }) : say('them', theirSeen));
    if (!talk.length) talk.push(t(you === 'w' ? 'cm.hiW' : 'cm.hiB'));
  }
  const sheruPlays = bot.id === 'sheru';
  const speaks = coachOn && engineState !== 'failed' && !over;
  const words = note || engineState === 'loading' ? <p>{note || t('game.starting')}</p> : talk.map((x, i) => <p key={i}>{x}</p>);
  return (
    <div className={`game${done ? ' done' : ''}${speaks && sheruPlays ? ' sheru-top' : ''}`} style={{ ['--chrome' as string]: '300px' }} ref={gameRoot}>
      <LeaveGuard when={!over && sans.length > 1} title={t('go.leave')} body={t('go.leaveBody')} stay={t('go.stay')} leave={t('go.leaveYes')} />
      <h1 className="sr-only">{t('bs.title', { name: botName })}</h1>
      <div className="game-grid">
        <div className={`game-board${flipped ? ' flipped' : ''}`}>
          {/* on a phone Sheru speaks above the board, and when he is the opponent his clock sits beside him */}
          {speaks && <div className="talk phone-only"><Bubble live>{words}</Bubble>{sheruPlays && timed && <span className={`clock${turn === bots ? ' run' : ''}${lowOf(bots) ? ' low' : ''}`}>{clockOf(bots)}</span>}</div>}
          <PlayerBar icon="ghoda" img={sheruPlays ? SHERU_IMG : undefined} name={botName} sub={`(${bot.rating})`} clock={clockOf(bots)} active={!over && turn === bots} low={lowOf(bots)} />
          <Board fen={oldFen ?? fen} orientation={(you === 'w') !== flipped ? 'white' : 'black'} interactive={myTurn && !warn && at === null} onMove={tryMove} highlights={at === null ? highlights : {}} arrows={arrows} />
          <PlayerBar icon="kamal" avatar={avatar} name={myName || t('game.you')} flair={flair} clock={clockOf(you)} active={!over && turn === you} low={lowOf(you)} />
        </div>
        <aside className="side game-side">
          {done ? <div className="side-body">
      <GameOver
        title={overTitle} outcome={over.winner === null ? 'drew' : over.winner === you ? 'won' : 'lost'} sub={t('go.bot', { how: t(`go.by.${over.reason}`), count: nMoves })}
        onReview={sans.length > 1 ? review : undefined} onRematch={onRematch} rematchLabel={t('live.rematch')} onNew={onNew}
        shareText={t('game.shareText', { result: overTitle, bot: botName, moves: nMoves })} onBoard={() => setSeeBoard(true)}
      />
          </div> : (
            <>
              <div className="side-body">
                {warn ? <Nudge loose={warn.loose} onUndo={() => setWarn(null)} onKeep={() => applyMove(warn.uci)} />
                  : speaks ? <Bubble live>{words}</Bubble>
                  : <Turn white={turn === 'w'} className={engineState === 'failed' ? 'bad' : engineState === 'ready' && !note ? 'quiet' : ''}>{status}</Turn>}
                <OpeningRow moves={uciList} />
                <MoveStrip n={sans.length} at={at} onAt={setAt}>
                  <MoveList moves={moves} label={t('game.moves')} empty={<span className="phone-only">{t('game.noMoves')}</span>} current={(at ?? sans.length) - 1} onPick={(i) => setAt(i + 1 >= sans.length ? null : i + 1)} />
                </MoveStrip>
              </div>
              <div className="side-foot">
                {over && <button type="button" className="btn" onClick={() => setSeeBoard(false)}>{t('go.back')}</button>}
                {!over && (
                  <div className="ctls wide-only" role="group" aria-label={t('gm.actions')}>
                    {/* always five, switched off ones greyed, so both rows line up */}
                    <Ctl icon="undo" label={t('bs.undo')} disabled={!options.takeback || sans.length < 1 || (myTurn && sans.length < 2) || engineState !== 'ready'} onClick={takeBack} />
                    <Ctl icon="bulb" label={t('game.hint')} disabled={!options.hints || !myTurn} onClick={askHint} />
                    <LookFirstButton fen={fen} disabled={!myTurn} className="ctl" />
                    <Ctl icon="draw" label={t('game.draw')} disabled={!myTurn || sans.length < 2} onClick={offerDraw} />
                    <Ctl icon="flag" bad label={t('game.resign')} onClick={() => (sans.length < 2 ? navigate('/play') : setAsking(true))} />
                  </div>
                )}
                {!over && (
                  <div className="acts phone-only">
                    <Act icon="scroll" label={t('gm.options')} onClick={() => setMenu(true)} />
                    <Act icon="flag" label={t('game.resign')} onClick={() => (sans.length < 2 ? navigate('/play') : setAsking(true))} />
                    {options.hints && <Act icon="bulb" label={t('game.hint')} disabled={!myTurn} onClick={askHint} />}
                    {options.takeback && <Act icon="undo" label={t('bs.undo')} disabled={sans.length < 1 || (myTurn && sans.length < 2) || engineState !== 'ready'} onClick={takeBack} />}
                  </div>
                )}
                <BoardCtls n={sans.length} at={at} onAt={setAt} onFlip={() => setFlipped((f) => !f)} />
              </div>
            </>
          )}
        </aside>
      </div>
      {menu && (
        <Sheet title={t('gm.options')} onClose={() => setMenu(false)}>
          <div className="list-rows">
            <OptRow icon="eye" label={t('look.button')} disabled={!myTurn} onClick={() => { setMenu(false); setLooking(true); }} />
            <OptRow icon="flip" label={t('gm.flip')} onClick={() => { setMenu(false); setFlipped((f) => !f); }} />
            <OptRow icon="draw" label={t('gm.offerDraw')} disabled={!myTurn || sans.length < 2} onClick={() => { setMenu(false); offerDraw(); }} />
          </div>
        </Sheet>
      )}
      {looking && <LookFirst fen={fen} onClose={() => setLooking(false)} />}
      {asking && <Confirm title={t('go.resignQ')} body={t('go.resignBot', { name: botName })} yes={t('game.resign')} no={t('go.stay')} onNo={() => setAsking(false)} onYes={() => { setAsking(false); finish({ winner: bots, reason: 'resign' }); }} />}
    </div>
  );
}
