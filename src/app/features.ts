/** Feature flags. `analytics` only means the code exists: nothing is sent unless the player opts in (Me > Access and data). */
export const features = {
  hearts: false,
  analytics: true,
} as const;
