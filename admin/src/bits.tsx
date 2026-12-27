import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Ico, type IcoName } from '../../src/ui/Ico';
import { Avatar } from '../../src/profile/profile';
import { ALL_UNITS } from '../../src/content/levels';
import { showDate } from '../../src/progress/dates';
import { speedOf, type Speed } from '../../src/live/game';
import { nice, useTx, type GameLine, type Person } from './data';

export function Card({ title, icon, go, tools, className = '', children }: { title: string; icon?: IcoName; go?: { label: string; onClick: () => void }; tools?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`dash-card ${className}`}>
      <header>
        {icon && <span className="dash-round" aria-hidden="true"><Ico name={icon} size={18} /></span>}
        <h2>{title}</h2>
        {tools}
        {go && <button type="button" className="dash-round dash-go" aria-label={go.label} title={go.label} onClick={go.onClick}><Ico name="next" size={18} /></button>}
      </header>
      {children}
    </section>
  );
}

/** The change since the same length of time before, as a plain number: percentages of tiny counts mislead. */
export function Change({ now, before, days }: { now: number; before: number; days: number }) {
  const tx = useTx();
  const d = now - before;
  const label = tx(days === 1 ? 'change.1' : 'change', { n: days });
  return <span className={`dash-pill${d < 0 ? ' down' : d ? '' : ' same'}`} title={label}>{d > 0 ? '+' : d < 0 ? '−' : ''}{nice(Math.abs(d))}<span className="visually-hidden"> {label}</span></span>;
}

export function Tile({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return <div className="dash-tile"><small>{label}</small><strong>{value}</strong>{children}</div>;
}

export const useWords = () => {
  const { t, i18n } = useTranslation();
  const tx = useTx();
  const known = (key: string, or: string) => (i18n.exists(key) ? t(key) : or);
  const day = (d: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => showDate(d, i18n.language, o);
  return {
    t, day,
    /** the day and the time, in the owner's own time zone */
    when: (ms: number) => day(new Date(ms).toISOString(), { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
    speed: (s: string) => (s === 'rapid' ? tx('rapid') : t(`live.speed.${s as Speed}`)),
    ending: (r: string) => known(`end.${r}`, r),
    theme: (id: string) => known(`ptheme.${id}`, id),
    why: (r: string) => known(`report.reason.${r}`, r),
    /** "L1-U03-02" as the unit's name and the lesson's place in it */
    lesson: (id: string) => { const u = ALL_UNITS.find((x) => id.startsWith(`${x.id}-`)); return u ? `${t(u.titleKey)} ${Number(id.slice(u.id.length + 1))}` : id; },
    ago: (ms: number) => {
      if (!ms) return tx('never');
      const min = Math.round((Date.now() - ms) / 60_000);
      if (min < 10) return tx('now');
      const [n, unit]: [number, Intl.RelativeTimeFormatUnit] = min < 60 ? [min, 'minute'] : min < 1440 ? [Math.round(min / 60), 'hour'] : [Math.round(min / 1440), 'day'];
      return n > 60 && unit === 'day' ? showDate(new Date(ms).toISOString(), i18n.language) : new Intl.RelativeTimeFormat(i18n.language, { numeric: 'auto', style: 'short' }).format(-n, unit);
    },
  };
};

export function Who({ p, size = 36, sub }: { p: Pick<Person, 'name' | 'username' | 'avatar' | 'id'>; size?: number; sub?: ReactNode }) {
  const tx = useTx();
  return (
    <span className="dash-who">
      {p.username ? <Avatar avatar={p.avatar} size={size} /> : <span className="dash-round" style={{ width: size, height: size }} aria-hidden="true"><Ico name="users" size={Math.round(size / 2)} /></span>}
      <span><b>{p.username ? p.name : tx('account', { id: p.id.slice(1) })}</b>{sub && <small>{sub}</small>}</span>
    </span>
  );
}

export function Games({ games }: { games: GameLine[] }) {
  const tx = useTx();
  const w = useWords();
  if (!games.length) return <p className="dash-none flat">{tx('none.games')}</p>;
  return (
    <table className="dash-table">
      <thead><tr><th>{tx('col.game')}</th><th>{tx('col.speed')}</th><th className="wide">{tx('col.end')}</th><th className="wide r">{tx('col.moves')}</th><th className="r">{tx('col.when')}</th></tr></thead>
      <tbody>
        {games.map((g) => (
          <tr key={g.id}>
            <td><span className="dash-vs"><span className={g.result === '1-0' ? 'won' : ''}><i className="w" />{g.white}</span><span className={g.result === '0-1' ? 'won' : ''}><i />{g.black}</span></span></td>
            <td>{w.speed(speedOf(g))}{g.rated ? <small>{tx('rated')}</small> : <small>{tx('casual')}</small>}</td>
            <td className="wide">{g.result === '1/2-1/2' ? tx('drawn') : g.result === '*' ? '–' : tx(g.result === '1-0' ? 'whiteWon' : 'blackWon')}<small>{w.ending(g.reason)}</small></td>
            <td className="wide r">{Math.ceil(g.plies / 2)}</td>
            <td className="r">{w.ago(g.at)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
