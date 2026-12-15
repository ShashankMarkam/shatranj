import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Board } from '../chess/Board';
import { fenAfter } from '../chess/moves';
import { TopBack } from '../ui/TopBack';
import { Explained } from '../ui/Explained';
import { Segmented } from '../ui/Segmented';
import { BOARD_THEMES, usePrefs, type Prefs } from '../prefs/prefs';
import { updateSettings } from '../progress/settings';
import { playSound, type SoundTheme } from '../sound/sound';

const START = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';

function Toggle({ label, sub, on, onChange }: { label: string; sub?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="panel-row">
      <span className="grow">
        {label}
        {sub && <span className="muted small block">{sub}</span>}
      </span>
      <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}><i /></button>
    </div>
  );
}

/** Board colours, how you move, and sounds, with a live board to try them on. */
export default function BoardSettings() {
  const { t } = useTranslation();
  const p = usePrefs();
  const [fen, setFen] = useState(START);
  const set = (patch: Partial<Prefs>) => void updateSettings(patch);
  const sounds: SoundTheme[] = ['soft', 'wood', 'chime'];

  return (
    <section className="stack board-settings">
      <TopBack to="/me" title={t('bset.title')} />
      <div className="board-sticky">
        <div className="board-small">
          <Board fen={fen} onMove={(u) => setFen((f) => fenAfter(f, u) ?? f)} highlights={{}} />
        </div>
        <div className="row-between">
          <span className="muted small">{t('bset.preview')}</span>
          <button type="button" className="btn secondary compact" onClick={() => setFen(START)}>{t('bset.reset')}</button>
        </div>
      </div>

      <h2>{t('bset.theme')}</h2>
      <ul className="swatches">
        {BOARD_THEMES.map((b) => (
          <li key={b.id}>
            <button type="button" className="swatch" aria-pressed={p.boardTheme === b.id} aria-label={t(`bt.${b.id}`)} onClick={() => set({ boardTheme: b.id })}>
              <span className="swatch-board" style={b.id === 'hawa' ? undefined : { ['--l' as string]: b.light, ['--d' as string]: b.dark }} />
              <span className="small">{t(`bt.${b.id}`)}</span>
            </button>
          </li>
        ))}
      </ul>

      <h2>{t('bset.move')}</h2>
      <div className="panel">
        <div className="panel-row">
          <Segmented label={t('bset.move')} value={p.moveMethod} onChange={(v) => set({ moveMethod: v })} options={[
            { value: 'both', label: t('bset.move.both') }, { value: 'click', label: t('bset.move.click') }, { value: 'drag', label: t('bset.move.drag') },
          ]} />
        </div>
        <Toggle label={t('bset.legal')} sub={t('bset.legal.sub')} on={p.showLegal} onChange={(v) => set({ showLegal: v })} />
        <Toggle label={t('bset.coords')} on={p.coords} onChange={(v) => set({ coords: v })} />
        <Toggle label={t('bset.lastMove')} on={p.lastMove} onChange={(v) => set({ lastMove: v })} />
        <Toggle label={t('bset.autoQueen')} on={p.autoQueen} onChange={(v) => set({ autoQueen: v })} />
        <Toggle label={t('bset.squareColours')} sub={t('bset.squareColours.sub')} on={p.squareColours} onChange={(v) => set({ squareColours: v })} />
        {p.squareColours && <p className="panel-row"><Explained text={t('bset.squareDemo')} /></p>}
      </div>

      <h2>{t('me.sound')}</h2>
      <div className="panel">
        <Toggle label={t('me.sound')} on={p.soundOn} onChange={(v) => set({ soundOn: v })} />
        <div className="panel-row">
          <Segmented label={t('bset.sound')} value={p.soundTheme} onChange={(v) => { set({ soundTheme: v }); if (p.soundOn) playSound('capture', v); }}
            options={sounds.map((s) => ({ value: s, label: t(`sound.${s}`) }))} />
          <button type="button" className="btn secondary compact" onClick={() => playSound('check', p.soundTheme)}>{t('bset.hear')}</button>
        </div>
      </div>
    </section>
  );
}
