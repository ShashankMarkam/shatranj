import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { Tooltips } from '../../src/ui/Tooltips';
import { Empty } from '../../src/ui/Empty';
import { features } from '../../src/app/features';
import '../../src/i18n';

describe('tooltips', () => {
  it('shows an icon-only control its aria-label on hover, and leaves labelled text alone', async () => {
    render(<><Tooltips /><button aria-label="Close" /><button aria-label="Save">Save</button><button aria-label="Info" title="Custom" /></>);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close' }).title).toBe('Close'));
    expect(screen.getByRole('button', { name: 'Save' }).title).toBe('');
    expect(screen.getByRole('button', { name: 'Info' }).title).toBe('Custom');
  });
});

describe('Empty', () => {
  it('shows the message, and Sheru above it only while the sheru flag is on', () => {
    const { container } = render(<Empty><p>Nothing here</p></Empty>);
    expect(!!container.querySelector('svg')).toBe(features.sheru);
    expect(screen.getByText('Nothing here')).toBeTruthy();
  });
});
