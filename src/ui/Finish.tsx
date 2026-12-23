import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Ico } from './Ico';
import { CoachNext } from '../coach/CoachNext';

/** The end of a lesson, test or puzzle set: one picture, a title, one number and at most one line of news. Then the way on, with the way back as an icon beside it. */
export function Finish({ art, title, big, note, back, use, children }: { art?: ReactNode; title: string; big?: ReactNode; note?: ReactNode; back: { to: string; label: string }; /** One bigger step, on its own row above the usual buttons. */ use?: ReactNode; children?: ReactNode }) {
  return (
    <section className="pg fin finish">
      <div className="fn-main" role="status">
        {art}
        <h1>{title}</h1>
        {big && <p className="fn-big">{big}</p>}
        {note && <p className="muted fn-note">{note}</p>}
      </div>
      <CoachNext />
      {use && <div className="fn-use">{use}</div>}
      <div className="lc-row">
        {children
          ? <Link className="btn secondary" to={back.to} aria-label={back.label} title={back.label}><Ico name="back" /></Link>
          : <Link className="btn btn-ico" to={back.to}><Ico name="back" /><span>{back.label}</span></Link>}
        {children}
      </div>
    </section>
  );
}
