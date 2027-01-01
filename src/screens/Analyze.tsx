import { FirstUseTip } from '../ui/FirstUseTip';
import { Scribble } from '../ui/Scribble';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { Icon, type IconName } from '../app/Icon';
import { Ico } from '../ui/Ico';
import { Stage } from '../ui/Stage';
import { db } from '../progress/db';
import { loadMistakes, toFix } from '../coach/mistakes';
import { getLastGame } from '../engine/lastGame';
import { Chess } from 'chess.js';
import { playUci } from '../chess/moves';
import { useMemo } from 'react';

/** Analyse: the board, and everything that looks back at games. */
export default function Analyze() {
  const { t } = useTranslation();
  const games = useLiveQuery(async () => (await db.games.count()) + (await db.online.count()), []);
  const studies = useLiveQuery(() => db.studies.count(), []);
  const wrong = useLiveQuery(async () => toFix(await loadMistakes()).length, []);
  // the board shows where your last game ended
  const fen = useMemo(() => {
    const g = getLastGame();
    if (!g) return undefined;
    try { const c = new Chess(g.start); g.moves.forEach((m) => playUci(c, m)); return c.fen(); } catch { return undefined; }
  }, []);
  const rows: [string, IconName, string, number?][] = [
    ['/play/review', 'lupa', 'analyze.review'],
    ['/analyze/mistakes', 'alert', 'mk.title', wrong],
    ['/play/history', 'history', 'play.history', games],
    ['/train/studies', 'bookmark', 'analyze.saved', studies],
    ['/play/import', 'tray', 'analyze.import'],
    ['/train/editor', 'pencil', 'analyze.editor'],
    ['/train/openings/explore', 'compass', 'analyze.explorer'],
    ['/analyze/classics', 'trophy', 'classic.title'],
  ];
  return (
    <section className="analyze" aria-labelledby="screen-title">
      <Stage
        fen={fen} to="/train/analysis" label={t('analyze.board')}
        head={<h1 id="screen-title" className="side-title"><Icon name="board" size={28} /><span>{t('analyze.title')}<Scribble /></span></h1>}
        foot={<Link className="btn btn-ico" to="/train/analysis"><Ico name="search" /><span>{t('analyze.board')}</span></Link>}
      >
        <FirstUseTip feature="analysis"/>
        <div className="list-rows an-tiles">
          {rows.map(([to, icon, label, n]) => <Link key={to} to={to} state={to === '/play/review' ? { newest: true } : undefined}><Icon name={icon} size={30} /><strong>{t(label)}</strong>{n ? <span className="count-chip">{n}</span> : null}</Link>)}
        </div>
      </Stage>
    </section>
  );
}
