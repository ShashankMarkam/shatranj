import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Puzzle } from '../../src/chess/exercise/Puzzle';
import '../../src/i18n';

const tap = (square: string) => fireEvent.click(screen.getAllByRole('gridcell').find((x) => x.getAttribute('aria-label')!.startsWith(square))!);

it('tells the page the other side\'s reply after a right move with more to come', () => {
  vi.useFakeTimers();
  const step = vi.fn(); const no = vi.fn();
  render(<Puzzle exercise={{ id: 'x', type: 'puzzle', fen: '3r1rk1/p3ppbp/2p3p1/8/2N1p3/1P6/PRP1RPPP/2B3K1 b - - 0 18', line: ['d8d1', 'e2e1', 'd1e1'], promptKey: 'p', explainKey: 'e' }}
    status="active" shake={0} onRight={no} onWrong={no} onIllegal={no} look={false} foot={null} onStep={step} />);
  tap('d8'); tap('d1');
  vi.advanceTimersByTime(500);
  expect(step).toHaveBeenCalledWith('Re1');
  expect(no).not.toHaveBeenCalled();
  vi.useRealTimers();
});
