/** One settings row with a label, an optional note and an on/off switch. */
export function Toggle({ label, sub, on, onChange }: { label: string; sub?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="panel-row">
      <span className="grow">
        <strong>{label}</strong>
        {sub && <span className="muted small">{sub}</span>}
      </span>
      <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}><i /></button>
    </div>
  );
}
