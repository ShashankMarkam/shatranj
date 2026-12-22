import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lookFirst } from '../chess/look';
import { readImbalances } from '../chess/imbalances';
import { Board, type Arrow } from '../chess/Board';
import { Sheet } from '../ui/Sheet';
import { Sheru } from '../ui/Sheru';

const SHOWN = 6;
type Square = Arrow['from'];
type Focus = { kind: 'threats' } | { kind: 'move'; san: string; from: string; to: string };

/** Sheru's three questions before any move, drawn on a small board: what do they threaten, what are my checks and captures, is my move safe. */
export function LookFirst({ fen, onClose }: { fen: string; onClose: () => void }) {
  const { t } = useTranslation();
  const look = useMemo(() => lookFirst(fen), [fen]);
  const found = useMemo(() => readImbalances(fen), [fen]);
  const [focus, setFocus] = useState<Focus>({ kind: 'threats' });
  const threats = look.threats.slice(0, SHOWN);
  const arrows: Arrow[] = focus.kind === 'threats'
    ? threats.map((x) => ({ from: x.from as Square, to: x.to as Square, tone: 'wrong' as const }))
    : [{ from: focus.from as Square, to: focus.to as Square, tone: 'right' as const }];
  const chips = (moves: { san: string; from: string; to: string }[]) => (
    <div className="lf-chips">
      {moves.slice(0, SHOWN).map((m) => (
        <button key={m.san} type="button" className="lf-chip" aria-pressed={focus.kind === 'move' && focus.san === m.san} onClick={() => setFocus({ kind: 'move', ...m })}>{m.san}</button>
      ))}
      {moves.length > SHOWN && <span className="muted small">{t('look.more', { count: moves.length - SHOWN })}</span>}
    </div>
  );
  return (
    <Sheet title={t('look.title')} onClose={onClose}>
      <div className="lf-board">
        <Board fen={fen} free interactive={false} arrows={arrows} orientation={fen.split(' ')[1] === 'b' ? 'black' : 'white'} />
      </div>
      <div className="lf-intro"><Sheru pose="thoughtful" size={40} /><p className="small">{t('look.intro')}</p></div>
      <div className="lf-q">
        <h3><span className="td-no">1</span>{t('look.q1').replace(/^\d+\.\s*/, '')}</h3>
        {look.inCheck && <p><strong>{t('look.inCheck')}</strong></p>}
        {threats.length ? (
          <ul className="lf-threats">
            {threats.map((x) => (
              <li key={x.from + x.to}>
                <button type="button" className="lf-row" aria-pressed={focus.kind === 'threats'} onClick={() => setFocus({ kind: 'threats' })}>
                  <span className="lf-dot" aria-hidden="true" />{t('look.threat', { piece: t(`piece.${x.piece}`), from: x.from, target: t(`piece.${x.target}`), to: x.to })}
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{t('look.noThreat')}</p>}
      </div>
      <div className="lf-q">
        <h3><span className="td-no">2</span>{t('look.q2').replace(/^\d+\.\s*/, '')}</h3>
        <p className="small muted">{t('lf.checks')}</p>
        {look.checkMoves.length ? chips(look.checkMoves) : <p className="muted">{t('look.noChecks')}</p>}
        <p className="small muted">{t('lf.captures')}</p>
        {look.captureMoves.length ? chips(look.captureMoves) : <p className="muted">{t('look.noCaptures')}</p>}
      </div>
      <div className="lf-q">
        <h3><span className="td-no">3</span>{t('look.q3').replace(/^\d+\.\s*/, '')}</h3>
        {(['w', 'b'] as const).map((side) => {
          const mine = found.filter((f) => f.side === side).slice(0, SHOWN);
          return mine.length ? (
            <div key={side}>
              <p><strong>{t(`imb.has.${side}`)}</strong></p>
              <ul>{mine.map((f) => <li key={f.key + (f.params?.sq ?? f.params?.file ?? '')}>{t(f.key, f.params ?? {})}</li>)}</ul>
            </div>
          ) : null;
        })}
        {!found.length && <p className="muted">{t('imb.none')}</p>}
        <p className="muted small">{t('imb.note')}</p>
        <p>{t('look.safe')}</p>
      </div>
    </Sheet>
  );
}
