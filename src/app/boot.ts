/**
 * A plain screen from index.html stays over the app until the page has stopped filling itself in. Without it a refresh shows the
 * app with nothing loaded (level 1, no points, no photo) for a moment before the saved progress arrives.
 * It waits for `ready` (the database and fonts), then for a short quiet spell in the page; `max` is the longest it waits.
 */
export function liftBootScreen(root: Node, ready: Promise<unknown>, quiet = 160, max = 2500): void {
  const boot = document.getElementById('boot');
  if (!boot) return;
  let timer = 0;
  let cap = 0;
  const lift = () => {
    watch.disconnect();
    clearTimeout(timer);
    clearTimeout(cap);
    // entrance motion ran unseen behind the logo: land it, so the page does not appear half way through
    for (const a of document.getAnimations?.() ?? []) {
      const el = (a.effect as KeyframeEffect | null)?.target;
      if (el && !el.closest('.splash') && a.effect?.getTiming().iterations !== Infinity) a.finish();
    }
    boot.remove();
  };
  const arm = () => { clearTimeout(timer); timer = window.setTimeout(lift, quiet); };
  const watch = new MutationObserver(arm);
  cap = window.setTimeout(lift, max);
  void ready.catch(() => undefined).then(() => {
    if (!boot.isConnected) return;
    watch.observe(root, { subtree: true, childList: true, characterData: true });
    arm();
  });
}
