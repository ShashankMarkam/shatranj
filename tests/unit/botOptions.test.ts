import { beforeEach, describe, expect, it } from 'vitest';
import { loadBotOptions, saveBotOptions } from '../../src/engine/botGame';
import { DEFAULT_PREFS } from '../../src/prefs/prefs';

describe('helpers in a bot game', () => {
  beforeEach(() => localStorage.clear());
  it('start switched off', () => {
    expect(loadBotOptions()).toEqual({ takeback: false, hints: false, repertoire: false });
    expect(DEFAULT_PREFS.nudge).toBe(false);
  });
  it('keep what the player chose', () => {
    saveBotOptions({ takeback: true, hints: false, repertoire: false });
    expect(loadBotOptions()).toEqual({ takeback: true, hints: false, repertoire: false });
  });
});
