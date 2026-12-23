import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Board, type HighlightKind } from '../chess/Board';
import { backTarget } from '../app/back';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Segmented } from '../ui/Segmented';
import { playSound } from '../sound/sound';
import { indexOf, nameOf } from '../minigames/collect';
import { captures, makeSolo, play, soloFen, stuck, type SoloPiece } from '../minigames/solo';

const SIZES = { easy: 4, medium: 6, hard: 8 } as const;
type Size = keyof typeof SIZES;

export default function SoloChess() {
  const { t } = useTranslation();
  const [size, setSize] = useState<Size>('easy');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '300px' }}>
      <header className="lesson-top"><Link to={backTarget('/train')} className="icon-btn ico-link" aria-label={t('common.close')}><Icon name="close" size={20} /></Link><h1 className="grow">{t('solo.title')}</h1></header>
      <Segmented<Size> label={t('solo.size')} value={size} onChange={setSize} options={(Object.keys(SIZES) as Size[]).map((s) => ({ value: s, label: t(`solo.${s}`) }))} />
      <Round key={`${size}-${seed}`} count={SIZES[size]} seed={seed} onNext={() => setSeed((s) => s + 1)} />
    </div>
  );
}

function Round({ count, seed, onNext }: { count: number; seed: number; onNext: () => void }) {
  const { t } = useTranslation();
  const [start] = useState(() => makeSolo(count, seed));
  const [pieces, setPieces] = useState<SoloPiece[]>(start);
  const [from, setFrom] = useState<number | null>(null);
  const done = pieces.length === 1;
  const dead = stuck(pieces);
  const targets = from === null ? [] : captures(pieces, from);

  function tap(name: string) {
    if (done) return;
    const sq = indexOf(name);
    if (from !== null && targets.includes(sq)) {
      const next = play(pieces, from, sq);
      setPieces(next);
      setFrom(null);
      playSound(next.length === 1 ? 'right' : stuck(next) ? 'wrong' : 'capture');
    } else setFrom(sq !== from && pieces.some((p) => p.sq === sq) ? sq : null);
  }

  const highlights: Record<string, HighlightKind[]> = {};
  for (const s of targets) highlights[nameOf(s)] = ['target'];
  if (from !== null) highlights[nameOf(from)] = ['selected'];
  // a piece that has used both captures is marked, so you can see it is spent
  for (const p of pieces) if (p.used >= 2 && !done) highlights[nameOf(p.sq)] = [...(highlights[nameOf(p.sq)] ?? []), 'last'];

  return (
    <>
      <p className="prompt" role="status"><strong>{t(done ? 'solo.done' : dead ? 'solo.stuck' : 'solo.goal')}</strong></p>
      <Board fen={soloFen(pieces)} free interactive={!done} onTapSquare={tap} highlights={highlights} />
      <div className="lesson-foot">
        <div className="grid2">
          <button type="button" className="btn secondary btn-ico" disabled={pieces.length === start.length} onClick={() => { setPieces(start); setFrom(null); }}><Ico name="retry" /><span>{t('solo.restart')}</span></button>
          <button type="button" className={`btn btn-ico${done ? '' : ' secondary'}`} onClick={onNext}><Ico name="next" /><span>{t('mini.again')}</span></button>
        </div>
      </div>
    </>
  );
}
