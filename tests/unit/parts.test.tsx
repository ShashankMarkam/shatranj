import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { Parts } from '../../src/ui/Parts';

afterEach(cleanup);

const page = (path: string, go?: string) => (
  <MemoryRouter initialEntries={[path]}>
    <Parts label="Sections" go={go} parts={[{ id: 'a', tab: 'First', body: <p>one</p> }, { id: 'b', tab: 'Second', body: <p>two</p> }]} />
  </MemoryRouter>
);
const open = () => document.querySelector('.parts > section.on')?.textContent;

it('opens the first tab, and coming back to a page finds the tab you left open', () => {
  const { unmount } = render(page('/train'));
  expect(open()).toBe('one');
  fireEvent.click(screen.getByText('Second'));
  expect(open()).toBe('two');
  unmount();
  render(page('/train'));
  expect(open()).toBe('two');
  cleanup();
  render(page('/me/board'));
  expect(open()).toBe('one'); // another page has its own
});

it('goes back to the first tab when the choice it shows changes', () => {
  const { rerender } = render(page('/openings', 'italian'));
  fireEvent.click(screen.getByText('Second'));
  rerender(page('/openings', 'italian'));
  expect(open()).toBe('two');
  rerender(page('/openings', 'giuoco'));
  expect(open()).toBe('one');
});
