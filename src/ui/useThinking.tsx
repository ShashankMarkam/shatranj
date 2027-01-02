import { useTranslation } from 'react-i18next';
import { purposeOf } from '../chess/purpose';
import { reasonFor } from '../chess/reason';

/** Puts what a move is for, and what a slip let go, into words. */
export function useThinking() {
  const { t } = useTranslation();
  const name = (p?: string) => (p ? t(`piece.${p}`) : '');
  const what = (f?: { key: string; params?: Record<string, string | number> }) => (f ? t(f.key, f.params ?? {}) : '');
  return {
    idea: (fen: string, uci: string, about: Parameters<typeof purposeOf>[2]): string[] => purposeOf(fen, uci, about).map(({ key, params: p, extra }) =>
      t(`think.${key}`, { ...p, ...(p.count && { count: Number(p.count) }), piece: name(p.piece), by: name(p.by), a: key === 'room' ? p.a : name(p.a), b: key === 'room' ? p.b : name(p.b), front: name(p.front), back: name(p.back), taken: name(p.taken), target: name(p.target), what: what(extra) })),
    /** `reply` is the other side's best answer, for a mistake the board alone cannot explain. */
    slip: (fen: string, played: string, best: string, reply?: string): string => {
      const r = reasonFor(fen, played, best);
      if (reply && r.key !== 'mate' && r.key !== 'hang' && r.key !== 'allowsFork') return t('slip.allows', { reply, san: r.params.san });
      // a "gain" read from the position is not proof (a capture may just be retaken), so only the move is named
      return t(`slip.${r.key === 'gains' ? 'generic' : r.key}`, { ...r.params, piece: name(r.params.piece) });
    },
  };
}
