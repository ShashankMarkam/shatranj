import { FirstUseTip } from '../ui/FirstUseTip';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { CoachNext } from '../coach/CoachNext';
import { Ico } from '../ui/Ico';
import type { Outcome } from '../games/store';
import { ResultArt } from '../ui/ResultArt';

interface Props {
  title: string;
  sub: string;
  /** null when the game never really started. */
  outcome: Outcome | null;
  rating?: ReactNode;
  onReview?: () => void;
  onRematch: () => void;
  rematchLabel: string;
  rematchOff?: boolean;
  onNew: () => void;
  shareText: string;
  onBoard: () => void;
  children?: ReactNode;
}

/** The end of any game: what happened, then review, rematch, a new game or share. */
export function GameOver({ title, sub, outcome, rating, onReview, onRematch, rematchLabel, rematchOff, onNew, shareText, onBoard, children }: Props) {
  const { t } = useTranslation();
  const share = () => {
    if (typeof navigator.share === 'function') void navigator.share({ text: shareText }).catch(() => undefined);
    else window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener');
  };
  return (
    <div className="pg fin go" role="status">
      {outcome ? <ResultArt outcome={outcome} /> : <span className="go-badge"><Icon name="board" size={56} width={2.4} /></span>}
      <h1 className="display">{title}</h1>
      <p className="muted">{sub}</p>
      {rating}
      {onReview && <button type="button" className="btn btn-ico go-review-primary" onClick={onReview}><Ico name="search" /><span>{t('go.review')}</span></button>}
      <button type="button" className="link-btn small go-see" onClick={onBoard}>{t('go.board')}</button>
      {children}
      {onReview && <FirstUseTip feature="review"/>}
      <CoachNext />
      <div className="pg-foot">
        <div className="foot-row">
          <button type="button" className="btn secondary" onClick={onNew}>{t('go.new')}</button>
          <button type="button" className="btn secondary" disabled={rematchOff} onClick={onRematch}>{rematchLabel}</button>
          <button type="button" className="btn secondary sq" aria-label={t('game.share')} title={t('game.share')} onClick={share}><Ico name="share" size={22} /></button>
        </div>
      </div>
    </div>
  );
}
