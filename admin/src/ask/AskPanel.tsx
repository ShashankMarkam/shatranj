import { useState, type FormEvent } from 'react';
import { createLibrary, defineComponent, Renderer } from '@openuidev/react-lang';
import { z } from 'zod';
import { Card, Tile } from '../bits';
import { Columns, Rows } from '../charts';
import { nice, useTx } from '../data';
import { answer, blocks } from './schema';

type Items = { label: string; value: number }[];
// while a reply is still arriving, a list or a number can be half there
const whole = (v: unknown): Items => (Array.isArray(v) ? (v as Items).filter((x) => typeof x?.label === 'string' && Number.isFinite(x.value)) : []);

function Bars({ title, items }: { title: string; items: Items }) {
  return <div className="ask-chart"><h3>{title}</h3><Rows empty="–" items={whole(items).map((x, i) => ({ key: `${i}`, label: x.label, n: x.value }))} /></div>;
}
function Cols({ title, items }: { title: string; items: Items }) {
  const list = whole(items);
  if (!list.length) return null;
  return <div className="ask-chart"><h3>{title}</h3><Columns label={title ?? ''} empty="–" every={Math.ceil(list.length / 7)} items={list.map((x, i) => ({ key: `${i}`, label: x.label, title: x.label, n: x.value }))} /></div>;
}

const parts = [
  defineComponent({ name: 'Note', ...blocks.Note, component: ({ props }) => <p className="ask-note">{props.text}</p> }),
  defineComponent({ name: 'Numbers', ...blocks.Numbers, component: ({ props }) => <div className="ask-nums">{whole(props.items).map((x, i) => <Tile key={i} label={x.label} value={nice(x.value)} />)}</div> }),
  defineComponent({ name: 'Bars', ...blocks.Bars, component: ({ props }) => <Bars {...props} /> }),
  defineComponent({ name: 'Columns', ...blocks.Columns, component: ({ props }) => <Cols {...props} /> }),
];
const library = createLibrary({
  root: answer.name,
  components: [defineComponent({ ...answer, props: z.object({ children: z.array(z.union(parts.map((p) => p.ref))) }), component: ({ props, renderNode }) => <div className="ask-answer">{renderNode(props.children)}</div> }), ...parts],
});

/** The reply's text, piece by piece, out of the server's event stream. */
export async function readStream(body: ReadableStream<Uint8Array>, on: (text: string) => void): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    rest += done ? '\n' : decoder.decode(value, { stream: true });
    const lines = rest.split('\n');
    rest = lines.pop()!;
    for (const line of lines) {
      const data = line.startsWith('data:') ? line.slice(5).trim() : '';
      if (!data || data === '[DONE]') continue;
      const chunk = JSON.parse(data) as { error?: { message?: string }; choices?: { delta?: { content?: string } }[] };
      if (chunk.error) throw new Error(chunk.error.message);
      const piece = chunk.choices?.[0]?.delta?.content;
      if (piece) on((text += piece));
    }
    if (done) return text;
  }
}

export default function AskPanel({ days }: { days: number }) {
  const tx = useTx();
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState('');

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim() || busy) return;
    setBusy(true); setText(''); setFail('');
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q.trim(), days, tz: -new Date().getTimezoneOffset() }) });
      if (!r.ok || !r.body) throw new Error(((await r.json().catch(() => ({}))) as { message?: string }).message);
      if (!(await readStream(r.body, setText))) throw new Error();
    } catch (err) {
      setFail((err as Error).message || tx('ask.failed'));
    }
    setBusy(false);
  };

  return (
    <Card title={tx('ask.title')} icon="chat" className="ask">
      <form className="dash-find" onSubmit={(e) => void ask(e)}>
        <label><input value={q} maxLength={300} onChange={(e) => setQ(e.target.value)} placeholder={tx('ask.hint')} aria-label={tx('ask.title')} /></label>
        <button type="submit" className="dash-more" disabled={busy || !q.trim()}>{tx(busy ? 'ask.wait' : 'ask.go')}</button>
      </form>
      <div aria-live="polite" aria-busy={busy}>
        {fail ? <p className="dash-fail" role="alert">{fail}</p> : text && <Renderer response={text} library={library} isStreaming={busy} />}
      </div>
      <small>{tx('ask.private')}</small>
    </Card>
  );
}
