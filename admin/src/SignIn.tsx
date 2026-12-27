import { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID } from '../../src/app/about';
import { useTx } from './data';

interface Gis { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } }

/** Google's own button. The answer goes to this site's server, which sets its own cookie. */
export function SignIn({ onDone }: { onDone: () => void }) {
  const tx = useTx();
  const box = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  const [failed, setFailed] = useState(false);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onerror = () => setFailed(true);
    s.onload = () => {
      if (!box.current) return;
      const { id } = (window as unknown as { google: Gis }).google.accounts;
      id.initialize({
        client_id: GOOGLE_CLIENT_ID, ux_mode: 'popup',
        callback: (r: { credential?: string }) => {
          setFailed(false);
          fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential: r.credential }) })
            .then((x) => (x.ok ? done.current() : setFailed(true)), () => setFailed(true));
        },
      });
      id.renderButton(box.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 240 });
    };
    document.head.append(s);
    return () => s.remove();
  }, []);
  return <><div ref={box} className="dash-google" />{failed && <p role="alert">{tx('signinFailed')}</p>}</>;
}
