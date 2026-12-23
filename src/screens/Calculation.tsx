import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Board } from '../chess/Board';
import { Ico } from '../ui/Ico';
import { useFitBoard } from '../ui/useFitBoard';
import { Bubble } from '../ui/Stage';
import { Piece } from '../ui/Piece';
import { TopBack } from '../ui/TopBack';
import { loadPlacement, type PuzzleItem } from '../puzzles/store';
import { useSelfRating } from '../rating/self';
import { lineIsRight, lineSan, pickCalc, readLine } from '../train/calc';
import { loadBest, saveBest } from '../train/best';
import { playSound } from '../sound/sound';

const LOOK_SECONDS = 20;
const PEEK_SECONDS = 5;
type Phase = 'look' | 'type' | 'result';

/** Calculation trainer: study the position for 20 seconds, then it is hidden and you type the line from memory. */
export default function Calculation() {
  const { t } = useTranslation();
  const self = useSelfRating();
  const [pool, setPool] = useState<Record<number, PuzzleItem[]> | null>(null);
  const [failed, setFailed] = useState(false);
  const [p, setP] = useState<PuzzleItem | undefined>();
  const [phase, setPhase] = useState<Phase>('look');
  const [left, setLeft] = useState(LOOK_SECONDS);
  const [peek, setPeek] = useState(0);
  const [peeks, setPeeks] = useState(0);
  const [typed, setTyped] = useState('');
  const [ok, setOk] = useState(false);
  const [streak, setStreak] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const picked = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);

  useEffect(() => {
    let live = true;
    loadPlacement().then((x) => live && setPool(x)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (!pool || picked.current) return;
    picked.current = true;
    setP(pickCalc(pool, self.rating));
  }, [pool, self.rating]);

  useEffect(() => {
    if (phase !== 'look') return;
    const id = window.setTimeout(() => { if (left <= 1) { setLeft(0); setPhase('type'); } else setLeft(left - 1); }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, left]);
  useEffect(() => {
    if (peek <= 0) return;
    const id = window.setTimeout(() => setPeek((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [peek]);

  function next() {
    if (!pool) return;
    setP(pickCalc(pool, self.rating));
    setPhase('look'); setLeft(LOOK_SECONDS); setPeek(0); setPeeks(0); setTyped(''); setNewBest(false);
  }
  function check() {
    if (!p) return;
    const right = lineIsRight(p.fen, typed, p.solution);
    setOk(right);
    playSound(right ? 'right' : 'wrong');
    const s = right ? streak + 1 : 0;
    setStreak(s);
    setNewBest(right ? saveBest('calc', s) : false);
    setPhase('result');
  }

  if (failed) return <div className="fit-screen"><TopBack to="/train" title={t('calc.title')} /><p>{t('train.loadError')}</p></div>;
  if (!p) return <div className="fit-screen"><TopBack to="/train" title={t('calc.title')} /><p className="muted" role="status">{t('train.loading')}</p></div>;

  const white = p.fen.split(' ')[1] === 'w';
  const showBoard = phase === 'look' || phase === 'result' || peek > 0;
  const got = readLine(p.fen, typed);
  return (
    <div ref={root} className="fit-screen split calc" style={{ ['--chrome' as string]: '330px' }}>
      <TopBack to="/train" title={t('calc.title')} />
      <div className="row-between">
        <div className="prompt grow" aria-live="polite"><Bubble><h2><Piece code={white ? 'wK' : 'bK'} size={30} />{phase === 'look' ? t('cl.look') : phase === 'type' ? t('cl.find') : t(ok ? 'calc.right' : 'calc.wrong')}</h2></Bubble></div>
        {phase === 'look' && <span className="clock run">0:{String(left).padStart(2, '0')}</span>}
        {phase === 'type' && peek > 0 && <span className="clock run">0:0{peek}</span>}
      </div>
      {showBoard
        ? <Board fen={p.fen} orientation={white ? 'white' : 'black'} interactive={false} />
        : (
          <div className="calc-hid">
            <div className="calc-cover" role="img" aria-label={t('calc.hidden')}><Ico name="eye" size={32} /></div>
            <p className="small"><strong>{t(white ? 'cl.white' : 'cl.black')}</strong> {t('cl.gone', { n: LOOK_SECONDS })}</p>
          </div>
        )}
      <div className="lesson-foot">
        <p className="muted tiny" style={{ margin: 0 }}>{t('calc.streak', { n: streak })} · {t('calc.best', { n: loadBest('calc') })}</p>
        {phase === 'look' && (
          <>
            <p className="muted small" style={{ margin: 0 }}><strong>{t(white ? 'cl.white' : 'cl.black')}</strong> {t('calc.lookHelp')}</p>
            <button type="button" className="btn btn-ico" onClick={() => setPhase('type')}><Ico name="think" /><span>{t('calc.ready')}</span></button>
          </>
        )}
        {phase === 'type' && (
          <>
            <label className="field"><span className="field-label">{t('calc.line')}</span>
              <input
                className="input"
                value={typed}
                autoCapitalize="off" autoCorrect="off" spellCheck={false}
                placeholder={t('calc.placeholder')}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && got.length) check(); }}
              />
            </label>
            <p className="muted tiny" style={{ margin: 0 }}>{got.length ? t('calc.read', { n: got.length }) : t('calc.tip')}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button type="button" className="btn secondary btn-ico" disabled={peek > 0} onClick={() => { setPeek(PEEK_SECONDS); setPeeks((n) => n + 1); }}><Ico name="eye" /><span>{t('calc.peek')}</span></button>
              <button type="button" className="btn btn-ico" disabled={!got.length} onClick={check}><Ico name="check" /><span>{t('calc.check')}</span></button>
            </div>
          </>
        )}
        {phase === 'result' && (
          <>
            <div className={`explain-panel ${ok ? 'solved' : 'revealed'}`} role="status">
              <p>{t('calc.answer', { line: lineSan(p.fen, p.solution.slice(0, 3)) })}</p>
              {ok && peeks > 0 && <p>{t('calc.peeked', { count: peeks })}</p>}
              {newBest && <p><span className="badge brand">{t('calc.newBest')}</span></p>}
            </div>
            <button type="button" className="btn btn-ico" onClick={next}><Ico name="next" /><span>{t('calc.next')}</span></button>
          </>
        )}
      </div>
    </div>
  );
}
