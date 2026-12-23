import { pieceSet, usePieceStyle } from '../chess/pieces';

const FILES = 8;

/** A small, non-interactive board for thumbnails: from the board part of a FEN. */
export function MiniBoard({ board, flip = false, label }: { board: string; flip?: boolean; label?: string }) {
  const pieces = pieceSet(usePieceStyle());
  const cells: { key: string; piece: string }[] = [];
  const rows = board.split('/');
  rows.forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += Number(ch); continue; }
      const white = ch === ch.toUpperCase();
      const file = flip ? FILES - 1 - f : f;
      const rank = flip ? FILES - 1 - r : r;
      cells.push({ key: `${file}-${rank}`, piece: `${white ? 'w' : 'b'}${ch.toUpperCase()}`, });
      f++;
    }
  });
  return (
    <div className="miniboard" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {cells.map(({ key, piece }) => {
        const [file, rank] = key.split('-').map(Number);
        const Piece = pieces[piece];
        return (
          <span key={key} className="mini-piece" style={{ left: `${file * 12.5}%`, top: `${rank * 12.5}%` }}>
            {Piece ? Piece() : null}
          </span>
        );
      })}
    </div>
  );
}
