import { useEffect, useRef, useState } from 'react';
import { usePrefs } from '../prefs/prefs';
import { playSound } from '../sound/sound';

/** While a game is on and focus mode is chosen, the menus step aside (see canvas.css). */
export function useFocusMode(playing: boolean): void {
  const { focus } = usePrefs();
  useEffect(() => {
    if (!focus || !playing) return;
    document.documentElement.setAttribute('data-focus', '1');
    return () => document.documentElement.removeAttribute('data-focus');
  }, [focus, playing]);
}

/** One sound, once, when your own clock drops under the line. It can warn again if an increment lifts you back over it. */
export function useLowTime(ms: number, running: boolean, under = 20_000): void {
  const { lowTime } = usePrefs();
  const warned = useRef(false);
  useEffect(() => {
    if (ms > under) { warned.current = false; return; }
    if (!running || !lowTime || warned.current || ms <= 0) return;
    warned.current = true;
    playSound('check');
  }, [ms, running, lowTime, under]);
}

/** "Confirm move": holds your move until you say yes. It is forgotten as soon as the position changes. */
export function useHeldMove(fen: string): { held: string | null; hold: (uci: string) => void; drop: () => void } {
  const [state, setState] = useState<{ fen: string; uci: string } | null>(null);
  return {
    held: state && state.fen === fen ? state.uci : null,
    hold: (uci) => setState({ fen, uci }),
    drop: () => setState(null),
  };
}
