import { afterEach, describe, expect, it, vi } from 'vitest';
import { liftBootScreen } from '../../src/app/boot';

const page = () => {
  document.body.innerHTML = '<div id="root"></div><div id="boot"></div>';
  return document.getElementById('root')!;
};
const covered = () => document.getElementById('boot') !== null;

describe('the logo over a loading page', () => {
  afterEach(() => vi.useRealTimers());

  it('stays while the page is still filling in, and lifts once it is quiet', async () => {
    vi.useFakeTimers();
    const root = page();
    liftBootScreen(root, Promise.resolve(), 100, 5000);
    await vi.advanceTimersByTimeAsync(60);
    root.append(document.createElement('p'));
    await vi.advanceTimersByTimeAsync(60);
    expect(covered()).toBe(true);
    await vi.advanceTimersByTimeAsync(60);
    expect(covered()).toBe(false);
  });

  it('never stays longer than the limit, even if the database does not answer', async () => {
    vi.useFakeTimers();
    liftBootScreen(page(), new Promise(() => undefined), 100, 500);
    await vi.advanceTimersByTimeAsync(499);
    expect(covered()).toBe(true);
    await vi.advanceTimersByTimeAsync(2);
    expect(covered()).toBe(false);
  });
});
