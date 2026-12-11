import { beforeEach, describe, expect, it } from 'vitest';
import { applyTheme, getThemeChoice, isDarkNow, setThemeChoice } from '../../src/app/theme';

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.head.innerHTML = '<meta name="theme-color" content="#F8F6F1">';
  });
  it('defaults to light', () => {
    expect(getThemeChoice()).toBe('light');
    expect(isDarkNow()).toBe(false);
    applyTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
  it('remembers light and puts it on the page', () => {
    setThemeChoice('light');
    expect(getThemeChoice()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
  it('dark changes the attribute and the browser bar colour; system clears them', () => {
    setThemeChoice('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#17233A');
    setThemeChoice('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(getThemeChoice()).toBe('system');
  });
  it('applyTheme reads the saved choice', () => {
    localStorage.setItem('shala-theme', 'dark');
    applyTheme();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
