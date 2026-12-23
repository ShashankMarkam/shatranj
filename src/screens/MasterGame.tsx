import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess, type Square } from 'chess.js';
import { Board, type Arrow, type BoardProps } from '../chess/Board';
import { playUci, sanOf } from '../chess/moves';
import { Bubble } from '../ui/Stage';
import { TopBack } from '../ui/TopBack';
import { Waiting } from '../ui/Waiting';
import { Ico } from '../ui/Ico';
import { EvalGraph, MoveBadge, SquareMark } from './reviewParts';
import { Ctl, EvalBar, MoveList, PlayCtls, lastMarks } from './gameParts';
import { MastersSheet } from './MastersSheet';
import { useLines } from '../engine/useLines';
import { scoreToCp, toWhite, type Score } from '../engine/score';
import type { Grade } from '../engine/grade';
import { findGame, type MasterGame as Game } from '../library/library';
import { guessPlies, guessPoints, ideaChoices, slips } from '../library/guess';
import { greatById, notesOf, plyOf, type Idea } from '../content/greats';
import { loadGreatText, type GreatText } from '../content/greatsText';
import { finishStep } from '../coach/steps';
import { CoachNext } from '../coach/CoachNext';
import { db } from '../progress/db';

const HOME = '/analyze/classics';
const cpScore = (cp: number): Score => (Math.abs(cp) > 9000 ? { mate: Math.sign(cp) * (10000 - Math.abs(cp)) || Math.sign(cp) } : { cp });
/** The part of a name a crowd would shout. */
const short = (name: string) => name.split(' ').at(-1)!;

/** One master game: the story of a famous one, the engine's view of any other, or a turn at guessing the moves yourself. */
export default function MasterGame({ id }: { id: string }) {
  const { t } = useTranslation();
  const [game, setGame] = useState<Game | null | undefined>(undefined);
  useEffect(() => {
    let gone = false;
    findGame(id).then((g) => !gone && setGame(g), () => !gone && setGame(null));
    return () => { gone = true; };
  }, [id]);
  if (game) return <Viewer key={id} game={game} />;
  return (
    <section className="page">
      <TopBack to={HOME} title={t('classic.title')} />
      {game === undefined ? <Waiting rows={5} /> : <p className="muted center" role="status">{t(navigator.onLine ? 'lib.gone' : 'lib.offline')}</p>}
    </section>
  );
}

function Viewer({ game }: { game: Game }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const great = greatById(game.id);
  const notes = great && notesOf(game.id);
  const [text, setText] = useState<GreatText | null>(null);
  useEffect(() => {
    if (great) void loadGreatText(i18n.language).then((all) => setText(all[great.id]));
  }, [great, i18n.language]);

  const { fens, sans } = useMemo(() => {
    const c = new Chess();
    const f = [c.fen()];
    const s: string[] = [];
    for (const u of game.moves) { const m = playUci(c, u); if (!m) break; s.push(m.san); f.push(c.fen()); }
    return { fens: f, sans: s };
  }, [game]);
  const n = sans.length;
  const hero = notes?.hero ?? (game.result === 'b' ? 'b' : 'w');
  const [at, setAt] = useState(() => Math.min(n, Math.max(0, Number(params.get('at')) || 0)));
  const [side, setSide] = useState<'w' | 'b'>(hero);
  const [on, setOn] = useState(false); // the engine
  const [more, setMore] = useState(false); // the same position in other games
  const [scan, setScan] = useState<{ cp: number[]; best: string[] } | null>(null); // a game nobody has scored yet
  const guessing = params.get('mode') === 'guess';
  const lines = useLines(fens[at], on && !guessing, 2);
  const { get } = lines;

  // the first time the engine is turned on, it also reads the whole game for the graph
  const scoring = on && !great && !guessing;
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
          const [l] = await get().search(fen, { movetime: 250, nodes: 60000 });
          if (gone) return;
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowLeft') setAt((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setAt((p) => Math.min(n, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [n]);

  const title = text?.title ?? `${short(game.white)} vs ${short(game.black)}`;
  const label = (ply: number) => `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'} ${sans[ply - 1]}`;
  if (guessing) {
    return <Guess game={game} fens={fens} side={side} title={title} text={text} cp={great?.cp} best={great && best} get={get}
      onBack={(ply) => { setAt(ply); setParams({ g: game.id }, { replace: true }); }} />;
  }

  const mark = marks.find((m) => m.ply === at);
  const last = marks.filter((m) => m.ply <= at).at(-1);
  const moment = notes?.moments.find((m) => plyOf(m.at) === last?.ply);
  const own = notes?.words?.find((w) => plyOf(w.at) === last?.ply);
  const next = marks.find((m) => m.ply > at);
  let says: ReactNode;
  if (at === 0 || !last) {
    says = great ? text && <><p>{text.why}</p><p><b>{short(game.white)}:</b> {text.white}</p><p><b>{short(game.black)}:</b> {text.black}</p></> : <p>{t('lib.hello')}</p>;
  } else {
    says = (
      <>
        <strong className="mg-at"><MoveBadge grade={last.grade} size={18} />{label(last.ply)}</strong>
        <p>{moment ? text?.m[moment.at] : t(`lib.${last.grade}`, { best: best?.[last.ply - 1] ? sanOf(fens[last.ply - 1], best[last.ply - 1]) : '' })}</p>
        {own && text?.words?.[own.at] && <p className="mg-own"><b>{t('lib.own', { name: short(own.by) })}</b> {text.words[own.at]} <a href={own.url} target="_blank" rel="noreferrer">{own.from}</a></p>}
      </>
    );
  }
  const top = lines.rows[0];
  const arrows: Arrow[] = on && top && !lines.over ? [{ from: top.uci.slice(0, 2) as Square, to: top.uci.slice(2, 4) as Square, tone: 'brand' }]
    : mark && (mark.grade === 'blunder' || mark.grade === 'mistake') && best?.[at - 1] ? [{ from: best[at - 1].slice(0, 2) as Square, to: best[at - 1].slice(2, 4) as Square, tone: 'right' }] : [];
  const score = lines.score ?? (cp?.[at] !== undefined ? cpScore(cp[at]) : null);
  return (
    <Frame title={title} game={game} side={side} score={cp || on ? score : undefined}
      board={{ fen: fens[at], arrows, highlights: lastMarks(game.moves[at - 1]), interactive: false, mark: mark && badge(game.moves[at - 1], mark.grade, side) }}
      foot={<>
        <PlayCtls n={n} at={at} onAt={setAt} end={marks.length > 0 ? <button type="button" className="btn compact btn-ico mg-next" title={t('lib.nextTitle')} disabled={!next} onClick={() => next && setAt(next.ply)}><span>{t('lib.next')}</span><Ico name="next" /></button> : undefined} />
        <div className="ctls named">
          <Ctl icon="chai" label={t('lib.guess')} onClick={() => setParams({ g: game.id, mode: 'guess' }, { replace: true })} />
          <Ctl icon="evalbar" label={t('lib.engine')} on={on} onClick={() => setOn(!on)} />
          <Ctl icon="kitaab" label={t('lib.mastersBtn')} onClick={() => setMore(true)} />
          <Ctl icon="talwar" label={t('lib.play')} disabled={at === n} onClick={() => navigate(`/play/game?fen=${encodeURIComponent(fens[at])}`)} />
          <Ctl icon="flip" label={t('lib.flip')} onClick={() => setSide(side === 'w' ? 'b' : 'w')} />
        </div>
      </>}
    >
      {on && (lines.failed ? <p className="status bad" role="status">{t('analysis.fail')}</p> : (
        <ol className="enginelines" aria-label={t('analysis.lines')}>
          {[0, 1].map((i) => lines.rows[i]).map((r, i) => (
            <li key={i}>{r ? <Link className="mg-line" to={`/train/analysis?fen=${encodeURIComponent(fens[at])}`}><b className={`num${r.ahead ? '' : ' dark'}`}>{r.score}</b><span><strong>{r.san[0]}</strong> {r.san.slice(1).join(' ')}</span></Link>
              : i === 0 && !lines.over ? <span className="muted small">{t('analysis.thinking')}</span> : null}</li>
          ))}
        </ol>
      ))}
      <Bubble live>{says}</Bubble>
      {cp && <EvalGraph scores={cp.map(cpScore)} total={n + 1} at={at} marks={marks} name={(p) => (p ? label(p) : t('lib.start'))} onAt={setAt} onHover={() => undefined} />}
      <MoveList moves={sans.map((san) => ({ san }))} label={t('game.moves')} current={at ? at - 1 : undefined} onPick={(i) => setAt(i + 1)} followEnd={false} />
      {more && <MastersSheet fen={fens[at]} onClose={() => setMore(false)} />}
    </Frame>
  );
}

function badge(uci: string, grade: Grade, side: 'w' | 'b') {
  const square = uci.slice(2, 4) as Square;
  const f = square.charCodeAt(0) - 97, r = Number(square[1]) - 1;
  return { square, el: <SquareMark grade={grade} file={side === 'w' ? f : 7 - f} rank={side === 'w' ? r : 7 - r} /> };
}

/** The board with everything said about it beside it, the same in both ways of using a game. */
function Frame({ title, game, side, score, board, onBack, children, foot }: { title: string; game: Game; side: 'w' | 'b'; /** Left out: no bar. */ score?: Score | null; board: BoardProps; onBack?: () => void; children: ReactNode; foot: ReactNode }) {
  const { t } = useTranslation();
  const elo = (e: number) => (e ? ` (${e})` : '');
  return (
    <div className="game an mg" style={{ ['--chrome' as string]: '384px' }}>
      <TopBack to={HOME} title={title} onBack={onBack} />
      <div className="game-grid">
        <div className="game-board"><div className="board-eval">
          {score !== undefined && <EvalBar score={score} flip={side === 'b'} />}
          <Board orientation={side === 'w' ? 'white' : 'black'} {...board} />
        </div></div>
        <aside className="side game-side">
          <div className="side-body">
            <p className="mg-who small"><strong>{game.white}</strong>{elo(game.whiteElo)} <b className="num">{t(`lib.r.${game.result}`)}</b> <strong>{game.black}</strong>{elo(game.blackElo)}<span className="muted">, {game.year}</span></p>
            {children}
          </div>
          <div className="side-foot">{foot}</div>
        </aside>
      </div>
    </div>
  );
}

/** Guess the move, the way coaches use master games: find it, compare, and say what it was for. */
function Guess({ game, fens, side, title, text, cp, best, get, onBack }: {
  game: Game; fens: string[]; side: 'w' | 'b'; title: string; text: GreatText | null; cp?: number[]; best?: string[];
  get: ReturnType<typeof useLines>['get']; onBack: (ply: number) => void;
}) {
  const { t } = useTranslation();
  const notes = greatById(game.id) && notesOf(game.id);
  const plies = useMemo(() => guessPlies(game.moves, side, (notes?.moments ?? []).filter((m) => m.at.endsWith('b') === (side === 'b') && m.grade !== 'blunder' && m.grade !== 'mistake').map((m) => plyOf(m.at)), best), [game, side, notes, best]);
  const [k, setK] = useState(0);
  const [tried, setTried] = useState<{ uci: string; points: number | null } | null>(null);
  const [idea, setIdea] = useState<Idea | null>(null);
  const [total, setTotal] = useState(0);
  const [lost, setLost] = useState(false);
  const done = k >= plies.length;
  const ply = plies[k] ?? game.moves.length - 1;
  const real = game.moves[ply];
  const name = short(side === 'w' ? game.white : game.black);
  const moment = notes?.moments.find((m) => plyOf(m.at) === ply + 1);
  const answered = tried !== null && tried.points !== null;
  const asking = answered && moment?.idea && !idea;

  async function guess(uci: string) {
    if (tried) return;
    if (uci === real) { setTried({ uci, points: 3 }); setTotal(total + 3); return; }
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
      setTried({ uci, points }); setTotal(total + points);
    } catch { setLost(true); setTried({ uci, points: 0 }); }
  }
  function go() {
    const end = k + 1 >= plies.length;
    setK(k + 1); setTried(null); setIdea(null);
    if (end) { void db.meta.put({ key: `guess:${game.id}`, value: String(Math.round((total / (3 * plies.length)) * 100)) }); void finishStep('master'); }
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
      </>
    );
  }
  const shown = answered ? ply + 1 : ply;
  return (
    <Frame title={title} game={game} side={side} onBack={() => onBack(shown)}
      board={{
        fen: fens[done ? fens.length - 1 : shown], interactive: !tried && !done, onMove: (u) => void guess(u),
        highlights: lastMarks(game.moves[(done ? fens.length - 1 : shown) - 1]),
        arrows: tried && tried.uci !== real ? [{ from: tried.uci.slice(0, 2) as Square, to: tried.uci.slice(2, 4) as Square, tone: 'muted' }] : [],
      }}
      foot={done || !plies.length ? (
        <div className="foot-row">
          <button type="button" className="btn btn-ico" onClick={() => onBack(0)}><Ico name="play" /><span>{t('lib.watch')}</span></button>
          <Link className="btn secondary btn-ico" to={HOME}><Ico name="next" /><span>{t('lib.another')}</span></Link>
        </div>
      ) : asking ? (
        <div className="mg-ideas">{ideaChoices(moment.idea!, ply).map((x) => <button key={x} type="button" className="btn secondary" onClick={() => setIdea(x)}>{t(`idea.${x}`)}</button>)}</div>
      ) : (
        tried ? <button type="button" className="btn btn-ico" disabled={!answered} onClick={go}><Ico name="next" /><span>{t('common.continue')}</span></button>
          : <button type="button" className="btn secondary btn-ico" onClick={() => setTried({ uci: real, points: 0 })}><Ico name="eye" /><span>{t('lib.show')}</span></button>
      )}
    >
      <Bubble live>{says}</Bubble>
      {done && <CoachNext />}
      {!done && plies.length > 0 && <div className="mg-dots" role="img" aria-label={t('lib.count', { n: k + 1, of: plies.length })}>{plies.map((p, i) => <i key={p} className={i < k ? 'on' : i === k ? 'now' : ''} />)}</div>}
    </Frame>
  );
}
