// POST /api/ask {question, days, tz} -> the AI's answer, as it is written. Owner only.
// Only totals go to the AI service: never a name, a username, a photo, a game or a report.
import { createLibrary, defineComponent, generateSystemPrompt } from '@openuidev/lang-core';
import { z } from 'zod';
import { reply, sameOrigin } from '../../../functions/_lib/auth';
import { answer, blocks, promptOptions } from '../../src/ask/schema';
import { overview, ownerOf, RANGES, type Env } from './admin';

const MODEL = 'google/gemini-4-hydrogen-free';

// built per request: createLibrary makes a random id, which Cloudflare forbids while a file is still loading
function system() {
  const parts = Object.entries(blocks).map(([name, b]) => defineComponent({ name, description: b.description, props: b.props as z.ZodObject, component: null }));
  const root = defineComponent({ ...answer, props: z.object({ children: z.array(z.union(parts.map((p) => p.ref))) }), component: null });
  return generateSystemPrompt({ library: createLibrary({ root: answer.name, components: [root, ...parts] }).toSpec(), promptOptions });
}

/** What may leave: chosen by name, so a new field on the dashboard is not sent by accident. */
export function totalsOnly(o: Awaited<ReturnType<typeof overview>>) {
  const { days, totals, series, previous, active, kept, answers, speeds, results, reasons, hours, lessons, themes, levels } = o;
  return { days, totals, series, previous, active, returned: kept, puzzleAnswers: answers, gamesBySpeed: speeds, results, endings: reasons, gamesByHour: hours, lessons: lessons.slice(0, 30), puzzleThemes: themes.slice(0, 30), startLevels: levels };
}

export async function onRequestPost({ request, env }: { request: Request; env: Env & { THESYS_API_KEY?: string } }): Promise<Response> {
  if (!sameOrigin(request)) return reply({ error: 'forbidden' }, 403);
  const me = await ownerOf(request, env);
  if (typeof me !== 'string') return me;
  const body = (await request.json().catch(() => null)) as { question?: unknown; days?: unknown; tz?: unknown } | null;
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  const days = Number(body?.days);
  const tz = Number(body?.tz);
  if (!question || question.length > 300 || !RANGES.includes(days) || !Number.isInteger(tz) || Math.abs(tz) > 14 * 60) return reply({ error: 'invalid' }, 400);
  if (!env.THESYS_API_KEY) return reply({ error: 'setup', message: 'The AI key is not set up.' }, 503);

  const figures = totalsOnly(await overview(env, me, days, tz));
  const res = await fetch('https://api.thesys.dev/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.THESYS_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, stream: true, messages: [{ role: 'system', content: `${system()}\n\nThe figures, for the last ${days} day(s):\n${JSON.stringify(figures)}` }, { role: 'user', content: question }] }),
  });
  if (!res.ok || !res.body) {
    const why = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    return reply({ error: 'upstream', message: why.error?.message }, 502);
  }
  return new Response(res.body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
}
