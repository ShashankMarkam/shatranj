/** A hand-drawn wavy underline that draws itself in under a heading. */
export function Scribble({ width = 120 }: { width?: number }) {
  return (
    <svg className="scribble" width={width} height="10" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M2 6c10-6 18 4 28-1s18 4 28-1 18 4 28-1 18 3 30-1" pathLength={1} fill="none" stroke="var(--brand-2)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
