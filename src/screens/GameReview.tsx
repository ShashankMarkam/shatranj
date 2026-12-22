import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type HighlightKind } from '../chess/Board';
import { playUci } from '../chess/moves';
import { TopBack } from '../ui/TopBack';
import { Icon } from '../app/Icon';
import { Engine } from '../engine/engine';
import { ENGINE_NAME } from '../app/about';
import { barShare, formatScore, scoreToCp, toWhite, winPercent, type Score } from '../engine/score';
import { CLASS_SYMBOL, averageAccuracy, classify, winLoss, type MoveClass } from '../engine/review';
import { SAMPLE_GAME, getLastGame, type FinishedGame } from '../engine/lastGame';
import { MoveList, type MoveItem } from './gameParts';
import { usePrefs } from '../prefs/prefs';
import { reasonFor } from '../chess/reason';
import { addPositionCard } from '../review/queue';
import { updateSettings } from '../progress/settings';

const FULL = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
const MOVETIME = 180;
const CLASSES: MoveClass[] = ['top', 'good', 'inaccuracy', 'mistake', 'blunder'];

interface Parsed { fens: string[]; sans: string[]; ucis: string[]; turns: ('w' | 'b')[]; ends: Score | null }

function parseGame(moves: string[]): Parsed {
  const c = new Chess();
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
  if (!game) {
    return (
      <div className="game">
        <TopBack to="/play" title={t('review.title')} />
        <div className="empty-state">
          <Icon name="board" size={64} />
          <h2>{t('review.noGame')}</h2>
          <p className="muted">{t('review.noGame.sub')}</p>
          <div className="stack">
            <Link className="btn" to="/play">{t('review.playBot')}</Link>
            <button type="button" className="btn secondary" onClick={() => setGame(SAMPLE_GAME)}>{t('review.sample')}</button>
          </div>
        </div>
      </div>
    );
  }
  return <Review game={game} />;
}

function Review({ game }: { game: FinishedGame }) {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const parsed = useMemo(() => parseGame(game.moves), [game]);
  const n = parsed.ucis.length;
  const [evals, setEvals] = useState<Score[]>([]);
  const [bests, setBests] = useState<string[]>([]);
  const [state, setState] = useState<'running' | 'done' | 'failed' | 'stopped'>('running');
  const [ply, setPly] = useState(0);
  // Try it yourself: the position before a key moment, and what happened when you tried it
  const [tryIdx, setTryIdx] = useState<number | null>(null);
  const [tryResult, setTryResult] = useState<'right' | 'wrong' | null>(null);
  const stopRef = useRef(false);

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
  const counts = CLASSES.map((c) => ({ id: c, n: rows.filter((r) => r.mover === game.you && r.cls === c).length }));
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

  return (
    <div className="game review" style={{ ['--chrome' as string]: '430px' }}>
      <TopBack to="/play" title={t('review.title')} />
      <div className="game-grid">
        <div className="game-board">
          <div className="board-eval">
            {prefs.showEval && (
              <div className="evalbar" role="img" aria-label={`${t('review.engine', { engine: ENGINE_NAME })} ${evalLabel}`}>
              <div className="evalbar-white" style={{ height: `${share}%` }} />
              <span className={share >= 50 ? 'ev-low' : 'ev-high'}>{evalLabel}</span>
            </div>
            )}
            <Board fen={fen} interactive={trying && tryResult !== 'right'} onMove={(u) => { if (tryIdx !== null) setTryResult(u === bests[tryIdx] ? 'right' : 'wrong'); }} orientation={game.you === 'w' ? 'white' : 'black'} highlights={highlights} />
          </div>
          {prefs.showEval && <Graph evals={evals} total={n + 1} current={shown} onPick={setPly} label={t('review.graph')} />}
        </div>
        <aside className="game-side">
          <button type="button" className="btn secondary compact eval-toggle" onClick={() => void updateSettings({ showEval: !prefs.showEval })}>{t(prefs.showEval ? 'eval.hide' : 'eval.show')}</button>
          {state === 'running' && (
            <div className="panel-card" role="status">
              <p>{t('review.analysing', { n: Math.min(evals.length + 1, n + 1), total: n + 1 })}</p>
              <div className="progress"><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
              <button type="button" className="btn secondary compact" onClick={() => { stopRef.current = true; setState('stopped'); }}>{t('review.cancel')}</button>
            </div>
          )}
          {state === 'failed' && <p className="status bad" role="status">{t('review.fail')}</p>}
          {done && (
            <div className="panel-card summary">
              <div className="acc-row">
                <div><p className="eyebrow">{t('review.accWhite')}</p><p className="rating-mid">{accuracy('w')}</p></div>
                <div><p className="eyebrow">{t('review.accBlack')}</p><p className="rating-mid">{accuracy('b')}</p></div>
              </div>
              <ul className="quality" aria-label={t('review.quality')}>
                {counts.map((c) => (
                  <li key={c.id} className={c.id}><span aria-hidden="true">{CLASS_SYMBOL[c.id] || '•'}</span> {c.n} <span className="small">{t(`review.${c.id === 'inaccuracy' ? 'slips' : c.id === 'mistake' ? 'mistake' : c.id}`)}</span></li>
                ))}
              </ul>
              {swings.length > 0 && (
                <div className="swings">
                  <p className="eyebrow">{t('review.swings')}</p>
                  {swings.map((s) => (
                    <div key={s.i} className="moment">
                      <button type="button" className="btn secondary compact" onClick={() => setPly(s.i + 1)}>
                        {Math.floor(s.i / 2) + 1}{s.mover === 'w' ? '.' : '…'} {parsed.sans[s.i]} {CLASS_SYMBOL[s.cls]}
                      </button>
                      <p className="small">{t('review.looksLike')} {reasonText(s.reason)}</p>
                      <button type="button" className="btn secondary compact" onClick={() => startTry(s.i)}>{t('review.try')}</button>
                    </div>
                  ))}
                  <button type="button" className="btn compact" disabled={added > 0} onClick={() => { void Promise.all(swings.map((s) => addPositionCard(parsed.fens[s.i], [bests[s.i]], 'game'))).then(() => setAdded(swings.length)); }}>
                    {added > 0 ? t('review.added', { count: added }) : t('review.addAll', { count: swings.length })}
                  </button>
                </div>
              )}
            </div>
          )}
          <h2 className="side-h">{t('game.moves')}</h2>
          <MoveList moves={items} current={shown > 0 ? shown - 1 : undefined} onPick={(i) => setPly(i + 1)} followEnd={false} label={t('game.moves')} empty={t('game.noMoves')} />
          <div className="lesson-foot">
            {trying ? (
              <>
                <p className="note" role="status">{tryResult === 'right' ? t('review.tryRight', { san: rows[tryIdx]?.bestSan }) : tryResult === 'wrong' ? t('review.tryWrong') : t('review.tryPrompt', { san: parsed.sans[tryIdx] })}</p>
                <div className="nav4">
                  {tryResult !== 'right' && <button type="button" className="btn secondary compact" onClick={() => { setTryResult('right'); }}>{t('review.tryShow')}</button>}
                  <button type="button" className="btn compact" onClick={() => endTry(tryIdx + 1)}>{t('review.tryDone')}</button>
                </div>
              </>
            ) : (
              <p className="note" role="status">{note ?? (shown === 0 ? t('review.start') : '')}</p>
            )}
            <div className="nav4">
              <button type="button" className="btn secondary compact" aria-label={t('review.first')} disabled={shown === 0} onClick={() => setPly(0)}>«</button>
              <button type="button" className="btn secondary compact" aria-label={t('review.prev')} disabled={shown === 0} onClick={() => setPly(shown - 1)}>‹</button>
              <button type="button" className="btn secondary compact" aria-label={t('review.next')} disabled={shown === maxPly} onClick={() => setPly(shown + 1)}>›</button>
              <button type="button" className="btn secondary compact" aria-label={t('review.last')} disabled={shown === maxPly} onClick={() => setPly(maxPly)}>»</button>
            </div>
            {done && swings.length > 0 && <Link className="btn" to="/train">{t('review.practice')}</Link>}
            <p className="muted small credit">{t('review.engine', { engine: ENGINE_NAME })}</p>
          </div>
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
