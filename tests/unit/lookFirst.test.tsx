import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../src/i18n';
import { LookFirst } from '../../src/screens/LookFirst';

afterEach(cleanup);

describe('Look first', () => {
  it('asks its three questions one at a time and closes after the last', async () => {
    await i18n.changeLanguage('en');
    const close = vi.fn();
    // Black's queen eyes the pawns on e4 and f2; White can take on f7
    render(<LookFirst fen="r1b1kbnr/pppp1ppp/2n5/4p3/2B1P2q/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4" onClose={close} />);
    const next = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    screen.getByRole('heading', { name: 'What do they threaten?' });
    screen.getByRole('button', { name: 'Their queen can take your pawn on e4.' });
    next('Next');
    screen.getByRole('heading', { name: 'What can I check or take?' });
    screen.getByRole('button', { name: 'Qxf7+' });
    next('Next');
    screen.getByRole('heading', { name: 'What does each side have?' });
    next('Done');
    expect(close).toHaveBeenCalledOnce();
  });
});
