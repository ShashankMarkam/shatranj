import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import WhatIsChess from '../../src/screens/WhatIsChess';
import '../../src/i18n';

describe('Lesson 0: what is chess', () => {
  it('steps through five cards and ends with a link to lesson 1', () => {
    render(<RouterProvider router={createMemoryRouter([{ path: '/', Component: WhatIsChess }])} />);
    expect(screen.getByRole('heading', { name: 'What is chess?' })).toBeTruthy();
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('heading', { name: 'Ready?' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Start Lesson 1' }).getAttribute('href')).toBe('/lesson/L1-U01-01');
  });
});
