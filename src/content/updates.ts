/**
 * The public update log, newest first. To record a release: add an entry at the top and its
 * text under `update.<version with dashes>.title` and `.1` to `.n` in en.json and hi.json.
 * The first entry is the version the app shows as current.
 */
export interface Update { version: string; date: string; items: number }

export const UPDATES: Update[] = [
  { version: '0.51.0', date: '2026-12-23', items: 4 },
  { version: '0.50.0', date: '2026-12-23', items: 4 },
  { version: '0.49.0', date: '2026-12-23', items: 3 },
  { version: '0.48.1', date: '2026-12-23', items: 1 },
  { version: '0.48.0', date: '2026-12-23', items: 1 },
  { version: '0.47.0', date: '2026-12-23', items: 2 },
  { version: '0.46.0', date: '2026-12-22', items: 3 },
  { version: '0.45.0', date: '2026-12-22', items: 3 },
  { version: '0.44.0', date: '2026-12-22', items: 1 },
  { version: '0.43.0', date: '2026-12-22', items: 1 },
  { version: '0.42.0', date: '2026-12-22', items: 1 },
  { version: '0.41.0', date: '2026-12-22', items: 1 },
  { version: '0.40.0', date: '2026-12-22', items: 5 },
  { version: '0.39.0', date: '2026-12-22', items: 4 },
  { version: '0.38.0', date: '2026-12-22', items: 3 },
  { version: '0.37.0', date: '2026-12-22', items: 3 },
  { version: '0.36.0', date: '2026-12-22', items: 2 },
  { version: '0.35.0', date: '2026-12-22', items: 1 },
  { version: '0.34.0', date: '2026-12-22', items: 1 },
  { version: '0.33.0', date: '2026-12-22', items: 1 },
  { version: '0.32.0', date: '2026-12-22', items: 2 },
  { version: '0.31.0', date: '2026-12-22', items: 1 },
  { version: '0.30.0', date: '2026-12-22', items: 2 },
  { version: '0.29.0', date: '2026-12-22', items: 2 },
  { version: '0.28.0', date: '2026-12-22', items: 2 },
  { version: '0.27.0', date: '2026-12-22', items: 2 },
  { version: '0.26.0', date: '2026-12-22', items: 2 },
  { version: '0.25.0', date: '2026-12-22', items: 2 },
  { version: '0.24.0', date: '2026-12-19', items: 2 },
  { version: '0.23.0', date: '2026-12-19', items: 2 },
  { version: '0.22.0', date: '2026-12-16', items: 6 },
  { version: '0.21.0', date: '2026-12-16', items: 1 },
  { version: '0.20.0', date: '2026-12-14', items: 2 },
  { version: '0.19.0', date: '2026-12-14', items: 3 },
  { version: '0.18.0', date: '2026-12-14', items: 2 },
  { version: '0.17.0', date: '2026-12-14', items: 3 },
  { version: '0.16.0', date: '2026-12-14', items: 3 },
  { version: '0.15.0', date: '2026-12-14', items: 3 },
  { version: '0.14.0', date: '2026-12-14', items: 2 },
  { version: '0.13.0', date: '2026-12-14', items: 3 },
  { version: '0.12.0', date: '2026-12-14', items: 2 },
  { version: '0.11.0', date: '2026-12-14', items: 4 },
  { version: '0.10.0', date: '2026-12-14', items: 3 },
  { version: '0.9.0', date: '2026-12-14', items: 2 },
  { version: '0.8.0', date: '2026-12-14', items: 4 },
  { version: '0.7.0', date: '2026-12-13', items: 3 },
  { version: '0.6.0', date: '2026-12-13', items: 3 },
  { version: '0.5.0', date: '2026-12-13', items: 4 },
  { version: '0.4.0', date: '2026-12-12', items: 3 },
  { version: '0.3.0', date: '2026-12-12', items: 4 },
  { version: '0.2.0', date: '2026-12-12', items: 4 },
  { version: '0.1.0', date: '2026-12-11', items: 4 },
];

export const CURRENT_VERSION = UPDATES[0].version;
export const updateKey = (version: string) => `update.${version.replaceAll('.', '-')}`;
