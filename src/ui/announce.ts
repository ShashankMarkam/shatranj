/** Say something to a screen reader without moving focus. One hidden polite live region serves the whole app. */
export function announce(text: string): void {
  if (typeof document === 'undefined') return;
  if (document.documentElement.hasAttribute('data-speak') && 'speechSynthesis' in window) {
    speechSynthesis.cancel(); // the newest move matters most
    const u = new SpeechSynthesisUtterance(text);
    u.lang = document.documentElement.lang === 'hi' ? 'hi-IN' : 'en-IN';
    speechSynthesis.speak(u);
  }
  let el = document.getElementById('sr-live');
  if (!el) {
    el = document.createElement('div');
    el.id = 'sr-live';
    el.className = 'sr-only';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.append(el);
  }
  const live = el;
  live.textContent = ''; // clear first so the same sentence twice is still read
  setTimeout(() => { live.textContent = text; }, 50);
}
