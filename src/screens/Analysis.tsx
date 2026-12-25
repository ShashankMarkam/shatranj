import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { db } from '../progress/db';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board, type HighlightKind } from '../chess/Board';
import { playUci, sanOf } from '../chess/moves';
import { MoveTree } from '../chess/MoveTree';
import { cut, fromMoves, fromPgn, hasBranches, lineOf, play, promote, stemAt, toPgn, write, type Path, type Tree } from '../chess/tree';
import { TopBack } from '../ui/TopBack';
import { useLines } from '../engine/useLines';
import { OtherGames } from './OtherGames';
import { Ctl, EvalBar, MoveList, OpeningRow, OptRow, PlayCtls } from './gameParts';
import { START, parseInput } from '../chess/parseInput';
import { LookFirst } from './LookFirst';
import { Ico } from '../ui/Ico';
import { Sheet } from '../ui/Sheet';
import { usePrefs } from '../prefs/prefs';

const LINES = 3;
/** A whole game brought here from another page, which the back arrow leads to again. */
export interface Brought { start: string; moves: string[]; at: number; tags?: Record<string, string>; from: string }
const DRAFT = 'shatranj-analysis'; // the board as you left it, until the app is closed
/** The tree, the line you are on to its end, and how far along it you are. */
interface Spot { tree: Tree; line: Path; at: number }
const spot = (tree: Tree, path: Path = []): Spot => ({ tree, line: lineOf(tree, path).full, at: path.length });
const read = (text: string): Tree | null => { const p = parseInput(text); return fromPgn(text) ?? (p && fromMoves(p.start, p.moves)); };
/** The board as it was left; `study` is the saved analysis it belongs to, if any. */
function draft(study: number): Tree | null {
  try {
    const old = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as { study: number; pgn: string } | null;
    return old && old.study === study ? fromPgn(old.pgn) : null;
  } catch { return null; }
}
const whole = (tree: Tree): Spot => spot(tree, lineOf(tree, []).full);

/** Free analysis board: play both sides with side lines and notes, load a PGN or FEN, and watch Stockfish's top lines and eval bar. */
export default function Analysis() {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const [evalHere, setEvalHere] = useState<boolean | null>(null); // this screen only; the setting stays as it is
  const showEval = evalHere ?? prefs.showEval;
  const [longer, setLonger] = useState(false);
  // ?fen= opens a position (from the board editor), ?study= a saved analysis; anything unreadable falls back to the start
  const [params, setParams] = useSearchParams();
  const studyId = Number(params.get('study')) || 0;
  const asked = params.get('fen');
  const navigate = useNavigate();
  const brought = useLocation().state as Brought | null;
  const [back] = useState(brought?.from ?? '/analyze');
  const [{ tree, line, at }, setSpot] = useState<Spot>(() => {
    if (brought?.moves) { const game = whole({ ...fromMoves(brought.start, brought.moves), tags: brought.tags }); return { ...game, at: Math.min(brought.at, game.line.length) }; }
    const old = asked ? null : draft(studyId);
    return old ? whole(old) : spot(fromMoves(parseInput(asked ?? '')?.start ?? START, []));
  });
  const [flipped, setFlipped] = useState(false);
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const [open, setOpen] = useState<'menu' | 'look' | 'more' | 'note' | 'paste' | null>(null);
  const [saved, setSaved] = useState<{ id: number; pgn: string } | null>(null); // the saved analysis this is, as it was saved
  const [copied, setCopied] = useState<'pgn' | 'fen' | null>(null);

  const pgn = useMemo(() => toPgn(tree), [tree]);
  const path = useMemo(() => line.slice(0, at), [line, at]);
  const twigs = useMemo(() => lineOf(tree, line).twigs, [tree, line]);
  const moves = twigs.map((x) => x.uci).join(' ');
  const fens = useMemo(() => { const c = new Chess(tree.start); return [c.fen(), ...moves.split(' ').filter(Boolean).map((u) => { playUci(c, u); return c.fen(); })]; }, [tree.start, moves]);
  const fen = fens[at];
  const note = stemAt(tree, path).note ?? '';
  const { rows, score, over, mate, failed, depth } = useLines(fen, true, LINES, 700, longer ? 8000 : 0);
  const go = (n: number) => setSpot((s) => ({ ...s, at: Math.max(0, Math.min(s.line.length, n)) }));

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLTextAreaElement) return;
      const d = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0;
      if (d) setSpot((s) => ({ ...s, at: Math.max(0, Math.min(s.line.length, s.at + d)) }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    try { if (tree.next.length || tree.note || tree.start !== START) sessionStorage.setItem(DRAFT, JSON.stringify({ study: studyId, pgn })); else sessionStorage.removeItem(DRAFT); } catch { /* private window: no draft */ }
  }, [tree, pgn, studyId]);
  // what was brought here is on the board now: from here on a reload means the draft
  useEffect(() => { if (asked || brought) void navigate('/train/analysis', { replace: true, state: null }); }, [asked, brought, navigate]);
  useEffect(() => {
    if (!studyId || saved?.id === studyId) return;
    const mine = draft(studyId);
    void db.studies.get(studyId).then((r) => {
      if (!r) return;
      const old = (r.pgn && fromPgn(r.pgn)) || fromMoves(r.start, r.moves);
      setSaved({ id: studyId, pgn: toPgn(old) });
      if (!mine) setSpot(whole(old));
    });
  }, [studyId, saved?.id]);

  const onMove = (uci: string) => {
    if (twigs[at]?.uci === uci) return go(at + 1);
    const next = play(tree, path, uci, sanOf(fen, uci));
    setSpot(spot(next.tree, next.path));
  };
  const forget = () => { setSaved(null); setParams({}, { replace: true }); };
  const load = () => {
    const r = read(text);
    setBad(!r);
    if (!r) return;
    setSpot(spot(r));
    forget();
    setText('');
    setOpen(null);
  };
  const dirty = saved ? saved.pgn !== pgn : tree.next.length > 0 || tree.start !== START || !!tree.note;
  const save = async () => {
    const main = lineOf(tree, []).twigs;
    const row = { at: new Date().toISOString(), start: tree.start, moves: main.map((x) => x.uci), pgn };
    const { White, Black } = tree.tags ?? {};
    const title = White && Black ? `${White} – ${Black}` : main.slice(0, 6).map((x) => x.san).join(' ') || t('studies.position');
    const id = saved && (await db.studies.update(saved.id, row)) ? saved.id : (await db.studies.add({ ...row, title: title.slice(0, 60), collection: '' }))!;
    setSaved({ id, pgn });
    setParams({ study: String(id) }, { replace: true });
  };
  const copy = (what: 'pgn' | 'fen') => void navigator.clipboard?.writeText(what === 'pgn' ? pgn : fen).then(() => { setCopied(what); setTimeout(() => setCopied(null), 1500); }, () => undefined);

  const last = at > 0 ? twigs[at - 1].uci : null;
  const highlights = useMemo(() => (last ? { [last.slice(0, 2)]: ['last'], [last.slice(2, 4)]: ['last'] } as Record<string, HighlightKind[]> : {}), [last]);
  const arrows = showEval && rows[0] && !over ? [{ from: rows[0].uci.slice(0, 2), to: rows[0].uci.slice(2, 4), tone: 'brand' as const }] : [];
  const here = at ? `${Math.floor((at - 1 + (tree.start.includes(' b ') ? 1 : 0)) / 2) + Number(tree.start.split(' ')[5])}${fen.includes(' w ') ? '…' : '.'} ${twigs[at - 1].san}` : t('openings.startPos');
  const branched = useMemo(() => hasBranches(tree), [tree]);
  const act = (run: () => void) => () => { setOpen(null); run(); };

  return (
    <div className="game an" style={{ ['--chrome' as string]: `${(showEval ? 326 : 282) + (branched ? 62 : 0)}px` }}>
      <TopBack to={back} title={t('analysis.title')}>
        <Ctl icon="pencil" label={t('an.note')} on={!!note} onClick={() => { setText(note); setOpen('note'); }} />
        {showEval && <Ctl icon="hourglass" label={depth ? t('an.longerAt', { depth }) : t('an.longer')} on={longer} onClick={() => setLonger(!longer)} />}
        <Ctl icon="evalbar" label={t(showEval ? 'eval.hide' : 'eval.show')} on={showEval} onClick={() => setEvalHere(!showEval)} />
      </TopBack>
      <div className="game-grid">
        <div className="game-board">
          <div className="board-eval">
            {showEval && <EvalBar score={score} flip={flipped} />}
            <Board fen={fen} orientation={flipped ? 'black' : 'white'} onMove={onMove} highlights={highlights} arrows={arrows} />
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
                    <button type="button" onClick={() => onMove(r.uci)}><b className={`num${r.ahead ? '' : ' dark'}`}>{r.score}</b><span><strong>{r.san[0]}</strong> {r.san.slice(1).join(' ')}</span></button>
                  ) : i === 0 && !rows.length ? <span className="muted small">{t('analysis.thinking')}</span> : null}</li>
                ))}
              </ol>
            ))}
            {tree.start === START && twigs.length > 0 && <OpeningRow moves={twigs.slice(0, at).map((x) => x.uci)} />}
            {branched
              ? <MoveTree tree={tree} path={path} onPick={(p) => setSpot(spot(tree, p))} label={t('game.moves')} />
              : <MoveList moves={twigs} current={at > 0 ? at - 1 : undefined} onPick={(i) => go(i + 1)} label={t('game.moves')} empty={t('analysis.empty')} />}
          </div>
          <div className="side-foot">
            <PlayCtls n={line.length} at={at} onAt={go} onMenu={() => setOpen('menu')} />
          </div>
        </aside>
      </div>
      {open === 'menu' && (
        <Sheet title={t('gm.options')} onClose={() => setOpen(null)}>
          <div className="list-rows">
            <OptRow icon="eye" label={t('look.button')} onClick={() => setOpen('look')} />
            <OptRow icon="kitaab" label={t('lib.masters')} onClick={() => setOpen('more')} />
            {path.some(Boolean) && <OptRow icon="up" label={t('an.main')} onClick={act(() => setSpot(spot(promote(tree, path), path.map(() => 0))))} />}
            {at > 0 && <OptRow icon="close" label={t('an.cut', { move: here })} onClick={act(() => setSpot(spot(cut(tree, path), path.slice(0, -1))))} />}
            <OptRow icon="flip" label={t('gm.flip')} onClick={act(() => setFlipped(!flipped))} />
            <OptRow icon={saved && !dirty ? 'tick' : 'save'} label={t(!saved ? 'studies.save' : dirty ? 'an.saveAgain' : 'studies.saved')} disabled={!dirty} onClick={() => void save()} />
            <OptRow icon="redo" label={t('analysis.reset')} onClick={act(() => { setSpot(spot(fromMoves(START, []))); forget(); })} />
          </div>
          <div className="trio">
            {(['pgn', 'fen'] as const).map((x) => <button key={x} type="button" className="btn secondary compact btn-ico" aria-label={t(copied === x ? 'editor.copied' : `an.copy.${x}`)} title={t(`an.copy.${x}`)} onClick={() => copy(x)}><Ico name={copied === x ? 'check' : 'clipboard'} size={16} /><span>{x.toUpperCase()}</span></button>)}
            <button type="button" className="btn secondary compact btn-ico" onClick={() => { setText(''); setBad(false); setOpen('paste'); }}><Ico name="download" size={16} /><span>{t('an.paste')}</span></button>
          </div>
        </Sheet>
      )}
      {open === 'note' && (
        <Sheet title={here} onClose={() => setOpen(null)}>
          <textarea className="input" rows={4} autoFocus maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('an.note')} aria-label={t('an.note')} />
          <button type="button" className="btn" onClick={act(() => setSpot((s) => ({ ...s, tree: write(s.tree, path, text) })))}>{t('studies.save')}</button>
        </Sheet>
      )}
      {open === 'paste' && (
        <Sheet title={t('analysis.paste')} onClose={() => setOpen(null)}>
          <textarea className="input" rows={5} autoFocus value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} aria-label={t('analysis.paste')} aria-invalid={bad} />
          {bad && <p className="status bad" role="alert">{t('analysis.bad')}</p>}
          <button type="button" className="btn" disabled={!text.trim()} onClick={load}>{t('analysis.load')}</button>
        </Sheet>
      )}
      {open === 'look' && <LookFirst fen={fen} onClose={() => setOpen(null)} />}
      {open === 'more' && <OtherGames fen={fen} from="/train/analysis" onClose={() => setOpen(null)} />}
    </div>
  );
}
