import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { db } from '../progress/db';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type HighlightKind } from '../chess/Board';
import { playUci } from '../chess/moves';
import { TopBack } from '../ui/TopBack';
import { Engine, type SearchLine } from '../engine/engine';
import { ENGINE_NAME } from '../app/about';
import { barShare, formatScore, toWhite, type Score } from '../engine/score';
import { Ctl, MoveList, OpeningRow, MoveStrip } from './gameParts';
import { Toggle } from '../ui/Toggle';
import { START, parseInput } from '../chess/parseInput';
import { LookFirstButton } from '../ui/LookFirstButton';
import { usePrefs } from '../prefs/prefs';

const FULL = { UCI_LimitStrength: false, 'Skill Level': 20 } as const;
const MOVETIME = 700;
const LINES = 3;

/** Free analysis board: play both sides, load a PGN or FEN, and watch Stockfish's top lines and eval bar. */
export default function Analysis() {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const [evalHere, setEvalHere] = useState<boolean | null>(null); // this screen only; the setting stays as it is
  const showEval = evalHere ?? prefs.showEval;
  // /train/analysis?fen=... opens a position (from the board editor); anything unreadable falls back to the start
  const [params] = useSearchParams();
  const fromUrl = parseInput(params.get('fen') ?? '');
  const studyId = Number(params.get('study')) || 0;
  const [start, setStart] = useState(fromUrl?.start ?? START);
  const [moves, setMoves] = useState<string[]>([]);
  const [ply, setPly] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [lines, setLines] = useState<SearchLine[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const engine = useRef<Engine | null>(null);

  const path = useMemo(() => {
    const c = new Chess(start);
    const fens = [c.fen()];
    const sans: string[] = [];
    for (const u of moves) {
      const m = playUci(c, u);
      if (!m) break;
      sans.push(m.san);
      fens.push(c.fen());
    }
    return { fens, sans };
  }, [start, moves]);
  const shown = Math.min(ply, path.sans.length);
  const fen = path.fens[shown];
  const turn = fen.split(' ')[1] as 'w' | 'b';
  const board = useMemo(() => new Chess(fen), [fen]);
  const over = board.isGameOver();

  useEffect(() => {
    let dead = false;
    const e = new Engine();
    engine.current = e;
    e.ready.catch(() => !dead && setFailed(true));
    return () => {
      dead = true;
      engine.current = null;
      e.destroy();
    };
  }, []);

  useEffect(() => {
    const e = engine.current;
    if (!e || over) return;
    let stale = false;
    e.stop();
    e.search(fen, { movetime: MOVETIME, multiPv: LINES, options: FULL })
      .then((r) => !stale && setLines(r))
      .catch(() => !stale && setFailed(true));
    return () => {
      stale = true;
    };
  }, [fen, over]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLTextAreaElement) return;
      if (ev.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
      if (ev.key === 'ArrowRight') setPly((p) => Math.min(path.sans.length, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [path.sans.length]);

  const play = (uci: string) => {
    setLines(null);
    setSaved(false);
    setMoves([...moves.slice(0, shown), uci]);
    setPly(shown + 1);
  };
  const reset = (s: string, m: string[]) => {
    setLines(null);
    setSaved(false);
    setStart(s);
    setMoves(m);
    setPly(m.length);
  };
  const load = () => {
    const r = parseInput(text);
    setBad(!r);
    if (r) {
      reset(r.start, r.moves);
      setPasting(false);
      setText('');
    }
  };

  // /train/analysis?study=<id> opens a saved analysis
  useEffect(() => {
    if (!studyId) return;
    void db.studies.get(studyId).then((r) => {
      if (!r) return;
      setLines(null);
      setStart(r.start);
      setMoves(r.moves);
      setPly(r.moves.length);
      setSaved(true);
    });
  }, [studyId]);
  const canSave = !saved && (moves.length > 0 || start !== START);
  const save = () => {
    void db.studies.add({ at: new Date().toISOString(), title: path.sans.slice(0, 6).join(' ') || t('studies.position'), collection: '', start, moves }).then(() => setSaved(true));
  };

  const ends: Score | null = board.isCheckmate() ? { cp: turn === 'w' ? -10000 : 10000 } : over ? { cp: 0 } : null;
  const top = lines?.[0];
  const score: Score | null = ends ?? (top ? toWhite(top.score, turn) : null);
  const share = score ? barShare(score) : 50;
  const evalLabel = score ? formatScore(score) : '';

  const rows = useMemo(
    () =>
      (lines ?? []).map((l) => {
        const c = new Chess(fen);
        const san: string[] = [];
        for (const u of l.pv.slice(0, 6)) {
          const m = playUci(c, u);
          if (!m) break;
          san.push(m.san);
        }
        return { score: formatScore(toWhite(l.score, turn)), san: san.join(' '), depth: l.depth };
      }),
    [lines, fen, turn],
  );

  const last = shown > 0 ? moves[shown - 1] : null;
  const highlights = useMemo(() => {
    const h: Record<string, HighlightKind[]> = {};
    if (last) {
      h[last.slice(0, 2)] = ['last'];
      h[last.slice(2, 4)] = ['last'];
    }
    return h;
  }, [last]);
  const arrows = showEval && top && !over ? [{ from: top.uci.slice(0, 2), to: top.uci.slice(2, 4), tone: 'brand' as const }] : [];

  const items = path.sans.map((san) => ({ san }));

  return (
    <div className="game review" style={{ ['--chrome' as string]: showEval ? '470px' : '350px' }}>
      <TopBack to="/analyze" title={t('analysis.title')} />
      <div className="game-grid">
        <div className="game-board">
          <div className="board-eval">
            {showEval && (
              <div className="evalbar" role="img" aria-label={`${t('review.engine', { engine: ENGINE_NAME })} ${evalLabel}`}>
              <div className="evalbar-white" style={{ height: `${share}%` }} />
              <span className={share >= 50 ? 'ev-low' : 'ev-high'}>{evalLabel}</span>
            </div>
            )}
            <Board fen={fen} orientation={flipped ? 'black' : 'white'} onMove={play} highlights={highlights} arrows={arrows} />
          </div>
        </div>
        <aside className="game-side">
          <Toggle label={ENGINE_NAME} on={showEval} onChange={setEvalHere} />
          {(showEval || failed || over) && <div className="panel-card" role="status">
            {failed ? (
              <p className="status bad">{t('analysis.fail')}</p>
            ) : over ? (
              <p>{board.isCheckmate() ? t('analysis.mate') : t('analysis.draw')}</p>
            ) : rows.length ? (
              <ol className="enginelines" aria-label={t('analysis.lines')}>
                {rows.map((r, i) => (
                  <li key={i}>
                    <b>{r.score}</b>{' '}<span>{r.san}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">{t('analysis.thinking')}</p>
            )}
          </div>}
          {start === START && <OpeningRow moves={moves.slice(0, shown)} />}
          <MoveStrip n={path.sans.length} at={shown} onAt={(x) => setPly(x ?? path.sans.length)}>
            <MoveList moves={items} current={shown > 0 ? shown - 1 : undefined} onPick={(i) => setPly(i + 1)} label={t('game.moves')} empty={t('analysis.empty')} />
          </MoveStrip>
          <div className="lesson-foot">
            {pasting && (
              <>
                <textarea className="input" rows={3} autoFocus value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} placeholder={t('analysis.paste')} aria-label={t('analysis.paste')} aria-invalid={bad} />
                {bad && <p className="status bad" role="alert">{t('analysis.bad')}</p>}
                <button type="button" className="btn" disabled={!text.trim()} onClick={load}>{t('analysis.load')}</button>
              </>
            )}
            <div className="ctls wide-only">
              <Ctl icon="first" label={t('rv.nav.first')} disabled={shown === 0} onClick={() => setPly(0)} />
              <Ctl icon="prev" label={t('review.prev')} disabled={shown === 0} onClick={() => setPly(shown - 1)} />
              <Ctl icon="fwd" label={t('review.next')} disabled={shown === path.sans.length} onClick={() => setPly(shown + 1)} />
              <Ctl icon="last" label={t('review.last')} disabled={shown === path.sans.length} onClick={() => setPly(path.sans.length)} />
            </div>
            <div className="ctls named">
              <LookFirstButton fen={fen} className="ctl" />
              <Ctl icon="flip" label={t('analysis.flip')} onClick={() => setFlipped(!flipped)} />
              <Ctl icon="redo" label={t('analysis.reset')} onClick={() => reset(START, [])} />
              <Ctl icon="paste" label={t('gm.paste')} on={pasting} onClick={() => setPasting(!pasting)} />
              <Ctl icon={saved ? 'tick' : 'save'} label={saved ? t('studies.saved') : t('studies.save')} disabled={!canSave} onClick={save} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
