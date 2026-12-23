import { Icon } from '../app/Icon';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SheruFace, Spoken } from '../voice/Spoken';

/** Sheru's face beside a small card: how he talks on every canvas screen. */
export function SheruSays({ children, live = false }: { children: ReactNode; live?: boolean }) {
  return (
    <div className="says">
      <SheruFace><img className="sheru-av" src="/art/sheru-avatar.webp" alt="" width="44" height="44" /></SheruFace>
      <Spoken className="card says-card" aria-live={live ? 'polite' : undefined}>{children}</Spoken>
    </div>
  );
}

/** The bulb: each tap shows a little more help. */
export function HintBtn({ onClick, disabled, label }: { onClick: () => void; disabled?: boolean; label?: string }) {
  const { t } = useTranslation();
  const text = label ?? t('screen.lesson.hint');
  return (
    <button type="button" className="hint-btn sm" aria-label={text} title={text} disabled={disabled} onClick={onClick}>
      <Icon name="bulb" size={30} />
    </button>
  );
}

/** A named skill or goal with its percentage and bar. Low ones turn red. */
export function SkillBar({ label, pct, low = 40 }: { label: string; pct: number; low?: number }) {
  return (
    <div className="skill">
      <div className="row-between small"><span>{label}</span><b className="num">{pct}%</b></div>
      <div className="bar" role="img" aria-label={`${label}: ${pct}%`}><i style={{ width: `${pct}%`, background: pct < low ? 'var(--hl-wrong)' : undefined }} /></div>
    </div>
  );
}

/** A small number card: label on top, value under it. */
export function StatCard({ label, value }: { label: string; value: ReactNode }) {
  return <div className="card stat-card"><span className="muted tiny">{label}</span><div className="num">{value}</div></div>;
}
