// A private Chrome, driven over its own debugging socket, so no extra package is needed.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WORDS = JSON.parse(readFileSync(new URL('../../src/i18n/en.json', import.meta.url), 'utf8'));
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openBrowser(site) {
  if (!CHROME) throw new Error('Chrome not found: set CHROME to its path');
  const dir = mkdtempSync(join(tmpdir(), 'shatranj-e2e-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const socket = await new Promise((ok, no) => {
    let out = '';
    proc.stderr.on('data', (d) => { out += d; const m = /ws:\/\/\S+/.exec(out); if (m) ok(m[0]); });
    setTimeout(() => no(new Error('Chrome did not start')), 30_000).unref();
  });
  const tab = (await (await fetch(`http://127.0.0.1:${new URL(socket).port}/json`)).json()).find((x) => x.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });

  /** Crashes and anything the safety headers blocked, since the last `trouble()`. */
  let bad = [];
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') bad.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.source === 'security') bad.push(m.params.entry.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') bad.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  await Promise.all(['Page', 'Runtime', 'Log', 'Network'].map((d) => send(`${d}.enable`)));

  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  /** Waits until the expression is true, and says what was missing when it never is. */
  const until = async (expression, what, ms = 20_000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) { const v = await ev(expression).catch(() => false); if (v) return v; }
    throw new Error(`waited ${ms / 1000}s for ${what}; the page is ${await ev('location.pathname')}: ${(await ev('document.body.innerText')).replace(/\s+/g, ' ').slice(0, 160)}`);
  };
  /** Presses the button or link with this text key (or this exact text), once it can be pressed. */
  const tap = async (key) => {
    const text = JSON.stringify(WORDS[key] ?? key);
    const find = `[...document.querySelectorAll('button, a, [role=tab]')].find((b) => !b.disabled && b.getClientRects().length && (b.innerText.trim() === ${text} || b.getAttribute('aria-label') === ${text}))`;
    await until(`!!${find}`, `the button ${text}`);
    await ev(`${find}.click()`);
    await sleep(250);
  };
  return {
    send, ev, until, tap,
    size: (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
    before: (source) => send('Page.addScriptToEvaluateOnNewDocument', { source }),
    go: async (path) => { await send('Page.navigate', { url: site + path }); await sleep(150); await until(`document.readyState === 'complete' && !document.querySelector('.boot')`, `${path} to open`); },
    square: async (name) => { const s = `[...document.querySelectorAll('[role=gridcell]')].find((x) => x.getAttribute('aria-label').startsWith('${name},') && x.getAttribute('aria-disabled') !== 'true')`; await until(`!!${s}`, `the square ${name} to be free to press`); await ev(`${s}.click()`); await sleep(120); },
    fill: (selector, value) => ev(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); const p = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(p.prototype, 'value').set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event('input', { bubbles: true })); })()`),
    trouble: () => { const out = bad; bad = []; return out; },
    close: async () => { await send('Browser.close').catch(() => {}); ws.close(); await sleep(800); try { rmSync(dir, { recursive: true, force: true }); } catch { /* Windows can hold a file for a moment */ } },
  };
}
