import { Link } from 'react-router';
import { usePrefs } from '../prefs/prefs';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { Icon, type IconName } from '../app/Icon';
import { MiniBoard } from '../openings/MiniBoard';

/** Analyze: your games, the analysis board, saved analysis and the board editor, all in one place. */
export default function Analyze() {
  const { t } = useTranslation();
  const prefs = usePrefs();
  const games = useLiveQuery(() => db.games.count(), []) ?? 0;
  const studies = useLiveQuery(() => db.studies.count(), []) ?? 0;
  const rows: { to: string; icon: IconName; id: string; chip?: number; sub?: string }[] = [
    { to: '/play/history', icon: 'kitaab', id: 'history', chip: games, sub: games ? t('play.history.sub', { count: games }) : t('play.history.none') },
    { to: '/play/review', icon: 'board', id: 'review' },
    { to: '/train/studies', icon: 'goti', id: 'saved', chip: studies, sub: studies ? t('analyze.saved.sub', { count: studies }) : t('studies.sub') },
    { to: '/train/editor', icon: 'pawn', id: 'editor' },
    { to: '/play/games', icon: 'patang', id: 'online' },
    { to: '/play/import', icon: 'kitaab', id: 'import' },
    { to: '/train/openings/explore', icon: 'kitaab', id: 'explorer' },
  ];
  return (
    <section className="page" aria-labelledby="screen-title">
      <div className="page-head">
        <div>
          <p className="eyebrow">{t('analyze.eyebrow')}</p>
          <h1 id="screen-title" className="display">{t('analyze.title')}</h1>
        </div>
      </div>
      <div className="two-up">
      <Link className="card an-card" to="/train/analysis">
        <div className="an-board"><MiniBoard board="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR" label={t('an.boardAlt')} /></div>
        <div className="row-between">
          <span><strong>{t('analyze.board')}</strong><span className="muted small block">{t(prefs.showEval ? 'analyze.board.sub' : 'an.hidden')}</span></span>
          <span className="btn secondary compact">{t('an.open')}</span>
        </div>
      </Link>
      <div className="panel">
        {rows.map((r) => (
          <Link key={r.id} className="panel-row" to={r.to}>
            <Icon name={r.icon} size={28} />
            <span className="grow">
              <strong>{t(`analyze.${r.id}`)}</strong>
              <span className="muted small block">{r.sub ?? t(`analyze.${r.id}.sub`)}</span>
            </span>
            {r.chip !== undefined ? <span className="count-chip">{r.chip}</span> : <span className="go" aria-hidden="true">›</span>}
          </Link>
        ))}
      </div>
      </div>
    </section>
  );
}
