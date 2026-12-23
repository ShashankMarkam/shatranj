import { Link } from 'react-router';
import { Ico, type IcoName } from './Ico';

/** A button that is only an icon; its name shows on hover and is read out. `quiet` is the outlined, second choice. */
export function IconAction({ ico, label, onClick, to, quiet, disabled, submit }: { ico: IcoName; label: string; onClick?: () => void; to?: string; quiet?: boolean; disabled?: boolean; submit?: boolean }) {
  const look = quiet ? 'btn secondary icon-only' : 'btn icon-only';
  return to
    ? <Link className={look} to={to} aria-label={label} title={label}><Ico name={ico} size={24} /></Link>
    : <button type={submit ? 'submit' : 'button'} className={look} aria-label={label} title={label} disabled={disabled} onClick={onClick}><Ico name={ico} size={24} /></button>;
}
