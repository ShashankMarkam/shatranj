/**
 * Sheru's recorded lines. Each sentence is one small file, named by a hash of its text, so the same sentence is recorded
 * once and used everywhere. The recorder (scripts/voice-lines.mjs) and the app share these two functions.
 */

/** Cut a text into sentences. "1. e4" and "2. What are my checks?" are not cut after the number. */
export function sentences(text: string): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  for (const word of text.replace(/\s+/g, ' ').trim().split(' ')) {
    if (!word) continue;
    cur.push(word);
    if (/[.!?…]["')]?$/.test(word) && !/^\d+\.+$/.test(word)) { out.push(cur.join(' ')); cur = []; }
  }
  if (cur.length) out.push(cur.join(' '));
  return out;
}

/** The file name of a sentence: 53 bits of hash in base 36 (cyrb53). */
export function voiceKey(sentence: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < sentence.length; i++) {
    const c = sentence.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
