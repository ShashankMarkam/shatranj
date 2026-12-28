/* A sideways swipe moves between the parts of a page (the switch marked data-swipe), as in most phone apps:
   to the left for the next part, to the right for the one before. */
const PARTS = '[data-swipe]';
/** Where a finger moving sideways already means something else. */
const BUSY = 'input, select, textarea, [role="grid"], [role="slider"], .board-wrap, .sheet-backdrop, [data-noswipe]';
/** Room left at each edge for the phone's own back gesture. */
const EDGE = 24;

function scrollsSideways(from: Element | null): boolean {
  for (let el = from; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}

function step(by: 1 | -1) {
  const track = [...document.querySelectorAll<HTMLElement>(PARTS)].find((el) => el.offsetWidth > 0);
  if (!track) return;
  const parts = [...track.children].filter((c): c is HTMLElement => c.matches('a, button'));
  const at = parts.findIndex((c) => c.matches("[aria-current='page'], [aria-selected='true'], [aria-pressed='true']"));
  const next = at < 0 ? undefined : parts[at + by];
  if (!next) return;
  next.click();
  if (document.documentElement.dataset.calm === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  requestAnimationFrame(() => document.querySelector('main')?.animate?.(
    [{ translate: `${by * 28}px 0`, opacity: 0.4 }, { translate: '0 0', opacity: 1 }],
    { duration: 220, easing: 'cubic-bezier(.2, .8, .3, 1)' },
  ));
}

export function startSwipe() {
  let from: { x: number; y: number; at: number } | null = null;
  document.addEventListener('touchstart', (e) => {
    const t = e.touches[0]!;
    const target = e.target instanceof Element ? e.target : null;
    from = e.touches.length === 1 && t.clientX > EDGE && t.clientX < window.innerWidth - EDGE
      && target?.closest('main') && !target.closest(BUSY) && !scrollsSideways(target)
      ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null;
  }, { passive: true });
  document.addEventListener('touchcancel', () => { from = null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    if (!from || !t || e.touches.length) return;
    const dx = t.clientX - from.x, dy = t.clientY - from.y, took = e.timeStamp - from.at;
    from = null;
    // clearly sideways and quick: a scroll or a slow drag is left alone
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8 || took > 700) return;
    step(dx < 0 ? 1 : -1);
  }, { passive: true });
}
