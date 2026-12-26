import { useMemo } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from '../app/Icon';
import { Ico } from '../ui/Ico';
import type { MasterGame } from './library';
import { nameOf } from './players';
import { Face, Flag } from './Person';
import { THEMES, ofWins, score, styleOf } from './search';

/** One player beside another, or beside everybody: how their games went and what they have in common, counted from the moves. */
export function PlayerStyle({ name, vs, all, opening, people, onVs, to }: {
  name: string; /** Empty: everybody. */ vs: string; all: MasterGame[]; opening: (g: MasterGame) => string | undefined; people: string[];
  onVs: (name: string) => void; /** The list of `name`'s games that a number stands for. */ to: (x: { q?: string; f?: string }) => string;
}) {
  const { t, i18n } = useTranslation();
  const mine = useMemo(() => all.filter((g) => nameOf(g.white) === name || nameOf(g.black) === name), [all, name]);
  const a = useMemo(() => styleOf(mine, opening, name), [mine, opening, name]);
  const b = useMemo(() => (vs ? styleOf(all.filter((g) => nameOf(g.white) === vs || nameOf(g.black) === vs), opening, vs) : styleOf(all, opening)), [all, opening, vs]);
  const met = vs ? styleOf(mine.filter((g) => nameOf(g.white) === vs || nameOf(g.black) === vs), () => undefined, name) : null;
  const games = (n: number) => t('lib.games', { count: n, n: n.toLocaleString(i18n.language) });
  const rows: { key: string; a: number; b: number; f?: string }[] = [
    { key: 'score', a: score(a), b: score(b) },
    { key: 'draws', a: Math.round((a.drawn / a.n) * 100), b: Math.round((b.drawn / b.n) * 100), f: 'drawn' },
    ...THEMES.map((x) => ({ key: x, a: a.themes[x], b: b.themes[x], f: x })),
  ];
  return (
    <div className="ps stack">
      <div className="ps-who">
        <span><span className="face-flag"><Face name={name} size={64} /><Flag name={name} /></span><strong>{name}</strong><span className="muted small">{games(a.n)}</span></span>
        <span className="ps-pick">
          {vs ? <span className="face-flag"><Face name={vs} size={64} /><Flag name={vs} /></span> : <span className="face ps-all"><Icon name="people" size={36} /></span>}
          <strong>{vs || t('lib.everyone')} <Ico name="last" size={14} /></strong><span className="muted small">{games(vs ? b.n : all.length)}</span>
          <select aria-label={t('lib.compare')} title={t('lib.compare')} value={vs} onChange={(e) => onVs(e.target.value)}>
            <option value="">{t('lib.everyone')}</option>
            {people.filter((p) => p !== name).map((p) => <option key={p}>{p}</option>)}
          </select>
        </span>
      </div>
      {met && <Link className="ps-met" to={to({ q: vs })}>{met.n ? t('lib.met', { count: met.n, a: met.won + met.drawn / 2, b: met.n - met.won - met.drawn / 2 }) : t('lib.neverMet')}</Link>}
      <ul className="ps-rows">
        {rows.map((r) => {
          const inside = (
            <>
              <b className="num">{r.a}%</b><span>{t(`lib.style.${r.key}`)}</span><b className="num">{r.b}%</b>
              <span className="ps-bars" aria-hidden="true"><i style={{ width: `${r.a / 2}%` }} /><i style={{ width: `${r.b / 2}%` }} /></span>
            </>
          );
          return <li key={r.key} title={r.f && ofWins(r.f as (typeof THEMES)[number]) ? t('lib.ofWins') : undefined}>{r.f && r.a > 0 ? <Link to={to({ f: r.f })}>{inside}</Link> : <span>{inside}</span>}</li>;
        })}
      </ul>
      {(['w', 'b'] as const).map((side) => (
        <section key={side} className="ps-plays">
          <h2 className="coach-h">{t(side === 'w' ? 'lib.f.w' : 'lib.f.b')}</h2>
          <div>
            {[a, b].map((s, i) => (
              <ul key={i}>
                {s.plays[side].map((o) => <li key={o.name}>{i ? <span>{o.name}</span> : <Link to={to({ q: o.name, f: side })}>{o.name}</Link>}<span className="muted small num">{games(o.n)} · {score(o)}%</span></li>)}
              </ul>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
