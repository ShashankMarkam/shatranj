import { beforeAll, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import i18n from '../../src/i18n';
import Lesson from '../../src/screens/Lesson';

function renderLesson(id: string) {
  const router = createMemoryRouter(
    [
      { path: '/lesson/:lessonId', Component: Lesson },
      { path: '/lesson/:lessonId/done', Component: () => <p>DONE</p> },
      { path: '/', Component: () => <p>HOME</p> },
    ],
    { initialEntries: [`/lesson/${id}`] },
  );
  render(<RouterProvider router={router} />);
  if (/-01$/.test(id)) fireEvent.click(screen.getByRole('button', { name: "Let's go" }));
  // Watch: Sheru says the idea before the first exercise
  fireEvent.click(screen.getByRole('button', { name: "Let's try it" }));
  return router;
}

const tap = (name: string) => fireEvent.click(screen.getByRole('gridcell', { name: new RegExp(`^${name},`) }));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const continueBtn = () => screen.getByRole('button', { name: 'Continue' });

async function pressContinue() {
  await waitFor(() => expect((continueBtn() as HTMLButtonElement).disabled).toBe(false), {
    timeout: 3000,
  });
  fireEvent.click(continueBtn());
}

beforeAll(async () => {
  await act(() => i18n.changeLanguage('en'));
});

describe('lesson player', () => {
  it('plays L1-U05-01 start to finish with right answers', async () => {
    const router = renderLesson('L1-U05-01');
    for (const sq of ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5']) tap(sq);
    click('Check');
    expect(screen.getByText('Correct!')).toBeTruthy();
    await pressContinue();

    tap('b3');
    tap('c2');
    click('Check');
    await pressContinue();

    tap('d3'); // knight
    tap('c5'); // rook
    expect(screen.getByText('Correct!')).toBeTruthy();
    await pressContinue();

    await waitFor(() => expect(router.state.location.pathname).toBe('/lesson/L1-U05-01/done'));
    expect(router.state.location.state).toMatchObject({ xp: 15, mistakes: 0, perfect: true });
  }, 15000);

  it('after two wrong tries shows the answer and re-queues the exercise once', async () => {
    const router = renderLesson('L1-U05-01');
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuemax')).toBe('3');

    tap('b3');
    click('Check');
    expect(screen.getByText(/Not quite/)).toBeTruthy();
    expect(screen.getByText(/two squares one way/)).toBeTruthy(); // hint shown after 1st wrong try
    click('Check');
    expect(screen.getByText(/Here is the answer/)).toBeTruthy();
    expect(bar.getAttribute('aria-valuemax')).toBe('4');
    await pressContinue();

    // e2 and e3 right
    tap('b3');
    tap('c2');
    click('Check');
    await pressContinue();
    tap('d3');
    tap('c5');
    await pressContinue();

    // the re-queued copy of e1: wrong twice again → no further re-queue
    tap('b3');
    click('Check');
    click('Check');
    expect(bar.getAttribute('aria-valuemax')).toBe('4');
    await pressContinue();

    await waitFor(() => expect(router.state.location.pathname).toBe('/lesson/L1-U05-01/done'));
    expect(router.state.location.state).toMatchObject({ xp: 10, mistakes: 1, perfect: false });
  }, 20000);
});
