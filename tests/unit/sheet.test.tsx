import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import '../../src/i18n';
import { Sheet } from '../../src/ui/Sheet';

function Page({ tick }: { tick: number }) {
  const [text, setText] = useState('');
  return <Sheet title="Report" onClose={() => undefined}><input aria-label="note" value={text} onChange={(e) => setText(e.target.value)} /><span>{tick}</span></Sheet>;
}

describe('pop-up sheet', () => {
  it('leaves the cursor in a box while the page behind it redraws', () => {
    const { rerender } = render(<Page tick={1} />);
    screen.getByLabelText('note').focus();
    rerender(<Page tick={2} />);
    expect(document.activeElement).toBe(screen.getByLabelText('note'));
  });
  it('gives focus back to where it was when it closes', () => {
    const opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
    const { unmount } = render(<Page tick={1} />);
    expect(document.activeElement).not.toBe(opener);
    unmount();
    expect(document.activeElement).toBe(opener);
  });
});
