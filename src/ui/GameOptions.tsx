import { useTranslation } from 'react-i18next';
import { Toggle } from './Toggle';
import { Segmented } from './Segmented';
import { PIECE_STYLES, pieceSet } from '../chess/pieces';
import { BOARD_THEMES, ANIM_SPEEDS, usePrefs, type Prefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';

const set = (patch: Partial<Prefs>) => void updateSettings(patch);

/** Board colours as little squares. */
export function ThemeSwatches() {
  const { t } = useTranslation();
  const p = usePrefs();
  return (
    <ul className="swatches" aria-label={t('bset.theme')}>
      {BOARD_THEMES.map((b) => (
        <li key={b.id}>
          <button type="button" className="swatch" aria-pressed={p.boardTheme === b.id} aria-label={t(`bt.${b.id}`)} onClick={() => set({ boardTheme: b.id })}>
            <span className="swatch-board" style={b.id === 'hawa' ? undefined : { ['--l' as string]: b.light, ['--d' as string]: b.dark }} />
            <span className="small">{t(`bt.${b.id}`)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Piece drawings, each shown as its own knight pair. */
export function PieceSwatches() {
  const { t } = useTranslation();
  const p = usePrefs();
  return (
    <ul className="swatches" aria-label={t('bset.pieces')}>
      {PIECE_STYLES.map((id) => (
        <li key={id}>
          <button type="button" className="swatch" aria-pressed={p.pieceStyle === id} aria-label={t(`pstyle.${id}`)} onClick={() => set({ pieceStyle: id })}>
            <span className="piece-pair" aria-hidden="true"><span>{pieceSet(id).wN()}</span><span>{pieceSet(id).bN()}</span></span>
            <span className="small">{t(`pstyle.${id}`)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Switches that Board and sound already has, so the Gameplay page leaves them out. */
const BOARD_ROWS: (keyof Prefs)[] = ['autoQueen', 'showLegal', 'lastMove', 'coords', 'soundOn'];

/** How a game behaves while you play it. Used on the Gameplay settings page and in the in-game sheet. */
export function PlayToggles({ inGame = true }: { inGame?: boolean }) {
  const { t } = useTranslation();
  const p = usePrefs();
  const rows: [keyof Prefs, string][] = [
    ['confirmMove', 'gp.confirmMove'], ['premove', 'gp.premove'], ['confirmResign', 'gp.confirmResign'], ['autoQueen', 'bset.autoQueen'],
    ['showLegal', 'bset.legal'], ['lastMove', 'bset.lastMove'], ['coords', 'bset.coords'], ['lowTime', 'gp.lowTime'],
    ['hideRatings', 'gp.hideRatings'], ['focus', 'gp.focus'], ['soundOn', 'me.sound'], ['botChat', 'gp.botChat'],
  ];
  return (
    <div className="panel">
      {rows.filter(([key]) => inGame || !BOARD_ROWS.includes(key)).map(([key, label]) => <Toggle key={key} label={t(label)} on={p[key] as boolean} onChange={(v) => set({ [key]: v })} />)}
    </div>
  );
}

export function AnimationPicker() {
  const { t } = useTranslation();
  const p = usePrefs();
  return (
    <div className="panel">
      <div className="panel-row pick">
        <strong>{t('gp.anim')}</strong>
        <Segmented label={t('gp.anim')} value={p.anim} onChange={(anim) => set({ anim })} options={ANIM_SPEEDS.map((a) => ({ value: a, label: t(`gp.anim.${a}`) }))} />
      </div>
    </div>
  );
}
