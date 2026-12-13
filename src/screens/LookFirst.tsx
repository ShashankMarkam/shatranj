import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { lookFirst } from '../chess/look';
import { readImbalances } from '../chess/imbalances';
import { Sheet } from '../ui/Sheet';
import { Sheru } from '../ui/Sheru';

const SHOWN = 6;

/** Sheru's three questions before any move: what do they threaten, what are my checks and captures, is my move safe. */
export function LookFirst({ fen, onClose }: { fen: string; onClose: () => void }) {
  const { t } = useTranslation();
  const look = useMemo(() => lookFirst(fen), [fen]);
  const found = useMemo(() => readImbalances(fen), [fen]);
  const list = (moves: string[]) => moves.slice(0, SHOWN).join(', ') + (moves.length > SHOWN ? t('look.more', { count: moves.length - SHOWN }) : '');
  const threats = look.threats.slice(0, SHOWN).map((x) => t('look.threat', { piece: t(`piece.${x.piece}`), from: x.from, target: t(`piece.${x.target}`), to: x.to }));
  return (
    <Sheet title={t('look.title')} onClose={onClose}>
      <div className="intro-say">
        <Sheru pose="thoughtful" size={64} />
        <p>{t('look.intro')}</p>
      </div>
      <h3>{t('look.q1')}</h3>
      {look.inCheck && <p><strong>{t('look.inCheck')}</strong></p>}
      {threats.length ? <ul>{threats.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="muted">{t('look.noThreat')}</p>}
      <h3>{t('look.q2')}</h3>
      <p>{look.checks.length ? t('look.checks', { list: list(look.checks) }) : t('look.noChecks')}</p>
      <p>{look.captures.length ? t('look.captures', { list: list(look.captures) }) : t('look.noCaptures')}</p>
      <h3>{t('look.q3')}</h3>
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
    </Sheet>
  );
}
