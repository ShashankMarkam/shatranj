import { grantEventStamp } from '../stamps/award';
import { announceStamps } from '../stamps/events';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type HighlightKind } from '../chess/Board';
import { playUci } from '../chess/moves';
import { TopBack } from '../ui/TopBack';
import { Ico } from '../ui/Ico';
import { SheruSays } from '../ui/bits';
import { useFitBoard } from '../ui/useFitBoard';
import { sheruLevel } from '../engine/bots';
import { Engine } from '../engine/engine';
import { ENGINE_NAME } from '../app/about';
import { barShare, formatScore, scoreToCp, toWhite, winPercent, type Score } from '../engine/score';
import { CLASS_SYMBOL, averageAccuracy, classify, winLoss } from '../engine/review';
import { SAMPLE_GAME, getLastGame, type FinishedGame } from '../engine/lastGame';
import { MoveList, type MoveItem } from './gameParts';
import { usePrefs } from '../prefs/prefs';
import { reasonFor } from '../chess/reason';
import { addPositionCard } from '../review/queue';

const FULL = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
const MOVETIME = 180;

interface Parsed { fens: string[]; sans: string[]; ucis: string[]; turns: ('w' | 'b')[]; ends: Score | null }

function parseGame(moves: string[], start?: string): Parsed {
  const c = new Chess(start);
  const fens = [c.fen()];
  const sans: string[] = [];
  const ucis: string[] = [];
  const turns: ('w' | 'b')[] = [];
  for (const u of moves) {
    turns.push(c.turn());
    const m = playUci(c, u);
    if (!m) break;
    ucis.push(u);
    sans.push(m.san);
    fens.push(c.fen());
  }
  // A finished position has no engine line: mate is decisive, stalemate is level.
  const ends = c.isCheckmate() ? { cp: c.turn() === 'w' ? -10000 : 10000 } : c.isGameOver() ? { cp: 0 } : null;
  return { fens, sans, ucis, turns, ends };
}

/** Game review: Stockfish checks every position, then you step through with the eval bar and graph. */
export default function GameReview() {
  const { t } = useTranslation();
  const [game, setGame] = useState<FinishedGame | null>(() => getLastGame());
  useEffect(() => { if (getLastGame()) void grantEventStamp('first-review').then(announceStamps); }, []);
  if (!game) {
    return (
      <div className="pg fin" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <img className="sheru-av" src="/art/sheru-avatar.png" alt="" width="96" height="96" />
        <h1 className="display" style={{ fontSize: 26 }}>{t('review.noGame')}</h1>
        <p className="muted">{t('review.noGame.sub')}</p>
        <Link className="btn btn-ico" to="/play/game"><Ico name="play" /><span>{t('pl.sheru')}</span></Link>
        <Link className="btn secondary btn-ico" to="/play/import"><Ico name="download" /><span>{t('gimport.title')}</span></Link>
        <button type="button" className="link-btn" onClick={() => setGame(SAMPLE_GAME)}>{t('review.sample')}</button>
      </div>
    );
  }
  return <Review game={game} />;
}

function Review({ game }: { game: FinishedGame }) {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const [evalHere, setEvalHere] = useState<boolean | null>(null); // this screen only; the setting stays as it is
  const showEval = evalHere ?? prefs.showEval;
  const parsed = useMemo(() => parseGame(game.moves, game.start), [game]);
  const n = parsed.ucis.length;
  const [evals, setEvals] = useState<Score[]>([]);
  const [bests, setBests] = useState<string[]>([]);
  const [state, setState] = useState<'running' | 'done' | 'failed' | 'stopped'>('running');
  const [ply, setPly] = useState(0);
  // Try it yourself: the position before a key moment, and what happened when you tried it
  const [tryIdx, setTryIdx] = useState<number | null>(null);
  const [tryResult, setTryResult] = useState<'right' | 'wrong' | null>(null);
  const stopRef = useRef(false);
  const [view, setView] = useState<'summary' | 'moment' | 'practise' | 'moves'>('summary');
  const [at, setAt] = useState(0); // which key moment
  const [skip, setSkip] = useState<Set<number>>(new Set()); // moments left out of practice
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);

  useEffect(() => {
    stopRef.current = false;
    let engine: Engine | null = null;
    let dead = false;
    (async () => {
      try {
        engine = new Engine();
        await engine.ready;
        await engine.newGame();
        const ev: Score[] = [];
        const bs: string[] = [];
        for (let i = 0; i <= n; i++) {
          if (dead || stopRef.current) return;
          const isLast = i === n;
          if (isLast && parsed.ends) {
            ev.push(parsed.ends);
            bs.push('');
          } else {
            const turn = new Chess(parsed.fens[i]).turn();
            const lines = await engine.search(parsed.fens[i], { movetime: MOVETIME, options: FULL });
            ev.push(lines[0] ? toWhite(lines[0].score, turn) : { cp: 0 });
            bs.push(lines[0]?.uci ?? '');
          }
          if (dead) return;
          setEvals([...ev]);
          setBests([...bs]);
        }
        if (!dead) setState('done');
      } catch {
        if (!dead) setState('failed');
      }
    })();
    return () => {
      dead = true;
      engine?.destroy();
    };
  }, [parsed, n]);

  const done = state === 'done';
  const rows = useMemo(() => {
    if (!done) return [];
    return parsed.ucis.map((uci, i) => {
      const mover = parsed.turns[i];
      const loss = winLoss(evals[i], evals[i + 1], mover);
      const cls = classify(loss, uci === bests[i]);
      const bestSan = (() => {
        const c = new Chess(parsed.fens[i]);
        return bests[i] ? playUci(c, bests[i])?.san ?? bests[i] : '';
      })();
      return { loss, cls, mover, bestSan };
    });
  }, [done, parsed, evals, bests]);

  const accuracy = (side: 'w' | 'b') => {
    const a = averageAccuracy(rows.filter((r) => r.mover === side).map((r) => r.loss));
    return a === null ? t('rating.none') : `${Math.round(a)}%`;
  };
  const swings = useMemo(
    () => rows.map((r, i) => ({ ...r, i })).filter((r) => r.mover === game.you && r.loss >= 10 && bests[r.i]).sort((a, b) => b.loss - a.loss).slice(0, 3)
      .map((s) => ({ ...s, reason: reasonFor(parsed.fens[s.i], parsed.ucis[s.i], bests[s.i]) })),
    [rows, game.you, parsed, bests],
  );
  const [added, setAdded] = useState(0);
  const reasonText = (r: (typeof swings)[number]['reason']) => t(`reason.${r.key}`, { ...r.params, ...(r.params.piece ? { piece: t(`piece.${r.params.piece}`) } : {}), ...(r.params.attacker ? { attacker: t(`piece.${r.params.attacker}`) } : {}), ...(r.extra ? { what: t(r.extra.key, r.extra.params ?? {}) } : {}) });

  const items: MoveItem[] = parsed.sans.map((san, i) => {
    const cls = rows[i]?.cls;
    return { san, mark: cls && CLASS_SYMBOL[cls] ? CLASS_SYMBOL[cls] : undefined, tone: cls };
  });

  const maxPly = n;
  const shown = Math.min(ply, maxPly);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setPly((p) => Math.min(maxPly, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [maxPly]);

  const trying = tryIdx !== null;
  const fen = trying ? parsed.fens[tryIdx] : parsed.fens[shown];
  const lastMove = trying ? (tryIdx > 0 ? parsed.ucis[tryIdx - 1] : null) : shown > 0 ? parsed.ucis[shown - 1] : null;
  const startTry = (i: number) => { setTryIdx(i); setTryResult(null); };
  const endTry = (to?: number) => { setTryIdx(null); setTryResult(null); if (to !== undefined) setPly(to); };
  const row = !trying && shown > 0 ? rows[shown - 1] : undefined;
  const highlights = useMemo(() => {
    const h: Record<string, HighlightKind[]> = {};
    if (lastMove) {
      h[lastMove.slice(0, 2)] = ['last'];
      h[lastMove.slice(2, 4)] = row && (row.cls === 'blunder' || row.cls === 'mistake') ? ['last', 'wrong'] : ['last'];
    }
    return h;
  }, [lastMove, row]);

  const curEval: Score | undefined = evals[shown];
  const share = curEval ? barShare(curEval) : 50;
  const evalLabel = curEval ? formatScore(curEval) : '';
  const pct = n ? Math.round((evals.length / (n + 1)) * 100) : 100;

  let note: string | null = null;
  if (row && shown > 0) {
    const san = parsed.sans[shown - 1];
    const before = formatScore(evals[shown - 1]);
    const after = formatScore(evals[shown]);
    const head = `${Math.ceil(shown / 2)}${parsed.turns[shown - 1] === 'w' ? '.' : '…'} ${san} · ${t(`review.class.${row.cls}`)}`;
    const body = row.cls === 'top' || row.cls === 'good' ? t('review.noteGood', { after }) : t('review.noteLoss', { best: row.bestSan, before, after });
    note = `${head}\n${body}`;
  }

  const moveName = (i: number) => `${Math.floor(i / 2) + 1}${parsed.turns[i] === 'w' ? '.' : '…'} ${parsed.sans[i]}`;
  const m = swings[at];
  const openMoment = (i: number) => { setAt(i); setView('moment'); endTry(swings[i].i + 1); };
  const oppName = game.opponent ?? (game.botId === 'otb' ? t('otb.title') : t(`bot.${game.botId}`, { defaultValue: game.botId }));
  const resultWord = game.result === '*' ? '' : ` · ${game.result === '1/2-1/2' ? t('hist.drew') : (game.result === '1-0') === (game.you === 'w') ? t('hist.won') : t('hist.lost')}`;
  const picked = swings.filter((x) => !skip.has(x.i));
  const back = view === 'summary' ? '/play/history' : null;
  const toneOf = (cls: string) => (cls === 'blunder' ? 'var(--hl-wrong)' : 'var(--brand-2)');

  return (
    <div className={`game rv rv-${view}`} style={{ ['--chrome' as string]: '430px' }} ref={root}>
      {back ? <TopBack to={back} title={t('review.title')} /> : (
        <header className="topback">
          <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={() => { endTry(); setView('summary'); }}>←</button>
          <h1>{view === 'moment' && m ? `${t('rv.moveN', { n: Math.floor(m.i / 2) + 1 })} · ${t(`moment.${m.reason.key}`)}` : view === 'practise' ? t('rv.practise') : t('game.moves')}</h1>
        </header>
      )}
      <div className="game-grid">
        <div className="game-board">
          <div className="board-eval">
            {showEval && (
              <div className="evalbar" role="img" aria-label={`${t('review.engine', { engine: ENGINE_NAME })} ${evalLabel}`}>
                <div className="evalbar-white" style={{ height: `${share}%` }} />
                <span className={share >= 50 ? 'ev-low' : 'ev-high'}>{evalLabel}</span>
              </div>
            )}
            <Board
              fen={fen} interactive={trying && tryResult !== 'right'} orientation={game.you === 'w' ? 'white' : 'black'} highlights={highlights}
              onMove={(u) => { if (tryIdx !== null) setTryResult(u === bests[tryIdx] ? 'right' : 'wrong'); }}
              arrows={view === 'moment' && m && (!trying || tryResult === 'right') && shown === m.i + 1 ? [{ from: bests[m.i].slice(0, 2), to: bests[m.i].slice(2, 4), tone: 'right' }] : []}
            />
          </div>
        </div>
        <aside className="game-side">
          {view === 'summary' && (
            <>
              <p className="muted small" style={{ margin: 0 }}>{t('gimport.vs', { name: oppName })}{resultWord}</p>
              <div className="row-between" style={{ alignItems: 'flex-end' }}>
                <div><span className="num rv-acc">{done ? accuracy(game.you) : '…'}</span><br /><span className="muted small">{t('review.accuracy')}{done && ` · ${t('rv.them', { n: accuracy(game.you === 'w' ? 'b' : 'w') })}`}</span></div>
                <button type="button" className="link-btn small" onClick={() => setEvalHere(!showEval)}>{t(showEval ? 'rv.hideGraph' : 'rv.showGraph')}</button>
              </div>
              {state === 'running' && (
                <div className="card" role="status" style={{ display: 'grid', gap: 8 }}>
                  <span className="small">{t('review.analysing', { n: Math.min(evals.length + 1, n + 1), total: n + 1 })}</span>
                  <div className="bar"><i style={{ width: `${pct}%` }} /></div>
                  <button type="button" className="link-btn small" onClick={() => { stopRef.current = true; setState('stopped'); }}>{t('review.cancel')}</button>
                </div>
              )}
              {state === 'stopped' && <p className="muted small" role="status">{t('rv.stopped')}</p>}
              {state === 'failed' && <p className="status bad" role="status">{t('review.fail')}</p>}
              {showEval && <Graph evals={evals} total={n + 1} current={shown} onPick={(p) => { setPly(p); setView('moves'); }} label={t('review.graph')} />}
              {done && (
                <>
                  <div style={{ display: 'grid', gap: 6 }}>
                    <div className="rv-line">{swings.map((x, i) => <button key={x.i} type="button" aria-label={moveName(x.i)} style={{ left: `${(x.i / Math.max(1, n - 1)) * 94}%`, background: toneOf(x.cls) }} onClick={() => openMoment(i)} />)}</div>
                    <div className="row-between muted tiny"><span>{t('rv.moveN', { n: 1 })}</span><span>{t('rv.moveN', { n: Math.ceil(n / 2) })}</span></div>
                  </div>
                  <SheruSays><p>{swings.length === 0 ? t('rv.clean') : <>{t('rv.count', { count: swings.length })} <strong>{t('rv.big', { what: t(`moment.${swings[0].reason.key}`), n: Math.floor(swings[0].i / 2) + 1 })}</strong></>}</p></SheruSays>
                  {swings.length > 0 && (
                    <div className="panel">
                      {swings.map((x, i) => (
                        <button key={x.i} type="button" className="panel-row row-btn" onClick={() => openMoment(i)}>
                          <span className="plan-no" style={{ background: toneOf(x.cls), borderColor: toneOf(x.cls), color: x.cls === 'blunder' ? '#fff' : '#23242C' }}>{x.cls === 'blunder' ? '!' : '?'}</span>
                          <span className="grow"><strong>{t(`moment.${x.reason.key}`)}</strong><span className="muted tiny">{t('rv.moveN', { n: Math.floor(x.i / 2) + 1 })} · {t(`review.class.${x.cls}`)}</span></span>
                          <span className="chev" aria-hidden="true">›</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
              <div className="lesson-foot">
                {done && swings.length > 0 && <button type="button" className="btn btn-ico" onClick={() => setView('practise')}><Ico name="train" /><span>{t('rv.practiseN', { count: swings.length })}</span></button>}
                <button type="button" className="btn secondary btn-ico" onClick={() => { setPly(0); setView('moves'); }}><Ico name="play" /><span>{t('rv.step')}</span></button>
              </div>
            </>
          )}
          {view === 'moment' && m && (
            <>
              <div className={`explain-panel${tryResult === 'right' ? ' solved' : ''}`} role="status">
                {trying ? (
                  <p className={tryResult === 'right' ? 'feedback fb-right' : tryResult === 'wrong' ? 'feedback fb-tryAgain' : 'feedback'}>{tryResult === 'right' ? t('review.tryRight', { san: m.bestSan }) : tryResult === 'wrong' ? t('review.tryWrong') : t('review.tryPrompt', { san: parsed.sans[m.i] })}</p>
                ) : <p className="feedback fb-tryAgain">{t('rv.played', { san: parsed.sans[m.i], best: m.bestSan })}</p>}
                {(!trying || tryResult === 'right') && <p>{t('review.looksLike')} {reasonText(m.reason)}</p>}
              </div>
              <p className="muted small" style={{ margin: 0 }}>{t('rv.of', { n: at + 1, total: swings.length })}</p>
              <div className="lesson-foot">
                <div className="grid2">
                  {trying && tryResult !== 'right'
                    ? <button type="button" className="btn secondary btn-ico" onClick={() => endTry(m.i + 1)}><Ico name="eye" /><span>{t('review.tryShow')}</span></button>
                    : <button type="button" className="btn btn-ico" onClick={() => startTry(m.i)}><Ico name="think" /><span>{t('rv.tryIt')}</span></button>}
                  <button type="button" className="btn secondary btn-ico" onClick={() => (at + 1 < swings.length ? openMoment(at + 1) : (endTry(), setView('practise')))}><Ico name="next" /><span>{at + 1 < swings.length ? t('rv.next') : t('rv.practise')}</span></button>
                </div>
                <Link className="btn secondary btn-ico" to={`/play/game?level=${sheruLevel(game.botRating || 1000)}&fen=${encodeURIComponent(parsed.fens[m.i])}`}><Ico name="bot" /><span>{t('rv.playOn', { n: Math.floor(m.i / 2) + 1 })}</span></Link>
              </div>
            </>
          )}
          {view === 'practise' && (
            <>
              <h2 className="display" style={{ fontSize: 26, margin: 0 }}>{t('rv.addQ')}</h2>
              <div className="panel">
                {swings.map((x) => (
                  <label key={x.i} className="panel-row slim"><input type="checkbox" checked={!skip.has(x.i)} disabled={added > 0} onChange={() => setSkip((o) => { const c = new Set(o); if (!c.delete(x.i)) c.add(x.i); return c; })} /><span className="grow">{t('rv.moveN', { n: Math.floor(x.i / 2) + 1 })} · {t(`moment.${x.reason.key}`)}</span></label>
                ))}
              </div>
              <p className="hint small"><span className="hint-tag">{t('rv.whyTag')}</span>{t('rv.why')}</p>
              <div className="lesson-foot">
                {added > 0
                  ? <Link className="btn btn-ico" to="/train/review"><Ico name="train" /><span>{t('rv.open')}</span></Link>
                  : <button type="button" className="btn btn-ico" disabled={!picked.length} onClick={() => void Promise.all(picked.map((x) => addPositionCard(parsed.fens[x.i], [bests[x.i]], 'game'))).then(() => setAdded(picked.length))}><Ico name="addlist" /><span>{t('rv.add', { count: picked.length })}</span></button>}
                {added > 0 && <p className="muted small" role="status" style={{ margin: 0 }}>{t('review.added', { count: added })}</p>}
                <button type="button" className="btn secondary btn-ico" onClick={() => setView('summary')}><Ico name="back" /><span>{t('rv.back')}</span></button>
              </div>
            </>
          )}
          {view === 'moves' && (
            <>
              {showEval && <Graph evals={evals} total={n + 1} current={shown} onPick={setPly} label={t('review.graph')} />}
              <p className="note" role="status">{note ?? (shown === 0 ? t('review.start') : moveName(shown - 1))}</p>
              <MoveList moves={items} current={shown > 0 ? shown - 1 : undefined} onPick={(i) => setPly(i + 1)} followEnd={false} label={t('game.moves')} empty={t('game.noMoves')} />
              <div className="lesson-foot">
                <div className="nav4">
                  <button type="button" className="btn secondary compact" aria-label={t('rv.nav.first')} disabled={shown === 0} onClick={() => setPly(0)}>«</button>
                  <button type="button" className="btn secondary compact" aria-label={t('review.prev')} disabled={shown === 0} onClick={() => setPly(shown - 1)}>‹</button>
                  <button type="button" className="btn secondary compact" aria-label={t('review.next')} disabled={shown === maxPly} onClick={() => setPly(shown + 1)}>›</button>
                  <button type="button" className="btn secondary compact" aria-label={t('review.last')} disabled={shown === maxPly} onClick={() => setPly(maxPly)}>»</button>
                </div>
                <button type="button" className="link-btn small" onClick={() => setEvalHere(!showEval)}>{t(showEval ? 'eval.hide' : 'eval.show')}</button>
                <p className="muted tiny" style={{ margin: 0 }}>{t('review.engine', { engine: ENGINE_NAME })}</p>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Win-chance line over the game. Tap or click to jump to a position. */
function Graph({ evals, total, current, onPick, label }: { evals: Score[]; total: number; current: number; onPick: (p: number) => void; label: string }) {
  const W = 300;
  const H = 56;
  const x = (i: number) => (total <= 1 ? 0 : (i / (total - 1)) * W);
  const y = (s: Score) => H - (winPercent(scoreToCp(s)) / 100) * H;
  const pts = evals.map((s, i) => `${x(i).toFixed(1)},${y(s).toFixed(1)}`).join(' ');
  return (
    <svg
      className="evalgraph"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onPick(Math.max(0, Math.min(total - 1, Math.round(((e.clientX - r.left) / r.width) * (total - 1)))));
      }}
    >
      <rect x="0" y="0" width={W} height={H} className="g-bg" />
      <line x1="0" y1={H / 2} x2={W} y2={H / 2} className="g-mid" />
      {evals.length > 1 && <polyline points={pts} className="g-line" fill="none" vectorEffect="non-scaling-stroke" />}
      <line x1={x(current)} y1="0" x2={x(current)} y2={H} className="g-cur" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
