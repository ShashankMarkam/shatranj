import { Scribble } from '../ui/Scribble';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Stage } from '../ui/Stage';
import { db } from '../progress/db';
import { getLastGame } from '../engine/lastGame';
import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { useMemo } from 'react';

/** Analyse: the board, and everything that looks back at games. */
export default function Analyze() {
  const { t } = useTranslation();
  const games = useLiveQuery(async () => (await db.games.count()) + (await db.online.count()), []);
  const studies = useLiveQuery(() => db.studies.count(), []);
  // the board shows where your last game ended
  const fen = useMemo(() => {
    const g = getLastGame();
    if (!g) return undefined;
    try { const c = new Chess(g.start); g.moves.forEach((m) => playUci(c, m)); return c.fen(); } catch { return undefined; }
  }, []);
  const rows: [string, IconName, string, number?][] = [
    ['/play/review', 'eye', 'analyze.review'],
    ['/play/history', 'clock', 'play.history', games],
    ['/train/studies', 'goti', 'analyze.saved', studies],
    ['/play/import', 'cloud', 'analyze.import'],
    ['/train/editor', 'pawn', 'analyze.editor'],
    ['/train/openings/explore', 'kitaab', 'analyze.explorer'],
    ['/analyze/classics', 'kamal', 'classic.title'],
  ];
  return (
    <section className="analyze" aria-labelledby="screen-title">
      <Stage
        fen={fen} to="/train/analysis" label={t('analyze.board')}
        head={<h1 id="screen-title" className="side-title"><Icon name="board" size={28} /><span>{t('analyze.title')}<Scribble /></span></h1>}
        foot={<Link className="btn btn-ico" to="/train/analysis"><Ico name="search" /><span>{t('analyze.board')}</span></Link>}
      >
        <div className="list-rows">
          {rows.map(([to, icon, label, n]) => <Link key={to} to={to} state={to === '/play/review' ? { newest: true } : undefined}><Icon name={icon} size={30} /><strong>{t(label)}</strong>{n ? <span className="count-chip">{n}</span> : null}</Link>)}
        </div>
      </Stage>
    </section>
  );
}
