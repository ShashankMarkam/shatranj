import { Icon } from '../app/Icon';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { showDate } from '../progress/dates';
import { TopBack } from '../ui/TopBack';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import type { Square } from '../chess/exercise/types';
import { today } from '../progress/clock';
import { useOpenings } from '../openings/useOpenings';
import { nameAt, type OpeningLine, type OpeningsData } from '../openings/data';
import { moveText, replay } from '../openings/replay';
import { buildTree, bookMoves } from '../openings/tree';
import { grade, pickSession, addDays, type Card } from '../openings/srs';
import { loadCards, saveCard } from '../openings/store';
import { Ico } from '../ui/Ico';
import { HintBtn } from '../ui/bits';
import { LookFirstButton } from '../ui/LookFirstButton';
import { addPositionCard } from '../review/queue';
import { Chess } from 'chess.js';
import { LastBoard } from '../ui/PuzzleSays';
import { Loading } from '../ui/Loading';

interface Item { card: Card; retry: boolean }
type Phase = 'learn' | 'practice' | 'result';

const OPPONENT_DELAY = 550;

/** 2026-12-12 -> "12 Dec" in the app language. */
function niceDate(date: string, lang: string): string {
  return showDate(date, lang, { day: 'numeric', month: 'short' });
}

/**
 * The opening trainer. New lines are shown move by move (learn), then you play your side from memory
 * while the opponent answers (practice). A slip is flagged at once and the line comes back later in the
 * session and on a shorter schedule; clean runs push the next review further out.
 */
export default function OpeningTrainer() {
  const { t } = useTranslation();
  const { data, failed, retry } = useOpenings();
  const [params] = useSearchParams();
  const famId = params.get('fam') ?? undefined;
  const [queue, setQueue] = useState<Item[] | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    void loadCards().then((cards) => {
      if (live) setQueue(pickSession(cards, today(), { famId }).map((card) => ({ card, retry: false })));
    });
    return () => { live = false; };
  }, [famId, round]);

  const back = famId ? `/train/openings/${famId}` : '/train/openings';
  const title = t('openings.trainer');
  if (failed) {
    return <div className="fit-screen"><TopBack to={back} title={title} /><div className="card stack"><p>{t('train.loadError')}</p><button type="button" className="btn secondary" onClick={retry}>{t('train.retry')}</button></div></div>;
  }
  if (!data || !queue) return <Loading to={back} title={title} />;
  if (queue.length === 0) {
    return (<>
      <LastBoard />
      <div className="fit-screen">
        <TopBack to={back} title={title} />
        <div className="card stack center">
          <h2>{t('trainer.nothing')}</h2>
          <p className="muted">{t('trainer.nothingSub')}</p>
        </div>
        <div className="lesson-foot"><Link className="btn btn-ico" to="/train/openings"><Ico name="search" /><span>{t('trainer.browse')}</span></Link></div>
      </div>
    </>);
  }
  return <Session key={round} data={data} initial={queue} backTo={back} onMore={() => { setQueue(null); setRound((r) => r + 1); }} />;
}

function Session({ data, initial, backTo, onMore }: { data: OpeningsData; initial: Item[]; backTo: string; onMore: () => void }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [queue, setQueue] = useState<Item[]>(initial);
  const [pos, setPos] = useState(0);
  const [stats, setStats] = useState({ perfect: 0, slips: 0, done: 0, nextDue: '' });
  const [finished, setFinished] = useState(false);
  const item = queue[pos];

  const advance = useCallback((slips: number, nextDue: string | null, graded: boolean) => {
    setStats((s) => ({
      perfect: s.perfect + (graded && slips === 0 ? 1 : 0),
      slips: s.slips + slips,
      done: s.done + (graded ? 1 : 0),
      nextDue: nextDue && (!s.nextDue || nextDue < s.nextDue) ? nextDue : s.nextDue,
    }));
    setQueue((q) => (slips > 0 && !q[pos].retry ? [...q, { card: q[pos].card, retry: true }] : q));
    if (pos + 1 >= queue.length + (slips > 0 && !queue[pos].retry ? 1 : 0)) setFinished(true);
    else setPos(pos + 1);
  }, [pos, queue]);

  if (finished) {
    const tomorrow = addDays(today(), 1);
    const last = queue[pos].card;
    return (<>
      <LastBoard line={data.lineById.get(last.id)?.uci} flip={last.side === 'b'} />
      <div className="fit-screen">
        <TopBack to={backTo} title={t('openings.trainer')} />
        <div className="card stack center">
          <h2>{t('trainer.doneTitle')}</h2>
          <p>{t('trainer.doneScore', { ok: stats.perfect, total: stats.done })}</p>
          {stats.slips > 0 && <p className="muted">{t('trainer.doneSlips', { count: stats.slips })}</p>}
          {stats.nextDue && <p className="muted small">{t(stats.nextDue <= tomorrow ? 'trainer.nextTomorrow' : 'trainer.nextOn', { date: niceDate(stats.nextDue, i18n.language) })}</p>}
        </div>
        <div className="lesson-foot">
          <button type="button" className="btn btn-ico" onClick={onMore}><Ico name="next" /><span>{t('trainer.more')}</span></button>
          <Link className="btn secondary btn-ico" to={backTo}><Ico name="back" /><span>{t('trainer.back')}</span></Link>
        </div>
      </div>
    </>);
  }
  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '330px' }}>
      <header className="lesson-top">
        <button type="button" className="icon-btn" aria-label={t('puzzle.close')} onClick={() => navigate(backTo)}><Icon name="close" size={20} /></button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={pos}
          aria-label={t('puzzle.progress', { n: pos + 1, total: queue.length })}>
          <div className="progress-fill" style={{ width: `${(pos / queue.length) * 100}%` }} />
        </div>
      </header>
      <LineRun key={`${item.card.id}-${pos}`} data={data} item={item} onDone={advance} />
    </div>
  );
}

/** One line: learn (new lines only), then practice, then the result. */
function LineRun({ data, item, onDone }: { data: OpeningsData; item: Item; onDone: (slips: number, nextDue: string | null, graded: boolean) => void }) {
  const { t, i18n } = useTranslation();
  const line = data.lineById.get(item.card.id) as OpeningLine;
  const fam = data.famById.get(line.famId)!;
  const side = item.card.side;
  const orientation = side === 'w' ? 'white' : 'black';
  const rp = useMemo(() => replay(line.uci), [line]);
  const tree = useMemo(() => buildTree(fam.lines), [fam]);
  const isNewLine = item.card.reps === 0 && !item.retry;
  const [phase, setPhase] = useState<Phase>(isNewLine ? 'learn' : 'practice');
  const [at, setAt] = useState(0); // plies shown (learn) or played (practice)
  const [slips, setSlips] = useState(0);
  const [wrongHere, setWrongHere] = useState(0);
  const [note, setNote] = useState<{ kind: 'wrong' | 'book' | 'right'; text: string } | null>(null);
  const [hint, setHint] = useState(false);
  const [pieceHint, setPieceHint] = useState(false);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState<{ sq: string; kind: 'right' | 'wrong' } | null>(null);
  const [nextDue, setNextDue] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const mine = (ply: number) => (ply % 2 === 0) === (side === 'w'); // is the move at index `ply` yours?
  const done = at >= line.plies;
  const slipsRef = useRef(0);

  /** Play on to this ply; when the line is complete, grade it once and show the result. */
  function goTo(next: number) {
    setAt(next);
    if (next < line.plies) return;
    setPhase('result');
    if (item.retry) return;
    const graded = grade(item.card, slipsRef.current, today());
    setNextDue(graded.due);
    void saveCard(graded);
  }

  // Practice: the opponent answers on its own turn.
  useEffect(() => {
    if (phase !== 'practice' || done || mine(at)) return;
    timer.current = window.setTimeout(() => goTo(at + 1), at === 0 ? 250 : OPPONENT_DELAY);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, at, done]);

  const fen = rp.fens[Math.min(at, line.plies)];
  const lastMove = at > 0 ? line.uci[at - 1] : null;
  const highlights: Partial<Record<Square, HighlightKind[]>> = {};
  if (lastMove) { highlights[lastMove.slice(0, 2)] = ['last']; highlights[lastMove.slice(2, 4)] = ['last']; }
  if (flash) highlights[flash.sq] = [...(highlights[flash.sq] ?? []), flash.kind];
  const nextUci = at < line.plies ? line.uci[at] : null;
  const arrows: Arrow[] = [];
  if (nextUci && (phase === 'learn' || hint)) arrows.push({ from: nextUci.slice(0, 2), to: nextUci.slice(2, 4), tone: phase === 'learn' ? 'muted' : 'brand' });

  function onMove(uci: string) {
    if (phase !== 'practice' || !mine(at) || done) return;
    window.clearTimeout(timer.current);
    if (uci === line.uci[at]) {
      setNote(null); setHint(false); setPieceHint(false); setWrongHere(0); setFlash({ sq: uci.slice(2, 4), kind: 'right' });
      timer.current = window.setTimeout(() => setFlash(null), 450);
      goTo(at + 1);
      return;
    }
    slipsRef.current += 1;
    setSlips(slipsRef.current);
    setWrongHere((n) => n + 1);
    // the position you slipped in comes back in Train > Review, with the move the line wants
    if (!bookMoves(tree, line.uci.slice(0, at)).includes(uci)) void addPositionCard(fen, [line.uci[at]], 'opening');
    setShake((n) => n + 1);
    setFlash({ sq: uci.slice(2, 4), kind: 'wrong' });
    timer.current = window.setTimeout(() => setFlash(null), 600);
    const played = [...line.uci.slice(0, at), uci];
    const other = bookMoves(tree, line.uci.slice(0, at)).includes(uci) ? nameAt(data, played) : null;
    if (other) setNote({ kind: 'book', text: t('trainer.otherBook', { name: other }) });
    else setNote({ kind: 'wrong', text: t(wrongHere >= 1 ? 'trainer.showMove' : 'trainer.wrong') });
    if (wrongHere >= 1) setHint(true);
  }

  function showHint() {
    if (hint) return;
    // two steps: which piece first, then the arrow (the arrow counts as a slip)
    if (!pieceHint) { setPieceHint(true); return; }
    setHint(true); slipsRef.current += 1; setSlips(slipsRef.current);
    setNote({ kind: 'wrong', text: t('trainer.hinted') });
  }

  const currentName = nameAt(data, line.uci.slice(0, Math.max(at, phase === 'learn' ? 0 : at)));
  const idea = i18n.exists(`opening.idea.${fam.id}`) ? t(`opening.idea.${fam.id}`) : null;
  const yourTurn = phase === 'practice' && !done && mine(at);
  const hintFrom = nextUci ? nextUci.slice(0, 2) : null;
  const hintPiece = hintFrom ? new Chess(fen).get(hintFrom as never)?.type : undefined;

  return (
    <>
      <div className="row-between meta-row">
        <h1 className="eyebrow">{line.name}</h1>
        <span className="count-chip">{line.eco}</span>
      </div>
      <Board fen={fen} orientation={orientation} interactive={yourTurn} onMove={yourTurn ? onMove : undefined}
        highlights={highlights} arrows={arrows} shake={shake} />
      <div className="lesson-foot">
        {phase === 'learn' && (
          <div className="explain-panel solved">
            <p className="trainer-line"><strong>{currentName ?? t('openings.startPos')}</strong></p>
            <p className="muted small">{at === 0 && idea ? idea : moveText(rp.sans.slice(0, at)) || t('trainer.learnHint')}</p>
            <div className="trainer-btns">
              <button type="button" className="btn secondary btn-ico" disabled={at === 0} onClick={() => setAt(at - 1)}><Ico name="back" /><span>{t('trainer.back1')}</span></button>
              {at < line.plies
                ? <button type="button" className="btn btn-ico" onClick={() => setAt(at + 1)}><Ico name="next" /><span>{t('trainer.next')}</span></button>
                : <button type="button" className="btn btn-ico" onClick={() => { setAt(0); setPhase('practice'); }}><Ico name="play" /><span>{t('trainer.tryIt')}</span></button>}
            </div>
          </div>
        )}
        {phase === 'practice' && (
          <div className="explain-panel practice">
            <p className="trainer-line" aria-live="polite">
              {note ? <span className={note.kind === 'right' ? 'fb-right' : 'fb-answer'}>{note.kind === 'right' ? '✓ ' : '✗ '}{note.text}</span>
                : yourTurn ? t(side === 'w' ? 'trainer.yourTurnW' : 'trainer.yourTurnB') : t('trainer.opponent')}
            </p>
            <p className="muted small">{moveText(rp.sans.slice(0, at)) || t('trainer.startFresh')}</p>
            {pieceHint && !hint && yourTurn && hintPiece && hintFrom && <p className="hint"><span className="hint-tag">{t('screen.lesson.hint')}</span>{t('hint.piece', { piece: t(`piece.${hintPiece}`), from: hintFrom })}</p>}
            <div className="trainer-btns">
              <LookFirstButton fen={fen} disabled={!yourTurn} className="btn secondary btn-ico" />
              <HintBtn label={pieceHint ? t('hint.more') : t('trainer.hint')} disabled={!yourTurn || hint} onClick={showHint} />
              <span className="muted small trainer-slips">{t('trainer.slips', { count: slips })}</span>
            </div>
          </div>
        )}
        {phase === 'result' && (
          <div className={`explain-panel ${slips === 0 ? 'solved' : ''}`}>
            <p className="trainer-line"><strong>{slips === 0 ? `✓ ${t('trainer.perfect')}` : t('trainer.withSlips', { count: slips })}</strong></p>
            <p className="muted small">{line.name} · {moveText(rp.sans)}</p>
            {nextDue && <p className="muted small">{t(nextDue === today() ? 'trainer.againToday' : 'trainer.reviewOn', { date: niceDate(nextDue, i18n.language) })}</p>}
            {item.retry && <p className="muted small">{t('trainer.retryNote')}</p>}
            <button type="button" className="btn btn-ico" onClick={() => onDone(slips, nextDue, !item.retry)}><Ico name="next" /><span>{t('trainer.continue')}</span></button>
          </div>
        )}
      </div>
    </>
  );
}
