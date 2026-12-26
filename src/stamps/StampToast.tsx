import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { router } from '../app/router';
import { onStampsEarned } from './events';
import { StampArt } from './StampArt';

/** A small card that appears when a stamp is earned outside a lesson or a few at once. */
export function StampToast() {
  const { t } = useTranslation();
  const [queue, setQueue] = useState<string[]>([]);
  useEffect(() => onStampsEarned((ids) => setQueue((q) => [...q, ...ids])), []);
  const id = queue[0];
  useEffect(() => {
    if (!id) return;
    const timer = window.setTimeout(() => setQueue([]), 4800);
    return () => window.clearTimeout(timer);
  }, [id, queue.length]);
  if (!id) return null;
  return (
    <div className="stamp-toast" role="status" key={id}>
      <StampArt id={id} earned size={40} thump />
      <span className="stamp-toast-text">
        <span className="eyebrow">{t('stamp.new')}</span>
        <strong>{t(`stamp.${id}.name`)}{queue.length > 1 && <span className="muted small num" role="img" aria-label={t('stamp.more', { count: queue.length - 1 })}> +{queue.length - 1}</span>}</strong>
      </span>
      <button type="button" className="btn secondary compact" onClick={() => { setQueue([]); void router.navigate('/me/stamps'); }}>
        {t('stamp.view')}
      </button>
    </div>
  );
}
