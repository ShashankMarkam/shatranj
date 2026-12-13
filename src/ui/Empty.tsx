import type { ReactNode } from 'react';
import { Sheru, type Pose } from './Sheru';

/** One look for every "nothing here", "sign in first" and "not found" card: Sheru, then the message and its action. */
export function Empty({ pose = 'happy', children }: { pose?: Pose; children: ReactNode }) {
  return (
    <div className="card empty">
      <Sheru pose={pose} size={72} />
      {children}
    </div>
  );
}
