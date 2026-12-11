/** Hearts are off in v1 (features.hearts = false). Every place that starts a lesson asks here,
 *  so hearts can be added later in this one function. */
export function canStartLesson(): boolean {
  return true;
}
