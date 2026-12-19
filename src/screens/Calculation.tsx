import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Board } from '../chess/Board';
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
    <div className="fit-screen split" style={{ ['--chrome' as string]: '330px' }}>
      <TopBack to="/train" title={t('calc.title')} />
      <div className="row-between meta-row">
        <span className="eyebrow">{phase === 'look' ? t('calc.look', { n: left }) : t('calc.streak', { n: streak })}</span>
        <span className="eyebrow">{t('calc.best', { n: loadBest('calc') })}</span>
      </div>
      <h1 className="prompt">{t(white ? 'puzzle.whiteToMove' : 'puzzle.blackToMove')}</h1>
      {showBoard
        ? <Board fen={p.fen} orientation={white ? 'white' : 'black'} interactive={false} />
        : <div className="board calc-cover" role="img" aria-label={t('calc.hidden')}><span>{t('calc.hidden')}</span></div>}
      {phase === 'look' && (
        <div className="lesson-foot">
          <p className="muted small">{t('calc.lookHelp')}</p>
          <button type="button" className="btn" onClick={() => setPhase('type')}>{t('calc.ready')}</button>
        </div>
      )}
      {phase === 'type' && (
        <div className="lesson-foot calc-type">
          <label className="small" htmlFor="calc-line">{t('calc.line')}</label>
          <input
            id="calc-line"
            className="text-input"
            value={typed}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={t('calc.placeholder')}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && got.length) check(); }}
          />
          <p className="muted small">{got.length ? t('calc.read', { n: got.length }) : t('calc.tip')}</p>
          <div className="row-between">
            <button type="button" className="btn secondary" disabled={peek > 0} onClick={() => { setPeek(PEEK_SECONDS); setPeeks((n) => n + 1); }}>{peek > 0 ? t('calc.peeking', { n: peek }) : t('calc.peek')}</button>
            <button type="button" className="btn" disabled={!got.length} onClick={check}>{t('calc.check')}</button>
          </div>
        </div>
      )}
      {phase === 'result' && (
        <div className="lesson-foot">
          <p role="status"><strong>{ok ? t('calc.right') : t('calc.wrong')}</strong>{peeks > 0 && ok ? ` ${t('calc.peeked', { count: peeks })}` : ''}</p>
          <p className="small">{t('calc.answer', { line: lineSan(p.fen, p.solution.slice(0, 3)) })}</p>
          {newBest && <p className="eyebrow">{t('calc.newBest')}</p>}
          <button type="button" className="btn" onClick={next}>{t('calc.next')}</button>
        </div>
      )}
    </div>
  );
}
