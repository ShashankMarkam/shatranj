import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Chessboard, defaultArrowOptions, defaultPieces, type ChessboardOptions } from 'react-chessboard';
import type { Square, Uci } from './exercise/types';
import { legalTargets, moveKind, needsPromotion, sideToMove } from './moves';
import { usePrefs } from '../prefs/prefs';
import { parseTyped, piecesBySide } from './typed';
import { playSound } from '../sound/sound';

export type HighlightKind = 'selected' | 'target' | 'right' | 'wrong' | 'missing' | 'last' | 'pick' | 'star';

export interface Arrow {
  from: Square;
  to: Square;
  tone?: 'brand' | 'right' | 'muted';
}

export interface BoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  /** Tap mode: every tap is reported (tapSquare exercises). */
  onTapSquare?: (square: Square) => void;
  /** Move mode: tap or drag a piece. Only legal moves are reported. */
  onMove?: (uci: Uci) => void;
  /** Called when the player taps a square that is not a legal target. */
  onIllegal?: () => void;
  highlights?: Partial<Record<Square, HighlightKind[]>>;
  arrows?: Arrow[];
  interactive?: boolean;
  /** Board editor: show any arrangement, even one that is not a legal position (no kings, and so on). */
  free?: boolean;
  /** Change this number to shake the board (wrong answer). */
  shake?: number;
}

const PROMOTION_PIECES = ['q', 'r', 'b', 'n'] as const;
const ARROW_COLOURS = { brand: '#3E6FB5', right: '#3F8A63', muted: 'rgba(35, 36, 44, 0.5)' } as const;

/** Layer each highlight kind as a background; later kinds paint over earlier ones. */
function squareStyle(kinds: HighlightKind[], occupied: boolean): CSSProperties {
  const layers: string[] = [];
  const style: CSSProperties = { width: '100%', height: '100%', position: 'relative' };
  if (kinds.includes('star')) layers.push('linear-gradient(rgba(242,176,76,.32), rgba(242,176,76,.32))');
  if (kinds.includes('last')) layers.push('linear-gradient(rgba(242,176,76,.4), rgba(242,176,76,.4))');
  if (kinds.includes('selected') || kinds.includes('pick')) layers.push('linear-gradient(rgba(242,176,76,.6), rgba(242,176,76,.6))');
  if (kinds.includes('right')) layers.push('linear-gradient(rgba(63,138,99,.55), rgba(63,138,99,.55))');
  if (kinds.includes('wrong')) layers.push('linear-gradient(rgba(200,68,44,.55), rgba(200,68,44,.55))');
  if (kinds.includes('target')) {
    layers.push(
      occupied
        ? 'radial-gradient(circle, transparent 58%, rgba(35,36,44,.28) 60%, rgba(35,36,44,.28) 72%, transparent 74%)'
        : 'radial-gradient(circle, rgba(35,36,44,.26) 0 17%, transparent 19%)',
    );
  }
  if (layers.length) style.backgroundImage = layers.join(', ');
  if (kinds.includes('missing')) style.boxShadow = 'inset 0 0 0 4px #3F8A63';
  return style;
}

/**
 * Shatranj's board, built on react-chessboard (MIT): smooth piece animation, drag and tap
 * to move, arrows. Every square also carries a label so screen readers can use it (brief 19).
 */
export function Board({
  fen,
  orientation = 'white',
  onTapSquare,
  onMove,
  onIllegal,
  highlights = {},
  arrows = [],
  interactive = true,
  free = false,
  shake = 0,
}: BoardProps) {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const position = useMemo(() => new Chess(fen, free ? { skipValidation: true } : undefined), [fen, free]);
  // Selection belongs to one position; a new FEN clears it without an effect.
  const [sel, setSel] = useState<{ fen: string; square: Square } | null>(null);
  const [promo, setPromo] = useState<{ fen: string; from: Square; to: Square } | null>(null);
  const selected = sel && sel.fen === fen ? sel.square : null;
  const pendingPromo = promo && promo.fen === fen ? promo : null;
  const targets = useMemo(() => (selected ? legalTargets(fen, selected) : []), [fen, selected]);
  const turn = sideToMove(fen);
  // Typed moves and "read the board" (for screen readers and low vision), switched on in Access and data.
  const showTyped = prefs.typeMoves && !!onMove && interactive && !onTapSquare && !free;
  const [typed, setTyped] = useState('');
  // A keyboard or screen reader should tab through the board once, not 64 times: one square is the tab stop and the arrow keys move it.
  const [stop, setStop] = useState<string | null>(null);
  const [say, setSay] = useState<{ fen: string; text: string } | null>(null);
  const sayText = say && say.fen === fen ? say.text : '';

  // A sound for every single legal move that changes the board (yours, the bot's, a puzzle reply).
  const shown = useRef(fen);
  useEffect(() => {
    const before = shown.current;
    shown.current = fen;
    if (before === fen || free) return;
    const kind = moveKind(before, fen);
    if (kind) playSound(kind);
  }, [fen, free]);

  // An illegal move only reports itself; the board no longer shakes (the shake prop is for wrong answers)
  function bump() {
    onIllegal?.();
  }

  function attempt(from: Square, to: Square) {
    if (!legalTargets(fen, from).includes(to)) return false;
    if (needsPromotion(fen, from, to)) {
      if (prefs.autoQueen) onMove?.(from + to + 'q');
      else setPromo({ fen, from, to });
    } else onMove?.(from + to);
    return true;
  }

  function submitTyped() {
    const u = parseTyped(fen, typed);
    if (!u) {
      setSay({ fen, text: t('board.typedBad') });
      onIllegal?.();
      return;
    }
    setTyped('');
    if (u.length === 5) onMove?.(u);
    else attempt(u.slice(0, 2), u.slice(2, 4));
  }

  function readAloud() {
    const by = piecesBySide(fen);
    const side = (c: 'w' | 'b') => t('board.readSide', { side: t(c === 'w' ? 'board.sideW' : 'board.sideB'), list: by[c].map((p) => `${t(`piece.${p.type}`)} ${p.square}`).join(', ') });
    setSay({ fen, text: `${side('w')} ${side('b')}` });
  }

  function handleTap(sq: Square) {
    if (!interactive || pendingPromo) return;
    if (onTapSquare) {
      onTapSquare(sq);
      return;
    }
    if (!onMove || prefs.moveMethod === 'drag') return;
    const piece = position.get(sq as never);
    if (selected && targets.includes(sq)) {
      attempt(selected, sq);
      setSel(null);
      return;
    }
    if (piece && piece.color === turn) {
      setSel(selected === sq ? null : { fen, square: sq });
      return;
    }
    if (selected) {
      setSel(null);
      bump();
    }
  }

  function label(sq: Square): string {
    const piece = position.get(sq as never);
    if (!piece) return t('board.squareEmpty', { square: sq });
    const name = t(`piece.${piece.type}`);
    return t('board.squarePiece', {
      square: sq,
      piece: t(piece.color === 'w' ? 'board.white' : 'board.black', { piece: name }),
    });
  }

  const options: ChessboardOptions = {
    id: 'shala-board',
    position: fen,
    boardOrientation: orientation,
    allowDragging: interactive && !onTapSquare && !!onMove && !pendingPromo && prefs.moveMethod !== 'click',
    allowDrawingArrows: false,
    animationDurationInMs: prefs.calm || prefs.dataSaver ? 0 : 220,
    showNotation: prefs.coords,
    lightSquareStyle: { backgroundColor: 'var(--sq-light)' },
    darkSquareStyle: { backgroundColor: 'var(--sq-dark)' },
    boardStyle: { borderRadius: 2, overflow: 'hidden', boxShadow: '0 0 0 1px var(--text), 4px 4px 0 var(--pink)' },
    alphaNotationStyle: { fontSize: 11, fontWeight: 600, color: 'var(--text)', opacity: 0.7, bottom: 2, right: 4 },
    numericNotationStyle: { fontSize: 11, fontWeight: 600, color: 'var(--text)', opacity: 0.7, top: 2, left: 3 },
    draggingPieceStyle: { transform: 'scale(1.15)' },
    canDragPiece: ({ piece }) => piece.pieceType.startsWith(turn),
    onPieceDrop: ({ sourceSquare, targetSquare }) => {
      if (!targetSquare || !interactive) return false;
      if (sourceSquare !== targetSquare && !attempt(sourceSquare, targetSquare)) bump();
      setSel(null);
      return false; // the exercise decides what the board shows next
    },
    onSquareClick: ({ square }) => handleTap(square),
    arrows: arrows.map((a) => ({ startSquare: a.from, endSquare: a.to, color: ARROW_COLOURS[a.tone ?? 'brand'] })),
    arrowOptions: {
      ...defaultArrowOptions,
      colors: { default: ARROW_COLOURS.brand, shift: ARROW_COLOURS.brand, ctrl: ARROW_COLOURS.brand, alt: ARROW_COLOURS.brand, meta: ARROW_COLOURS.brand },
      arrowWidthDenominator: 5,
      opacity: 0.85,
    },
    squareRenderer: ({ square, children }) => {
      const kinds: HighlightKind[] = (highlights[square] ?? []).filter((k) => prefs.lastMove || k !== 'last');
      if (selected === square) kinds.push('selected');
      if (prefs.showLegal && targets.includes(square)) kinds.push('target');
      const occupied = !!position.get(square as never);
      return (
        <div
          role="gridcell"
          tabIndex={interactive && square === (stop ?? selected ?? (orientation === 'black' ? 'e7' : 'e2')) ? 0 : -1}
          onFocus={() => setStop(square)}
          aria-label={label(square)}
          aria-selected={selected === square || kinds.includes('pick')}
          aria-disabled={!interactive}
          data-testid={`sq-${square}`}
          style={squareStyle(kinds, occupied)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleTap(square);
              return;
            }
            // arrow keys walk the squares, so a keyboard or a switch can play the whole board
            const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
            if (!step) return;
            e.preventDefault();
            const flip = orientation === 'black' ? -1 : 1;
            const file = 'abcdefgh'.indexOf(square[0]) + step[0] * flip;
            const rank = Number(square[1]) + step[1] * flip;
            if (file < 0 || file > 7 || rank < 1 || rank > 8) return;
            const next = `${'abcdefgh'[file]}${rank}`;
            setStop(next); // also here, because a focus event is not sent while the window is in the background
            document.querySelector<HTMLElement>(`[data-testid="sq-${next}"]`)?.focus();
          }}
        >
          {children}
          {kinds.includes('right') && <span className="mark" aria-hidden="true">✓</span>}
          {kinds.includes('wrong') && <span className="mark" aria-hidden="true">✗</span>}
          {kinds.includes('star') && <span className="mark star" aria-hidden="true">★</span>}
        </div>
      );
    },
  };

  const shakeTotal = shake;

  return (
    <div className={`board-wrap${shakeTotal > 0 ? ` shake-${shakeTotal % 2}` : ''}`}>
      <div className="board" role="grid" aria-label={t('board.label')}>
        <Chessboard options={options} />
      </div>

      {showTyped && (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); submitTyped(); }}>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t('board.typedHint')} aria-label={t('board.typedHint')} autoCapitalize="off" autoComplete="off" spellCheck={false} />
          <button type="submit" className="btn compact" disabled={!typed.trim()}>{t('board.typedGo')}</button>
          <button type="button" className="btn secondary compact" onClick={readAloud}>{t('board.readBoard')}</button>
        </form>
      )}
      {prefs.typeMoves && <p className={sayText ? 'typed-say' : 'sr-only'} role="status" aria-live="polite">{sayText || t('board.turnIs', { side: t(turn === 'w' ? 'board.sideW' : 'board.sideB') })}</p>}

      {pendingPromo && (
        <div className="promo" role="dialog" aria-label={t('board.promote')}>
          <p>{t('board.promote')}</p>
          <div className="promo-pieces">
            {PROMOTION_PIECES.map((p) => (
              <button
                key={p}
                type="button"
                className="promo-btn"
                aria-label={t(`piece.${p}`)}
                onClick={() => {
                  setPromo(null);
                  onMove?.(pendingPromo.from + pendingPromo.to + p);
                }}
              >
                {defaultPieces[`${turn}${p.toUpperCase()}`]()}
              </button>
            ))}
          </div>
          <button type="button" className="btn secondary" onClick={() => setPromo(null)}>
            {t('board.cancel')}
          </button>
        </div>
      )}
    </div>
  );
}
