/* The sliding "liquid" lens behind the chosen tab. This only says where the chosen one is; styles/glass.css draws it.
   Without it (or before it runs) every bar keeps its ordinary highlight. */
const TRACKS = '.sidenav, .segmented, .side-tabs';
const CHOSEN = ":scope > :is([aria-current='page'], [aria-selected='true'], [aria-pressed='true'])";
/** Some bars are rebuilt when the page changes: the new one slides on from where the old one was. */
const last = new Map<string, string>();
/** Every bar seen so far, and how wide it was when its lens was last placed. */
const widths = new WeakMap<Element, number>();
let waiting = 0;

function put(el: HTMLElement, box: string) {
  const [x, y, w, h] = box.split(' ');
  el.style.setProperty('--gl-x', `${x}px`);
  el.style.setProperty('--gl-y', `${y}px`);
  el.style.setProperty('--gl-w', `${w}px`);
  el.style.setProperty('--gl-h', `${h}px`);
  el.dataset.glBox = box;
}

function place(el: HTMLElement, resized: ResizeObserver) {
  const wide = el.offsetWidth, was = widths.get(el);
  if (was === undefined) resized.observe(el);
  widths.set(el, wide);
  const on = el.querySelector<HTMLElement>(CHOSEN);
  if (!on || !on.offsetWidth) { delete el.dataset.gl; delete el.dataset.glBox; return; }
  const box = `${on.offsetLeft} ${on.offsetTop} ${on.offsetWidth} ${on.offsetHeight}`;
  const key = `${el.classList[0]} ${el.parentElement?.classList[0] ?? ''} ${el.getAttribute('aria-label') ?? ''} ${wide}`;
  const before = el.dataset.glBox;
  const from = before ?? last.get(key);
  last.set(key, box);
  if (before === box) return;
  if (!before || was !== wide) {
    // a lens that is new appears in place, or starts where its forerunner stood, without sliding in from the corner.
    // When the bar itself changed size it moves at once: sliding there, it could stick out and widen a phone's page
    el.dataset.gl = 'still';
    put(el, before ? box : from ?? box);
    void el.offsetWidth;
  }
  el.dataset.gl = 'on';
  put(el, box);
}

export function startGlass() {
  if (typeof MutationObserver !== 'function' || typeof ResizeObserver !== 'function') return;
  const all = () => { waiting = 0; document.querySelectorAll<HTMLElement>(TRACKS).forEach((el) => place(el, resized)); };
  const soon = () => { waiting ||= requestAnimationFrame(all); };
  const resized = new ResizeObserver((bars) => bars.forEach((b) => place(b.target as HTMLElement, resized)));
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected', 'aria-pressed'] });
  void document.fonts?.ready.then(soon);
  soon();
}
