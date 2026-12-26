import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/** Wording that only some pages need, by the start of its key. The rest is the first load. */
const PARTS: Record<string, RegExp> = {
  lesson: /^lesson\.[^.]+\.e\d/,
  endgame: /^endgame\.\w+\.idea$/,
};

/** Cuts en.json and hi.json up at build time: `en.json?lesson` is one part, `en.json?app` is everything that is in no part.
 *  The two files stay whole on disk, so the scripts and the i18n check need to know nothing about this. */
export const textParts = (): Plugin => ({
  name: 'text-parts',
  enforce: 'pre',
  load(id) {
    const [file, query] = id.split('?');
    if (!query || !/i18n[\\/](en|hi)\.json$/.test(file)) return;
    const part = [...new URLSearchParams(query).keys()].find((q) => q === 'app' || q in PARTS);
    if (!part) return;
    const mine = part === 'app' ? (k: string) => !Object.values(PARTS).some((p) => p.test(k)) : (k: string) => PARTS[part].test(k);
    const text = Object.fromEntries(Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>).filter(([k]) => mine(k)));
    return { code: `export default JSON.parse(${JSON.stringify(JSON.stringify(text))})`, moduleType: 'js' };
  },
});
