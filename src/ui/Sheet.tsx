import { Icon } from '../app/Icon';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Bottom sheet. Always fully on screen (scrolls inside itself if tall); Esc or backdrop closes it. */
export function Sheet({ title, onClose, children, tall = false }: { title: string; onClose: () => void; children: ReactNode; /** Fixed at 90% of the screen height: the parts you give `.sheet-fixed` stay put and a `.sheet-scroll` part scrolls. */ tall?: boolean }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className={tall ? 'sheet tall' : 'sheet'}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <button type="button" className="sheet-close icon-btn" aria-label={t('common.close')} onClick={onClose}><Icon name="close" size={20} /></button>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
