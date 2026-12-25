import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { db } from '../progress/db';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type HighlightKind } from '../chess/Board';
import { playUci } from '../chess/moves';
import { TopBack } from '../ui/TopBack';
import { useLines } from '../engine/useLines';
import { OtherGames } from './OtherGames';
import { Ctl, EvalBar, MoveList, OpeningRow, OptRow, PlayCtls } from './gameParts';
import { START, parseInput } from '../chess/parseInput';
import { LookFirst } from './LookFirst';
import { Sheet } from '../ui/Sheet';
import { usePrefs } from '../prefs/prefs';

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
  const [menu, setMenu] = useState(false);
  const [look, setLook] = useState(false);
  const [more, setMore] = useState(false); // the same position in master games
  const [saved, setSaved] = useState(false);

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
  const { rows, score, over, mate, failed } = useLines(fen, true, LINES);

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
    setSaved(false);
    setMoves([...moves.slice(0, shown), uci]);
    setPly(shown + 1);
  };
  const reset = (s: string, m: string[]) => {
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

  const last = shown > 0 ? moves[shown - 1] : null;
  const highlights = useMemo(() => {
    const h: Record<string, HighlightKind[]> = {};
    if (last) {
      h[last.slice(0, 2)] = ['last'];
      h[last.slice(2, 4)] = ['last'];
    }
    return h;
  }, [last]);
  const arrows = showEval && rows[0] && !over ? [{ from: rows[0].uci.slice(0, 2), to: rows[0].uci.slice(2, 4), tone: 'brand' as const }] : [];

  const items = path.sans.map((san) => ({ san }));

  return (
    <div className="game an" style={{ ['--chrome' as string]: showEval ? '326px' : '282px' }}>
      <TopBack to="/analyze" title={t('analysis.title')}>
        <Ctl icon="evalbar" label={t(showEval ? 'eval.hide' : 'eval.show')} on={showEval} onClick={() => setEvalHere(!showEval)} />
      </TopBack>
      <div className="game-grid">
        <div className="game-board">
          <div className="board-eval">
            {showEval && <EvalBar score={score} flip={flipped} />}
            <Board fen={fen} orientation={flipped ? 'black' : 'white'} onMove={play} highlights={highlights} arrows={arrows} />
          </div>
        </div>
        <aside className="side game-side">
          <div className="side-body">
            {(showEval || failed || over) && (failed ? (
              <p className="status bad" role="status">{t('analysis.fail')}</p>
            ) : over ? (
              <p className="status" role="status">{mate ? t('analysis.mate') : t('analysis.draw')}</p>
            ) : (
              // always three rows, so the page does not jump while the engine thinks
              <ol className="enginelines" aria-label={t('analysis.lines')}>
                {Array.from({ length: LINES }, (_, i) => rows[i]).map((r, i) => (
                  <li key={i}>{r ? (
                    <button type="button" onClick={() => play(r.uci)}><b className={`num${r.ahead ? '' : ' dark'}`}>{r.score}</b><span><strong>{r.san[0]}</strong> {r.san.slice(1).join(' ')}</span></button>
                  ) : i === 0 && !rows.length ? <span className="muted small">{t('analysis.thinking')}</span> : null}</li>
                ))}
              </ol>
            ))}
            {start === START && moves.length > 0 && <OpeningRow moves={moves.slice(0, shown)} />}
            <MoveList moves={items} current={shown > 0 ? shown - 1 : undefined} onPick={(i) => setPly(i + 1)} label={t('game.moves')} empty={t('analysis.empty')} />
          </div>
          {menu && (
            <Sheet title={t('gm.options')} onClose={() => setMenu(false)}>
              <div className="list-rows">
                <OptRow icon="eye" label={t('look.button')} onClick={() => { setMenu(false); setLook(true); }} />
                <OptRow icon="kitaab" label={t('lib.masters')} onClick={() => { setMenu(false); setMore(true); }} />
                <OptRow icon="flip" label={t('gm.flip')} onClick={() => { setMenu(false); setFlipped(!flipped); }} />
                <OptRow icon="paste" label={t('analysis.paste')} onClick={() => { setMenu(false); setPasting(!pasting); }} />
                <OptRow icon={saved ? 'tick' : 'save'} label={saved ? t('studies.saved') : t('studies.save')} disabled={!canSave} onClick={save} />
                <OptRow icon="redo" label={t('analysis.reset')} onClick={() => { setMenu(false); reset(START, []); }} />
              </div>
            </Sheet>
          )}
          {look && <LookFirst fen={fen} onClose={() => setLook(false)} />}
          {more && <OtherGames fen={fen} from={`/train/analysis?fen=${encodeURIComponent(fen)}`} onClose={() => setMore(false)} />}
          <div className="side-foot">
            {pasting && (
              <>
                <textarea className="input" rows={3} autoFocus value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} placeholder={t('analysis.paste')} aria-label={t('analysis.paste')} aria-invalid={bad} />
                {bad && <p className="status bad" role="alert">{t('analysis.bad')}</p>}
                <button type="button" className="btn" disabled={!text.trim()} onClick={load}>{t('analysis.load')}</button>
              </>
            )}
            <PlayCtls n={path.sans.length} at={shown} onAt={setPly} onMenu={() => setMenu(true)} />
          </div>
        </aside>
      </div>
    </div>
  );
}
