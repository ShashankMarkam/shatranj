import { backTarget } from '../app/back';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { defaultPieces } from 'react-chessboard';
import { Board } from '../chess/Board';
import { START } from '../chess/parseInput';
import { EMPTY_KINGS, cellsOf, fenOf, problemWith, type Rights } from '../chess/editor';
import { Segmented } from '../ui/Segmented';

const WHITE = ['K', 'Q', 'R', 'B', 'N', 'P'];
const ALL_RIGHTS: Rights = { K: true, Q: true, k: true, q: true };

/** Board editor: set up any position, see its FEN, open it on the analysis board. */
export default function BoardEditor() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [cells, setCells] = useState(() => cellsOf(EMPTY_KINGS));
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [rights, setRights] = useState<Rights>(ALL_RIGHTS);
  const [tool, setTool] = useState('P'); // a piece letter, or 'x' to erase
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const fen = fenOf(cells, turn, rights);
  const problem = problemWith(fen);

  const place = (sq: string) => {
    const i = (8 - Number(sq[1])) * 8 + 'abcdefgh'.indexOf(sq[0]);
    setCells((c) => c.map((v, j) => (j !== i ? v : tool === 'x' || v === tool ? '' : tool)));
  };
  const copy = () => {
    void navigator.clipboard?.writeText(fen).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); }, () => undefined);
  };
  const piece = (p: string) => {
    const white = p === p.toUpperCase();
    const name = `${t(white ? 'editor.white' : 'editor.black')} ${t(`editor.piece.${p.toUpperCase()}`)}`;
    return (
      <button key={p} type="button" className="tool" aria-pressed={tool === p} aria-label={name} title={name} onClick={() => setTool(p)}>
        {defaultPieces[`${white ? 'w' : 'b'}${p.toUpperCase()}`]()}
      </button>
    );
  };
  const castle = (k: keyof Rights, label: string) => (
    <label key={k} className="check">
      <input type="checkbox" checked={rights[k]} onChange={(e) => setRights({ ...rights, [k]: e.target.checked })} /> {label}
    </label>
  );

  return (
    <div className="fit-screen split" style={{ ['--chrome' as string]: '440px' }}>
      <header className="lesson-top">
        <Link to={backTarget('/analyze')} className="icon-btn" aria-label={t('common.back')}>←</Link>
        <h1 className="grow">{t('editor.title')}</h1>
      </header>
      <Board fen={fen} free orientation={flipped ? 'black' : 'white'} onTapSquare={place} />
      <div className="lesson-foot stack">
        <div className="tools" role="group" aria-label={t('editor.palette')}>
          {WHITE.map((p) => piece(p))}
          <button type="button" className="tool erase" aria-pressed={tool === 'x'} aria-label={t('editor.erase')} title={t('editor.erase')} onClick={() => setTool('x')}>✕</button>
          {WHITE.map((p) => piece(p.toLowerCase()))}
        </div>
        <Segmented label={t('editor.turn')} value={turn} onChange={setTurn}
          options={[{ value: 'w', label: t('editor.whiteMoves') }, { value: 'b', label: t('editor.blackMoves') }]} />
        {problem && <p className="feedback fb-tryAgain" role="status">{t(`editor.problem.${problem}`)}</p>}
        <div className="trio">
          <button type="button" className="btn secondary compact" title={t('editor.startTitle')} onClick={() => { setCells(cellsOf(START)); setRights(ALL_RIGHTS); setTurn('w'); }}>{t('editor.start')}</button>
          <button type="button" className="btn secondary compact" onClick={() => { setCells(cellsOf(EMPTY_KINGS)); setRights(ALL_RIGHTS); }}>{t('editor.clear')}</button>
          <button type="button" className="btn secondary compact" onClick={() => setFlipped(!flipped)}>{t('editor.flip')}</button>
        </div>
        <button type="button" className="btn" disabled={!!problem} onClick={() => navigate(`/train/analysis?fen=${encodeURIComponent(fen)}`)}>{t('editor.analyse')}</button>
        <details className="more">
          <summary>{t('editor.more')}</summary>
          <div className="row-between wrap">
            <span className="eyebrow">{t('editor.white')}</span>{castle('K', 'O-O')}{castle('Q', 'O-O-O')}
            <span className="eyebrow">{t('editor.black')}</span>{castle('k', 'O-O')}{castle('q', 'O-O-O')}
          </div>
          <div className="row-between">
            <input className="input fen" readOnly value={fen} aria-label="FEN" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn secondary compact" onClick={copy}>{copied ? t('editor.copied') : t('editor.copy')}</button>
          </div>
        </details>
      </div>
    </div>
  );
}
