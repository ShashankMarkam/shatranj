import { audioContext } from '../sound/sound';
import { sentences, voiceKey } from './lines';

/** Plays Sheru's recorded lines, one after another. A newer line cuts off an older one. A paragraph stops at the first sentence without a recording, so he never says half a thought. */
let on = false;
let known: Promise<Set<string>> | null = null;
let clips = new Map<string, Promise<AudioBuffer | null>>();
let source: AudioBufferSourceNode | null = null;
let run = 0;
let waiting: string[][] = [];
let timer = 0;
let speaker: object | null = null;
let talking = false;
const listeners = new Set<() => void>();

function setTalking(v: boolean): void {
  if (talking === v) return;
  talking = v;
  listeners.forEach((l) => l());
}
export const isTalking = (): boolean => talking;
export function onTalking(l: () => void): () => void {
  listeners.add(l);
  return () => void listeners.delete(l);
}

export function setVoiceOn(v: boolean): void {
  on = v;
  if (!v) stop();
}

function stop(): void {
  run++;
  clearTimeout(timer);
  waiting = [];
  speaker = null;
  if (source) { source.onended = null; try { source.stop(); } catch { /* already over */ } source = null; }
  setTalking(false);
}

/** Be quiet when the bubble that was speaking leaves the screen. */
export function hush(owner: object): void {
  if (speaker === owner) stop();
}

function clip(c: AudioContext, key: string): Promise<AudioBuffer | null> {
  let p = clips.get(key);
  if (!p) {
    p = fetch(`/voice/${key}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no clip')))).then((b) => c.decodeAudioData(b)).catch(() => { clips.delete(key); return null; });
    if (clips.size > 40) clips = new Map([...clips].slice(-20));
    clips.set(key, p);
  }
  return p;
}

async function play(paragraphs: string[][]): Promise<void> {
  const id = ++run;
  const c = audioContext();
  if (!c) return;
  known ??= fetch('/voice/index.json').then((r) => r.json()).then((a: string[]) => new Set(a)).catch(() => { known = null; return new Set<string>(); });
  const have = await known;
  const queue = paragraphs.flatMap((p) => {
    const keys = p.map(voiceKey);
    const gap = keys.findIndex((k) => !have.has(k));
    return gap < 0 ? keys : keys.slice(0, gap);
  }).map((k) => clip(c, k));
  // before the first tap on a page the browser allows no sound, so do not wait for it; after a tap, waking the sound can take a second
  if (queue.length && c.state !== 'running' && navigator.userActivation?.hasBeenActive !== false) await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 2000))]);
  for (const p of queue) {
    const buffer = await p;
    if (id !== run || c.state !== 'running') break;
    if (!buffer) continue;
    setTalking(true);
    await new Promise<void>((done) => {
      source = c.createBufferSource();
      source.buffer = buffer;
      source.connect(c.destination);
      source.onended = () => done();
      source.start(c.currentTime + 0.08);
    });
    if (id !== run) return;
  }
  if (id === run) { source = null; setTalking(false); }
}

/** Speak a text. Bubbles that change together (a verdict and its reason) are read in order. */
export function say(paragraphs: string[][], owner: object): void {
  if (!on || !paragraphs.some((p) => p.length) || document.hidden) return;
  if (!waiting.length) stop();
  waiting.push(...paragraphs);
  speaker = owner;
  clearTimeout(timer);
  timer = window.setTimeout(() => { const next = waiting; waiting = []; void play(next); }, 120);
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

/** The sentences on screen inside an element, paragraph by paragraph, without labels, buttons and drawings. */
export function readLines(el: Element): string[][] {
  const words = (n: Node): string => {
    if (n.nodeType === Node.TEXT_NODE) return n.textContent ?? '';
    if (!(n instanceof Element) || n.matches('button, a, svg, .eyebrow, .rv-head, [aria-hidden="true"]')) return '';
    return [...n.childNodes].map(words).join('');
  };
  const blocks = [...el.querySelectorAll('p, h1, h2')].filter((b) => !b.matches('.eyebrow') && !b.closest('a, button'));
  return (blocks.length ? blocks : [el]).map((b) => sentences(words(b)));
}
