/* The sliding "liquid" lens behind the chosen tab. This only says where the chosen one is; styles/glass.css draws it.
   Without it (or before it runs) every bar keeps its ordinary highlight. */
const TRACKS = '.tabbar .column, .sidenav, .segmented, .side-tabs';
const CHOSEN = ":scope > :is([aria-current='page'], [aria-selected='true'], [aria-pressed='true'])";
/** Some bars are rebuilt when the page changes: the new one slides on from where the old one was. */
const last = new Map<string, string>();
const watched = new WeakSet<Element>();
let waiting = 0;

const still = () => document.documentElement.dataset.calm === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;

function put(el: HTMLElement, box: string) {
  const [x, y, w, h] = box.split(' ');
  el.style.setProperty('--gl-x', `${x}px`);
  el.style.setProperty('--gl-y', `${y}px`);
  el.style.setProperty('--gl-w', `${w}px`);
  el.style.setProperty('--gl-h', `${h}px`);
  el.dataset.glBox = box;
}

function place(el: HTMLElement, resized: ResizeObserver) {
  if (!watched.has(el)) { watched.add(el); resized.observe(el); }
  const on = el.querySelector<HTMLElement>(CHOSEN);
  if (!on || !on.offsetWidth) { delete el.dataset.gl; delete el.dataset.glBox; return; }
  const box = `${on.offsetLeft} ${on.offsetTop} ${on.offsetWidth} ${on.offsetHeight}`;
  const key = `${el.classList[0]} ${el.parentElement?.classList[0] ?? ''} ${el.getAttribute('aria-label') ?? ''}`;
  const before = el.dataset.glBox;
  const from = before ?? last.get(key);
  last.set(key, box);
  if (before === box) return;
  if (!before) {
    // a lens that is new appears in place, or starts where its forerunner stood, without sliding in from the corner
    el.dataset.gl = 'still';
    put(el, from ?? box);
    void el.offsetWidth;
  }
  el.dataset.gl = 'on';
  put(el, box);
  // it stretches as it travels, like a drop of water
  if (from && from !== box && !still() && el.animate) {
    el.animate([{ scale: '1 1' }, { scale: '1.16 .86', offset: 0.35 }, { scale: '.96 1.04', offset: 0.7 }, { scale: '1 1' }],
      { duration: 460, easing: 'ease-out', pseudoElement: el.matches('.tabbar .column, .sidenav') ? '::after' : '::before' });
  }
}

export function startGlass() {
  if (typeof MutationObserver !== 'function' || typeof ResizeObserver !== 'function') return;
  const all = () => { waiting = 0; document.querySelectorAll<HTMLElement>(TRACKS).forEach((el) => place(el, resized)); };
  const soon = () => { waiting ||= requestAnimationFrame(all); };
  const resized = new ResizeObserver(soon);
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-current', 'aria-selected', 'aria-pressed'] });
  void document.fonts?.ready.then(soon);
  soon();
}
