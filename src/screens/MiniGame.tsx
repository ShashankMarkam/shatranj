import { Icon } from '../app/Icon';
import { backTarget } from '../app/back';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Board, type HighlightKind } from '../chess/Board';
import { Bubble } from '../ui/Stage';
import { Ico } from '../ui/Ico';
import { Segmented } from '../ui/Segmented';
import { Empty } from '../ui/Empty';
import { db } from '../progress/db';
import { today } from '../progress/clock';
import { finishStep } from '../coach/steps';
import { addDailyActivity } from '../progress/recordLesson';
import { KINDS, fenOf, hashOf, indexOf, makeLevel, nameOf, reach, type Kind } from '../minigames/collect';

const XP = 5;
const isKind = (v: string | undefined): v is Kind => !!v && (KINDS as readonly string[]).includes(v);

/** A mini-game: one piece, five stars, as few moves as you can. A new board each time you play again. */
export default function MiniGame() {
  const { kind: param } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const kind: Kind = isKind(param) ? param : 'rook';
  const [round, setRound] = useState(0);
  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '300px' }}>
      <header className="lesson-top"><Link to={backTarget('/train')} className="icon-btn ico-link" aria-label={t('common.close')}><Icon name="close" size={20} /></Link><h1 className="grow">{t('mini.title')}</h1><span className="badge">{t('mini.break')}</span></header>
      <Segmented<Kind> label={t('mini.pick')} value={kind} onChange={(k) => navigate(`/play/mini/${k}`, { replace: true })} options={KINDS.map((k) => ({ value: k, label: t(`piece.${k === 'knight' ? 'n' : k === 'king' ? 'k' : k[0]}`).replace(/^./, (c) => c.toUpperCase()) }))} />
      <Round key={`${kind}-${round}`} kind={kind} round={round} onAgain={() => setRound((r) => r + 1)} />
    </div>
  );
}

function Round({ kind, round, onAgain }: { kind: Kind; round: number; onAgain: () => void }) {
  const { t } = useTranslation();
  const level = useMemo(() => makeLevel(kind, hashOf(`${today()}-${kind}`) + round * 7919), [kind, round]);
  const [pos, setPos] = useState(level.start);
  const [left, setLeft] = useState(level.stars);
  const [moves, setMoves] = useState(0);
  const [picked, setPicked] = useState(false);
  const done = left.length === 0;
  const targets = picked ? reach(kind, pos) : [];

  function tap(name: string) {
    if (done) return;
    const to = indexOf(name);
    if (to === pos) return setPicked(!picked);
    if (!picked || !targets.includes(to)) return setPicked(false);
    const remaining = left.filter((s) => s !== to);
    setPos(to);
    setLeft(remaining);
    setMoves(moves + 1);
    setPicked(false);
    if (remaining.length === 0) { void award(kind); void finishStep('drill'); }
  }

  const highlights: Record<string, HighlightKind[]> = {};
  for (const s of left) highlights[nameOf(s)] = ['star'];
  for (const s of targets) highlights[nameOf(s)] = [...(highlights[nameOf(s)] ?? []), 'target'];
  if (picked) highlights[nameOf(pos)] = ['selected'];
  const verdict = moves <= level.par ? 'perfect' : moves <= level.par + 2 ? 'great' : 'done';

  return (
    <>
      <div className="prompt"><Bubble><p><strong>{t('mini.goal', { n: left.length })}</strong> {t(`mini.${kind}`)}</p></Bubble></div>
      <Board fen={fenOf(kind, pos)} free interactive={!done} onTapSquare={tap} highlights={highlights} />
      <div className="lesson-foot">
        {done ? (
          <>
            <Empty pose={verdict === 'perfect' ? 'cheer' : 'happy'}>
              <h2>{t(`mini.${verdict}`)}</h2>
              <p>{t('mini.result', { moves, par: level.par })}</p>
            </Empty>
            <button type="button" className="btn btn-ico" onClick={onAgain}><Ico name="retry" /><span>{t('mini.again')}</span></button>
            <Link className="btn secondary btn-ico" to="/train"><Ico name="back" /><span>{t('puzzle.backTrain')}</span></Link>
          </>
        ) : (
          <p className="muted small" aria-live="polite">{t('mini.status', { moves, par: level.par })}</p>
        )}
      </div>
    </>
  );
}

/** A few points the first time you finish each piece's game on a day. Never throws. */
async function award(kind: Kind): Promise<void> {
  try {
    const key = `mini:${kind}:${today()}`;
    if (await db.meta.get(key)) return;
    await db.meta.put({ key, value: '1' });
    await addDailyActivity({ xp: XP }, false);
  } catch { /* a nicety; never block the game */ }
}
