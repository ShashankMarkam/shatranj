import { Waiting } from '../ui/Waiting';
import { grantEventStamp } from '../stamps/award';
import { announceStamps } from '../stamps/events';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import { fenAfter, playUci, sanOf } from '../chess/moves';
import { seeMove } from '../chess/comment';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { Icon, type IconName } from '../app/Icon';
import { Sheet } from '../ui/Sheet';
import { SHERU_IMG } from '../ui/Stage';
import { Avatar, useProfile } from '../profile/profile';
import { useFitBoard } from '../ui/useFitBoard';
import { sheruLevel } from '../engine/bots';
import { Engine } from '../engine/engine';
import { formatScore, toWhite, type Score } from '../engine/score';
import { winLoss } from '../engine/review';
import { GRADES, OK_LOSS, PHASES, accuracyOf, bookLength, gradeMove, isError, isMoment, isSlip, phasesOf, playsLike, settle, swing, type Checked, type Colour, type Grade } from '../engine/grade';
import { SAMPLE_GAME, getLastGame, setLastGame, type FinishedGame } from '../engine/lastGame';
import { OtherGames } from './OtherGames';
import type { Brought } from './Analysis';
import { Act, Ctl, EvalBar, MoveList, OpeningRow, OptRow, PlayCtls, type MoveItem } from './gameParts';
import { CoachBubble, EvalGraph, MoveBadge, SquareMark, lookedRight, type Mood } from './reviewParts';
import { THEME_OF, momentKey, reasonFor, type Reason } from '../chess/reason';
import { THEME_ICON } from '../puzzles/themes';
import { nameAt } from '../openings/data';
import { useOpenings } from '../openings/useOpenings';
import type { SideNote } from '../progress/db';
import { readScan, saveReview } from '../coach/scan';
import { instanceKey, noteKey , toFinished, useGames } from '../games/past';

const FULL = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
const LOOK = { nodes: 100_000, movetime: 500, multiPv: 2 }; // a fixed amount of work, so a second review agrees with the first
const RUSHED_S = 3; // an error played faster than this was rushed

interface Parsed { fens: string[]; sans: string[]; ucis: string[]; turns: Colour[]; ends: Score | null }

function endScore(c: Chess): Score | null {
  // A finished position has no engine line: mate is decisive, stalemate is level.
  return c.isCheckmate() ? { cp: c.turn() === 'w' ? -10000 : 10000 } : c.isGameOver() ? { cp: 0 } : null;
}

function parseGame(moves: string[], start?: string): Parsed {
  const c = new Chess(start);
  const p: Parsed = { fens: [c.fen()], sans: [], ucis: [], turns: [], ends: null };
  for (const u of moves) {
    const turn = c.turn();
    const m = playUci(c, u);
    if (!m) break;
    p.turns.push(turn);
    p.ucis.push(u);
    p.sans.push(m.san);
    p.fens.push(c.fen());
  }
  p.ends = endScore(c);
  return p;
}

let kept: { key: string; seen: Checked[] } | null = null; // the last game checked, so coming back does not check it again

/** Stockfish looks at every position of the game once, then stays to judge the moves you try. */
function useChecked(parsed: Parsed) {
  const key = parsed.fens[0] + parsed.ucis.join(' ');
  const old = kept?.key === key ? kept.seen : null;
  const [seen, setSeen] = useState<Checked[]>(old ?? []);
  const [state, setState] = useState<'running' | 'done' | 'failed' | 'stopped'>(old ? 'done' : 'running');
  const engine = useRef<Engine | null>(null);
  const stopped = useRef(false);
  useEffect(() => {
    let dead = false;
    stopped.current = false;
    if (kept?.key !== key) {
      void (async () => {
        try {
          const e = new Engine();
          engine.current = e;
          await e.ready;
          await e.newGame();
          const out: Checked[] = [];
          for (let i = 0; i < parsed.fens.length; i++) {
            if (dead || stopped.current) return;
            const turn = parsed.fens[i].split(' ')[1] as Colour;
            if (i === parsed.fens.length - 1 && parsed.ends) out.push({ score: parsed.ends, lines: [] });
            else {
              const lines = (await e.search(parsed.fens[i], { ...LOOK, options: FULL })).map((l) => ({ uci: l.uci, pv: l.pv, score: toWhite(l.score, turn) }));
              out.push({ score: lines[0]?.score ?? { cp: 0 }, lines });
            }
            if (dead) return;
            setSeen([...out]);
          }
          kept = { key, seen: out };
          setState('done');
        } catch {
          if (!dead) setState('failed');
        }
      })();
    }
    return () => { dead = true; engine.current?.destroy(); engine.current = null; };
  }, [key, parsed]);
  const stop = () => { stopped.current = true; setState('stopped'); };
  /** What a move you try costs, in win chance. Null when the engine cannot say. */
  const cost = useCallback(async (after: string, before: Score, side: Colour): Promise<number | null> => {
    try {
      const ends = endScore(new Chess(after));
      if (ends) return winLoss(before, ends, side);
      engine.current ??= new Engine();
      const [line] = await engine.current.search(after, { movetime: 350, options: FULL });
      return line ? winLoss(before, toWhite(line.score, side === 'w' ? 'b' : 'w'), side) : null;
    } catch { return null; }
  }, []);
  return { seen, state, stop, cost };
}

/** Game review: a summary, then Sheru walks through the game with you, then you replay your own mistakes. */
export default function GameReview() {
  const { t } = useTranslation();
  // "Review your last game" asks for the newest one in the history, not whichever was opened last in this tab
  const wantNewest = !!(useLocation().state as { newest?: boolean } | null)?.newest;
  const [query] = useSearchParams();
  const requested=query.get("game");
  const [game, setGame] = useState<FinishedGame | null>(() => (wantNewest || requested ? null : getLastGame()));
  const reviewing = !!game && game !== SAMPLE_GAME;
  useEffect(() => { if (reviewing) void grantEventStamp('first-review').then(announceStamps); }, [reviewing]);
  // a fresh visit has no "last game" in this tab: take the newest one from the history
  const newest = useGames();
  if (!game && !newest) return <Waiting />;
  if (!game && newest) {
    const row = requested ? newest.find(g=>instanceKey(g.id)===requested) : newest[0];
    const found = row ? toFinished(row) : requested ? null : getLastGame();
    if (found) { setLastGame(found); setGame(found); }
  }
  if (!game) {
    return (
      <div className="pg fin" style={{ justifyContent: 'center', alignItems: 'center', width: '100%', maxWidth: 480, marginInline: 'auto' }}>
        <img className="sheru-av" src={SHERU_IMG} alt="" width="96" height="96" />
        <h1 className="display">{t('review.noGame')}</h1>
        <p className="muted">{t('review.noGame.sub')}</p>
        <Link className="btn btn-ico" to="/play/game"><Ico name="play" /><span>{t('pl.sheru')}</span></Link>
        <Link className="btn secondary btn-ico" to="/play/import"><Ico name="download" /><span>{t('gimport.title')}</span></Link>
        <button type="button" className="link-btn" onClick={() => setGame(SAMPLE_GAME)}>{t('review.sample')}</button>
      </div>
    );
  }
  return <Review game={game} />;
}

interface Row { grade: Grade; loss: number; mover: Colour; best: string; bestSan: string; reason: Reason | null; rushed: boolean }
/** `why`: a line played out on the board. `try`: you look for the better move yourself. */
type Mode =
  | { kind: 'why'; from: string; line: string[]; at: number; auto: boolean; head: 'them' | 'you' | 'better' | 'theirs'; first: Colour }
  | { kind: 'try'; i: number; state: 'ask' | 'checking' | 'wrong' | 'right' | 'shown'; uci?: string; hint?: boolean };

const MOOD: Record<Grade, Mood> = { brilliant: 'proud', great: 'proud', best: 'proud', book: 'calm', good: 'calm', inaccuracy: 'think', mistake: 'worry', miss: 'shock', blunder: 'shock' };

function Review({ game }: { game: FinishedGame }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const me = useProfile();
  const parsed = useMemo(() => parseGame(game.moves, game.start), [game]);
  const n = parsed.ucis.length;
  const you = game.you;
  const them: Colour = you === 'w' ? 'b' : 'w';
  const { seen: raw, state, stop, cost } = useChecked(parsed);
  const seen = useMemo(() => (state === 'running' ? raw : settle(raw, parsed.ucis, parsed.turns)), [raw, state, parsed]);
  const { data: book } = useOpenings();
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false); // the same position in other games
  // in the address, so the phone's own back gesture returns to the summary
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'coach' ? 'coach' : 'summary';
  const setView = (v: 'summary' | 'coach') => { if (v === view) return; if (v === 'coach') setParams({ view: v }); else void navigate(-1); };
  const [ply, setPly] = useState(0);
  const [peek, setPeek] = useState<number | null>(null); // the move under the mouse on the graph
  const [mode, setMode] = useState<Mode | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);

  const ready = state !== 'running';
  const rows = useMemo<Row[]>(() => {
    if (!ready) return [];
    const inBook = book && !game.start ? bookLength(parsed.ucis, book.lineById.values()) : 0;
    const out: Row[] = [];
    for (let i = 0; i + 1 < seen.length; i++) {
      const [fen, uci] = [parsed.fens[i], parsed.ucis[i]];
      const prev = i ? { uci: parsed.ucis[i - 1], loss: out[i - 1].loss } : undefined;
      const { grade, loss } = gradeMove(fen, uci, seen[i], seen[i + 1].score, i < inBook, prev);
      const best = seen[i].lines[0]?.uci ?? '';
      const slip = isSlip(grade) && !!best;
      out.push({
        grade, loss, mover: parsed.turns[i], best, bestSan: best ? sanOf(fen, best) : '', reason: slip ? reasonFor(fen, uci, best, seen[i + 1].lines[0]?.uci, (seen[i].score.mate ?? 0) * (parsed.turns[i] === 'w' ? 1 : -1) > 0) : null,
        rushed: isError(grade) && game.times?.[i] !== undefined && game.times[i] < RUSHED_S,
      });
    }
    return out;
  }, [ready, seen, parsed, book, game]);
  const phases = useMemo(() => phasesOf(parsed.fens), [parsed]);
  // what the review found is remembered, so the history and your statistics can show it
  useEffect(() => {
    if (state !== 'done' || !rows.length || game.start || game.botId === 'sample') return;
    const side = (s: Colour): SideNote => {
      const of = (p?: (typeof PHASES)[number]) => accuracyOf(p ? rows.filter((_, i) => phases[i] === p) : rows, s);
      return { all: of(), opening: of('opening'), middlegame: of('middlegame'), endgame: of('endgame') };
    };
    void saveReview(game, { w: side('w'), b: side('b') }, raw).catch(() => undefined);
  }, [state, rows, phases, game, raw]);
  /** Your mistakes with their positions, the same list the Mistakes page keeps. */
  const slips = useMemo(() => (ready ? readScan(game.moves, game.you, raw, game.times, game.start).slips : []), [ready, raw, game]);
  const errors = useMemo(() => rows.flatMap((r, i) => (r.mover === you && isError(r.grade) && r.best ? [i] : [])), [rows, you]);
  const ranked = useMemo(() => {
    const turn = (i: number) => swing(seen[i].score, seen[i + 1].score, you);
    return [...errors].sort((a, b) => turn(a) - turn(b));
  }, [errors, seen, you]);
  const moments = useMemo(() => rows.flatMap((r, i) => (isMoment(r, you) ? [i + 1] : [])), [rows, you]);

  const goTo = (p: number) => { setMode(null); setPeek(null); setPly(p); };
  const why = mode?.kind === 'why' ? mode : null;
  const tryer = mode?.kind === 'try' ? mode : null;
  const shown = Math.min(peek ?? ply, n);
  const row: Row | undefined = shown > 0 ? rows[shown - 1] : undefined;

  // arrow keys step through the game, or through the line being shown
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!d || e.defaultPrevented || e.target instanceof HTMLInputElement || view === 'summary') return;
      if (why) setMode({ ...why, auto: false, at: Math.max(0, Math.min(why.line.length, why.at + d)) });
      else if (!tryer) setPly((p) => Math.max(0, Math.min(n, p + d)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [n, view, why, tryer]);

  const num = (i: number) => `${Math.floor(i / 2) + 1}${parsed.turns[i] === 'w' ? '.' : '…'}`;
  const moveName = (i: number) => `${num(i)} ${parsed.sans[i]}`;
  const piece = (p: string) => t(`piece.${p}`);
  const reasonText = (r: Reason) => t(`reason.${r.key}`, { ...r.params, ...(r.params.piece ? { piece: piece(r.params.piece) } : {}), ...(r.params.attacker ? { attacker: piece(r.params.attacker) } : {}), ...(r.extra ? { what: t(r.extra.key, r.extra.params ?? {}) } : {}) });

  /** What Sheru says about move `i`, in one or two short sentences. */
  /** Said only when you moved much faster than the position asked for. */
  const quick = (i: number) => (rows[i]?.rushed && rows[i].mover === you ? t('rv.rushed', { count: Number(game.times![i].toFixed(1)) }) : '');

  function words(i: number): string {
    const r = rows[i];
    const s = seeMove(parsed.fens[i], parsed.ucis[i]);
    const mine = r.mover === you;
    const who = mine ? 'you' : 'them';
    if (r.reason) {
      const k = r.reason.key;
      if (!mine) return t(k === 'hang' ? 'rv.them.hang' : k === 'mate' ? 'rv.them.mate' : 'rv.them.other', { san: r.bestSan, piece: piece(r.reason.params.piece ?? 'p'), square: r.reason.params.square });
      return lookedRight(t, parsed.fens[i], parsed.ucis[i], reasonText(r.reason));
    }
    const name = r.grade === 'book' && book ? nameAt(book, parsed.ucis.slice(0, i + 1)) : null;
    if (name) return t('cm.book', { name });
    const did = s ? t(`cm.${who}.${s.did}`, { piece: piece(s.piece), square: s.square, taken: s.taken ? piece(s.taken) : '' }) : '';
    if (r.grade === 'brilliant' || r.grade === 'great') return t(`rv.say.${r.grade}.${who}`);
    return did;
  }

  function showWhy(i: number) {
    const r = rows[i];
    const reply = seen[i + 1].lines[0]?.pv ?? [];
    // a chance let go is best shown by playing it; anything else by what the other side does next
    const better = r.grade === 'miss' || r.reason?.key === 'mate' || !reply.length;
    const mine = r.mover === you;
    setMode({
      kind: 'why', at: 0, auto: true, from: parsed.fens[better ? i : i + 1], line: (better ? seen[i].lines[0].pv : reply).slice(0, 5),
      head: better ? (mine ? 'better' : 'theirs') : mine ? 'them' : 'you', first: better ? r.mover : r.mover === 'w' ? 'b' : 'w',
    });
  }
  const startTry = (i: number) => { setPly(i + 1); setPeek(null); setMode({ kind: 'try', i, state: 'ask' }); };

  async function onTry(uci: string) {
    if (!tryer) return;
    const { i } = tryer;
    if (uci === rows[i].best) return setMode({ ...tryer, state: 'right', uci });
    if (uci === parsed.ucis[i]) return setMode({ ...tryer, state: 'wrong', uci });
    const after = fenAfter(parsed.fens[i], uci);
    if (!after) return;
    setMode({ ...tryer, state: 'checking', uci });
    const loss = await cost(after, seen[i].score, you);
    // ignore the answer if you have moved on meanwhile
    setMode((m) => (m?.kind === 'try' && m.i === i && m.state === 'checking' && m.uci === uci ? { ...m, state: loss === null ? 'shown' : loss < OK_LOSS ? 'right' : 'wrong' } : m));
  }

  const startDrill = () => void navigate('/analyze/mistakes/drill', { state: { items: slips.map((slip) => ({ key: noteKey(game.moves, game.start), you, slip })) } });
  const nextMoment = moments.find((p) => p > ply);

  // ---------- the board ----------
  const whyFens = useMemo(() => {
    if (!why) return [];
    const out = [why.from];
    for (const u of why.line) out.push(fenAfter(out.at(-1)!, u) ?? out.at(-1)!);
    return out;
  }, [why]);
  const tried = tryer?.uci && (tryer.state === 'checking' || tryer.state === 'right') ? tryer.uci : null;
  const fen = why ? whyFens[why.at] : tryer ? (tried ? fenAfter(parsed.fens[tryer.i], tried)! : parsed.fens[tryer.i]) : parsed.fens[shown];
  const lastMove = why ? (why.at ? why.line[why.at - 1] : null) : tryer ? tried ?? parsed.ucis[tryer.i - 1] ?? null : shown ? parsed.ucis[shown - 1] : null;
  const highlights: Record<string, HighlightKind[]> = lastMove ? { [lastMove.slice(0, 2)]: ['last'], [lastMove.slice(2, 4)]: ['last'] } : {};
  const orientation = you === 'w' ? 'white' : 'black';
  const arrows: Arrow[] = [];
  const arrow = (u: string, a: Partial<Arrow>) => arrows.push({ from: u.slice(0, 2), to: u.slice(2, 4), ...a });
  if (why && why.at < why.line.length) {
    const side = why.at % 2 ? (why.first === 'w' ? 'b' : 'w') : why.first;
    arrow(why.line[why.at], side === you ? { tone: 'right' } : { tone: 'wrong', dashed: true });
  } else if (tryer?.state === 'shown') arrow(rows[tryer.i].best, { tone: 'right' });
  else if (!mode && row && isSlip(row.grade) && row.best && view !== 'summary') arrow(row.best, { tone: 'right' });
  const onSquare = why || !lastMove ? null : tryer ? (tryer.state === 'right' ? ('best' as Grade) : null) : row?.grade ?? null;
  const at = lastMove?.slice(2, 4) ?? 'a1';
  const [f, r] = ['abcdefgh'.indexOf(at[0]), Number(at[1]) - 1];
  const mark = onSquare ? { square: at, el: <SquareMark key={`${shown}-${onSquare}`} grade={onSquare} file={you === 'w' ? f : 7 - f} rank={you === 'w' ? r : 7 - r} /> } : undefined;

  // ---------- Sheru ----------
  const canWhy = !!row && isSlip(row.grade) && !!row.best;
  const big = ranked[0];
  const plyNo = why ? why.from.split(' ') : [];
  const lineSans = why ? why.line.map((u, i) => sanOf(whyFens[i], u)) : [];
  const lineNo = (i: number) => { const half = Number(plyNo[5]) * 2 + (plyNo[1] === 'b' ? 1 : 0) + i; return half % 2 ? (i ? '' : `${Math.floor(half / 2)}…`) : `${half / 2}.`; };
  const bubble = why ? (
    <CoachBubble mood="think">
      <p><strong>{t(`rv.line.${why.head}`)}</strong></p>
      <p className="rv-pv">{lineSans.map((s, i) => <button key={i} type="button" aria-current={why.at === i + 1} onClick={() => setMode({ ...why, auto: false, at: i + 1 })}>{lineNo(i)}{s}</button>)}</p>
    </CoachBubble>
  ) : tryer ? (
    <CoachBubble mood={tryer.state === 'right' ? 'proud' : tryer.state === 'wrong' ? 'worry' : 'think'}>
      <p><strong>{tryer.state === 'right' ? t(tryer.uci === rows[tryer.i].best ? 'review.tryRight' : 'rv.tryAlso', { san: sanOf(parsed.fens[tryer.i], tryer.uci!) })
        : tryer.state === 'shown' ? t('rv.answer', { san: rows[tryer.i].bestSan })
        : tryer.state === 'wrong' ? t(tryer.uci === parsed.ucis[tryer.i] ? 'md.same' : 'review.tryWrong')
        : t('rv.tryQ', { san: moveName(tryer.i) })}</strong></p>
      {tryer.hint && (tryer.state === 'ask' || tryer.state === 'wrong') && <p>{t('hint.piece', { piece: piece(new Chess(parsed.fens[tryer.i]).get(rows[tryer.i].best.slice(0, 2) as never)?.type ?? 'p'), from: rows[tryer.i].best.slice(0, 2) })}</p>}
    </CoachBubble>
  ) : row ? (
    <CoachBubble mood={row.mover === you ? MOOD[row.grade] : isSlip(row.grade) ? 'proud' : 'calm'}>
      <p>
        <span className="sr-only">{moveName(shown - 1)}. {quick(shown - 1)} </span>
        <MoveBadge grade={row.grade} size={18} />{row.grade !== 'book' && <strong>{t('rv.word', { grade: t(`grade.${row.grade}`) })}</strong>} {words(shown - 1)}
      </p>
    </CoachBubble>
  ) : (
    <CoachBubble mood="calm"><p>{state === 'failed' ? t('review.fail') : state === 'stopped' && shown ? t('rv.stopped') : shown ? moveName(shown - 1) : t('rv.begin')}</p></CoachBubble>
  );

  const actions = tryer && tryer.state !== 'right' && tryer.state !== 'shown' ? (
    <>
      <Act icon="bulb" label={t('game.hint')} disabled={tryer.hint} onClick={() => setMode({ ...tryer, hint: true })} />
      <Act icon="eye" label={t('review.tryShow')} onClick={() => setMode({ ...tryer, state: 'shown', uci: undefined })} />
      <Act icon="fwd" label={t('rv.skip')} onClick={() => setMode(null)} />
    </>
  ) : (
    <>
      <Act icon="lupa" label={t('rv.showWhy')} disabled={!tryer && !canWhy} onClick={() => showWhy(tryer ? tryer.i : shown - 1)} />
      <Act icon="redo" label={t('rv.retry')} disabled={!tryer && !(canWhy && row!.mover === you)} onClick={() => startTry(tryer ? tryer.i : shown - 1)} />
      <Act icon={nextMoment ? 'fwd' : 'tick'} label={t(nextMoment ? 'rv.next' : 'rv.finish')} onClick={() => (nextMoment ? goTo(nextMoment) : (goTo(ply), setView('summary')))} />
    </>
  );

  const items: MoveItem[] = parsed.sans.map((san, i) => ({
    san, time: game.times?.[i], rushed: rows[i]?.rushed,
    mark: rows[i] && rows[i].grade !== 'good' && rows[i].grade !== 'best' && rows[i].grade !== 'book' ? <MoveBadge grade={rows[i].grade} size={17} /> : undefined,
  }));
  const oppName = game.opponent ?? t(`bot.${game.botId}`, { defaultValue: game.botId });
  const graph = seen.length > 0 && (
    <EvalGraph
      scores={seen.map((s) => s.score)} total={n + 1} at={Math.min(ply, n)} marks={rows.flatMap((x, i) => (isSlip(x.grade) || x.grade === 'brilliant' || x.grade === 'great' ? [{ ply: i + 1, grade: x.grade }] : []))}
      name={(p) => (p ? moveName(p - 1) : t('review.start'))} onAt={goTo} onHover={(p) => setPeek(mode ? null : p)} onOpen={view === 'summary' && ready ? () => setView('coach') : undefined}
    />
  );
  const here = tryer ? tryer.i : shown;

  // a line being shown, or a move being tried, is measured from the position it starts at
  const barScoreAt = why ? parsed.fens.indexOf(why.from) : tryer ? tryer.i : shown;
  const board = (
    <div className="board-eval">
      <EvalBar score={seen[barScoreAt]?.score} flip={you === 'b'} />
      <Board
        fen={fen} orientation={orientation} highlights={highlights} arrows={arrows} mark={mark}
        interactive={!!tryer && (tryer.state === 'ask' || tryer.state === 'wrong')} onMove={(u) => void onTry(u)}
      />
    </div>
  );
  const back = view === 'summary' ? undefined : () => { goTo(ply); setView('summary'); };
  const playOn = () => void navigate(`/play/game?level=${sheruLevel(game.botRating || 1000)}&fen=${encodeURIComponent(parsed.fens[here])}`);

  if (view === 'coach') {
    // the same screen as the famous games: players at their sides of the board, Sheru below, the choices, the graph, one row of buttons
    const from = shown - 1;
    const mover = row?.mover;
    /** A player at their own side of the board; the one who just moved has the move written at the end of their row. */
    const who = (c: Colour) => {
      const mine = c === you, otb = game.botId === 'otb';
      const colour = t(c === 'w' ? 'game.white' : 'game.black');
      const name = otb ? colour : mine ? game.player ?? (me.name || t('game.you')) : oppName;
      const moved = !why && !tryer && mover === c;
      return (
        <div className={`mg-who ${c}${moved ? ' on' : ''}`}>
          <span className="face">{!mine && game.botId === 'sheru' ? <img className="sheru-av" src={SHERU_IMG} alt="" width="32" height="32" /> : mine && !game.player && !otb ? <Avatar avatar={me.avatar} size={31} /> : <span className="avatar"><Icon name="ghoda" size={22} width={2.8} /></span>}</span>
          <strong>{name}</strong>{!mine && !otb && game.botRating > 0 && <span className="muted small num">{game.botRating}</span>}
          {moved && quick(from) && <span className="rv-quick small num" title={quick(from)} aria-hidden="true"><Icon name="clock" size={18} />{t('rv.seconds', { s: Number(game.times![from].toFixed(1)) })}</span>}
          {moved && row && (
            <span className="mg-move" aria-hidden="true">
              {moveName(from)}<span className="muted num">{formatScore(seen[shown].score)}</span>
            </span>
          )}
        </div>
      );
    };
    // the two best moves of the position; the one that was played stands on its player's row
    const choices = row ? seen[from].lines.slice(0, 2) : [];
    const played = row ? parsed.ucis[from] : '';
    const playing = (uci: string) => !!why && why.line[0] === uci && why.from === parsed.fens[from];
    const theme = row && mover === you && row.reason ? THEME_OF[row.reason.key] : undefined;
    const pickChoice = (c: (typeof choices)[number]) => {
      if (c.uci === played) return why ? setMode(null) : showWhy(from);
      setMode({ kind: 'why', at: 0, auto: true, from: parsed.fens[from], line: c.pv.slice(0, 5), head: mover === you ? 'better' : 'theirs', first: mover! });
    };
    const options = (label: string, icon: IconName, run: () => void, disabled?: boolean) => <OptRow key={label} icon={icon} label={label} disabled={disabled} onClick={() => { setMenu(false); run(); }} />;
    return (
      <div className="game an mg rv-coach" style={{ ['--chrome' as string]: '392px' }} ref={root}>
        <TopBack to="/play/history" gesture onBack={back} title={t('rv.title')} />
        <div className="game-grid">
          <div className="game-board">{who(them)}{board}{who(you)}</div>
          <aside className="side game-side">
            <div className="side-body">
              <div className="mg-talk">
                {bubble}
                {!tryer && choices.length > 0 && (
                  <div className="rv-opts">
                    <ol className="mg-alts" aria-label={t('lib.choices')}>
                      {choices.map((c, i) => (
                        <li key={c.uci}>
                          <button type="button" className={c.uci === played ? 'was' : ''} aria-pressed={playing(c.uci)} title={[!i && t('lib.bestMove'), c.uci === played && t('lib.playedMove')].filter(Boolean).join(', ') || undefined} onClick={() => pickChoice(c)}>
                            {!i && <MoveBadge grade="best" size={16} />}<strong>{sanOf(parsed.fens[from], c.uci)}</strong><b className="num">{formatScore(c.score)}</b>
                          </button>
                        </li>
                      ))}
                    </ol>
                    {canWhy && <Ctl icon="lupa" label={t('rv.showWhy')} on={!!why && !choices.some((c) => playing(c.uci))} onClick={() => (why ? setMode(null) : showWhy(from))} />}
                    {canWhy && mover === you && <Ctl icon="redo" label={t('rv.retry')} onClick={() => startTry(from)} />}
                  </div>
                )}
              </div>
              {!tryer && <div className="rv-slot">{graph}</div>}
              {!game.start && <div className="wide-only"><OpeningRow moves={parsed.ucis.slice(0, shown)} /></div>}
              <MoveList moves={items} current={shown > 0 ? shown - 1 : undefined} onPick={(i) => goTo(i + 1)} followEnd={false} label={t('game.moves')} empty={t('game.noMoves')} />
            </div>
            <div className="side-foot">
              {tryer
                ? <div className="acts">{actions}</div>
                : why
                  // the same buttons drive the line while it is shown; it plays by itself until you take over
                  ? <PlayCtls key={`why${why.auto}`} auto={why.auto} n={why.line.length} at={why.at} onAt={(at) => setMode({ ...why, at })} end={<Ctl icon="back" label={t('rv.done')} onClick={() => setMode(null)} />} onMenu={() => setMenu(true)} />
                  : <PlayCtls key="game" n={n} at={ply} onAt={goTo} end={<Ctl icon="sparkle" label={t('rv.next')} disabled={!nextMoment} onClick={() => nextMoment && goTo(nextMoment)} />} onMenu={() => setMenu(true)} />}
            </div>
          </aside>
        </div>
        {menu && (
          <Sheet title={t('gm.options')} onClose={() => setMenu(false)}>
            <div className="list-rows">
              {options(t('rv.showWhy'), 'lupa', () => showWhy(shown - 1), !canWhy)}
              {options(t('rv.retry'), 'redo', () => startTry(shown - 1), !(canWhy && mover === you))}
              {theme && options(t('rv.train', { theme: t(`ptheme.${theme}`) }), THEME_ICON[theme], () => void navigate(`/train/${theme}`))}
              {options(t('rv.playOn', { n: Math.floor(here / 2) + 1 }), 'bot', playOn)}
              {slips.length > 0 && options(t('rv.fixN', { count: slips.length }), 'talwar', startDrill)}
              {options(t('lib.masters'), 'kitaab', () => setMore(true))}
              {options(t('lib.board'), 'board', () => void navigate('/train/analysis', { state: { start: parsed.fens[0], moves: parsed.ucis, at: here, from: `/play/review?${params}` } satisfies Brought }))}
              {options(t('rv.finish'), 'tick', () => { goTo(ply); setView('summary'); })}
            </div>
          </Sheet>
        )}
        {more && <OtherGames fen={parsed.fens[here]} from={`/play/review?${params}`} onClose={() => setMore(false)} />}
      </div>
    );
  }

  return (
    <div className="game rv rv-summary" style={{ ['--chrome' as string]: '326px' }} ref={root}>
      <TopBack to="/play/history" gesture title={t('rv.title')} />
      <div className="game-grid">
        <div className="game-board">
          {board}
        </div>
        <aside className="side game-side">
              <div className="side-body">
                {state === 'running' ? (
                  <div className="rv-run" role="status">
                    <CoachBubble mood="think"><p>{t('review.analysing', { n: Math.min(seen.length + 1, n + 1), total: n + 1 })}</p><div className="bar"><i style={{ width: `${Math.round((seen.length / (n + 1)) * 100)}%` }} /></div></CoachBubble>
                  </div>
                ) : (
                  <CoachBubble mood={state !== 'done' ? 'worry' : errors.length ? 'think' : 'proud'}>
                    <p>{state === 'failed' ? t('review.fail') : state === 'stopped' ? t('rv.stopped') : big === undefined ? t('rv.clean') : t('rv.big', { what: t(`moment.${momentKey(rows[big].reason!.key, rows[big].reason!.params.piece)}`), n: Math.floor(big / 2) + 1 })}</p>
                  </CoachBubble>
                )}
                {graph}
                <Scoreboard
                  rows={rows} done={state === 'done'} you={you} them={them} phases={phases} game={game}
                  names={game.botId === 'otb' ? [t('game.white'), t('game.black')] : [game.player ?? (me.name || t('game.you')), oppName]} faces={[game.player ? <span key="y" className="avatar"><Icon name="ghoda" size={24} width={2.8} /></span> : <Avatar key="y" avatar={me.avatar} size={32} />, game.botId === 'sheru' ? <img key="s" className="sheru-av" src={SHERU_IMG} alt="" width="32" height="32" /> : <span key="t" className="avatar"><Icon name="ghoda" size={24} width={2.8} /></span>]}
                >
                  {ranked.length > 0 && (
                    <div className="panel rv-moments">
                      {ranked.slice(0, 5).map((i, k) => (
                        <button key={i} type="button" className="panel-row row-btn" onClick={() => { goTo(i + 1); setView('coach'); }}>
                          <span className="muted num small">#{k + 1}</span>
                          <MoveBadge grade={rows[i].grade} size={26} />
                          <span className="grow"><strong>{moveName(i)}</strong><span className="muted small">{t(`moment.${momentKey(rows[i].reason!.key, rows[i].reason!.params.piece)}`)}</span></span>
                          <b className="num rv-minus">{swing(seen[i].score, seen[i + 1].score, you).toFixed(1)}</b>
                        </button>
                      ))}
                    </div>
                  )}
                </Scoreboard>
              </div>
              <div className="side-foot">
                {state === 'running'
                  ? <button type="button" className="btn secondary" onClick={stop}>{t('review.cancel')}</button>
                  : (
                    <div className={slips.length ? 'grid2' : ''}>
                      <button type="button" className={`btn btn-ico${slips.length ? ' secondary' : ''}`} style={{ width: '100%' }} onClick={() => { goTo(0); setView('coach'); }}><Ico name="play" /><span>{t('rv.start')}</span></button>
                      {slips.length > 0 && <button type="button" className="btn btn-ico" onClick={startDrill}><Ico name="target" /><span>{t('rv.fixN', { count: slips.length })}</span></button>}
                    </div>
                  )}
              </div>
        </aside>
      </div>
    </div>
  );
}

/** Both players side by side: accuracy, a rough rating, each phase, and how many moves of each kind. */
function Scoreboard({ rows, done, you, them, phases, game, names, faces, children }: {
  rows: Row[]; done: boolean; you: Colour; them: Colour; phases: (typeof PHASES)[number][]; game: FinishedGame; names: [string, string]; faces: [ReactNode, ReactNode]; children?: ReactNode;
}) {
  const { t } = useTranslation();
  const pts = (s: Colour) => (game.result === '1/2-1/2' ? '½' : game.result === '1-0' ? (s === 'w' ? '1' : '0') : game.result === '0-1' ? (s === 'b' ? '1' : '0') : '');
  const pct = (list: Row[], s: Colour) => { const a = accuracyOf(list, s); return a === null || !done ? null : a; };
  const cell = (x: number | null, suffix = '%') => (x === null ? <span className="muted">·</span> : `${x}${suffix}`);
  const like = [you, them].map((s) => (done ? playsLike(rows, s) : null));
  return (
    <>
      <div className="rv-table">
        <span />
        {[you, them].map((s, k) => <span key={s} className={`rv-who c${k}`}>{faces[k]}<strong>{names[k]}</strong></span>)}
        <span>{t('review.accuracy')}</span>
        {[you, them].map((s, k) => <span key={s} className={`c${k}`}><b className="rv-acc num">{cell(pct(rows, s))}</b></span>)}
        {pts(you) && <><span>{t('rv.result')}</span>{[you, them].map((s, k) => <b key={s} className={`num c${k}`}>{pts(s)}</b>)}</>}
        {(like[0] ?? like[1]) !== null && <><span title={t('rv.like.sub')}>{t('rv.like')}</span>{like.map((x, k) => <b key={k} className={`num c${k}`} title={t('rv.like.sub')}>{x === null ? cell(null) : `~${x}`}</b>)}</>}
      </div>
      {children}
      {done && (
        <div className="rv-table">
          {PHASES.filter((p) => rows.some((_, i) => phases[i] === p)).map((p) => {
            const list = rows.filter((_, i) => phases[i] === p);
            const grade = (s: Colour, k: number) => {
              const x = pct(list, s);
              return <b className={`num c${k}`}>{x === null ? cell(null) : <><i className={`rv-lamp ${x >= 85 ? 'hi' : x >= 65 ? 'mid' : 'lo'}`} aria-hidden="true" />{x}%</>}</b>;
            };
            return <div key={p} className="rv-tr"><span>{t(`rv.phase.${p}`)}</span>{grade(you, 0)}<span className="mid"><Icon name={THEME_ICON[p]} size={22} /></span>{grade(them, 1)}</div>;
          })}
          {GRADES.filter((g) => rows.some((x) => x.grade === g)).map((g) => {
            const count = (s: Colour, k: number) => { const c = rows.filter((x) => x.mover === s && x.grade === g).length; return <b className={`num c${k}${c ? '' : ' muted'}`}>{c}</b>; };
            return <div key={g} className="rv-tr"><span>{t(`grade.${g}`)}</span>{count(you, 0)}<span className="mid"><MoveBadge grade={g} size={22} /></span>{count(them, 1)}</div>;
          })}
        </div>
      )}
    </>
  );
}
