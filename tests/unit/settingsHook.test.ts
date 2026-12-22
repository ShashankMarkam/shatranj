import { renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useSelfRating } from '../../src/rating/self';
import { useProfile } from '../../src/profile/profile';

vi.mock('../../src/progress/db', () => ({
  db: { settings: { get: async () => ({ key: 'main', displayName: 'Tester', selfRating: 1200 }) } },
}));
// the real one needs IndexedDB: this keeps its contract, the default until the query answers
vi.mock('dexie-react-hooks', async () => {
  const { useEffect, useState } = await import('react');
  return {
    useLiveQuery: <T>(q: () => Promise<T>, _deps: unknown[], first?: T) => {
      const [v, set] = useState(first);
      useEffect(() => { void q().then(set); }, []); // eslint-disable-line react-hooks/exhaustive-deps
      return v;
    },
  };
});

it('shows the saved name and rating from the very first render of the next page', async () => {
  const first = renderHook(() => useSelfRating().rating);
  await waitFor(() => expect(first.result.current).toBe(1200));
  first.unmount();

  const seen: string[] = [];
  renderHook(() => { const p = useProfile(); const r = useSelfRating(); seen.push(`${p.name} ${r.rating}`); });
  expect(seen[0]).toBe('Tester 1200');
});
