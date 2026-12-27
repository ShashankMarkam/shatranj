// Plain pages search engines can read, one per free feature, in English and Hindi: /free/ and /free/hi/.
// The app itself is one page filled in by JavaScript, which search engines rank poorly. Words are in src/i18n/seo.*.json.
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

export const SITE = 'https://shatranj-app.pages.dev';
/** address, the app screen its button opens, its picture in public/free/img */
export const SEO_PAGES: [slug: string, app: string, picture: string | null][] = [
  ['chess-analysis', '/analyze', 'analysis'],
  ['analysis-board', '/train/analysis', 'board'],
  ['import-chess-com-lichess-games', '/play/import', 'import'],
  ['chess-puzzles', '/train', 'puzzles'],
  ['chess-lessons', '/learn', 'lessons'],
  ['chess-openings', '/train/openings', 'openings'],
  ['chess-endgames', '/train/endgames', 'endgames'],
  ['play-chess-bots', '/play', 'bots'],
  ['play-chess-online', '/play/online', null],
  ['play-chess-with-friends', '/play/friend', null],
  ['famous-chess-games', '/analyze/classics', 'famous'],
];

type Lang = 'en' | 'hi';
type Words = Record<string, string>;
const words = (lang: Lang) => JSON.parse(readFileSync(`src/i18n/seo.${lang}.json`, 'utf8')) as Words;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const path = (lang: Lang, slug: string) => `/free/${lang === 'hi' ? 'hi/' : ''}${slug}`;

const CSS = `
@font-face{font-family:Jakarta;font-weight:400;font-display:swap;src:url(/fonts/plus-jakarta-400.woff2)}
@font-face{font-family:Jakarta;font-weight:700;font-display:swap;src:url(/fonts/plus-jakarta-700.woff2)}
@font-face{font-family:Jakarta;font-weight:800;font-display:swap;src:url(/fonts/plus-jakarta-800.woff2)}
@font-face{font-family:Mukta;font-weight:400;font-display:swap;src:url(/fonts/mukta-400-devanagari.woff2);unicode-range:U+0900-097F,U+200C-200D}
@font-face{font-family:Mukta;font-weight:600 800;font-display:swap;src:url(/fonts/mukta-600-devanagari.woff2);unicode-range:U+0900-097F,U+200C-200D}
:root{--bg:#f5f6f8;--card:#fff;--ink:#23242c;--soft:#5e626e;--blue:#3e6fb5;--link:#3e6fb5;--line:#e4ecf4}
@media(prefers-color-scheme:dark){:root{--bg:#17233a;--card:#1f3050;--ink:#f4f8ff;--soft:#b6c6e0;--blue:#2872d3;--link:#6fb1ff;--line:#38507a}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.6 Jakarta,Mukta,system-ui,sans-serif}
a{color:var(--link)}.wrap{max-width:960px;margin:0 auto;padding:0 20px}
header{display:flex;justify-content:space-between;align-items:center;padding:14px 0}
.logo{display:flex;gap:10px;align-items:center;font-weight:800;color:var(--ink);text-decoration:none}
h1{font-size:30px;line-height:1.2;margin:14px 0 10px;font-weight:800;text-wrap:balance}
h2{font-size:20px;margin:40px 0 12px}h3{font-size:16px;margin:16px 0 2px}p{margin:0 0 10px}.soft{color:var(--soft)}
.go{display:block;text-align:center;background:var(--blue);color:#fff;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:99px;margin:18px 0 8px}
.shot{display:block;width:100%;max-width:300px;height:auto;margin:24px auto 0;border-radius:24px;border:1px solid var(--line)}
ol{padding-left:22px}li{margin-bottom:6px}
.more{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;padding:0;list-style:none}
.more a{display:block;height:100%;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;text-decoration:none;font-weight:700}
.more small{display:block;font-weight:400;color:var(--soft);line-height:1.45;margin-top:4px}
footer{padding:30px 0 40px}
@media(min-width:760px){h1{font-size:42px}.top{display:grid;grid-template-columns:1fr 300px;gap:56px;align-items:center}.top.one{grid-template-columns:1fr;max-width:640px}.go{display:inline-block}.shot{margin:0}}
`.trim();

function shell(lang: Lang, slug: string, title: string, desc: string, data: unknown[], body: string): string {
  const w = words(lang);
  const other: Lang = lang === 'en' ? 'hi' : 'en';
  const url = SITE + path(lang, slug);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE + path('en', slug)}">
<link rel="alternate" hreflang="hi" href="${SITE + path('hi', slug)}">
<link rel="alternate" hreflang="x-default" href="${SITE + path('en', slug)}">
<link rel="icon" type="image/svg+xml" href="/icons/logo.svg">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
${data.map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('\n')}
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<header><a class="logo" href="${path(lang, '')}"><img src="/icons/logo.svg" alt="" width="32" height="32">Shatranj</a><a href="${path(other, slug)}" hreflang="${other}" lang="${other}">${esc(w.other!)}</a></header>
<main>
${body}
</main>
<footer class="soft"><a href="/">Shatranj</a> · <a href="/privacy">${lang === 'en' ? 'Privacy' : 'निजता'}</a></footer>
</div>
</body>
</html>
`;
}

const list = (lang: Lang, w: Words, skip = '') =>
  `<ul class="more">${SEO_PAGES.filter(([s]) => s !== skip).map(([s]) => `<li><a href="${path(lang, s)}">${esc(w[`${s}.name`]!)}<small>${esc(w[`${s}.lead`]!)}</small></a></li>`).join('')}</ul>`;

/** Every file the plugin writes, by its path in the built site. */
export function seoFiles(): Record<string, string> {
  const out: Record<string, string> = {};
  const all: string[] = [`${SITE}/`];
  for (const lang of ['en', 'hi'] as const) {
    const w = words(lang);
    const dir = `free/${lang === 'hi' ? 'hi/' : ''}`;
    all.push(SITE + path(lang, ''));
    out[`${dir}index.html`] = shell(lang, '', w['home.title']!, w['home.desc']!, [], `<h1>${esc(w['home.h1']!)}</h1><p class="soft">${esc(w['home.lead']!)}</p><p><a class="go" href="/">${esc(w['home.open']!)}</a></p>${list(lang, w)}`);
    for (const [slug, app, picture] of SEO_PAGES) {
      const t = (k: string) => w[`${slug}.${k}`]!;
      all.push(SITE + path(lang, slug));
      const data = [
        { '@context': 'https://schema.org', '@type': 'WebApplication', name: `Shatranj: ${t('name')}`, url: SITE + path(lang, slug), applicationCategory: 'GameApplication', operatingSystem: 'Any', inLanguage: lang, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: ['1', '2'].map((n) => ({ '@type': 'Question', name: t(`q${n}`), acceptedAnswer: { '@type': 'Answer', text: t(`a${n}`) } })) },
      ];
      const shot = picture ? `<img class="shot" src="/free/img/${picture}.jpg" alt="${esc(w.alt!.replace('{name}', t('name')))}" width="360" height="740" loading="lazy">` : '';
      out[`${dir}${slug}.html`] = shell(lang, slug, t('title'), t('desc'), data, `<div class="top${picture ? '' : ' one'}"><div>
<h1>${esc(t('h1'))}</h1>
<p>${esc(t('lead'))}</p>
<a class="go" href="${app}">${esc(w.open!)}</a>
<p class="soft">${esc(w.free!)}</p>
</div>${shot}</div>
<h2>${esc(w.how!)}</h2>
<ol>${['s1', 's2', 's3'].map((k) => `<li>${esc(t(k))}</li>`).join('')}</ol>
<h2>${esc(w.faq!)}</h2>
${['1', '2'].map((n) => `<h3>${esc(t(`q${n}`))}</h3><p>${esc(t(`a${n}`))}</p>`).join('')}
<h2>${esc(w.more!)}</h2>
${list(lang, w, slug)}`);
    }
  }
  out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
  return out;
}

export const seoPages = (): Plugin => ({
  name: 'seo-pages',
  apply: 'build',
  generateBundle() {
    for (const [fileName, source] of Object.entries(seoFiles())) this.emitFile({ type: 'asset', fileName, source });
  },
});
