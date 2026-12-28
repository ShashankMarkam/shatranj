import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { Segmented } from './Segmented';

export interface Part { id: string; /** The tab's text or picture. */ tab: ReactNode; /** What a picture tab means. */ name?: string; body: ReactNode }

const opened = new Map<string, string>(); // page → its open tab, so coming back shows the same one

/** Sections that are all in view on a wide screen and, on a phone (or everywhere with the class `always`), one at a time behind tabs.
    A new `go` opens the first tab again, for a list whose choice shows there. */
export function Parts({ label, parts, className = '', go }: { label: string; parts: Part[]; className?: string; go?: string }) {
  const { pathname } = useLocation();
  const [at, setAt] = useState(opened.get(pathname));
  const [went, setWent] = useState(go);
  if (go !== went) { setWent(go); setAt(parts[0].id); }
  const now = parts.find((p) => p.id === at)?.id ?? parts[0].id;
  return (
    <div className={`parts ${className}`}>
      {parts.length > 1 && <Segmented swipe label={label} value={now} onChange={(id) => { setAt(id); opened.set(pathname, id); }} options={parts.map((p) => ({ value: p.id, label: p.tab, name: p.name }))} />}
      {parts.map((p) => <section key={p.id} className={p.id === now ? 'on' : undefined}>{p.body}</section>)}
    </div>
  );
}
