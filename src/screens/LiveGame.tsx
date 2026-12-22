import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board } from '../chess/Board';
import { moveKind } from '../chess/moves';
import type { Square } from '../chess/exercise/types';
import { Avatar } from '../profile/profile';
import { Icon } from '../app/Icon';
import { TopBack } from '../ui/TopBack';
import { playSound } from '../sound/sound';
import { GoogleButton } from './GoogleButton';
import { useLiveGame } from '../live/useLiveGame';
import { CHAT_PHRASES, speedOf, type Color, type GameView } from '../live/game';
import { logRating } from '../rating/history';
import { announce } from '../ui/announce';
import { track } from '../analytics/track';
import { describeMove } from '../chess/speak';
import { MoveList, fmtClock } from './gameParts';
import { ReportBlock } from './ReportBlock';
import { looseAfter, type Loose } from '../chess/nudge';
import { Nudge } from '../ui/Nudge';
import { usePrefs } from '../prefs/prefs';
import { setLastGame } from '../engine/lastGame';

const START = new Chess().fen();

/** The same position with the other side to move, so the board offers your moves while it is the opponent's turn (premove). */
const asIfMyTurn = (fen: string, me: Color): string => { const f = fen.split(' '); f[1] = me; f[3] = '-'; return f.join(' '); };

function Bar({ seat, clock, active, low }: { seat: GameView['white']; clock: number; active: boolean; low: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="player-bar">
      <Avatar avatar={seat?.avatar ?? ''} size={36} />
      <span>
        {seat ? <><strong>{seat.displayName || seat.username}</strong> <span className="muted small">@{seat.username}{seat.rating !== undefined && <> {seat.rating}{seat.prov ? '?' : ''}</>}</span></> : <span className="muted">{t('live.empty')}</span>}
      </span>
      <span className={`clock${active ? ' on' : ''}${low ? ' low' : ''}`}>{fmtClock(clock)}</span>
    </div>
  );
}

/** A live game from a link: waiting for the friend, playing, then the result and a rematch. */
export default function LiveGame() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { game: g, link, error, rematch, receivedAt, you, chat, send } = useLiveGame(id);
  const [armed, setArmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  const [premove, setPremove] = useState<string | null>(null);
  const prefs = usePrefs();
  const [warn, setWarn] = useState<{ uci: string; loose: Loose; fen: string } | null>(null);
  const prev = useRef({ fen: START, plies: 0, ended: false });

  useEffect(() => { if (rematch.go) navigate(`/g/${rematch.go}`, { replace: true }); }, [rematch.go, navigate]);
  // the running clock needs a redraw a few times a second; the server sends the truth only when something happens
  useEffect(() => {
    if (!g?.running) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [g?.running]);
  // your premove plays the moment it is your turn, if it is still legal; otherwise it is dropped
  const fen = g?.fen;
  const mine = g?.status === 'playing' && !!you && ((g.moves.length % 2 === 1 ? 'b' : 'w') === you);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!premove) return;
    if (!mine || !fen) { if (g?.status === 'ended') setPremove(null); return; }
    try { new Chess(fen).move({ from: premove.slice(0, 2), to: premove.slice(2, 4), promotion: premove[4] }); send({ t: 'move', uci: premove }); } catch { /* no longer legal */ }
    setPremove(null);
  }, [premove, mine, fen]); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */
  // a sound for the opponent's move and for how the game ended (the board plays your own)
  useEffect(() => {
    if (!g) return;
    const p = prev.current;
    if (g.moves.length === p.plies + 1 && you && (g.moves.length % 2 === 1 ? 'w' : 'b') !== you) {
      playSound(moveKind(p.fen, g.fen) ?? 'move');
      const uci = g.moves[g.moves.length - 1];
      try { announce(describeMove(new Chess(p.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }), t)); } catch { /* a missed announcement is not worth a crash */ }
    }
    if (g.status === 'ended' && !p.ended) { playSound('end'); void track('game_done', 'live'); }
    prev.current = { fen: g.fen, plies: g.moves.length, ended: g.status === 'ended' };
  }, [g, you, t]);

  // Keep your online rating for the graph on the Ratings screen (one point per game, so replays never double up)
  const after = g?.status === 'ended' && you ? g.ratingChange?.[you]?.to : undefined;
  useEffect(() => { if (g && after !== undefined) void logRating(speedOf(g.tc), `live:${g.id}`, after); }, [g, after]);

  if (link !== 'connecting' && link !== 'open' && link !== 'lost') {
    return (
      <section className="stack">
        <TopBack to="/play" title={t('live.title')} />
        <div className="panel-card">
          <Icon name="chai" size={44} />
          <p>{t(`live.link.${link}`)}</p>
          {link === 'unauthorized' && <GoogleButton />}
          {link === 'noUsername' && <Link className="btn" to="/me/profile">{t('live.setUsername')}</Link>}
          {link !== 'unauthorized' && link !== 'noUsername' && <Link className="btn secondary" to="/play">{t('live.backPlay')}</Link>}
        </div>
      </section>
    );
  }

  const turn: Color = g && g.moves.length % 2 === 1 ? 'b' : 'w';
  const left = (c: Color) => (g ? g.clock[c] - (g.running && turn === c ? Math.max(0, now - receivedAt) : 0) : 0);
  const playing = g?.status === 'playing';
  const ended = g?.status === 'ended';
  const waiting = g?.status === 'waiting';
  const myTurn = playing && you === turn;
  const them: Color = you === 'b' ? 'w' : 'b';
  const seatOf = (c: Color) => (g ? (c === 'w' ? g.white : g.black) : null);
  const theirName = seatOf(them)?.displayName || seatOf(them)?.username || '';
  const last = g?.moves.at(-1);
  const highlights = last ? { [last.slice(0, 2) as Square]: ['last' as const], [last.slice(2, 4) as Square]: ['last' as const] } : {};
  const invite = `${location.origin}/g/${id}`;
  // a nudge belongs to one position: once the position changes, it is gone
  const shownWarn = warn && g && warn.fen === g.fen ? warn : null;
  function tryMove(uci: string) {
    const loose = prefs.nudge && g ? looseAfter(g.fen, uci) : null;
    if (loose && g) setWarn({ uci, loose, fen: g.fen });
    else send({ t: 'move', uci });
  }
  function reviewIt() {
    if (!g) return;
    const opp = seatOf(them);
    setLastGame({ moves: [...g.moves], you: you ?? 'w', botId: opp?.username ?? 'online', botRating: opp?.rating ?? 0, result: g.result ?? '*' });
    navigate('/play/review');
  }
  const premoveOn = playing === true && !myTurn && !!you;
  const boardFen = premoveOn && g && you ? asIfMyTurn(g.fen, you) : (g?.fen ?? START);
  const pre = premove && premoveOn ? { [premove.slice(0, 2) as Square]: ['pick' as const], [premove.slice(2, 4) as Square]: ['pick' as const] } : {};

  const outcome = !g?.result ? t('live.aborted') : g.result === '1/2-1/2' ? t('live.draw') : (g.result === '1-0') === (you === 'w') ? t('live.win') : t('live.loss');
  const status = link === 'lost' ? t('live.reconnecting') : waiting ? t('live.waiting') : ended ? `${outcome} ${g?.reason && g.result ? t(`live.reason.${g.reason}`) : ''}` : myTurn ? t('game.yourMove') : t('live.theirMove', { name: theirName });

  async function copy() {
    try {
      await navigator.clipboard.writeText(invite);
      setCopied(true);
    } catch { /* clipboard blocked: the link is shown and can be selected by hand */ }
  }
  const opponentOffered = playing && g?.drawOffer === them;
  const iOffered = playing && g?.drawOffer === you;

  return (
    <div className="game" style={{ ['--chrome' as string]: waiting ? '470px' : ended ? '490px' : '392px' }}>
      <TopBack to="/play" title={t('live.title')} />
      <div className="game-grid">
        <div className="game-board">
          <Bar seat={seatOf(them)} clock={left(them)} active={playing === true && turn === them} low={left(them) < 20_000 && playing === true} />
          <Board fen={boardFen} orientation={you === 'b' ? 'black' : 'white'} interactive={(myTurn === true && !shownWarn) || premoveOn} onMove={(uci) => (myTurn ? tryMove(uci) : setPremove(uci))} highlights={{ ...highlights, ...pre }} />
          <Bar seat={seatOf(you ?? 'w')} clock={left(you ?? 'w')} active={playing === true && turn === (you ?? 'w')} low={left(you ?? 'w') < 20_000 && playing === true} />
        </div>
        <aside className="game-side">
          {premove && premoveOn && <button type="button" className="chip" onClick={() => setPremove(null)}>{t('live.cancelPremove')}</button>}
          {shownWarn && <Nudge loose={shownWarn.loose} onUndo={() => setWarn(null)} onKeep={() => { send({ t: 'move', uci: shownWarn.uci }); setWarn(null); }} />}
          <p className={`status${error || link === 'lost' ? ' bad' : ''}`} role="status">{error ? t('live.errMove') : status}</p>
          {link === 'lost' && (
            <div className="panel-card" role="alert">
              <strong>{t('live.lostTitle')}</strong>
              <p className="small">{t('live.lostBody')}</p>
              <button type="button" className="btn secondary compact" onClick={() => location.reload()}>{t('live.tryNow')}</button>
            </div>
          )}
          {ended && g?.ratingChange && you && (() => {
            const c = g.ratingChange[you];
            const d = c.to - c.from;
            return <p className="muted small">{t('live.ratingChange', { from: c.from, to: c.to, delta: d > 0 ? `+${d}` : `${d}` })}</p>;
          })()}
          {chat && g && <p className="chat-line" role="status"><strong>{(chat.c === you ? t('game.you') : theirName) || t('game.you')}:</strong> {t(`chat.phrase${chat.k}`)}</p>}
          {g && !ended && <p className="muted small">{t(g.rated ? 'live.ratedNote' : 'live.friendly')}</p>}
          {waiting ? (
            <div className="panel-card">
              <h2 className="side-h">{t('live.inviteTitle')}</h2>
              <input className="input" readOnly value={invite} aria-label={t('live.inviteTitle')} onFocus={(e) => e.currentTarget.select()} />
              <div className="grid2">
                <button type="button" className="btn" onClick={() => void copy()}>{copied ? t('live.copied') : t('live.copy')}</button>
                {typeof navigator.share === 'function' && <button type="button" className="btn secondary" onClick={() => void navigator.share({ url: invite }).catch(() => undefined)}>{t('live.share')}</button>}
              </div>
            </div>
          ) : (
            <>
              <h2 className="side-h">{t('game.moves')}</h2>
              <MoveList moves={(g?.sans ?? []).map((san) => ({ san }))} label={t('game.moves')} empty={t('game.noMoves')} current={(g?.sans.length ?? 0) - 1} />
            </>
          )}
          {playing && (
            <div className="chips" role="group" aria-label={t('chat.label')}>
              {Array.from({ length: CHAT_PHRASES }, (_, k) => (
                <button key={k} type="button" className="chip" onClick={() => send({ t: 'chat', k })}>{t(`chat.phrase${k}`)}</button>
              ))}
            </div>
          )}
          <div className="lesson-foot">
            {ended ? (
              <div className="grid2">
                <button type="button" className="btn" disabled={!g?.result || rematch.asked === you} onClick={() => send({ t: 'rematch' })}>
                  {rematch.asked && rematch.asked !== you ? t('live.rematchTheir', { name: theirName }) : rematch.asked === you ? t('live.rematchAsked', { name: theirName }) : t('live.rematch')}
                </button>
                <Link className="btn secondary" to="/play">{t('live.backPlay')}</Link>
                {g && g.moves.length > 1 && <button type="button" className="btn secondary" style={{ gridColumn: '1 / -1' }} onClick={reviewIt}>{t('live.review')}</button>}
                {seatOf(them) && <div style={{ gridColumn: '1 / -1' }}><ReportBlock username={seatOf(them)!.username} gameId={id} /></div>}
              </div>
            ) : waiting ? (
              <button type="button" className="btn secondary danger" onClick={() => send({ t: 'abort' })}>{t('live.cancel')}</button>
            ) : opponentOffered ? (
              <div className="grid2">
                <button type="button" className="btn" onClick={() => send({ t: 'draw' })}>{t('live.accept')}</button>
                <button type="button" className="btn secondary" onClick={() => send({ t: 'decline' })}>{t('live.decline')}</button>
              </div>
            ) : (g?.moves.length ?? 0) < 2 ? (
              <button type="button" className="btn secondary danger" disabled={!playing} onClick={() => send({ t: 'abort' })}>{t('live.abort')}</button>
            ) : (
              <div className="grid2">
                <button type="button" className="btn secondary" disabled={iOffered} onClick={() => send({ t: 'draw' })}>{iOffered ? t('live.drawOffered') : t('game.draw')}</button>
                <button type="button" className="btn secondary danger" onClick={() => { if (!armed) return setArmed(true); setArmed(false); send({ t: 'resign' }); }}>{armed ? t('game.resignSure') : t('game.resign')}</button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
