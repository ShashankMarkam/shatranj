import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import { fenAfter, sanOf } from '../chess/moves';
import { momentKey, reasonFor } from '../chess/reason';
import { danger, pointOf, refute, type Point, type Refuted } from '../coach/explain';
import { loadMistakes, markFixed, toFix, type DrillItem } from '../coach/mistakes';
import { AREAS } from '../coach/diagnose';
import { FIX_A_DAY, finishStep } from '../coach/steps';
import { Engine } from '../engine/engine';
import { sheruLevel } from '../engine/bots';
import { OK_LOSS } from '../engine/grade';
import { winLoss } from '../engine/review';
import { toWhite, type Score } from '../engine/score';
import { addPositionCard } from '../review/queue';
import { TopBack } from '../ui/TopBack';
import { Loading } from '../ui/Loading';
import { Icon } from '../app/Icon';
import { Act, Ctl, PlayCtls } from './gameParts';
import { CoachBubble, lookedRight } from './reviewParts';

// deeper than the quick read that found the mistake, so the move taught is one to trust
const DEEP = { nodes: 700_000, movetime: 1800, multiPv: 3, options: { UCI_LimitStrength: false, 'Skill Level': 20 } };

interface Line { uci: string; pv: string[]; score: Score }
type State =
  | { kind: 'ask' }
  | { kind: 'checking'; uci: string }
  | { kind: 'wrong'; uci: string; why: Refuted | null; same: boolean }
  | { kind: 'right'; uci: string }
  | { kind: 'shown' };

/** You meet your own mistakes again: Sheru says what went wrong, helps in steps, and says why the good move works. */
export default function MistakeDrill() {
  const { t } = useTranslation();
  const given = (useLocation().state as { items?: DrillItem[] } | null)?.items;
  const [params] = useSearchParams();
  const area = AREAS.find((a) => a === params.get('area'));
  const [items, setItems] = useState(given?.filter((x) => x.slip.fen && x.slip.played && x.slip.line?.length));
  // opened as today's step, not from a list: the next few to fix
  useEffect(() => {
    let live = !items;
    if (live) void loadMistakes().then((g) => live && setItems(toFix(g, area).slice(0, FIX_A_DAY)));
    return () => { live = false; };
  }, [items, area]);
  if (!items) return <Loading to="/analyze/mistakes" title={t('mk.title')} />;
  return items.length ? <Drill items={items} /> : <Navigate to="/analyze/mistakes" replace />;
}

function Drill({ items }: { items: DrillItem[] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [at, setAt] = useState(0);
  const [round, setRound] = useState(0);
  const [state, setState] = useState<State>({ kind: 'ask' });
  const [hint, setHint] = useState(0);
  // which of them you solved yourself, which you were shown, and the move taught for each
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const shownAt = useRef(new Set<number>());
  const taught = useRef(new Map<number, string>());
  const [saved, setSaved] = useState(false);
  const [deep, setDeep] = useState<{ fen: string; lines: Line[]; reply: string[]; after?: Score } | null>(null);
  const [show, setShow] = useState<{ head: 'bad' | 'best'; at: number; auto: boolean } | null>(null);
  const engine = useRef<Engine | null>(null);
  useEffect(() => () => { engine.current?.destroy(); engine.current = null; }, []);

  const over = at >= items.length;
  // the step is done only by solving as many as it asked for, not by reaching the end
  useEffect(() => { if (over && done.size >= Math.min(FIX_A_DAY, items.length)) void finishStep('fix'); }, [over, done, items.length]);
  const item = items[Math.min(at, items.length - 1)];
  const slip = item.slip;
  const fen = slip.fen!;
  const played = slip.played!;
  const you = item.you;

  async function search(position: string, opts: typeof DEEP): Promise<Line[]> {
    engine.current ??= new Engine();
    await engine.current.ready;
    const turn = position.split(' ')[1] as 'w' | 'b';
    return (await engine.current.search(position, opts)).map((l) => ({ uci: l.uci, pv: l.pv, score: toWhite(l.score, turn) }));
  }

  // look hard at this position, and at what punishes the move you played
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const lines = await search(fen, DEEP);
        const after = fenAfter(fen, played);
        const answer = after && !new Chess(after).isGameOver() ? (await search(after, { ...DEEP, multiPv: 1 }))[0] : undefined;
        if (live) setDeep({ fen, lines, reply: answer?.pv ?? [], after: answer?.score });
      } catch {
        if (live) setDeep({ fen, lines: [], reply: [] }); // no engine here: the line found earlier still teaches
      }
    })();
    return () => { live = false; };
  }, [fen, played, round]);

  const ready = deep?.fen === fen ? deep : null;
  // the deeper search may prefer another move; if it cannot run, the line from the first reading stands
  const lines: Line[] = ready?.lines.length ? ready.lines : [{ uci: slip.line![0], pv: slip.line!, score: slip.score ?? { cp: 0 } }];
  const best = lines[0];
  const bestSan = sanOf(fen, best.uci);
  /** The move you played, with its number. */
  const named = ({ you, slip }: DrillItem) => `${slip.fen!.split(' ')[5]}${you === 'w' ? '.' : '…'} ${sanOf(slip.fen!, slip.played!)}`;
  const piece = (p: string) => t(`piece.${p}`);
  const say = (p: Point) => t(`pt.${p.key}`, { piece: p.piece ? piece(p.piece) : '', square: p.square ?? '' });
  const points = useMemo(() => pointOf(fen, best.uci), [fen, best.uci]);
  // one reading of the mistake, for what went wrong and for what to remember
  const reason = reasonFor(fen, played, best.uci, ready?.reply[0] ?? slip.reply, (best.score.mate ?? 0) * (you === 'w' ? 1 : -1) > 0);
  const kind = momentKey(reason.key, reason.params.piece);
  const why = t(`bad.${kind}`, { ...reason.params, ...(reason.params.piece && { piece: piece(reason.params.piece) }), ...(reason.params.attacker && { attacker: piece(reason.params.attacker) }) });
  // the deeper look can clear the move you played
  const fine = !!ready?.lines.length && (best.uci === played || (!!ready.after && winLoss(best.score, ready.after, you) < OK_LOSS));
  useEffect(() => { if (ready) taught.current.set(at, best.uci); }, [ready, at, best.uci]);

  const reset = () => { setState({ kind: 'ask' }); setHint(0); setShow(null); };
  const next = () => { reset(); setAt(at + 1); };

  async function onTry(uci: string) {
    if (state.kind !== 'ask' && state.kind !== 'wrong') return;
    if (uci === best.uci) return setState({ kind: 'right', uci });
    const after = fenAfter(fen, uci);
    if (!after) return;
    if (uci === played) return setState({ kind: 'wrong', uci, same: true, why: refute(fen, uci, ready?.reply[0]) });
    setState({ kind: 'checking', uci });
    let answer: Line | undefined;
    const c = new Chess(after);
    try { if (!c.isGameOver()) [answer] = await search(after, { ...DEEP, nodes: 250_000, movetime: 700, multiPv: 1 }); } catch { /* judged below */ }
    const score: Score | undefined = c.isCheckmate() ? { cp: you === 'w' ? 10000 : -10000 } : c.isGameOver() ? { cp: 0 } : answer?.score;
    // ignore the answer if you have moved on meanwhile
    setState((s) => {
      if (s.kind !== 'checking' || s.uci !== uci) return s;
      if (!score) return { kind: 'shown' };
      return winLoss(best.score, score, you) < OK_LOSS ? { kind: 'right', uci } : { kind: 'wrong', uci, same: false, why: refute(fen, uci, answer?.uci) };
    });
  }
  // solved once, and only without having been shown the move first
  useEffect(() => {
    if (over || done.has(at) || !(fine || (state.kind === 'right' && !shownAt.current.has(at)))) return;
    setDone(new Set(done).add(at));
    if (fine || hint === 0) void markFixed(fen, played).catch(() => undefined); // after a hint it stays on your list
  }, [state, fine, over, done, at, fen, played, hint]);

  const line = show ? (show.head === 'bad' ? [played, ...(ready?.reply ?? [])] : best.pv).slice(0, 6) : [];
  const fens = [fen];
  for (const u of line) fens.push(fenAfter(fens.at(-1)!, u) ?? fens.at(-1)!);
  const tried = state.kind === 'checking' || state.kind === 'right' ? state.uci : null;
  const board = show ? fens[show.at] : tried ? fenAfter(fen, tried)! : fen;
  const last = show ? (show.at ? line[show.at - 1] : null) : tried;
  const highlights: Record<string, HighlightKind[]> = last ? { [last.slice(0, 2)]: ['last'], [last.slice(2, 4)]: ['last'] } : {};
  if (!show && hint === 2 && (state.kind === 'ask' || state.kind === 'wrong')) highlights[best.uci.slice(0, 2)] = ['last'];
  const arrows: Arrow[] = [];
  if (show && show.at < line.length) arrows.push({ from: line[show.at].slice(0, 2), to: line[show.at].slice(2, 4), tone: show.head === 'best' ? 'right' : 'wrong', dashed: show.head === 'bad' && show.at % 2 === 1 });
  else if (!show && state.kind === 'shown') arrows.push({ from: best.uci.slice(0, 2), to: best.uci.slice(2, 4), tone: 'right' });
  else if (!show && hint >= 3 && (state.kind === 'ask' || state.kind === 'wrong')) arrows.push({ from: best.uci.slice(0, 2), to: best.uci.slice(2, 4), tone: 'right' });

  const inDanger = useMemo(() => danger(fen), [fen]);
  const hintText = hint === 1
    ? inDanger ? t('md.watch', { piece: piece(inDanger.piece), square: inDanger.square, attacker: piece(inDanger.attacker) }) : t(`idea.${points[0]?.key ?? 'quiet'}`)
    : hint === 2 ? t('hint.piece', { piece: piece(new Chess(fen).get(best.uci.slice(0, 2) as never)?.type ?? 'p'), from: best.uci.slice(0, 2) })
      : hint >= 3 ? t('hint.square', { to: best.uci.slice(2, 4) }) : '';

  const lineSans = line.map((u, i) => sanOf(fens[i], u));
  const open = !fine && state.kind !== 'right' && state.kind !== 'shown';
  const fixed = done.size;

  const bubble = over ? (
    <CoachBubble mood="proud"><p><strong>{fixed >= items.length ? t('rv.drillAll') : t('rv.drillEnd', { ok: fixed, total: items.length })}</strong></p></CoachBubble>
  ) : show ? (
    <CoachBubble mood="think">
      <p><strong>{t(show.head === 'bad' ? 'md.badLine' : 'md.bestLine')}</strong></p>
      <p className="rv-pv">{lineSans.map((s, i) => <button key={i} type="button" aria-current={show.at === i + 1} onClick={() => setShow({ ...show, auto: false, at: i + 1 })}>{s}</button>)}</p>
    </CoachBubble>
  ) : fine ? (
    <CoachBubble mood="calm"><p><strong>{t('md.fine', { san: named(item) })}</strong></p></CoachBubble>
  ) : (
    <CoachBubble mood={state.kind === 'right' ? 'proud' : state.kind === 'wrong' ? 'worry' : 'think'}>
      {state.kind === 'right' || state.kind === 'shown' ? (
        <>
          <p><strong>{state.kind === 'shown' ? t('rv.answer', { san: bestSan }) : t(state.uci === best.uci ? 'review.tryRight' : 'rv.tryAlso', { san: sanOf(fen, state.uci) })}</strong></p>
          {/* why it works, and what to take away: only once it is solved */}
          <p>{(state.kind === 'right' ? pointOf(fen, state.uci) : points).slice(0, 1).map(say)} <strong>{t('md.remember')}</strong> {t(`rule.${kind}`)}</p>
        </>
      ) : state.kind === 'wrong' ? (
        <>
          <p><strong>{t(state.same ? 'md.same' : 'review.tryWrong')}</strong></p>
          <p>{hintText || (state.why ? t(`wn.${state.why.key}`, { reply: state.why.reply, piece: state.why.piece ? piece(state.why.piece) : '' }) : why)}</p>
        </>
      ) : (
        <>
          <p><strong>{t('rv.tryQ', { san: named(item) })}</strong></p>
          <p>{state.kind === 'checking' ? t('md.checking') : hintText || lookedRight(t, fen, played, why)}</p>
        </>
      )}
    </CoachBubble>
  );

  const actions = over ? (
    <>
      <Act icon={saved ? 'eye' : 'save'} label={t(saved ? 'rv.queue' : 'rv.keep')} onClick={() => (saved ? navigate('/train/review') : void Promise.all(items.map((x, i) => addPositionCard(x.slip.fen!, [taught.current.get(i) ?? x.slip.line![0]], 'game'))).then(() => setSaved(true)))} />
      <Act icon="redo" label={t('rv.again')} onClick={() => { reset(); setAt(0); setDone(new Set()); shownAt.current.clear(); setSaved(false); setRound(round + 1); }} />
      <Act icon="tick" label={t('rv.finish')} onClick={() => navigate(-1)} />
    </>
  ) : fine ? (
    <Act icon="fwd" label={t('review.next')} onClick={next} />
  ) : open ? (
    <>
      <Act icon="lupa" label={t('md.problem')} disabled={!ready?.reply.length} onClick={() => setShow({ head: 'bad', at: 0, auto: true })} />
      <Act icon="bulb" label={t('game.hint')} disabled={hint >= 3 || !ready} onClick={() => setHint(hint + 1)} />
      <Act icon="eye" label={t('review.tryShow')} disabled={!ready} onClick={() => { shownAt.current.add(at); setState({ kind: 'shown' }); }} />
      <Act icon="fwd" label={t('rv.skip')} onClick={next} />
    </>
  ) : (
    <>
      <Act icon="lupa" label={t('md.line')} onClick={() => setShow({ head: 'best', at: 0, auto: true })} />
      <Act icon="redo" label={t('rv.retry')} onClick={reset} />
      <Act icon="fwd" label={t('review.next')} onClick={next} />
    </>
  );

  return (
    <div className="game rv rv-drill">
      <TopBack to="/analyze/mistakes" title={over ? t('rv.fix') : `${t('rv.fix')} ${at + 1}/${items.length}`}>
        {!over && <Ctl icon="bot" label={t('rv.playOn', { n: Number(fen.split(' ')[5]) })} onClick={() => navigate(`/play/game?level=${sheruLevel(1000)}&fen=${encodeURIComponent(fen)}`)} />}
      </TopBack>
      <div className="game-grid">
        <div className="game-board">
          <div className="board-eval">
            <Board fen={board} orientation={you === 'w' ? 'white' : 'black'} highlights={highlights} arrows={arrows} interactive={!over && !show && !!ready && !fine && (state.kind === 'ask' || state.kind === 'wrong')} onMove={(u) => void onTry(u)} />
          </div>
        </div>
        <aside className="side game-side">
          <div className="side-body">
            {bubble}
            <div className="list-rows drill-list wide-only">
              {items.map((x, i) => (
                <button key={i} type="button" aria-current={i === at} onClick={() => { reset(); setAt(i); }}>
                  {done.has(i) ? <Icon name="tick" size={24} /> : <span className="num muted">{i + 1}</span>}<strong>{named(x)}</strong>
                </button>
              ))}
            </div>
          </div>
          <div className="side-foot">
            <div className="drill-foot">
              {show ? <PlayCtls key={`${show.head}${show.auto}`} auto={show.auto} n={line.length} at={show.at} onAt={(x) => setShow({ ...show, at: x })} end={<Ctl icon="tick" label={t('rv.done')} onClick={() => setShow(null)} />} />
                : <div className="acts">{actions}</div>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
