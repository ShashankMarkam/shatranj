import { db } from '../progress/db';
import { loadMarks, saveMarks } from '../openings/gone';
import { updateSettings } from '../progress/settings';
import { merge, stable, type Snapshot } from './merge';

export async function readSnapshot(): Promise<Snapshot> {
  const [progress, units, daily, streak, badges, log, openingRep, openingCards, rating, settings, reviewCards] = await Promise.all([
    db.progress.toArray(), db.units.toArray(), db.daily.toArray(), db.streak.get('main'), db.badges.toArray(), db.puzzleLog.toArray(),
    db.openingRep.toArray(), db.openingCards.toArray(), db.rating.get('main'), db.settings.get('main'), db.reviewCards.toArray(),
  ]);
  const openingMarks = await loadMarks();
  const kept = (await db.meta.get('seen-puzzles'))?.value.split(' ');
  const seen = [...new Set([...(kept ?? []), ...log.map((r) => r.puzzleId)])].sort();
  return {
    v: 1, progress, units, daily, streak: streak ?? null, badges,
    puzzleLog: log.map((r) => ({ puzzleId: r.puzzleId, at: r.at, correct: r.correct, ratingAfter: r.ratingAfter, delta: r.delta, ...(r.themes && { themes: r.themes }), ...(r.positionKey && {positionKey:r.positionKey}), ...(r.outcome && {outcome:r.outcome}), ...(r.review !== undefined && {review:r.review}) })),
    ...(seen.length > 0 && { seen }), openingRep, openingCards, ...(Object.keys(openingMarks).length > 0 && { openingMarks }), reviewCards, rating: rating ?? null,
    profile: settings ? { onboarded: settings.onboarded, startLevel: settings.startLevel, dailyGoal: settings.dailyGoal, displayName: settings.displayName, username: settings.username, avatar: settings.avatar, flair: settings.flair, profileAt: settings.profileAt, ...(settings.goalAt && { goalAt: settings.goalAt }) } : null,
  };
}

/** Rows from the cloud that are missing or different on this device. Nothing is ever deleted. */
async function putChanged<T>(table: { toArray(): Promise<T[]>; bulkPut(rows: T[]): Promise<unknown> }, rows: T[], key: (r: T) => unknown): Promise<void> {
  const have = new Map((await table.toArray()).map((r) => [String(key(r)), stable(r)]));
  const changed = rows.filter((r) => have.get(String(key(r))) !== stable(r));
  if (changed.length) await table.bulkPut(changed);
}

export async function applySnapshot(s: Snapshot): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    s = merge(await readSnapshot(),s); // preserve local activity recorded while the network request was in flight
    if (s.seen?.length) await db.meta.put({ key: 'seen-puzzles', value: s.seen.join(' ') });
    await putChanged(db.progress, s.progress, (r) => r.lessonId);
    await putChanged(db.units, s.units, (r) => r.unitId);
    await putChanged(db.daily, s.daily, (r) => r.date);
    await putChanged(db.badges, s.badges, (r) => r.id);
    const marks = s.openingMarks ?? {};
    await saveMarks(marks);
    await db.openingCards.bulkDelete(Object.keys(marks).filter((k) => marks[k].gone && !k.startsWith('fam:')));
    await db.openingRep.bulkDelete(Object.keys(marks).filter((k) => marks[k].gone && k.startsWith('fam:')).map((k) => k.slice(4)));
    await putChanged(db.openingRep, s.openingRep, (r) => r.famId);
    if (s.reviewCards) await putChanged(db.reviewCards,s.reviewCards,r=>r.id);
    await putChanged(db.openingCards, s.openingCards, (r) => r.id);
    if (s.streak) await putChanged(db.streak, [s.streak], (r) => r.key);
    if (s.rating) await putChanged(db.rating, [s.rating], (r) => r.key);
    const seen = new Set((await db.puzzleLog.toArray()).map((r) => `${r.at}|${r.puzzleId}`));
    const missing = s.puzzleLog.filter((r) => !seen.has(`${r.at}|${r.puzzleId}`));
    if (missing.length) await db.puzzleLog.bulkAdd(missing);
    const local = await db.settings.get('main');
    const p = s.profile;
    if (p) {
      // a brand-new device skips onboarding because the cloud already knows the level and goal
      const setup = p.onboarded && !local?.onboarded ? { onboarded: true, startLevel: p.startLevel, dailyGoal: p.dailyGoal, goalAt: p.goalAt } : {};
      const edit = (p.profileAt ?? '') > (local?.profileAt ?? '') ? { displayName: p.displayName, username: p.username, avatar: p.avatar, flair: p.flair, profileAt: p.profileAt } : {};
      const goal = p.goalAt && p.goalAt > (local?.goalAt ?? '') ? { startLevel: p.startLevel, dailyGoal: p.dailyGoal, goalAt: p.goalAt } : {};
      if (Object.keys(setup).length || Object.keys(edit).length || Object.keys(goal).length) await updateSettings({ ...setup, ...edit, ...goal });
    }
  });
}
