import { describe, expect, it } from 'vitest';
import { totalsOnly } from '../../admin/functions/api/ask';
import { readStream } from '../../admin/src/ask/AskPanel';

describe('asking the dashboard a question', () => {
  it('sends no names, games or reports to the AI', () => {
    const secret = 'asha_plays';
    const sent = JSON.stringify(totalsOnly({
      days: 7, totals: { accounts: 3 }, series: [], previous: {}, active: 1, kept: 0, answers: {}, speeds: {}, results: [], reasons: [], hours: [], lessons: [], themes: [], levels: [],
      owner: { name: secret }, players: [{ username: secret }], recent: [{ white: secret }], reports: [{ reporter: secret }], clubs: [{ name: secret }],
    } as never));
    expect(sent).toContain('accounts');
    expect(sent).not.toContain(secret);
  });

  it('joins a reply that arrives in pieces', async () => {
    const all = 'data: {"choices":[{"delta":{"content":"ab"}}]}\n\ndata: {"choices":[{"delta":{"content":"cd"}}]}\n\ndata: [DONE]\n';
    const bytes = new TextEncoder().encode(all);
    const body = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(bytes.slice(0, 17)); c.enqueue(bytes.slice(17)); c.close(); } });
    expect(await readStream(body, () => undefined)).toBe('abcd');
  });
});
