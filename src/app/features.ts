/** Feature flags. `analytics` only means the code exists: nothing is sent unless the player opts in (Me > Access and data). */
export const features = {
  hearts: false,
  /** The Sheru tiger is hidden for now (Shashank, 2026-12-16). Set to true to bring the pictures back everywhere. */
  sheru: false,
  analytics: true,
} as const;
