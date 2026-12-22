import { describe, expect, it } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import i18n, { loadLanguage } from '../../src/i18n';
import Welcome from '../../src/screens/Welcome';

describe('Welcome screen', () => {
  it('switches the sample text when the language changes', async () => {
    await act(() => i18n.changeLanguage('en'));
    const router = createMemoryRouter([{ path: '/', Component: Welcome }]);
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Learn, train and play chess');
    await act(async () => { await loadLanguage('hi'); await i18n.changeLanguage('hi'); });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('शतरंज सीखें, अभ्यास करें और खेलें');
  });
});
