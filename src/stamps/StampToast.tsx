import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { router } from '../app/router';
import { onStampsEarned } from './events';
import { StampArt } from './StampArt';

/** A small card that appears when a stamp is earned outside a lesson (rating import, theme, language). */
export function StampToast() {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<string[]>([]);
  useEffect(() => onStampsEarned((ids) => setQueue((q) => [...q, ...ids])), []);
  const id = queue[0];
  useEffect(() => {
    if (!id) return;
    const timer = window.setTimeout(() => setQueue((q) => q.slice(1)), 4200);
    return () => window.clearTimeout(timer);
  }, [id]);
  if (!id) return null;
  return (
    <div className="stamp-toast" role="status" key={id}>
      <StampArt id={id} earned size={48} thump />
      <span className="stamp-toast-text">
        <span className="eyebrow">{t('stamp.new')}</span>
        <strong>{t(`stamp.${id}.name`)}</strong>
      </span>
      <button type="button" className="btn secondary compact" onClick={() => { setQueue([]); void router.navigate('/me'); }}>
        {t('stamp.view')}
      </button>
    </div>
  );
}
