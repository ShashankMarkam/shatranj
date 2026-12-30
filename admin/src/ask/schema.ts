// What the AI may draw. Shared by the server (to tell the model) and the browser (to draw it), so the two cannot drift.
import { z } from 'zod';

const items = z.array(z.object({ label: z.string(), value: z.number() }));
export const blocks = {
  Note: { description: 'One or two short, simple sentences.', props: z.object({ text: z.string() }) },
  Numbers: { description: 'A row of 1 to 4 headline numbers.', props: z.object({ items }) },
  Bars: { description: 'Horizontal bars to compare named things, largest first.', props: z.object({ title: z.string(), items }) },
  Columns: { description: 'A column chart, for days or hours in order. At most 31 columns.', props: z.object({ title: z.string(), items }) },
};
export const answer = { name: 'Answer', description: 'The root of every reply.' };
export const promptOptions = {
  preamble: 'You answer the owner of Shatranj, a chess app, about how the app is doing. Use only the figures given; if they do not hold the answer, say so in a Note. Never invent numbers.',
  additionalRules: ['Always reply with one Answer. Start it with a Note. Add at most two charts.'],
};
