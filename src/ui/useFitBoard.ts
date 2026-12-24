import { useEffect, useLayoutEffect, useReducer, useRef, type RefObject } from 'react';

const SMALLEST = 160; // px: below this the board stops being readable, so a screen may scroll after all

/**
 * Keeps the screen from scrolling: after every render, if the page is taller than the window, the board
 * shrinks by exactly the overflow (never below SMALLEST). Once shrunk it stays that size while the screen is up,
 * so it does not jump about as hints and buttons come and go. A new window size or layout measures afresh.
 */
export function useFitBoard(root: RefObject<HTMLElement | null>) {
  const [fonts_, again] = useReducer((n: number) => n + 1, 0);
  const kept = useRef({ at: '', cap: Infinity });
  useEffect(() => {
    const fonts = document.fonts as FontFaceSet | undefined; // the words can grow by a line when the app's font arrives
    window.addEventListener('resize', again);
    fonts?.addEventListener('loadingdone', again);
    return () => { window.removeEventListener('resize', again); fonts?.removeEventListener('loadingdone', again); };
  }, []);
  useLayoutEffect(() => {
    const el = root.current;
    const board = el?.querySelector('.board');
    if (!el || !board) return;
    const at = [window.innerWidth, window.innerHeight, el.className, el.style.getPropertyValue('--chrome'), fonts_].join();
    if (kept.current.at !== at) kept.current = { at, cap: Infinity };
    const use = (cap: number) => {
      el.style.setProperty('--board-cap', `${cap}px`);
      el.style.setProperty('--board-floor', `${Math.min(240, cap)}px`);
    };
    el.style.removeProperty('--board-cap');
    el.style.removeProperty('--board-floor');
    if (kept.current.cap !== Infinity) use(kept.current.cap);
    // a game on a wide screen is sized by its frame alone, and a hidden board has no size to fit
    if (!board.clientHeight || (el.classList.contains('game') && (window.innerWidth >= 900 || (window.innerWidth >= 640 && window.innerHeight <= 480)))) return;
    const over = document.documentElement.scrollHeight - window.innerHeight;
    if (over <= 0) return;
    const zoom = Number(getComputedStyle(document.documentElement).getPropertyValue('--zoom')) || 1; // larger text zooms the page
    const cap = Math.max(SMALLEST, Math.floor((board.getBoundingClientRect().height - over - 1) / zoom));
    kept.current.cap = cap;
    use(cap);
  });
}
