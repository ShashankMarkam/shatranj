import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import type { Outcome } from '../games/store';
import { ResultArt } from '../ui/ResultArt';
import { SheruSays } from '../ui/bits';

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
      <p className="eyebrow" style={{ marginTop: 12 }}>{t('go.result')}</p>
      {outcome ? <ResultArt outcome={outcome} /> : <span className="go-badge"><Icon name="board" size={56} width={2.4} /></span>}
      <h1 className="display">{title}</h1>
      <p className="muted">{sub}</p>
      {rating}
      {onReview && <div style={{ textAlign: 'left', width: '100%' }}><SheruSays><p>{t(outcome === 'won' ? 'go.sheru.won' : 'go.sheru')}</p></SheruSays></div>}
      <button type="button" className="link-btn small" onClick={onBoard}>{t('go.board')}</button>
      {children}
      <div className="pg-foot">
        {onReview && <button type="button" className="btn btn-ico" onClick={onReview}><Ico name="search" /><span>{t('go.review')}</span></button>}
        <div className="acts">
          <button type="button" className="act" disabled={rematchOff} onClick={onRematch}><Ico name="repeat" size={26} /><span>{rematchLabel}</span></button>
          <button type="button" className="act" onClick={onNew}><Ico name="plus" size={26} /><span>{t('go.new')}</span></button>
          <button type="button" className="act" onClick={share}><Ico name="share" size={26} /><span>{t('game.share')}</span></button>
        </div>
      </div>
    </div>
  );
}
