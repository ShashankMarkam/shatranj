import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { updateSettings } from '../progress/settings';

export default function YourLevel() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  async function startNew() {
    await updateSettings({ startLevel: 1, onboarded: true });
    navigate('/');
  }

  return (
    <section className="stack" aria-labelledby="screen-title">
      <h1 id="screen-title">{t('screen.start.title')}</h1>
      <button type="button" className="choice" onClick={() => void startNew()}>
        <span className="choice-title">{t('screen.start.new')}</span>
        <span className="muted small">{t('screen.start.newHint')}</span>
      </button>
      <Link className="choice" to="/start/import/chesscom">
        <span className="choice-title">{t('screen.start.chesscom')}</span>
        <span className="muted small">{t('screen.start.importHint')}</span>
      </Link>
      <Link className="choice" to="/start/import/lichess">
        <span className="choice-title">{t('screen.start.lichess')}</span>
        <span className="muted small">{t('screen.start.importHint')}</span>
      </Link>
      <Link className="choice" to="/start/check?mode=ten">
        <span className="choice-title">{t('screen.start.test')}</span>
        <span className="muted small">{t('screen.start.testHint')}</span>
      </Link>
    </section>
  );
}
