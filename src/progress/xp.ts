/** XP rules (brief section 17). Pure. */
export const XP = {
  lesson: 10,
  perfectBonus: 5,
  replay: 5,
  unitTest: 20,
  practicePuzzle: 2,
} as const;

/** XP for finishing a lesson. A replay earns 5 and no perfect bonus. */
export function lessonXp(perfect: boolean, replay = false): number {
  if (replay) return XP.replay;
  return XP.lesson + (perfect ? XP.perfectBonus : 0);
}
