import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess, type Square } from 'chess.js';
import { Board, type BoardProps } from '../chess/Board';
import { fenAfter, playUci, sanOf } from '../chess/moves';
import { Bubble } from '../ui/Stage';
import { TopBack } from '../ui/TopBack';
import { Sheet } from '../ui/Sheet';
import { Waiting } from '../ui/Waiting';
import { Ico } from '../ui/Ico';
import { EvalGraph, MoveBadge, SquareMark } from './reviewParts';
import { Ctl, MoveList, OptRow, PlayCtls, lastMarks } from './gameParts';
import { OtherGames } from './OtherGames';
import type { Brought } from './Analysis';
import { GameIntro } from './GameIntro';
import { useLines } from '../engine/useLines';
import { formatScore, scoreToCp, toWhite, winPercent, type Score } from '../engine/score';
import { OK_LOSS, type Grade } from '../engine/grade';
import { findGame, loadShelves, type MasterGame as Game } from '../library/library';
import { nameOf, shortName } from '../library/players';
import { Face, Flag } from '../library/Person';
import { guessPlies, guessPoints, ideaChoices, slips } from '../library/guess';
import { greatById, notesOf, plyOf, type Idea } from '../content/greats';
import { loadChoices, loadGreatText, type GreatText } from '../content/greatsText';
import { useOpenings } from '../openings/useOpenings';
import { usePrefs } from '../prefs/prefs';
import { useThinking } from '../ui/useThinking';
import { finishStep } from '../coach/steps';
import { CoachNext } from '../coach/CoachNext';
import { db } from '../progress/db';

/** Back to the list the game was opened from. */
function useHome(): string {
  const state = useLocation().state as { from?: string } | null;
  const [home] = useState(() => state?.from ?? '/analyze/classics'); // guessing and stepping replace the address, and its state with it
  return home;
}
const onPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 639px)').matches;
const cpScore = (cp: number): Score => (Math.abs(cp) > 9000 ? { mate: Math.sign(cp) * (10000 - Math.abs(cp)) || Math.sign(cp) } : { cp });
/** A move that could have been played, how it goes on, and White's score after it. */
interface Choice { line: string[]; cp: number }
const NOTHING: Choice[] = [];
const moveNo = (ply: number) => `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'}`;
/** One master game: the story of a famous one, the engine's view of any other, or a turn at guessing the moves yourself. */
export default function MasterGame({ id }: { id: string }) {
  const { t } = useTranslation();
  const home = useHome();
  const [game, setGame] = useState<Game | null | undefined>(undefined);
  useEffect(() => {
    let gone = false;
    findGame(id).then((g) => !gone && setGame(g), () => !gone && setGame(null));
    return () => { gone = true; };
  }, [id]);
  if (game) return <Viewer key={id} game={game} home={home} />;
  return (
    <section className="page">
      <TopBack to={home} title={t('classic.title')} />
      {game === undefined ? <Waiting rows={5} /> : <p className="muted center" role="status">{t(navigator.onLine ? 'lib.gone' : 'lib.offline')}</p>}
    </section>
  );
}

function Viewer({ game, home }: { game: Game; home: string }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const pushed = !!(useLocation().state as { pushed?: boolean } | null)?.pushed; // guessing was entered from this screen
  const [params, setParams] = useSearchParams();
  const great = greatById(game.id);
  const notes = great && notesOf(game.id);
  const [text, setText] = useState<GreatText | null>(null);
  useEffect(() => {
    if (great) void loadGreatText(i18n.language).then((all) => setText(all[great.id]));
  }, [great, i18n.language]);
  const [stored, setStored] = useState<Choice[][] | null>(null);
  useEffect(() => {
    if (great) void loadChoices().then((all) => setStored(all[great.id].map((c) => c.map((x) => { const [line, cp] = x.split('|'); return { line: line.split(','), cp: Number(cp) }; }))));
  }, [great]);
  const { data: book } = useOpenings();
  const thinking = useThinking();

  const { fens, sans, took } = useMemo(() => {
    const c = new Chess();
    const f = [c.fen()];
    const s: string[] = [];
    const k: (string | undefined)[] = []; // where a piece was just taken, so the next move can be a taking back
    for (const u of game.moves) { const m = playUci(c, u); if (!m) break; s.push(m.san); k.push(m.captured && m.to); f.push(c.fen()); }
    return { fens: f, sans: s, took: k };
  }, [game]);
  const n = sans.length;
  const hero = notes?.hero ?? (game.result === 'b' ? 'b' : 'w');
  const [at, setAt] = useState(() => Math.min(n, Math.max(0, Number(params.get('at')) || 0)));
  const [side, setSide] = useState<'w' | 'b'>(hero);
  const saver = usePrefs().dataSaver;
  const [wanted, setOn] = useState<boolean | null>(null);
  const on = !great && (wanted ?? !saver); // the engine: the famous games come with its answers
  const [alt, setAlt] = useState<{ i: number; step: number } | null>(null); // looking at a move that was not played
  const goTo = (ply: number) => { setAlt(null); setAt(ply); };
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false); // the same position in other games
  const [quote, setQuote] = useState(false); // a player's own words, which a phone shows on a tap
  const [scan, setScan] = useState<{ cp: number[]; best: string[] } | null>(null); // a game nobody has scored yet
  const guessing = params.get('mode') === 'guess';
  const [asked, setAsked] = useState<number | null>(null); // a move just guessed, whose alternatives are wanted
  const lines = useLines(fens[guessing ? asked ?? 0 : Math.max(0, at - 1)], guessing ? !great && asked !== null : on && at > 0, 3, 500);
  const { get, stops } = lines;

  // it also reads the whole game once, for the graph and the slips
  const scoring = on && !guessing;
  useEffect(() => {
    if (!scoring) return;
    let gone = false;
    void (async () => {
      const cp: number[] = [], best: string[] = [];
      for (const fen of fens) {
        if (gone) return;
        const c = new Chess(fen);
        if (c.isGameOver()) { cp.push(c.isCheckmate() ? (c.turn() === 'w' ? -10000 : 10000) : 0); best.push(''); }
        else {
          let l, cuts;
          // a search cut short by a step is not worth keeping
          do { cuts = stops.current; [l] = await get().search(fen, { movetime: 250, nodes: 60000 }); if (gone) return; } while (cuts !== stops.current);
          cp.push(scoreToCp(toWhite(l.score, c.turn()))); best.push(l.uci);
        }
        if (cp.length % 6 === 0 || cp.length === fens.length) setScan({ cp: [...cp], best: [...best] });
      }
    })().catch(() => undefined);
    return () => { gone = true; };
    // `get` always answers with the same engine
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoring, fens]);

  const cp = great?.cp ?? scan?.cp;
  const best = useMemo(() => great?.best.split(' ') ?? scan?.best, [great, scan]);
  const marks = useMemo(() => {
    const told = (notes?.moments ?? []).map((m) => ({ ply: plyOf(m.at), grade: m.grade as Grade }));
    return [...told, ...slips(cp ?? []).filter((s) => !told.some((m) => m.ply === s.ply))].sort((a, b) => a.ply - b.ply);
  }, [notes, cp]);

  const choices = (great ? stored?.[at - 1] : lines.rows) ?? NOTHING;
  const line = alt && at > 0 ? choices[alt.i]?.line : undefined;
  const step = (d: number) => {
    if (line && alt) setAlt(alt.step + d < 1 ? null : { ...alt, step: Math.min(line.length, alt.step + d) });
    else goTo(Math.max(0, Math.min(n, at + d)));
  };
  const onStep = useRef(step);
  useEffect(() => { onStep.current = step; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (d && !e.defaultPrevented && !(e.target instanceof HTMLInputElement)) onStep.current(d);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // the players' names stand beside the board, so the title says which game it was
  const [event, setEvent] = useState<string | null>(null);
  useEffect(() => {
    if (!great) void loadShelves().then((all) => { const s = all.find((x) => x.id === game.id.split('.')[0]); setEvent(s ? (s.kind === 'event' ? s.title : t(`lib.kind.${s.kind}`)) : ''); }, () => setEvent(''));
  }, [great, game, t]);
  const title = !great && event === null ? '' : [great ? text?.title : event, game.year].filter(Boolean).join(', ');
  const label = (ply: number) => `${moveNo(ply)} ${sans[ply - 1]}`;
  const phone = onPhone();
  // phones have no title bar: the players and the game's name are shown over the board as it opens
  const [intro, setIntro] = useState(() => !params.get('at') && !guessing);
  const skip = useCallback(() => setIntro(false), []);
  if (guessing) {
    return <Guess game={game} fens={fens} took={took} side={side} title={title} text={text} cp={great?.cp} best={great && best} get={get} choicesAt={(ply) => (great ? stored?.[ply] : ply === asked ? lines.rows : undefined) ?? NOTHING} onAsk={setAsked}
      onBack={(ply) => { goTo(ply); if (pushed) void navigate(-1); else setParams({ g: game.id }, { replace: true }); }} />;
  }

  const moment = notes?.moments.find((m) => plyOf(m.at) === at);
  const own = notes?.words?.find((w) => plyOf(w.at) === at);
  const next = marks.find((m) => m.ply > at);
  const from = at - 1; // the position the move was chosen in
  const played = game.moves[from];
  const top = great ? best?.[from] : lines.rows[0]?.uci ?? best?.[from]; // the longer look at this one move wins
  const mark = marks.find((m) => m.ply === at && (great || top !== played));
  const white = at % 2 === 1;
  const player = shortName(white ? game.white : game.black);
  /** Whether White's score `now` is clearly worse than `was` for the player to move. */
  const worse = (was: number, now: number) => (winPercent(was) - winPercent(now)) * (white ? 1 : -1) >= OK_LOSS;
  const about = (uci: string, reply: string | undefined, then: string | undefined, slip: boolean) => thinking.idea(fens[from], uci, { took: took[from - 1], next: reply, later: then, slip });

  const words = own && text?.words?.[own.at] && <p className="mg-own"><b>{t('lib.own', { name: shortName(own.by) })}</b> {text.words[own.at]} <a href={own.url} target="_blank" rel="noreferrer">{own.from}</a></p>;
  let says: ReactNode, spoken: string;
  let move: ReactNode; // the move itself, shown beside the name of the player who made it
  if (at === 0) {
    // a phone has room for why the game matters, not both plans too
    spoken = great ? `${text?.why ?? ''}${phone ? '' : `${text?.white ?? ''}${text?.black ?? ''}`}` : t('lib.hello');
    says = great ? text && <><p>{text.why}</p>{!phone && <><p><b>{shortName(game.white)}:</b> {text.white}</p><p><b>{shortName(game.black)}:</b> {text.black}</p></>}</> : <p>{spoken}</p>;
  } else if (line && alt) {
    spoken = about(line[0], line[1], line[2], worse(choices[0].cp, choices[alt.i].cp))[0];
    const c = new Chess(fens[from]);
    const rest = line.map((u) => playUci(c, u)?.san).slice(1).join(' ');
    says = (
      <>
        <strong className="mg-at">{moveNo(at)} {sanOf(fens[from], line[0])}<span className="muted">{t('lib.instead', { san: sans[from] })}</span></strong>
        <p>{spoken}</p>
        {rest && <p>{t('lib.goes', { line: rest })}</p>}
      </>
    );
  } else {
    // what the move cost the player who made it, in winning chances
    const lost = cp?.[at] === undefined ? 0 : (winPercent(cp[from]) - winPercent(cp[at])) * (white ? 1 : -1);
    const slip = lost >= OK_LOSS && !!top && top !== played;
    const opening = book?.nameByPrefix.get(game.moves.slice(0, at).join(' '));
    const grade: Grade | null = mark?.grade ?? (opening ? 'book' : top === played ? 'best' : slip ? 'inaccuracy' : cp?.[at] !== undefined ? 'good' : null);
    const told = moment && text?.m[moment.at];
    const idea = [...(opening ? [t('lib.opening', { name: opening })] : []), ...about(played, game.moves[at], game.moves[at + 1], slip || cp?.[at] === undefined)].slice(0, 2);
    const missed = slip && top ? thinking.slip(fens[from], played, top, lost >= 10 && best?.[at] ? sanOf(fens[at], best[at]) : undefined) : undefined;
    // one thought on a phone: what went wrong if something did, otherwise what the move was for
    const rest = (phone ? [missed ?? idea[0]] : [...idea, ...(missed ? [missed] : [])]).join(' ');
    spoken = (told ?? rest) + (own && !phone ? text?.words?.[own.at] ?? '' : '');
    move = <>{grade && grade !== 'best' && <MoveBadge grade={grade} size={18} />}{label(at)}{cp?.[at] !== undefined && <span className="muted num">{formatScore(cpScore(cp[at]))}</span>}</>;
    says = (
      <>
        <span className="visually-hidden">{label(at)}</span>
        <p>{told ?? (missed || opening ? rest : <><b>{t('lib.idea', { name: player })}</b> {rest}</>)}</p>
        {own && text?.words?.[own.at] && (phone
          ? <button type="button" className="link-btn small" onClick={() => setQuote(true)}>{t('lib.own', { name: shortName(own.by) })} ›</button>
          : words)}
      </>
    );
  }
  const slipped = !line && mark && (mark.grade === 'blunder' || mark.grade === 'mistake') ? top : undefined;
  const shownLine = line?.slice(0, alt!.step);
  const fen = shownLine ? shownLine.reduce((f, u) => fenAfter(f, u) ?? f, fens[from]) : fens[at];
  return (
    <Frame home={home} title={title} game={game} side={side} moved={at ? (white ? 'w' : 'b') : undefined} over={at === n} move={move}
      board={{ fen, arrows: slipped ? [{ from: slipped.slice(0, 2) as Square, to: slipped.slice(2, 4) as Square, tone: 'right' }] : [], highlights: lastMarks(shownLine?.at(-1) ?? played), interactive: false, mark: !line && mark ? badge(played, mark.grade, side) : undefined }}
      foot={line && alt
        ? <PlayCtls key="alt" n={line.length} at={alt.step} onAt={(x) => (x ? setAlt({ ...alt, step: x }) : setAlt(null))} end={<Ctl icon="back" label={t('lib.backToGame')} onClick={() => setAlt(null)} />} onMenu={() => setMenu(true)} />
        : <PlayCtls key="game" n={n} at={at} onAt={goTo} wait={Math.min(9000, 1400 + 40 * spoken.length)} end={<Ctl icon="sparkle" label={t('lib.next')} disabled={!next} onClick={() => next && goTo(next.ply)} />} onMenu={() => setMenu(true)} />}
    >
      <div className={`mg-talk${phone && (own || spoken.length > 110) ? ' mg-long' : ''}`}>
        <Bubble live>{says}</Bubble>
        {at > 0 && (lines.failed ? <p className="status bad" role="status">{t('analysis.fail')}</p>
          : (great || on) && <Choices fen={fens[from]} played={played} best={top} choices={choices} open={alt?.i} why={(c) => about(c.line[0], c.line[1], c.line[2], worse(choices[0].cp, c.cp))[0]} onPick={(i) => setAlt(alt?.i === i ? null : { i, step: 1 })} />)}
      </div>
      {(great || on) && <EvalGraph scores={Array.from({ length: n + 1 }, (_, i) => cpScore(cp?.[i] ?? 0))} total={n + 1} at={at} marks={marks} name={(p) => (p ? label(p) : t('lib.start'))} onAt={goTo} onHover={() => undefined} />}
      <MoveList moves={sans.map((san) => ({ san }))} label={t('game.moves')} current={at ? from : undefined} onPick={(i) => goTo(i + 1)} followEnd={false} />
      {menu && (
        <Sheet title={t('gm.options')} onClose={() => setMenu(false)}>
          <div className="list-rows">
            <OptRow icon="help" label={t('lib.guess')} onClick={() => { setMenu(false); setIntro(false); setParams({ g: game.id, mode: 'guess' }, { state: { pushed: true } }); }} />
            {!great && <OptRow icon="evalbar" label={t(on ? 'eval.hide' : 'eval.show')} onClick={() => { setMenu(false); setAlt(null); setOn(!on); }} />}
            <OptRow icon="board" label={t('lib.board')} onClick={() => navigate('/train/analysis', { state: { start: fens[0], moves: game.moves, at, from: `/analyze/classics?g=${game.id}&at=${at}`, tags: { White: nameOf(game.white), Black: nameOf(game.black), Date: `${game.year}.??.??`, Result: game.result === 'w' ? '1-0' : game.result === 'b' ? '0-1' : '1/2-1/2' } } satisfies Brought })} />
            <OptRow icon="kitaab" label={t('lib.masters')} onClick={() => { setMenu(false); setMore(true); }} />
            <OptRow icon="talwar" label={t('lib.play')} disabled={at === n} onClick={() => navigate(`/play/game?fen=${encodeURIComponent(fen)}`)} />
            <OptRow icon="flip" label={t('gm.flip')} onClick={() => { setMenu(false); setSide(side === 'w' ? 'b' : 'w'); }} />
          </div>
        </Sheet>
      )}
      {intro && at === 0 && <GameIntro white={game.white} black={game.black} year={Number(game.year) || undefined} title={(great ? text : event !== null) ? title : ''} onDone={skip} />}
      {quote && own && <Sheet title={shortName(own.by)} onClose={() => setQuote(false)}>{words}</Sheet>}
      {more && <OtherGames fen={fen} from={`/analyze/classics?g=${game.id}&at=${at}`} onClose={() => setMore(false)} />}
    </Frame>
  );
}

/** What could have been played, best first: a tap shows it on the board. A phone has room for the moves alone; a computer also says what each is for. */
function Choices({ fen, played, best, choices, open, why, onPick }: { fen: string; played: string; best?: string; choices: Choice[]; open?: number; why: (c: Choice) => string | undefined; onPick: (i: number) => void }) {
  const { t } = useTranslation();
  return (
    <ol className="mg-alts" aria-label={t('lib.choices')}>
      {[0, 1, 2].map((i) => {
        const c = choices[i];
        if (!c) return <li key={i} className="none" />;
        const was = c.line[0] === played, first = c.line[0] === best;
        return (
          <li key={i}>
            <button type="button" className={was ? 'was' : ''} aria-pressed={open === i} title={[first && t('lib.bestMove'), was && t('lib.playedMove')].filter(Boolean).join(', ') || undefined} onClick={() => onPick(i)}>
              {first && <MoveBadge grade="best" size={16} />}<strong>{sanOf(fen, c.line[0])}</strong><b className="num">{formatScore(cpScore(c.cp))}</b><span>{was ? t('lib.playedMove') : why(c)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function badge(uci: string, grade: Grade, side: 'w' | 'b') {
  const square = uci.slice(2, 4) as Square;
  const f = square.charCodeAt(0) - 97, r = Number(square[1]) - 1;
  return { square, el: <SquareMark grade={grade} file={side === 'w' ? f : 7 - f} rank={side === 'w' ? r : 7 - r} /> };
}

/** The board with everything said about it beside it, the same in both ways of using a game. */
function Frame({ home, title, game, side, moved, move, over, board, onBack, children, foot }: { home?: string; title: string; game: Game; side: 'w' | 'b'; /** Who made the move being shown. */ moved?: 'w' | 'b'; /** That move, written at the end of their row. */ move?: ReactNode; over: boolean; board: BoardProps; onBack?: () => void; children: ReactNode; foot: ReactNode }) {
  const { t } = useTranslation();
  /** A player at their own side of the board. The ring round the photo is the colour they play; the score waits for the end. */
  const who = (c: 'w' | 'b') => {
    const name = c === 'w' ? game.white : game.black;
    return (
      <div className={`mg-who ${c}${moved === c ? ' on' : ''}`}>
        <Face name={name} size={36} />
        <span className="visually-hidden">{t(c === 'w' ? 'game.white' : 'game.black')}</span>
        <strong data-s={shortName(name)} data-long={nameOf(name).length > 17 || undefined}>{nameOf(name)}</strong><Flag name={name} year={Number(game.year) || undefined} />
        {moved === c && move && <span className="mg-move" aria-hidden="true">{move}</span>}
        {over && <b className="num">{game.result === 'd' ? '½' : game.result === c ? '1' : '0'}</b>}
      </div>
    );
  };
  return (
    <div className="game an mg" style={{ ['--chrome' as string]: '392px' }}>
      <TopBack to={home} title={title} onBack={onBack} />
      <div className="game-grid">
        <div className="game-board">{who(side === 'w' ? 'b' : 'w')}<Board orientation={side === 'w' ? 'white' : 'black'} {...board} />{who(side)}</div>
        <aside className="side game-side">
          <div className="side-body">
            {children}
          </div>
          <div className="side-foot">{foot}</div>
        </aside>
      </div>
    </div>
  );
}

/** Guess the move, the way coaches use master games: find it, compare, and say what it was for. */
function Guess({ game, fens, took, side, title, text, cp, best, get, choicesAt, onAsk, onBack }: {
  game: Game; fens: string[]; took: (string | undefined)[]; side: 'w' | 'b'; title: string; text: GreatText | null; cp?: number[]; best?: string[];
  get: ReturnType<typeof useLines>['get']; choicesAt: (ply: number) => Choice[]; onAsk: (ply: number) => void; onBack: (ply: number) => void;
}) {
  const { t } = useTranslation();
  const notes = greatById(game.id) && notesOf(game.id);
  const plies = useMemo(() => guessPlies(game.moves, side, (notes?.moments ?? []).filter((m) => m.at.endsWith('b') === (side === 'b') && m.grade !== 'blunder' && m.grade !== 'mistake').map((m) => plyOf(m.at)), best), [game, side, notes, best]);
  const [k, setK] = useState(0);
  const [tried, setTried] = useState<{ uci: string; points: number | null } | null>(null);
  const [idea, setIdea] = useState<Idea | null>(null);
  const [total, setTotal] = useState(0);
  const [lost, setLost] = useState(false);
  const [alt, setAlt] = useState<number | null>(null);
  const done = k >= plies.length;
  const ply = plies[k] ?? game.moves.length - 1;
  const real = game.moves[ply];
  const name = shortName(side === 'w' ? game.white : game.black);
  const moment = notes?.moments.find((m) => plyOf(m.at) === ply + 1);
  const thinking = useThinking();
  const answered = tried !== null && tried.points !== null;
  const asking = answered && moment?.idea && !idea;

  async function guess(uci: string) {
    if (tried) return;
    if (uci === real) { setTried({ uci, points: 3 }); setTotal(total + 3); onAsk(ply); return; }
    setTried({ uci, points: null });
    const after = (u: string) => { const c = new Chess(fens[ply]); playUci(c, u); return c; };
    const value = async (c: Chess) => {
      if (c.isGameOver()) return c.isCheckmate() ? (c.turn() === 'w' ? -10000 : 10000) : 0;
      const [l] = await get().search(c.fen(), { movetime: 500 });
      return scoreToCp(toWhite(l.score, c.turn()));
    };
    try {
      const mine = await value(after(uci));
      const points = guessPoints(false, side, cp?.[ply + 1] ?? await value(after(real)), mine);
      setTried({ uci, points }); setTotal(total + points); onAsk(ply);
    } catch { setLost(true); setTried({ uci, points: 0 }); }
  }
  function go() {
    const end = k + 1 >= plies.length;
    setK(k + 1); setTried(null); setIdea(null); setAlt(null);
    if (end) { void db.meta.put({ key: `guess:${game.id}`, value: String(Math.round((total / (3 * plies.length)) * 100)) }); void finishStep('master',game.id); }
  }

  const san = (u: string) => sanOf(fens[ply], u);
  const share = plies.length ? Math.round((total / (3 * plies.length)) * 100) : 0;
  let says: ReactNode;
  if (!plies.length) says = <p>{t('lib.short')}</p>;
  else if (done) says = <><strong className="mg-score num">{share}%</strong><p>{t(share >= 70 ? 'lib.end.high' : share >= 40 ? 'lib.end.mid' : 'lib.end.low', { name })}</p></>;
  else if (!tried) says = <><p><strong>{t('lib.ask', { name })}</strong></p>{k === 0 && <p>{t('lib.routine')}</p>}</>;
  else if (!answered) says = <p>{t('lib.checking', { san: san(tried.uci) })}</p>;
  else {
    says = (
      <>
        <strong className="mg-at"><MoveBadge grade={tried.points === 3 ? 'great' : tried.points === 2 ? 'best' : tried.points === 1 ? 'good' : 'miss'} size={18} />{lost || (tried.points === 0 && tried.uci === real) ? t('lib.g.off', { real: san(real) }) : t(`lib.g.${tried.points}`, { san: san(tried.uci), real: san(real), name })}</strong>
        {asking ? <p>{t('lib.why')}</p> : moment && <p>{idea && <b>{t(idea === moment.idea ? 'lib.yes' : 'lib.no', { idea: t(`idea.${moment.idea!}`) })} </b>}{text?.m[moment.at]}</p>}
        {!asking && !moment && <p><b>{t('lib.idea', { name })}</b> {thinking.idea(fens[ply], real, { took: took[ply - 1], next: game.moves[ply + 1], later: game.moves[ply + 2], slip: !cp }).join(' ')}</p>}
      </>
    );
  }
  const shown = answered ? ply + 1 : ply;
  const choices = answered && !asking && !done ? choicesAt(ply) : NOTHING;
  const worse = (was: number, now: number) => (winPercent(was) - winPercent(now)) * (side === 'w' ? 1 : -1) >= OK_LOSS;
  const idea1 = (line: string[], slip: boolean) => thinking.idea(fens[ply], line[0], { took: took[ply - 1], next: line[1], later: line[2], slip });
  const other = alt !== null ? choices[alt]?.line : undefined;
  if (other) says = <><strong className="mg-at">{san(other[0])}<span className="muted">{t('lib.instead', { san: san(real) })}</span></strong><p>{idea1(other, worse(choices[0].cp, choices[alt!].cp))[0]}</p></>;
  return (
    <Frame title={title} game={game} side={side} over={done} onBack={() => onBack(shown)}
      board={{
        fen: other ? fenAfter(fens[ply], other[0]) ?? fens[ply] : fens[done ? fens.length - 1 : shown], interactive: !tried && !done, onMove: (u) => void guess(u),
        highlights: lastMarks(other?.[0] ?? game.moves[(done ? fens.length - 1 : shown) - 1]),
        arrows: tried && tried.uci !== real && !other ? [{ from: tried.uci.slice(0, 2) as Square, to: tried.uci.slice(2, 4) as Square, tone: 'muted' }] : [],
      }}
      foot={done || !plies.length ? (
        <div className="foot-row">
          <button type="button" className="btn btn-ico" title={t('lib.watch')} aria-label={t('lib.watch')} onClick={() => onBack(0)}><Ico name="play" /></button>
          <Link className="btn secondary btn-ico" to="/analyze/classics" title={t('lib.another')} aria-label={t('lib.another')}><Ico name="next" /></Link>
        </div>
      ) : asking ? (
        <div className="mg-ideas">{ideaChoices(moment.idea!, ply).map((x) => <button key={x} type="button" className="btn secondary" onClick={() => setIdea(x)}>{t(`idea.${x}`)}</button>)}</div>
      ) : (
        tried ? <button type="button" className="btn btn-ico" title={t('common.continue')} aria-label={t('common.continue')} disabled={!answered} onClick={go}><Ico name="next" /></button>
          : <div className="ctls"><Ctl icon="eye" label={t('lib.show')} onClick={() => { setTried({ uci: real, points: 0 }); onAsk(ply); }} /></div>
      )}
    >
      <div className="mg-talk">
        <Bubble live>{says}</Bubble>
        {choices.length > 0 && <Choices fen={fens[ply]} played={real} best={best?.[ply] ?? choices[0].line[0]} choices={choices} open={alt ?? undefined} why={(c) => idea1(c.line, worse(choices[0].cp, c.cp))[0]} onPick={(i) => setAlt(alt === i ? null : i)} />}
      </div>
      {done && <CoachNext />}
      {!done && plies.length > 0 && <div className="mg-dots" role="img" aria-label={t('lib.count', { n: k + 1, of: plies.length })}>{plies.map((p, i) => <i key={p} className={i < k ? 'on' : i === k ? 'now' : ''} />)}</div>}
    </Frame>
  );
}
