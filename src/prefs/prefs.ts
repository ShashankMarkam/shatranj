import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../progress/db';
import { setSoundPrefs, type SoundTheme } from '../sound/sound';

export interface Prefs {
  boardTheme: string;
  soundOn: boolean;
  soundTheme: SoundTheme;
  moveMethod: 'both' | 'click' | 'drag';
  showLegal: boolean;
  coords: boolean;
  lastMove: boolean;
  autoQueen: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  boardTheme: 'hawa', soundOn: true, soundTheme: 'soft', moveMethod: 'both',
  showLegal: true, coords: true, lastMove: true, autoQueen: false,
};

/** Board colour themes. 'hawa' follows the app theme; the rest set their own squares (see board.css). */
export const BOARD_THEMES = [
  { id: 'hawa', light: '#F4EFE3', dark: '#AEC0DE' },
  { id: 'ocean', light: '#DCE8F5', dark: '#5B86B8' },
  { id: 'walnut', light: '#E9D5B8', dark: '#A9754F' },
  { id: 'slate', light: '#D9DEE5', dark: '#6F7C8E' },
  { id: 'rose', light: '#F6E3E8', dark: '#C58A9A' },
  { id: 'dusk', light: '#D8D2EE', dark: '#7466AE' },
  { id: 'marigold', light: '#F8E8C2', dark: '#D9A441' },
] as const;

export const BOARD_KEY = 'shala-board';

export function usePrefs(): Prefs {
  const row = useLiveQuery(() => db.settings.get('main'), []);
  return {
    boardTheme: row?.boardTheme ?? DEFAULT_PREFS.boardTheme,
    soundOn: row?.soundOn ?? DEFAULT_PREFS.soundOn,
    soundTheme: row?.soundTheme ?? DEFAULT_PREFS.soundTheme,
    moveMethod: row?.moveMethod ?? DEFAULT_PREFS.moveMethod,
    showLegal: row?.showLegal ?? DEFAULT_PREFS.showLegal,
    coords: row?.coords ?? DEFAULT_PREFS.coords,
    lastMove: row?.lastMove ?? DEFAULT_PREFS.lastMove,
    autoQueen: row?.autoQueen ?? DEFAULT_PREFS.autoQueen,
  };
}

/** Mounted once: pushes the saved board theme and sound choice to the page. */
export function PrefsEffects() {
  const p = usePrefs();
  useEffect(() => {
    document.documentElement.setAttribute('data-board', p.boardTheme);
    try { localStorage.setItem(BOARD_KEY, p.boardTheme); } catch { /* storage blocked */ }
  }, [p.boardTheme]);
  useEffect(() => { setSoundPrefs({ on: p.soundOn, theme: p.soundTheme }); }, [p.soundOn, p.soundTheme]);
  return null;
}
