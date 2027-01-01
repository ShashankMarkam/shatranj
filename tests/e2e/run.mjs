// npm run build, then npm run e2e: serves the finished site with its real safety headers and uses it like a visitor would.
// Words after the command pick journeys by name. SITE=http://localhost:5173 checks a site that is already running instead.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { openBrowser, sleep } from './browser.mjs';

const site = process.env.SITE ?? 'http://localhost:8799';
const lesson = JSON.parse(readFileSync('src/content/lessons/L1-U01-01.json', 'utf8'));
/** An example for every changeable part of an address; a page with a new one fails until it is added here. */
const PARTS = { site: 'lichess', name: 'nobody', id: 'nothing', theme: 'fork', level: '1', lessonId: 'L1-U01-01', unitId: 'L1-U01', mode: 'streak', kind: 'pawns', famId: 'italian-game', cat: 'tactics' };
const pages = [...new Set([...readFileSync('src/app/router.tsx', 'utf8').matchAll(/path: '([^']+)'/g)].map(([, p]) => `/${p === '*' ? 'no-such-page' : p.replace(/:(\w+)\??/g, (_, k) => { if (!PARTS[k]) throw new Error(`add an example for :${k}`); return PARTS[k]; })}`))];

const journeys = {
  async 'first visit'(b) {
    await b.go('/');
    await b.tap('ob1.start');
    await b.tap('ob2.nextBtn');
    await b.go('/start/plan');
    await b.tap('plan1.first');
    await b.until(`location.pathname === '/learn'`, 'Learning plan');
  },
  async 'first lesson'(b) {
    await b.go('/lesson/L1-U01-01');
    await b.tap('intro.start');
    for (const e of lesson.exercises.slice(0, 3)) { await b.square(e.targets[0]); await b.tap('screen.lesson.check'); await b.tap('screen.lesson.continue'); }
  },
  async 'game against a bot'(b) {
    await b.go('/play/game');
    await b.tap('game.start');
    await b.until(`document.body.innerText.includes('Resign')`, 'the game to begin');
    if (await b.ev(`document.querySelector('[role=gridcell]').getAttribute('aria-label').startsWith('a8')`)) { await b.square('e2'); await b.square('e4'); }
    await b.until(`[...document.querySelectorAll('[role=gridcell]')].some((x) => /^([a-h]7|[bg]8), empty/.test(x.getAttribute('aria-label')))`, 'the bot to move', 30_000);
  },
  async 'analysis with the engine'(b) {
    await b.go('/train/analysis');
    await b.tap('gm.options');
    await b.tap('an.paste');
    await b.fill('textarea', '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6');
    await b.tap('analysis.load');
    await b.tap('gm.last');
    await b.tap('eval.show');
    await b.until(`document.body.innerText.includes('Qxf7#')`, 'the engine to find mate in one', 40_000);
  },
  async 'import, then come back'(b) {
    const { identifier } = await b.before(`(() => { const real = window.fetch.bind(window); window.asked = []; window.fetch = async (u, o) => { const url = String(u.url ?? u); if (!url.includes('api.chess.com')) return real(u, o); window.asked.push(url); if (url.endsWith('archives')) return Response.json({ archives: ['2020/01', '2020/02'].map((m) => 'https://api.chess.com/pub/player/bob/games/' + m) }); return new Response('[Event "Live"]\\n[White "Bob"]\\n[Black "Rival"]\\n[Result "1-0"]\\n[Date "2020.01.01"]\\n[Link "' + url + '"]\\n\\n1. e4 e5 2. Nf3 Nc6 1-0'); }; })()`);
    for (const times of [3, 1]) {
      await b.go('/play/import');
      await b.tap('Chess.com');
      await b.fill('input.input', 'Bob');
      await sleep(200);
      await b.tap('gimport.go');
      await b.until(`document.querySelectorAll('.g-open').length === 2 && window.asked.length === ${times}`, `two games after asking ${times} times`);
    }
    await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  },
  async 'every page on a phone'(b) { await tour(b, 360, 740); },
  async 'every page on a computer'(b) { await tour(b, 1280, 800); },
  async 'without a connection'(b) {
    if (!server) return;
    await b.go('/');
    await b.until('!!navigator.serviceWorker.controller', 'the app to be saved for offline use', 60_000);
    stop();
    await b.go('/train');
    await b.until(`document.querySelector('main')?.innerText.length > 50`, 'the Train page');
  },
};

async function tour(b, w, h) {
  await b.size(w, h);
  const wrong = [];
  for (const path of pages) {
    await b.go(path);
    await b.until(`document.querySelector('main, .cv')?.innerText.trim().length > 0`, `${path} to show something`);
    await sleep(350);
    const over = await b.ev('document.documentElement.scrollWidth - innerWidth');
    if (over > 0) wrong.push(`${path} is ${over}px too wide`);
    wrong.push(...b.trouble().map((x) => `${path}: ${x.slice(0, 200)}`));
  }
  await b.size(360, 740);
  if (wrong.length) throw new Error(wrong.join('\n    '));
}

let server;
function stop() {
  if (!server) return;
  if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(server.pid), '/t', '/f'], { stdio: 'ignore' });
  else process.kill(-server.pid);
  server = undefined;
}
if (!process.env.SITE) {
  server = spawn('npx wrangler pages dev dist --port 8799 --show-interactive-dev-session=false', { shell: true, stdio: 'ignore', detached: process.platform !== 'win32' });
  for (let i = 0; !(await fetch(site).then((r) => r.ok, () => false)); i++) { if (i > 90) { stop(); throw new Error('the site did not start: run npm run build first'); } await sleep(1000); }
}
const only = process.argv.slice(2);
const b = await openBrowser(site);
await b.size(360, 740);
let failed = 0;
for (const [name, run] of Object.entries(journeys)) {
  if (only.length && name !== 'first visit' && !only.some((x) => name.includes(x))) continue;
  const from = Date.now();
  try {
    await run(b);
    const bad = b.trouble();
    if (bad.length) throw new Error(bad.join('\n    ').slice(0, 1500));
    console.log(`ok    ${name} (${Math.round((Date.now() - from) / 1000)}s)`);
  } catch (e) {
    failed++;
    console.log(`WRONG ${name}\n    ${e.message}`);
    b.trouble();
  }
}
await b.close();
stop();
process.exit(failed ? 1 : 0);
