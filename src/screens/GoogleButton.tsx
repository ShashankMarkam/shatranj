import { useEffect, useRef } from 'react';
import { accountsEnabled, showSignIn } from '../sync/account';

/** Google's own sign-in button, drawn into this spot. Its script loads only when a screen like this asks for it. */
export function GoogleButton() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (accountsEnabled && ref.current) void showSignIn(ref.current).catch(() => undefined);
  }, []);
  return <div ref={ref} className="gis" />;
}
