import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import i18n from '../../src/i18n';
import RatingImport from '../../src/screens/RatingImport';
import { RatingError, type RatingResult } from '../../src/rating/types';

const mocked = vi.hoisted(() => ({ fetchRating: vi.fn(), saveRating: vi.fn() }));
vi.mock('../../src/rating/fetchRating', () => ({ fetchRating: mocked.fetchRating }));
vi.mock('../../src/rating/saveRating', () => ({ saveRating: mocked.saveRating }));
vi.mock('../../src/progress/settings', async (orig) => ({ ...(await orig<object>()), updateSettings: vi.fn().mockResolvedValue(undefined) }));

const settled = (rating: number): RatingResult => ({
  site: 'chesscom', username: 'someone', fetchedAt: '2026-12-11T10:00:00.000Z', via: 'browser',
  rapid: { rating, games: 40, provisional: false },
});

function renderScreen(site = 'chesscom') {
  const router = createMemoryRouter(
    [
      { path: '/start/import/:site', Component: RatingImport },
      { path: '/start', Component: () => <p>START</p> },
      { path: '/start/check', Component: () => <p>CHECK</p> },
    ],
    { initialEntries: [`/start/import/${site}`] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

async function submit(name = 'someone') {
  fireEvent.change(screen.getByLabelText(/username/i), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'Import' }));
}

beforeAll(async () => {
  await act(() => i18n.changeLanguage('en'));
});
afterEach(cleanup);
beforeEach(() => {
  mocked.fetchRating.mockReset();
  mocked.saveRating.mockReset().mockResolvedValue(undefined);
});

describe('rating import screen', () => {
  it('shows the privacy note and an Import button that needs a name', () => {
    renderScreen();
    expect(screen.getByText(/No password, no game history/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Import' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the found card, then saves on "That\'s me"', async () => {
    mocked.fetchRating.mockResolvedValue(settled(850));
    const router = renderScreen();
    await submit();
    await screen.findByText('850');
    expect(screen.getByText('Rapid rating')).toBeTruthy();
    expect(screen.getByText('Level 4: Club starter')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: "That's me" }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/start/check'));
    expect(mocked.saveRating).toHaveBeenCalledWith(expect.objectContaining({ site: 'chesscom', username: 'someone' }));
  });

  it('labels a blitz-based result as a rough guide', async () => {
    mocked.fetchRating.mockResolvedValue({ ...settled(0), rapid: undefined, blitz: { rating: 650, games: 30, provisional: false } });
    renderScreen();
    await submit();
    await screen.findByText('Based on your blitz rating, a rough guide');
  });

  it('offers the puzzle test when there is no usable rating', async () => {
    mocked.fetchRating.mockResolvedValue({ ...settled(0), rapid: { rating: 700, games: 3, provisional: true } });
    renderScreen();
    await submit();
    await screen.findByText(/couldn't find enough rated games/);
    expect(screen.getByRole('link', { name: 'Take the puzzle test' })).toBeTruthy();
  });

  it.each([
    ['notFound', /couldn't find that username/],
    ['closed', /account is closed/],
    ['offline', /Connect to the internet/],
    ['unknown', /Something went wrong/],
  ] as const)('shows a translated message for %s, never raw error text', async (code, text) => {
    mocked.fetchRating.mockRejectedValue(new RatingError(code));
    renderScreen();
    await submit();
    await screen.findByText(text);
    expect(screen.queryByText(code)).toBeNull();
  });

  it('shows a countdown after a rate limit and keeps Import disabled', async () => {
    mocked.fetchRating.mockRejectedValue(new RatingError('rateLimited', 60));
    renderScreen();
    await submit();
    await screen.findByText(/wait a minute/);
    expect(screen.getByText(/60 seconds/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Import' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('"Not me" goes back to the form; an unknown site goes back to /start', async () => {
    mocked.fetchRating.mockResolvedValue(settled(850));
    renderScreen();
    await submit();
    await screen.findByText('850');
    fireEvent.click(screen.getByRole('button', { name: 'Not me / try again' }));
    expect(screen.getByLabelText(/username/i)).toBeTruthy();
  });

  it('redirects an unknown site', async () => {
    const router = renderScreen('nope');
    await waitFor(() => expect(router.state.location.pathname).toBe('/start'));
  });
});
