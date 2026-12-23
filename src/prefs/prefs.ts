import { setPieceStyle } from '../chess/pieces';
import { useSettings } from '../progress/settings';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { setVoiceOn } from '../voice/voice';
import { setSoundPrefs, type SoundTheme } from '../sound/sound';
import { SAVER_KEY, isLowEnd } from './device';

export const ANIM_SPEEDS = ['off', 'fast', 'normal', 'slow'] as const;
export type AnimSpeed = (typeof ANIM_SPEEDS)[number];
export const ANIM_MS: Record<AnimSpeed, number> = { off: 0, fast: 110, normal: 220, slow: 420 };

export interface Prefs {
  boardTheme: string;
  soundOn: boolean;
  soundTheme: SoundTheme;
  /** Sheru says his lines out loud. Until you choose, it follows the sound setting. */
  sheruVoice: boolean;
  moveMethod: 'both' | 'click' | 'drag';
  showLegal: boolean;
  coords: boolean;
  lastMove: boolean;
  autoQueen: boolean;
  pieceStyle: string;
  anim: AnimSpeed;
  /** Ask before a move of yours is sent in a game. */
  confirmMove: boolean;
  confirmResign: boolean;
  premove: boolean;
  /** A sound when your clock runs low. */
  lowTime: boolean;
  hideRatings: boolean;
  /** Put the menus away while a game is on. */
  focus: boolean;
  botChat: boolean;
  homePlay: boolean;
  homeRecent: boolean;
  notifyFriends: boolean;
  notifyReviews: boolean;
  textSize: 'normal' | 'large' | 'xlarge';
  calm: boolean;
  contrast: boolean;
  dataSaver: boolean;
  /** The evaluation bar and engine scores. Off by default: a number early teaches people to follow it, not think. */
  showEval: boolean;
  typeMoves: boolean;
  /** Sheru asks once before a move that gives a piece away. */
  nudge: boolean;
  /** Bots use a network trained on human games (Maia) when they can. */
  humanBots: boolean;
  /** Write each square named in lesson text in its own colour and tint the same square on the board. */
  squareColours: boolean;
  /** Quick phrases during online games. */
  chat: boolean;
  /** Show a plain word in place of a name until an online game ends. */
  hideNames: boolean;
  moveNames: 'letters' | 'words';
  /** Read each move of a game out loud. */
  speakMoves: boolean;
  /** Blue and orange in place of green and red. */
  safeColours: boolean;
  readFont: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  boardTheme: 'hawa', soundOn: true, sheruVoice: true, soundTheme: 'soft', moveMethod: 'both',
  showLegal: true, coords: true, lastMove: true, autoQueen: false,
  pieceStyle: 'standard', anim: 'normal', confirmMove: false, confirmResign: true, premove: true, lowTime: true, hideRatings: false, focus: false, botChat: true, homePlay: true, homeRecent: true, notifyFriends: true, notifyReviews: true,
  textSize: 'normal', calm: false, contrast: false, dataSaver: false, showEval: false, typeMoves: false, nudge: true, humanBots: true, squareColours: true, chat: true, hideNames: false, moveNames: 'letters', speakMoves: false, safeColours: false, readFont: false,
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
  { id: 'contrast', light: '#FFFFFF', dark: '#8A9BB5' },
] as const;

export const BOARD_KEY = 'shala-board';

export function usePrefs(): Prefs {
  const row = useSettings();
  return {
    boardTheme: row?.boardTheme ?? DEFAULT_PREFS.boardTheme,
    soundOn: row?.soundOn ?? DEFAULT_PREFS.soundOn,
    soundTheme: row?.soundTheme ?? DEFAULT_PREFS.soundTheme,
    sheruVoice: row?.sheruVoice ?? row?.soundOn ?? DEFAULT_PREFS.sheruVoice,
    moveMethod: row?.moveMethod ?? DEFAULT_PREFS.moveMethod,
    showLegal: row?.showLegal ?? DEFAULT_PREFS.showLegal,
    hideNames: row?.hideNames ?? false,
    moveNames: row?.moveNames ?? 'letters',
    speakMoves: row?.speakMoves ?? false,
    safeColours: row?.safeColours ?? false,
    readFont: row?.readFont ?? false,
    chat: row?.chat ?? DEFAULT_PREFS.chat,
    coords: row?.coords ?? DEFAULT_PREFS.coords,
    lastMove: row?.lastMove ?? DEFAULT_PREFS.lastMove,
    autoQueen: row?.autoQueen ?? DEFAULT_PREFS.autoQueen,
    pieceStyle: row?.pieceStyle ?? DEFAULT_PREFS.pieceStyle,
    anim: row?.anim ?? DEFAULT_PREFS.anim,
    confirmMove: row?.confirmMove ?? DEFAULT_PREFS.confirmMove,
    confirmResign: row?.confirmResign ?? DEFAULT_PREFS.confirmResign,
    premove: row?.premove ?? DEFAULT_PREFS.premove,
    lowTime: row?.lowTime ?? DEFAULT_PREFS.lowTime,
    hideRatings: row?.hideRatings ?? DEFAULT_PREFS.hideRatings,
    focus: row?.focus ?? DEFAULT_PREFS.focus,
    botChat: row?.botChat ?? DEFAULT_PREFS.botChat,
    homePlay: row?.homePlay ?? DEFAULT_PREFS.homePlay,
    homeRecent: row?.homeRecent ?? DEFAULT_PREFS.homeRecent,
    notifyFriends: row?.notifyFriends ?? DEFAULT_PREFS.notifyFriends,
    notifyReviews: row?.notifyReviews ?? DEFAULT_PREFS.notifyReviews,
    textSize: row?.textSize ?? DEFAULT_PREFS.textSize,
    calm: row?.calm ?? DEFAULT_PREFS.calm,
    contrast: row?.contrast ?? DEFAULT_PREFS.contrast,
    // A phone with 2 GB or less starts with the data saver on; the player can switch it off.
    dataSaver: row?.dataSaver ?? isLowEnd(),
    showEval: row?.showEval ?? DEFAULT_PREFS.showEval,
    typeMoves: row?.typeMoves ?? DEFAULT_PREFS.typeMoves,
    nudge: row?.nudge ?? DEFAULT_PREFS.nudge,
    squareColours: row?.squareColours ?? DEFAULT_PREFS.squareColours,
    humanBots: row?.humanBots ?? !isLowEnd(), // starts off on phones with 2 GB or less; a choice you make is always kept
  };
}

/** Sheru stays quiet with the data saver, while moves are read out loud, and in Hindi (the recordings are English). */
export const voiceAllowed = (p: Prefs, language: string): boolean => !p.dataSaver && !p.speakMoves && /^en/.test(language);

/** Mounted once: pushes the saved board theme and sound choice to the page. */
export function PrefsEffects() {
  const p = usePrefs();
  const { i18n } = useTranslation();
  useEffect(() => {
    document.documentElement.setAttribute('data-board', p.boardTheme);
    try { localStorage.setItem(BOARD_KEY, p.boardTheme); } catch { /* storage blocked */ }
  }, [p.boardTheme]);
  useEffect(() => { setSoundPrefs({ on: p.soundOn, theme: p.soundTheme }); }, [p.soundOn, p.soundTheme]);
  useEffect(() => { setVoiceOn(p.sheruVoice && voiceAllowed(p, i18n.language)); });
  useEffect(() => { setPieceStyle(p.pieceStyle); }, [p.pieceStyle]);
  useEffect(() => {
    const el = document.documentElement;
    el.setAttribute('data-text', p.textSize);
    for (const [attr, on] of [['data-calm', p.calm], ['data-contrast', p.contrast], ['data-saver', p.dataSaver], ['data-speak', p.speakMoves], ['data-safe', p.safeColours], ['data-readfont', p.readFont]] as const) {
      if (on) el.setAttribute(attr, '1');
      else el.removeAttribute(attr);
    }
    try { localStorage.setItem(SAVER_KEY, p.dataSaver ? '1' : '0'); } catch { /* storage blocked */ }
  }, [p.textSize, p.calm, p.contrast, p.dataSaver, p.speakMoves, p.safeColours, p.readFont]);
  return null;
}
