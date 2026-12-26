import { Icon, type IconName } from '../app/Icon';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** One labelled choice in a filter sheet (`.gh-filters` lays them out). */
export function Pick<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: [T, string][] }) {
  return (
    <label className="field"><span className="field-label">{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
    </label>
  );
}

/** Sheru's face beside a small card: how he talks on every canvas screen. */
export function SheruSays({ children, live = false }: { children: ReactNode; live?: boolean }) {
  return (
    <div className="says">
      <img className="sheru-av" src="/art/sheru-avatar.webp" alt="" width="44" height="44" />
      <div className="card says-card" aria-live={live ? 'polite' : undefined}>{children}</div>
    </div>
  );
}

/** The record to beat, in the middle of a start screen. Only the picture until there is one. */
export function ToBeat({ n, icon }: { n: number; icon: IconName }) {
  const { t } = useTranslation();
  return <div className="to-beat"><Icon name={icon} size={72} />{n > 0 && <><span className="muted small">{t('md.best')}</span><b className="rating-big">{n}</b></>}</div>;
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
