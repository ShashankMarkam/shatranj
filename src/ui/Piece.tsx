import { pieceSet, usePieceStyle } from '../chess/pieces';

/** One of the board's own pieces, so a knight looks the same on the board, in a rank and on the lesson path. */
export function Piece({ code, size = 40 }: { code: string; size?: number }) {
  const style = usePieceStyle();
  // letters and discs belong on a board; used as a picture they would say nothing
  const set = pieceSet(style === 'letters' || style === 'discs' ? 'standard' : style);
  return <span className="piece-art" style={{ width: size, height: size }} aria-hidden="true">{set[code]()}</span>;
}
