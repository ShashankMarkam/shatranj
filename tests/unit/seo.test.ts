import { describe, expect, it } from 'vitest';
import { SEO_PAGES, SITE, seoFiles } from '../../seoPages';
import en from '../../src/i18n/seo.en.json';
import hi from '../../src/i18n/seo.hi.json';

describe('pages for search engines', () => {
  const files = seoFiles();
  it('has the same words in both languages', () => expect(Object.keys(hi).sort()).toEqual(Object.keys(en).sort()));
  it('writes every page, with its own title and no missing words', () => {
    const pages = Object.entries(files).filter(([f]) => f.endsWith('.html'));
    expect(pages).toHaveLength(2 * (SEO_PAGES.length + 1));
    for (const [f, html] of pages) expect(html, f).not.toContain('undefined');
    expect(new Set(pages.map(([, h]) => /<title>(.*)<\/title>/.exec(h)![1])).size).toBe(pages.length);
  });
  it('lists every page in the sitemap', () => {
    for (const [slug] of SEO_PAGES) for (const dir of ['', 'hi/']) expect(files['sitemap.xml']).toContain(`<loc>${SITE}/free/${dir}${slug}</loc>`);
  });
});
