import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lookFirst } from '../chess/look';
import { readImbalances, type Finding } from '../chess/imbalances';
import { VALUE } from '../chess/nudge';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import { Ico } from '../ui/Ico';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';

type Square = Arrow['from'];
const STEPS = ['threats', 'moves', 'position'] as const;
type Step = (typeof STEPS)[number];
const MOST: Record<Step, number> = { threats: 3, moves: 6, position: 3 }; // the biggest first; what a small phone shows without scrolling
const worth = (piece: string) => VALUE[piece as keyof typeof VALUE];
const idOf = (f: Finding) => `${f.side}${f.key}${f.params?.sq ?? f.params?.file ?? ''}`;

/** Sheru's three questions before any move, one at a time and drawn on the board: what do they threaten, what can I check or take, what does each side have. */
export function LookFirst({ fen, onClose }: { fen: string; onClose: () => void }) {
  const { t } = useTranslation();
  const look = useMemo(() => lookFirst(fen), [fen]);
  const found = useMemo(() => readImbalances(fen), [fen]);
  const [step, setStep] = useState<Step>('threats');
  const [picked, setPicked] = useState<string | null>(null); // the one thing you tapped; until then the board shows them all
  const go = (s: Step) => { setStep(s); setPicked(null); };
  const shows = (id: string) => !picked || picked === id;

  const threats = [...look.threats].sort((a, b) => worth(b.target) - worth(a.target)).slice(0, MOST.threats);
  const checks = look.checkMoves.slice(0, MOST.moves);
  const captures = look.captureMoves.filter((m) => !look.checks.includes(m.san)).slice(0, MOST.moves);
  const has = (['w', 'b'] as const).map((side) => ({ side, list: found.filter((f) => f.side === side).slice(0, MOST.position) })).filter((x) => x.list.length);

  const arrows: Arrow[] = (step === 'threats' ? threats.filter((x) => shows(x.from + x.to)).map((x) => ({ ...x, tone: 'wrong' as const }))
    : step === 'moves' ? [...checks.map((m) => ({ ...m, tone: 'right' as const })), ...captures.map((m) => ({ ...m, tone: 'brand' as const }))].filter((m) => shows(m.san))
      : []).map(({ from, to, tone }) => ({ from: from as Square, to: to as Square, tone }));
  const highlights: Partial<Record<Square, HighlightKind[]>> = {};
  if (step === 'position') for (const f of has.flatMap((x) => x.list)) if (shows(idOf(f))) f.squares?.forEach((q) => { highlights[q as Square] = ['last']; });

  const item = (id: string, text: string, tone: string) => (
    <button key={id} type="button" className={`lf-item ${tone}`} aria-pressed={picked === id} onClick={() => setPicked(picked === id ? null : id)}>{text}</button>
  );
  const moves = (label: string, list: { san: string }[], tone: string, none: string) => (
    <div>
      <h4>{label}</h4>
      {list.length ? <div className="lf-chips">{list.map((m) => item(m.san, m.san, tone))}</div> : <p className="muted small">{none}</p>}
    </div>
  );
  const at = STEPS.indexOf(step);
  return (
    <Sheet title={t(`look.q${at + 1}`)} onClose={onClose} tall>
      <Segmented<Step> label={t('look.title')} value={step} onChange={go} options={STEPS.map((s) => ({ value: s, label: t(`lf.s.${s}`) }))} />
      <div className="lf-board">
        <Board fen={fen} free interactive={false} arrows={arrows} highlights={highlights} orientation={fen.split(' ')[1] === 'b' ? 'black' : 'white'} />
      </div>
      <div className="lf-scroll" key={step}>
        {step === 'threats' && (
          <div className="lf-rows">
            {look.inCheck && <strong>{t('look.inCheck')}</strong>}
            {threats.map((x) => item(x.from + x.to, t('look.threat', { piece: t(`piece.${x.piece}`), target: t(`piece.${x.target}`), to: x.to }), 'wrong'))}
            {!threats.length && <p className="muted">{t('look.noThreat')}</p>}
          </div>
        )}
        {step === 'moves' && <div className="lf-two">{moves(t('lf.checks'), checks, 'right', t('look.noChecks'))}{moves(t('lf.captures'), captures, 'brand', t('look.noCaptures'))}</div>}
        {step === 'position' && (
          <>
            {has.map(({ side, list }) => (
                <div key={side}>
                  <h4>{t(`imb.has.${side}`)}</h4>
                  <div className="lf-chips">{list.map((f) => (f.squares ? item(idOf(f), t(f.key, f.params ?? {}), 'mark') : <span key={idOf(f)} className="lf-item">{t(f.key, f.params ?? {})}</span>))}</div>
                </div>
            ))}
            {!has.length && <p className="muted">{t('imb.none')}</p>}
            <p className="muted small">{t('look.safe')}</p>
          </>
        )}
      </div>
      <button type="button" className="btn btn-ico" onClick={() => (at < 2 ? go(STEPS[at + 1]) : onClose())}><Ico name={at < 2 ? 'next' : 'check'} /><span>{t(at < 2 ? 'what.next' : 'rv.done')}</span></button>
    </Sheet>
  );
}
