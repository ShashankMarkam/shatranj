import type { ReactNode } from 'react';

/** One look for every "nothing here", "sign in first" and "not found" card: the message and its action. */
export const Empty = ({ children }: { children: ReactNode }) => <div className="card empty">{children}</div>;
