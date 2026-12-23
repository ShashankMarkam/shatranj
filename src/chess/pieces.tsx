import { cloneElement, useSyncExternalStore, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { defaultPieces, type PieceRenderObject } from 'react-chessboard';

export const PIECE_STYLES = ['standard', 'indigo', 'rose', 'forest', 'letters', 'discs'] as const;
export type PieceStyle = (typeof PIECE_STYLES)[number];

/** Ink for [white pieces' body, black pieces' body]. */
const TINTS: Record<string, [string, string]> = {
  indigo: ['#FDF8EC', '#27447A'],
  rose: ['#FFF3F5', '#8C3A55'],
  forest: ['#F8F6E6', '#2F5D4A'],
};

type El = ReactElement<{ fill?: string; style?: CSSProperties; children?: ReactNode }>;

/** The library's drawings with their black and white swapped for a tint, shape by shape. */
function recolour(node: ReactNode, map: Record<string, string>): ReactNode {
  if (Array.isArray(node)) return node.map((n: ReactNode) => recolour(n, map));
  if (!isValidElement(node)) return node;
  const el = node as El;
  const swap = (c: unknown) => (typeof c === 'string' ? map[c.toLowerCase()] ?? c : c);
  const { fill, style, children } = el.props;
  return cloneElement(
    el,
    { ...(fill && { fill: swap(fill) as string }), ...(style?.fill && { style: { ...style, fill: swap(style.fill) as string } }) },
    ...(children === undefined ? [] : [recolour(children, map)].flat()),
  );
}

/** A letter or a plain disc: for learning the letters of notation, or for playing without seeing which piece is which. */
function token(code: string, letter: boolean) {
  const white = code[0] === 'w';
  return () => (
    <svg viewBox="0 0 45 45" width="100%" height="100%" aria-hidden="true">
      <circle cx="22.5" cy="22.5" r={letter ? 17 : 14} fill={white ? '#FDF8EC' : '#23242C'} stroke={white ? '#23242C' : '#FDF8EC'} strokeWidth="1.5" />
      {letter && <text x="22.5" y="30" textAnchor="middle" fontSize="21" fontWeight="700" fill={white ? '#23242C' : '#FDF8EC'}>{code[1]}</text>}
    </svg>
  );
}

const cache = new Map<string, PieceRenderObject>();

// Thumbnails can be on screen by the hundred, so they share this one value instead of each reading the settings row.
const KEY = 'shatranj-pieces';
let current = (() => { try { return localStorage.getItem(KEY) ?? 'standard'; } catch { return 'standard'; } })();
const listeners = new Set<() => void>();
export function setPieceStyle(style: string): void {
  if (style === current) return;
  current = style;
  try { localStorage.setItem(KEY, style); } catch { /* storage blocked: the choice still applies until reload */ }
  listeners.forEach((f) => f());
}
export const usePieceStyle = (): string => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => current);

export function pieceSet(style: string): PieceRenderObject {
  if (style === 'standard' || !(PIECE_STYLES as readonly string[]).includes(style)) return defaultPieces;
  let set = cache.get(style);
  if (set) return set;
  set = Object.fromEntries(Object.entries(defaultPieces).map(([code, draw]) => {
    if (style === 'letters' || style === 'discs') return [code, token(code, style === 'letters')];
    const [w, b] = TINTS[style];
    const map: Record<string, string> = code[0] === 'w' ? { '#ffffff': w, '#fff': w } : { '#000000': b, '#000': b };
    return [code, (props?: Parameters<typeof draw>[0]) => recolour(draw(props), map) as ReturnType<typeof draw>];
  })) as PieceRenderObject;
  cache.set(style, set);
  return set;
}
