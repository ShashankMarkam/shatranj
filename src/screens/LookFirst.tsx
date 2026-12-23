import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lookFirst } from '../chess/look';
import { readImbalances } from '../chess/imbalances';
import { Board, type Arrow, type HighlightKind } from '../chess/Board';
import { Sheet } from '../ui/Sheet';
import { SHERU_IMG } from '../ui/Stage';
import { SheruFace, Spoken } from '../voice/Spoken';

const SHOWN = 6;
type Square = Arrow['from'];
type Focus = { kind: 'threats' } | { kind: 'moves' } | { kind: 'imb' } | { kind: 'find'; i: number } | { kind: 'move'; san: string; from: string; to: string };
const DEFAULT_FOR: Focus[] = [{ kind: 'threats' }, { kind: 'moves' }, { kind: 'imb' }];

/** Sheru's three questions before any move, drawn on a small board: what do they threaten, what are my checks and captures, is my move safe. */
export function LookFirst({ fen, onClose }: { fen: string; onClose: () => void }) {
  const { t } = useTranslation();
  const look = useMemo(() => lookFirst(fen), [fen]);
  const found = useMemo(() => readImbalances(fen), [fen]);
  const [focus, setFocus] = useState<Focus>({ kind: 'threats' });
  const scroller = useRef<HTMLDivElement>(null);
  // The board stays put at the top; as you scroll to a question it switches to what that question is about.
  useEffect(() => {
    const sheet = scroller.current;
    if (!sheet) return;
    let active = 0;
    const onScroll = () => {
      const line = sheet.getBoundingClientRect().top + 16;
      const secs = [...sheet.querySelectorAll<HTMLElement>('.lf-q')];
      let now = 0;
      secs.forEach((el, i) => { if (el.getBoundingClientRect().top <= line) now = i; });
      if (now !== active) { active = now; setFocus(DEFAULT_FOR[now]); }
    };
    sheet.addEventListener('scroll', onScroll, { passive: true });
    return () => sheet.removeEventListener('scroll', onScroll);
  }, []);
  const threats = look.threats.slice(0, SHOWN);
  const checkSans = new Set(look.checkMoves.map((m) => m.san));
  const arrows: Arrow[] = focus.kind === 'threats'
    ? threats.map((x) => ({ from: x.from as Square, to: x.to as Square, tone: 'wrong' as const }))
    : focus.kind === 'moves'
      ? [...look.checkMoves, ...look.captureMoves.filter((m) => !checkSans.has(m.san))].slice(0, 8).map((m) => ({ from: m.from as Square, to: m.to as Square, tone: checkSans.has(m.san) ? 'right' as const : 'brand' as const }))
      : focus.kind === 'move' ? [{ from: focus.from as Square, to: focus.to as Square, tone: 'right' as const }] : [];
  // Question 3 marks squares in orange: all of them, or just the reading you tapped.
  const highlights: Partial<Record<Square, HighlightKind[]>> = {};
  if (focus.kind === 'imb') found.forEach((f) => f.squares?.forEach((q) => { highlights[q as Square] = ['last']; }));
  if (focus.kind === 'find') found[focus.i]?.squares?.forEach((q) => { highlights[q as Square] = ['selected']; });
  const caption = focus.kind === 'threats' ? t('lf.cap.threats') : focus.kind === 'imb' ? t('lf.cap.imb') : focus.kind === 'find' ? t('lf.cap.find') : focus.kind === 'moves' ? t('lf.cap.moves') : t('lf.cap.move', { san: focus.san });
  const chips = (moves: { san: string; from: string; to: string }[], withAll = false) => (
    <div className="lf-chips">
      {withAll && <button type="button" className="lf-chip" aria-pressed={focus.kind === 'moves'} onClick={() => setFocus({ kind: 'moves' })}>{t('lf.all')}</button>}
      {moves.slice(0, SHOWN).map((m) => (
        <button key={m.san} type="button" className="lf-chip" aria-pressed={focus.kind === 'move' && focus.san === m.san} onClick={() => setFocus({ kind: 'move', ...m })}>{m.san}</button>
      ))}
      {moves.length > SHOWN && <span className="muted small">{t('look.more', { count: moves.length - SHOWN })}</span>}
    </div>
  );
  return (
    <Sheet title={t('look.title')} onClose={onClose} tall>
      <div className="lf-stick">
        <div className="lf-board">
          <Board fen={fen} free interactive={false} arrows={arrows} highlights={highlights} orientation={fen.split(' ')[1] === 'b' ? 'black' : 'white'} />
        </div>
        <p className="lf-cap small" aria-live="polite">{caption}</p>
      </div>
      <div className="lf-scroll" ref={scroller}>
      <div className="lf-intro"><SheruFace><img className="sheru-av" src={SHERU_IMG} alt="" width="40" height="40" /></SheruFace><Spoken as="p" className="small">{t('look.intro')}</Spoken></div>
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
        {look.checkMoves.length ? chips(look.checkMoves, true) : <p className="muted">{t('look.noChecks')}</p>}
        <p className="small muted">{t('lf.captures')}</p>
        {look.captureMoves.length ? chips(look.captureMoves, look.checkMoves.length === 0) : <p className="muted">{t('look.noCaptures')}</p>}
      </div>
      <div className="lf-q">
        <h3><span className="td-no">3</span>{t('look.q3').replace(/^\d+\.\s*/, '')}</h3>
        {(['w', 'b'] as const).map((side) => {
          const mine = found.filter((f) => f.side === side).slice(0, SHOWN);
          return mine.length ? (
            <div key={side}>
              <p><strong>{t(`imb.has.${side}`)}</strong></p>
              <ul className="lf-threats">{mine.map((f) => {
                const i = found.indexOf(f);
                const text = t(f.key, f.params ?? {});
                return (
                  <li key={f.key + (f.params?.sq ?? f.params?.file ?? '')}>
                    {f.squares ? (
                      <button type="button" className="lf-row lf-imb" aria-pressed={focus.kind === 'find' && focus.i === i} onClick={() => setFocus({ kind: 'find', i })}><span className="lf-dot" aria-hidden="true" />{text}</button>
                    ) : <span className="lf-plain">{text}</span>}
                  </li>
                );
              })}</ul>
            </div>
          ) : null;
        })}
        {!found.length && <p className="muted">{t('imb.none')}</p>}
        <p className="muted small">{t('imb.note')}</p>
        <p>{t('look.safe')}</p>
      </div>
      </div>
    </Sheet>
  );
}
