import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Icon, type IconName } from '../app/Icon';
import { Board } from '../chess/Board';
import { playUci } from '../chess/moves';
import { Avatar } from '../profile/profile';
import { TIME_CONTROLS, isDaily } from '../live/game';
import { Ico } from '../ui/Ico';
import { IconAction } from '../ui/IconAction';
import { Sheet } from '../ui/Sheet';
import { Confirm } from '../ui/Confirm';
import { Empty } from '../ui/Empty';
import { Waiting } from '../ui/Waiting';
import { runsEvents, send, useApi, when, type ClubRow, type Person, type Role } from './api';

const url = '/api/club-events';
export type EventKind = 'match' | 'vote' | 'arena';
interface Rival { id: number; name: string; icon: string }
interface List {
  matches: { id: number; rival: Rival; status: string; base: number; challenger: boolean; mine: number; theirs: number }[];
  votes: { id: number; rival: Rival; status: string; result: string; challenger: boolean; side: 'w' | 'b' }[];
  arenas: { id: number; base: number; inc: number; startsAt: number; endsAt: number; games: number }[];
}
const ICON: Record<EventKind, IconName> = { match: 'shield', vote: 'ghoda', arena: 'blast' };
const LIVE = TIME_CONTROLS.filter((c) => !isDaily(c));
const tcName = (base: number, inc: number) => `${base / 60}+${inc}`;

/** Start an event: a match or vote chess against another club, or an arena inside this one. */
export function NewEvent({ club: first, from, rival, onDone, onClose }: { club: number; /** your clubs that could be the challenger */ from?: { id: number; name: string }[]; rival?: Rival; onDone: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [club, setClub] = useState(first);
  const [kind, setKind] = useState<EventKind>('match');
  const [q, setQ] = useState('');
  const [days, setDays] = useState(1);
  const [hours, setHours] = useState(24);
  const [tc, setTc] = useState(2);
  const [startsIn, setStartsIn] = useState(0);
  const [minutes, setMinutes] = useState(30);
  const [other, setOther] = useState<Rival | undefined>(rival);
  const [error, setError] = useState('');
  const [found] = useApi<{ clubs: ClubRow[] }>(`/api/clubs?q=${encodeURIComponent(q)}`);
  async function create() {
    const body = kind === 'arena'
      ? { action: 'arena', club, base: LIVE[tc].base, inc: LIVE[tc].inc, startsIn, minutes }
      : { action: 'challenge', club, rival: other?.id, type: kind, base: days * 86400, hours };
    const r = await send(t, url, body);
    setError(r.error);
    if (!r.error) { onDone(); onClose(); }
  }
  return (
    <Sheet title={t('club.newEvent')} onClose={onClose}>
      <div className="segmented" role="group" aria-label={t('club.newEvent')}>
        {(rival ? (['match', 'vote'] as const) : (['match', 'vote', 'arena'] as const)).map((k) => (
          <button key={k} type="button" className="seg" aria-pressed={kind === k} aria-label={t(`club.ev.${k}`)} title={t(`club.ev.${k}`)} onClick={() => setKind(k)}><Icon name={ICON[k]} size={28} /></button>
        ))}
      </div>
      <p className="small"><strong>{t(`club.ev.${kind}`)}.</strong> <span className="muted">{t(`club.ev.${kind}Note`)}</span></p>
      {from && from.length > 1 && <select className="input" aria-label={t('club.fromClub')} value={club} onChange={(e) => setClub(Number(e.target.value))}>{from.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      {kind !== 'arena' && !rival && (
        <>
          <input className="input" type="search" value={q} maxLength={40} placeholder={t('club.rival')} aria-label={t('club.rival')} onChange={(e) => setQ(e.target.value)} />
          <div className="panel club-pick">
            {found?.clubs.filter((c) => c.id !== club).slice(0, 6).map((c) => (
              <button key={c.id} type="button" className={other?.id === c.id ? 'panel-row is-here' : 'panel-row'} aria-pressed={other?.id === c.id} onClick={() => setOther(c)}><Icon name={c.icon as IconName} size={24} /><strong className="grow">{c.name}</strong></button>
            ))}
          </div>
        </>
      )}
      {kind === 'match' && (
        <select className="input" aria-label={t('club.perMove')} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[1, 3, 7].map((d) => <option key={d} value={d}>{t('club.days', { count: d })}</option>)}
        </select>
      )}
      {kind === 'vote' && (
        <select className="input" aria-label={t('club.perMove')} value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          {[24, 72].map((h) => <option key={h} value={h}>{t('club.days', { count: h / 24 })}</option>)}
        </select>
      )}
      {kind === 'arena' && (
        <div className="club-three">
          <select className="input" aria-label={t('club.clock')} value={tc} onChange={(e) => setTc(Number(e.target.value))}>
            {LIVE.map((c, i) => <option key={i} value={i}>{tcName(c.base, c.inc)}</option>)}
          </select>
          <select className="input" aria-label={t('club.startsWhen')} value={startsIn} onChange={(e) => setStartsIn(Number(e.target.value))}>
            {[0, 60, 1440].map((m) => <option key={m} value={m}>{t(`club.in.${m}`)}</option>)}
          </select>
          <select className="input" aria-label={t('club.length')} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
            {[30, 60, 120].map((m) => <option key={m} value={m}>{t('club.mins', { count: m })}</option>)}
          </select>
        </div>
      )}
      {error && <p className="status bad" role="alert">{error}</p>}
      <div className="actions"><IconAction ico={kind === 'arena' ? 'check' : 'send'} label={t(kind === 'arena' ? 'club.create' : 'club.challenge')} disabled={kind !== 'arena' && !other} onClick={() => void create()} /></div>
    </Sheet>
  );
}

export function EventList({ club, role, open }: { club: number; role: Role; open: (kind: EventKind, id: number) => void }) {
  const { t, i18n } = useTranslation();
  const [d, again] = useApi<List>(`${url}?club=${club}`, 30000);
  const [making, setMaking] = useState(false);
  const [now] = useState(Date.now);
  if (d === undefined) return <Waiting />;
  if (d === null) return <p className="status bad">{t('friends.errGeneric')}</p>;
  const rows: { key: string; kind: EventKind; id: number; title: string; sub: string }[] = [
    ...d.arenas.map((a) => ({ key: `a${a.id}`, kind: 'arena' as const, id: a.id, title: `${t('club.ev.arena')} ${tcName(a.base, a.inc)}`, sub: now >= a.endsAt ? t('club.over') : now < a.startsAt ? when(a.startsAt, i18n.language) : t('club.on') })),
    ...d.matches.map((m) => ({ key: `m${m.id}`, kind: 'match' as const, id: m.id, title: t('club.vs', { name: m.rival.name }), sub: `${t('club.ev.match')} · ${m.status === 'playing' || m.status === 'done' ? `${m.mine} : ${m.theirs}` : t(`club.st.${m.status === 'asked' && !m.challenger ? 'yourCall' : m.status}`)}` })),
    ...d.votes.map((v) => ({ key: `v${v.id}`, kind: 'vote' as const, id: v.id, title: t('club.vs', { name: v.rival.name }), sub: `${t('club.ev.vote')} · ${v.status === 'ended' ? t(`club.res.${v.result === '1/2-1/2' ? 'draw' : (v.result === '1-0') === (v.side === 'w') ? 'won' : 'lost'}`) : t(`club.st.${v.status === 'asked' && !v.challenger ? 'yourCall' : v.status}`)}` })),
  ];
  return (
    <>
      {runsEvents(role) && <div className="actions"><IconAction ico="plus" label={t('club.newEvent')} onClick={() => setMaking(true)} /></div>}
      {rows.length === 0 && <Empty><p>{t('club.noEvents')}</p></Empty>}
      {rows.length > 0 && (
        <div className="panel">
          {rows.map((r) => (
            <button key={r.key} type="button" className="panel-row" onClick={() => open(r.kind, r.id)}>
              <Icon name={ICON[r.kind]} size={28} /><span className="grow"><strong>{r.title}</strong><span className="muted small block">{r.sub}</span></span><Ico name="fwd" />
            </button>
          ))}
        </div>
      )}
      {making && <NewEvent club={club} onDone={again} onClose={() => setMaking(false)} />}
    </>
  );
}

interface MatchData {
  match: { id: number; status: string; base: number; challenger: boolean; mine: number; theirs: number; done: boolean };
  rival: Rival;
  joined: boolean;
  players: (Person & { mine: boolean })[];
  boards: { board: number; gameId: string; white: string; black: string; result: string; mine: boolean }[];
}

export function Match({ club, role, id, back }: { club: number; role: Role; id: number; back: () => void }) {
  const { t } = useTranslation();
  const go = useNavigate();
  const [d, again] = useApi<MatchData>(`${url}?club=${club}&match=${id}`, 20000);
  const [error, setError] = useState('');
  const [calling, setCalling] = useState(false);
  async function act(action: string) {
    const r = await send(t, url, { action, club, id, type: 'match' });
    setError(r.error);
    if (!r.error && action === 'decline') return back();
    again();
  }
  if (d === undefined) return <Waiting />;
  if (d === null) return <Empty><p>{t('club.nothing')}</p></Empty>;
  const { match: m, rival } = d;
  return (
    <>
      <div className="panel-card">
        <strong className="h3">{t('club.vs', { name: rival.name })}</strong>
        <p className="muted small">{t('club.days', { count: m.base / 86400 })} · {m.status === 'playing' ? (m.done ? t('club.over') : t('club.st.playing')) : t(`club.st.${m.status}`)}</p>
        {m.status === 'playing' && <p className="club-score num">{m.mine} : {m.theirs}</p>}
        {error && <p className="status bad" role="alert">{error}</p>}
        {m.status === 'open' && d.joined && <p className="muted small center">{t('club.signedUp')}</p>}
        <div className="actions">
          {m.status === 'asked' && runsEvents(role) && !m.challenger && <IconAction ico="check" label={t('friends.accept')} onClick={() => void act('accept')} />}
          {m.status === 'asked' && runsEvents(role) && <IconAction ico="x" quiet label={t(m.challenger ? 'club.cancel' : 'live.decline')} onClick={() => void act('decline')} />}
          {m.status === 'open' && role && <IconAction ico={d.joined ? 'door' : 'join'} quiet={d.joined} label={t(d.joined ? 'club.withdraw' : 'club.signup')} onClick={() => void act(d.joined ? 'withdraw' : 'signup')} />}
          {m.status === 'open' && runsEvents(role) && <IconAction ico="play" label={t('club.startMatch')} disabled={!d.players.some((p) => p.mine) || !d.players.some((p) => !p.mine)} onClick={() => void act('start')} />}
          {m.status === 'open' && runsEvents(role) && <IconAction ico="x" quiet label={t('club.callOff')} onClick={() => setCalling(true)} />}
        </div>
      </div>
      {calling && <Confirm title={t('club.callOffQ')} body={t('club.callOffBody')} yes={t('club.callOff')} icon="x" onYes={() => { setCalling(false); void act('decline'); }} onNo={() => setCalling(false)} />}
      {m.status === 'open' && d.players.length > 0 && (
        <div className="grid2 club-sides">
          {[true, false].map((side) => (
            <div key={String(side)} className="panel">
              {d.players.filter((p) => p.mine === side).map((p) => <div key={p.username} className="panel-row slim"><Avatar avatar={p.avatar} size={24} /><span className="grow">{p.displayName || p.username}</span></div>)}
            </div>
          ))}
        </div>
      )}
      {d.boards.length > 0 && (
        <div className="panel">
          {d.boards.map((b) => {
            const text = <><span className="num muted">{b.board}</span><span className="grow">{b.white} – {b.black}</span><b className="num">{b.result === 'void' ? t('club.void') : b.result.replace('1/2-1/2', '½-½') || (b.mine ? t('club.play') : '…')}</b></>;
            return b.mine && !b.result
              ? <button key={b.board} type="button" className="panel-row is-here" onClick={() => go(`/g/${b.gameId}`)}>{text}</button>
              : <div key={b.board} className="panel-row">{text}</div>;
          })}
        </div>
      )}
    </>
  );
}

interface VoteData {
  vote: { id: number; status: string; result: string; moves: string[]; hours: number; turnEnds: number; side: 'w' | 'b'; myTurn: boolean; challenger: boolean };
  rival: Rival;
  myVote: string;
  tally: { move: string; n: number }[];
}

export function VoteChess({ club, role, id, back }: { club: number; role: Role; id: number; back: () => void }) {
  const { t, i18n } = useTranslation();
  const [d, again] = useApi<VoteData>(`${url}?club=${club}&vote=${id}`, 10000);
  const [error, setError] = useState('');
  const [resign, setResign] = useState(false);
  const moves = d?.vote.moves.join(' ') ?? '';
  const chess = useMemo(() => { const c = new Chess(); for (const m of moves ? moves.split(' ') : []) playUci(c, m); return c; }, [moves]);
  const san = (uci: string) => playUci(new Chess(chess.fen()), uci)?.san ?? uci;
  async function act(body: Record<string, unknown>) {
    const r = await send(t, url, { club, id, type: 'vote', ...body });
    setError(r.error);
    if (!r.error && body.action === 'decline') return back();
    again();
  }
  if (d === undefined) return <Waiting />;
  if (d === null) return <Empty><p>{t('club.nothing')}</p></Empty>;
  const v = d.vote;
  const status = v.status === 'ended' ? t(`club.res.${v.result === '1/2-1/2' ? 'draw' : (v.result === '1-0') === (v.side === 'w') ? 'won' : 'lost'}`)
    : v.status === 'asked' ? t(`club.st.${v.challenger ? 'asked' : 'yourCall'}`)
      : t(v.myTurn ? 'club.voteNow' : 'club.theirTurn', { when: when(v.turnEnds, i18n.language) });
  return (
    <>
      <div className="row-between">
        <strong>{t('club.vs', { name: d.rival.name })}</strong>
        {v.status === 'playing' && runsEvents(role) && <button type="button" className="ico-btn" aria-label={t('club.resign')} title={t('club.resign')} onClick={() => setResign(true)}><Ico name="flag" size={20} /></button>}
      </div>
      <p className="muted small" role="status">{status}</p>
      {error && <p className="status bad" role="alert">{error}</p>}
      {v.status === 'asked' ? (
        runsEvents(role) && (
          <div className="actions">
            {!v.challenger && <IconAction ico="check" label={t('friends.accept')} onClick={() => void act({ action: 'accept' })} />}
            <IconAction ico="x" quiet label={t(v.challenger ? 'club.cancel' : 'live.decline')} onClick={() => void act({ action: 'decline' })} />
          </div>
        )
      ) : (
        <div className="club-board">
          <Board fen={chess.fen()} orientation={v.side === 'w' ? 'white' : 'black'} interactive={v.myTurn} onMove={v.myTurn ? (u) => void act({ action: 'vote', move: u }) : undefined}
            arrows={d.myVote && v.myTurn ? [{ from: d.myVote.slice(0, 2) as 'a1', to: d.myVote.slice(2, 4) as 'a1' }] : undefined} />
        </div>
      )}
      {d.tally.length > 0 && (
        <div className="panel">
          {d.tally.map((x) => <div key={x.move} className={x.move === d.myVote ? 'panel-row slim is-here' : 'panel-row slim'}><strong className="grow">{san(x.move)}</strong><span className="num">{t('club.votes', { count: x.n })}</span></div>)}
        </div>
      )}
      {resign && <Confirm title={t('club.resignQ')} body={t('club.resignBody')} yes={t('club.resign')} onYes={() => { setResign(false); void act({ action: 'resign' }); }} onNo={() => setResign(false)} />}
    </>
  );
}

interface ArenaData {
  arena: { id: number; base: number; inc: number; startsAt: number; endsAt: number };
  standings: (Person & { score: number; games: number })[];
}

export function Arena({ club, role, id }: { club: number; role: Role; id: number }) {
  const { t, i18n } = useTranslation();
  const go = useNavigate();
  const [d] = useApi<ArenaData>(`${url}?club=${club}&arena=${id}`, 15000);
  const [seeking, setSeeking] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const w = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(w); }, []);
  // while looking for an opponent, ask every 3 seconds; leaving the screen leaves the queue
  useEffect(() => {
    if (!seeking) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const r = await send(t, '/api/live/seek', { arena: id });
      if (stop) return;
      if (r.data.status === 'matched') return go(`/g/${String(r.data.id)}`);
      if (r.error) { setError(r.error); return setSeeking(false); }
      timer = setTimeout(() => void poll(), 3000);
    };
    timer = setTimeout(() => void poll(), 0);
    return () => { stop = true; clearTimeout(timer); void send(t, '/api/live/seek', { arena: id, cancel: true }); };
  }, [seeking, id, go, t]);
  if (d === undefined) return <Waiting />;
  if (d === null) return <Empty><p>{t('club.nothing')}</p></Empty>;
  const a = d.arena;
  const running = now >= a.startsAt && now < a.endsAt;
  const left = Math.max(0, Math.ceil((a.endsAt - now) / 60000));
  return (
    <>
      <div className="panel-card">
        <strong className="h3">{t('club.ev.arena')} {tcName(a.base, a.inc)}</strong>
        <p className="muted small">{now >= a.endsAt ? t('club.over') : now < a.startsAt ? when(a.startsAt, i18n.language) : t('club.left', { count: left })}</p>
        {error && <p className="status bad" role="alert">{error}</p>}
        {running && role && (
          <>
            {seeking && <p className="muted small center" role="status"><span className="spinner" aria-hidden="true" /> {t('club.seeking')}</p>}
            <div className="actions">
              {seeking
                ? <IconAction ico="x" quiet label={t('common.cancel')} onClick={() => setSeeking(false)} />
                : <IconAction ico="play" label={t('club.play')} onClick={() => { setError(''); setSeeking(true); }} />}
            </div>
          </>
        )}
      </div>
      {d.standings.length === 0 ? <Empty><p>{t('club.noGames')}</p></Empty> : (
        <div className="panel">
          {d.standings.map((s, i) => <div key={s.username} className="panel-row slim"><span className="num muted">{i + 1}</span><Avatar avatar={s.avatar} size={28} /><strong className="grow">{s.displayName || s.username}</strong><b className="num">{s.score}</b></div>)}
        </div>
      )}
    </>
  );
}
