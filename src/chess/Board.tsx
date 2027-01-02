import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Chessboard, defaultArrowOptions, type ChessboardOptions } from 'react-chessboard';
import { pieceSet } from './pieces';
import type { Square, Uci } from './exercise/types';
import { legalTargets, moveKind, needsPromotion, sideToMove } from './moves';
import { ANIM_MS, usePrefs } from '../prefs/prefs';
import { parseTyped, piecesBySide } from './typed';
import { playSound } from '../sound/sound';
import { useSquareColours } from './squareColours';

export type HighlightKind = 'selected' | 'target' | 'right' | 'wrong' | 'missing' | 'last' | 'pick' | 'star' | 'check';

export interface Arrow {
  from: Square;
  to: Square;
  tone?: 'brand' | 'right' | 'muted' | 'wrong';
  /** A threat rather than a suggestion. */
  dashed?: boolean;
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
  /** Something drawn on one square, such as a review's move badge. */
  mark?: { square: Square; el: ReactNode };
  interactive?: boolean;
  /** Board editor: show any arrangement, even one that is not a legal position (no kings, and so on). */
  free?: boolean;
  /** Kept so callers compile; the board no longer shakes on a wrong answer. */
  shake?: number;
  /** Overrides the player's choice of showing square names (the board-vision drill hides them). */
  coords?: boolean;
  /** Squares to black out, pieces and all (the fog-of-war variant). */
  fog?: Square[];
}

const PROMOTION_PIECES = ['q', 'r', 'b', 'n'] as const;
const ARROW_COLOURS = { brand: '#3E6FB5', right: '#3F8A63', muted: '#6B7385', wrong: '#C4503F' } as const;

/** Layer each highlight kind as a background; later kinds paint over earlier ones. */
function squareStyle(kinds: HighlightKind[], occupied: boolean, tint?: string): CSSProperties {
  const layers: string[] = [];
  const style: CSSProperties = { width: '100%', height: '100%', position: 'relative' };
  if (kinds.includes('star')) layers.push('linear-gradient(rgba(242,176,76,.32), rgba(242,176,76,.32))');
  if (kinds.includes('last')) layers.push('linear-gradient(rgba(242,176,76,.4), rgba(242,176,76,.4))');
  if (kinds.includes('selected') || kinds.includes('pick')) layers.push('linear-gradient(rgba(242,176,76,.6), rgba(242,176,76,.6))');
  if (kinds.includes('check')) layers.push('radial-gradient(circle, rgba(200,68,44,.95) 0 22%, rgba(200,68,44,.55) 48%, transparent 74%)');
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
  if (tint) {
    layers.push(`linear-gradient(${tint}8C, ${tint}8C)`);
    style.boxShadow = `inset 0 0 0 3px ${tint}`;
  }
  if (kinds.includes('missing')) style.boxShadow = 'inset 0 0 0 4px #3F8A63';
  return style;
}

/** One arrow, drawn inside its start square (a 1 by 1 box) so it sits above the squares and below every piece. */
function ArrowSvg({ arrow, flip }: { arrow: Arrow; flip: 1 | -1 }) {
  const dx = ('abcdefgh'.indexOf(arrow.to[0]) - 'abcdefgh'.indexOf(arrow.from[0])) * flip;
  const dy = -(Number(arrow.to[1]) - Number(arrow.from[1])) * flip;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tip = [0.5 + dx - ux * 0.08, 0.5 + dy - uy * 0.08];
  const neck = [tip[0] - ux * 0.32, tip[1] - uy * 0.32];
  const tone = arrow.tone ?? 'brand';
  const safe = document.documentElement.hasAttribute('data-safe') && (tone === 'right' ? '#1F6FB2' : tone === 'wrong' ? '#B4540A' : null);
  const colour = safe || ARROW_COLOURS[tone];
  const w = 0.19;
  return (
    <svg viewBox="0 0 1 1" aria-hidden="true" focusable="false" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none', zIndex: 1 }}>
      <line x1={0.5} y1={0.5} x2={neck[0]} y2={neck[1]} stroke={colour} strokeWidth={0.15} strokeLinecap={arrow.dashed ? 'butt' : 'round'} strokeDasharray={arrow.dashed ? '0.22 0.12' : undefined} />
      <polygon points={`${tip[0]},${tip[1]} ${neck[0] - uy * w},${neck[1] + ux * w} ${neck[0] + uy * w},${neck[1] - ux * w}`} fill={colour} />
    </svg>
  );
}

/**
 * Shatranj's board, built on react-chessboard (MIT): smooth piece animation, drag and tap
 * to move, arrows. Every square also carries a label so screen readers can use it (brief 19).
 */
const COORD = 'clamp(8px, 2.4cqw, 13px)';

export function Board({
  fen,
  orientation = 'white',
  onTapSquare,
  onMove,
  onIllegal,
  highlights = {},
  arrows = [],
  mark,
  interactive = true,
  free = false,
  coords,
  fog,
}: BoardProps) {
  const fogId = useId();
  const { t } = useTranslation();
  const prefs = usePrefs();
  const squareTints = useSquareColours();
  const position = useMemo(() => new Chess(fen, free ? { skipValidation: true } : undefined), [fen, free]);
  // Selection belongs to one position; a new FEN clears it without an effect.
  const [sel, setSel] = useState<{ fen: string; square: Square } | null>(null);
  const [promo, setPromo] = useState<{ fen: string; from: Square; to: Square } | null>(null);
  const selected = sel && sel.fen === fen ? sel.square : null;
  const pendingPromo = promo && promo.fen === fen ? promo : null;
  const targets = useMemo(() => (selected ? legalTargets(fen, selected) : []), [fen, selected]);
  const turn = sideToMove(fen);
  // tapping exercises may ask who is in check, so only a board you play on shows it
  const inCheck = useMemo(() => {
    if (free || onTapSquare) return null;
    const attacked = (c: 'w' | 'b') => position.findPiece({ type: 'k', color: c }).find((k) => position.isAttacked(k, c === 'w' ? 'b' : 'w'));
    return attacked('w') ?? attacked('b') ?? null;
  }, [position, free, onTapSquare]);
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
    if (pendingPromo) return;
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
    for (const c of ['w', 'b'] as const) by[c] = by[c].filter((p) => !fog?.includes(p.square as Square)); // what the fog hides is not read out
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
    const piece = fog?.includes(sq) ? undefined : position.get(sq as never);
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
    // right-click and drag draws your own arrow, on boards you play or study on
    allowDrawingArrows: !!onMove && !onTapSquare,
    arrowOptions: { ...defaultArrowOptions, colors: { ...defaultArrowOptions.colors, default: '#F2A93B', shift: '#3F8A63', ctrl: '#C4503F' }, opacity: 0.8 },
    animationDurationInMs: prefs.calm || prefs.dataSaver ? 0 : ANIM_MS[prefs.anim],
    pieces: pieceSet(prefs.pieceStyle),
    showNotation: coords ?? prefs.coords,
    lightSquareStyle: { backgroundColor: 'var(--sq-light)' },
    darkSquareStyle: { backgroundColor: 'var(--sq-dark)' },
    boardStyle: { borderRadius: 8, overflow: 'hidden' },
    // sized by the board, so letters stay in the corner and clear of the pieces
    alphaNotationStyle: { fontSize: COORD, fontWeight: 600, bottom: 1, right: 2, lineHeight: 1, zIndex: 2, pointerEvents: 'none' },
    numericNotationStyle: { fontSize: COORD, fontWeight: 600, top: 1, left: 2, lineHeight: 1 },
    // each square names itself in a colour that reads on it, in every board theme and in dark mode
    lightSquareNotationStyle: { color: '#23242C' },
    darkSquareNotationStyle: { color: 'var(--note)' },
    draggingPieceStyle: { transform: 'scale(1.15)' },
    dropSquareStyle: { boxShadow: 'inset 0 0 0 4px rgba(242,176,76,.9)' },
    onPieceDrag: ({ square }) => { if (square) setSel({ fen, square }); },
    onPieceDragCancel: () => setSel(null),
    canDragPiece: ({ piece }) => piece.pieceType.startsWith(turn),
    onPieceDrop: ({ sourceSquare, targetSquare }) => {
      if (!targetSquare || !interactive) return false;
      setSel(null);
      if (sourceSquare === targetSquare) return false;
      const ok = attempt(sourceSquare, targetSquare);
      if (!ok) bump();
      return ok && !needsPromotion(fen, sourceSquare, targetSquare); // the piece stays where it was dropped, with no second slide
    },
    onSquareClick: ({ square }) => handleTap(square),
    squareRenderer: ({ square, children }) => {
      const kinds: HighlightKind[] = (highlights[square] ?? []).filter((k) => prefs.lastMove || k !== 'last');
      if (selected === square) kinds.push('selected');
      if (inCheck === square && !kinds.includes('right') && !kinds.includes('wrong')) kinds.push('check');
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
          style={squareStyle(kinds, occupied, prefs.squareColours ? squareTints[square] : undefined)}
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
            e.currentTarget.closest('.board-wrap')?.querySelector<HTMLElement>(`[data-testid="sq-${next}"]`)?.focus();
          }}
        >
          {arrows.filter((a) => a.from === square).map((a) => <ArrowSvg key={a.from + a.to} arrow={a} flip={orientation === 'black' ? -1 : 1} />)}
          <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>{children}</div>
          {mark?.square === square && mark.el}
          {kinds.includes('right') && <span className="mark" aria-hidden="true">✓</span>}
          {kinds.includes('wrong') && <span className="mark" aria-hidden="true">✗</span>}
          {kinds.includes('star') && <span className="mark star" aria-hidden="true">★</span>}
        </div>
      );
    },
  };

  return (
    <div className="board-wrap" data-fog={fog ? fogId : undefined}>
      {!!fog?.length && <style>{fog.map((s) => `[data-fog="${fogId}"] [data-square="${s}"]`).join(',')}{'{background:var(--fog,#59627a)!important}'}{fog.map((s) => `[data-fog="${fogId}"] [data-square="${s}"] svg`).join(',')}{'{visibility:hidden}'}</style>}
      <div className="board" role="grid" aria-label={t('board.label')}>
        <Chessboard options={options} />
        {pendingPromo && (() => {
          // the four pieces stand on the promotion square and the ones beside it, like a drawer
          const file = 'abcdefgh'.indexOf(pendingPromo.to[0]);
          const top = (pendingPromo.to[1] === '8') === (orientation === 'white');
          const close = () => setPromo(null);
          return (
            <div className="promo-back" onClick={close} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
              <div className="promo" role="dialog" aria-modal="true" aria-label={t('board.promote')} style={{ left: `${(orientation === 'white' ? file : 7 - file) * 12.5}%`, [top ? 'top' : 'bottom']: 0, flexDirection: top ? 'column' : 'column-reverse' }}>
                {PROMOTION_PIECES.map((p, i) => (
                  <button key={p} type="button" autoFocus={i === 0} aria-label={t(`piece.${p}`)} title={t(`piece.${p}`)}
                    onClick={(e) => { e.stopPropagation(); close(); onMove?.(pendingPromo.from + pendingPromo.to + p); }}>
                    {pieceSet(prefs.pieceStyle)[`${turn}${p.toUpperCase()}`]()}
                  </button>
                ))}
                <button type="button" className="x" aria-label={t('board.cancel')} title={t('board.cancel')} onClick={close}>×</button>
              </div>
            </div>
          );
        })()}
      </div>

      {showTyped && (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); submitTyped(); }}>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t('board.typedHint')} aria-label={t('board.typedHint')} autoCapitalize="off" autoComplete="off" spellCheck={false} />
          <button type="submit" className="btn compact" disabled={!typed.trim()}>{t('board.typedGo')}</button>
          <button type="button" className="btn secondary compact" onClick={readAloud}>{t('board.readBoard')}</button>
        </form>
      )}
      {prefs.typeMoves && <p className={sayText ? 'typed-say' : 'sr-only'} role="status" aria-live="polite">{sayText || t('board.turnIs', { side: t(turn === 'w' ? 'board.sideW' : 'board.sideB') })}</p>}
    </div>
  );
}
