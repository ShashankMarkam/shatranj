import type { ReactNode } from 'react';

/** A row of mutually exclusive buttons (language, daily goal, time control). */
export function Segmented<T extends string | number>({
  label, value, options, onChange, swipe,
}: { label: string; value: T; /** `name` says what an icon label means. */ options: { value: T; label: ReactNode; name?: string }[]; onChange: (v: T) => void; /** These are parts of the page: a sideways swipe moves between them. */ swipe?: boolean }) {
  return (
    <div className="segmented" role="group" aria-label={label} data-swipe={swipe || undefined}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className="seg"
          aria-pressed={o.value === value}
          aria-label={o.name}
          title={o.name}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
