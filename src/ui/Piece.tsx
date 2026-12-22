import { defaultPieces } from 'react-chessboard';

/** One of the board's own pieces, so a knight looks the same on the board, in a rank and on the lesson path. */
export function Piece({ code, size = 40 }: { code: string; size?: number }) {
  return <span className="piece-art" style={{ width: size, height: size }} aria-hidden="true">{defaultPieces[code]()}</span>;
}
