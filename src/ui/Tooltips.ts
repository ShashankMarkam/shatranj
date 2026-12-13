import { useEffect } from 'react';

/**
 * Every icon-only control (no visible text) shows its name on hover: its aria-label becomes its tooltip,
 * unless it already has a title. One place keeps every screen consistent, including ones added later.
 */
export function Tooltips(): null {
  useEffect(() => {
    const fill = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>('button[aria-label], a[aria-label], [role="img"][aria-label]').forEach((el) => {
        if (!el.title && !(el.textContent ?? '').trim()) el.title = el.getAttribute('aria-label') ?? '';
      });
    };
    fill(document);
    const mo = new MutationObserver(() => fill(document));
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label'] });
    return () => mo.disconnect();
  }, []);
  return null;
}
