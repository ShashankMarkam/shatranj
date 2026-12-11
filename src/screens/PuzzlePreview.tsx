import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Board } from '../chess/Board';
import { TopBack } from '../ui/TopBack';
import { MATE_FEN } from '../preview/mock';

/** Puzzle player preview (static position). The real player arrives in Phase 3/5. */
export default function PuzzlePreview() {
  const { t } = useTranslation();
  return (
    <div className="fit-screen" style={{ ['--chrome' as string]: '300px' }}>
      <TopBack to="/train" title={t('puzzle.title')} />
      <div className="row-between meta-row">
        <span className="eyebrow">{t('puzzle.rating', { n: 1150 })}</span>
        <span className="eyebrow">{t('puzzle.streak', { n: 4 })}</span>
      </div>
      <p className="prompt">{t('puzzle.prompt')}</p>
      <Board fen={MATE_FEN} interactive={false} />
      <div className="lesson-foot">
        <button type="button" className="btn secondary" disabled>{t('screen.lesson.hint')}</button>
        <Link className="btn secondary" to="/train">{t('puzzle.skip')}</Link>
      </div>
    </div>
  );
}
