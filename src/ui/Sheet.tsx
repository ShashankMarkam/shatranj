import { Icon } from '../app/Icon';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';

/** Bottom sheet. Always fully on screen (scrolls inside itself if tall); Esc or backdrop closes it. */
export function Sheet({ title, onClose, children, tall = false }: { title: string; onClose: () => void; children: ReactNode; /** Fixed at 90% of the screen height: the parts you give `.sheet-fixed` stay put and a `.sheet-scroll` part scrolls. */ tall?: boolean }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  // Once per opening: a page that redraws (a running clock) must not pull the cursor out of a box you are typing in.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const box = ref.current;
    box?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab' || !box) return;
      const stops = [...box.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea')];
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement !== edge && box.contains(document.activeElement) && !(e.shiftKey && document.activeElement === box)) return;
      e.preventDefault();
      stops[e.shiftKey ? stops.length - 1 : 0]?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); before?.focus?.(); };
  }, []);
  // on <body>: inside a glass card the sheet would be boxed into that card
  return createPortal(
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
    </div>,
    document.body,
  );
}
