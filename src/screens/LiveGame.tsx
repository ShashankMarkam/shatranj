import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Chess } from 'chess.js';
import { Board } from '../chess/Board';
import { moveKind } from '../chess/moves';
import type { Square } from '../chess/exercise/types';
import { Avatar } from '../profile/profile';
import { Ico } from '../ui/Ico';
import { Empty } from '../ui/Empty';
import { Sheet } from '../ui/Sheet';
import { Confirm } from '../ui/Confirm';
import { LeaveGuard } from '../ui/LeaveGuard';
import { useFitBoard } from '../ui/useFitBoard';
import { GameOver } from './GameOver';
import { TopBack } from '../ui/TopBack';
import { playSound } from '../sound/sound';
import { GoogleButton } from './GoogleButton';
import { useLiveGame } from '../live/useLiveGame';
import { CHAT_PHRASES, isDaily, speedOf, type Color, type GameView } from '../live/game';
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
      <span className={`clock${active ? ' run' : ''}${low ? ' low' : ''}`}>{fmtClock(clock)}</span>
    </div>
  );
}

/** A live game from a link: waiting for the friend, playing, then the result and a rematch. */
export default function LiveGame() {
  const { id = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { game: g, link, error, rematch, receivedAt, you, chat, send } = useLiveGame(id);
  const [asking, setAsking] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [seeBoard, setSeeBoard] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  const [premove, setPremove] = useState<string | null>(null);
  const prefs = usePrefs();
  const [warn, setWarn] = useState<{ uci: string; loose: Loose; fen: string } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useFitBoard(root);
  const chatOn = prefs.chat;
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
        <Empty pose="thoughtful">
          <p>{t(`live.link.${link}`)}</p>
          {link === 'unauthorized' && <GoogleButton />}
          {link === 'noUsername' && <Link className="btn" to="/me/profile">{t('live.setUsername')}</Link>}
          {link !== 'unauthorized' && link !== 'noUsername' && <Link className="btn secondary" to="/play">{t('live.backPlay')}</Link>}
        </Empty>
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
  const theirName = prefs.hideNames && playing ? t('live.opponent') : seatOf(them)?.displayName || seatOf(them)?.username || '';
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
    setLastGame({ moves: [...g.moves], you: you ?? 'w', botId: opp?.username ?? 'online', botRating: opp?.rating ?? 0, result: g.result ?? '*', opponent: opp?.displayName || opp?.username });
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
  const theyAskBack = playing && g?.takeback === them;
  const iAskBack = playing && g?.takeback === you;
  const canBack = g?.takeback !== undefined && !g.rated;
  const opp = seatOf(them);
  const change = ended && you ? g?.ratingChange?.[you] : undefined;
  const nMoves = Math.ceil((g?.moves.length ?? 0) / 2);

  if (ended && g && !seeBoard) {
    const won = !!g.result && g.result !== '1/2-1/2' && (g.result === '1-0') === (you === 'w');
    const title = !g.result ? t('go.aborted') : g.result === '1/2-1/2' ? t('go.draw') : won ? t('go.won') : t('go.lost');
    return (
      <GameOver
        title={title} won={won} sub={g.result && g.reason ? t('go.live', { how: t(`live.reason.${g.reason}`), name: theirName, n: nMoves }) : t('live.aborted')}
        rating={change && (
          <div className="card fin-card">
            <span className="muted small">{t('go.rating', { speed: t(`live.speed.${speedOf(g.tc)}`) })}</span>
            <span className="num" style={{ fontSize: 24 }}>{change.from} → {change.to} <span style={{ fontSize: 15, color: change.to >= change.from ? 'var(--hl-right)' : 'var(--hl-wrong)' }}>{change.to >= change.from ? '+' : '−'}{Math.abs(change.to - change.from)}</span></span>
          </div>
        )}
        onReview={g.moves.length > 1 ? reviewIt : undefined}
        onRematch={() => send({ t: 'rematch' })} rematchOff={!g.result || rematch.asked === you}
        rematchLabel={rematch.asked && rematch.asked !== you ? t('live.accept.short') : rematch.asked === you ? t('go.asked') : t('live.rematch')}
        onNew={() => navigate('/play/online')} onBoard={() => setSeeBoard(true)}
        shareText={t('game.shareText', { result: title, bot: theirName, moves: nMoves })}
      >
        {rematch.asked && rematch.asked !== you && <p><strong>{t('live.rematchTheir', { name: theirName })}</strong></p>}
        {opp && <ReportBlock username={opp.username} gameId={id} />}
      </GameOver>
    );
  }

  return (
    <div className="game" style={{ ['--chrome' as string]: waiting ? '470px' : '432px' }} ref={root}>
      <LeaveGuard when={playing === true && !!g && !isDaily(g.tc)} allow={rematch.go ? '/g/' : undefined} title={t('go.leave')} body={t('go.leaveLive')} stay={t('go.stay')} leave={t('go.leaveYes')} />
      <div className="row-between live-top">
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Link to="/play" className="icon-btn ico-link" aria-label={t('common.back')}>←</Link><h1 className="sr-only">{t('live.title')}</h1>
          {g && <span className="badge dark">{isDaily(g.tc) ? t('mygames.dayShort', { count: g.tc.base / 86400 }) : `${g.tc.base / 60}+${g.tc.inc}`} · {t(g.rated ? 'live.rated' : 'live.casual')}</span>}</span>
        {opp && <button type="button" className="link-btn small" onClick={() => setReporting(true)}>{t('live.report')}</button>}
      </div>
      {link === 'lost' && (
        <div className="card row-between lost" role="alert">
          <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="spinner" aria-hidden="true" /><strong>{t('live.again')}</strong></span>
          <button type="button" className="btn compact btn-ico" onClick={() => location.reload()}><Ico name="refresh" /><span>{t('live.tryNow')}</span></button>
        </div>
      )}
      <div className="game-grid">
        <div className="game-board" style={link === 'lost' ? { opacity: 0.6 } : undefined}>
          <Bar seat={opp && prefs.hideNames && playing ? { ...opp, username: theirName, displayName: theirName, avatar: '' } : opp} clock={left(them)} active={playing === true && turn === them} low={left(them) < 20_000 && playing === true} />
          <Board fen={boardFen} orientation={you === 'b' ? 'black' : 'white'} interactive={link !== 'lost' && ((myTurn === true && !shownWarn) || premoveOn)} onMove={(uci) => (myTurn ? tryMove(uci) : setPremove(uci))} highlights={{ ...highlights, ...pre }} />
          <Bar seat={seatOf(you ?? 'w')} clock={left(you ?? 'w')} active={playing === true && turn === (you ?? 'w')} low={left(you ?? 'w') < 20_000 && playing === true} />
        </div>
        <aside className="game-side">
          {link === 'lost' ? (
            <div className="explain-panel nudge2"><p><strong>{t('live.lostTitle')}</strong></p><p>{t('live.lostBody')} {t('live.lostClock')}</p></div>
          ) : shownWarn ? (
            <Nudge loose={shownWarn.loose} onUndo={() => setWarn(null)} onKeep={() => { send({ t: 'move', uci: shownWarn.uci }); setWarn(null); }} />
          ) : (
            <p className={`status${error ? ' bad' : ''}`} role="status">{error ? t('live.errMove') : status}</p>
          )}
          {premove && premoveOn && <button type="button" className="chip" onClick={() => setPremove(null)}>{t('live.cancelPremove')}</button>}
          {chat && g && <p className="chat-line" role="status"><strong>{(chat.c === you ? t('game.you') : theirName) || t('game.you')}:</strong> {t(`chat.phrase${chat.k}`)}</p>}
          {waiting ? (
            <div className="panel-card">
              <h2 className="h3" style={{ margin: 0 }}>{t('live.inviteTitle')}</h2>
              <input className="input" readOnly value={invite} aria-label={t('live.inviteTitle')} onFocus={(e) => e.currentTarget.select()} />
              <a className="btn btn-ico" href={`https://wa.me/?text=${encodeURIComponent(t('live.waText', { url: invite }))}`} target="_blank" rel="noreferrer"><Ico name="send" /><span>{t('live.wa')}</span></a>
              <div className={typeof navigator.share === 'function' ? 'grid2' : undefined}>
                <button type="button" className="btn secondary btn-ico" onClick={() => void copy()}><Ico name={copied ? 'check' : 'file'} /><span>{copied ? t('live.copied') : t('live.copy')}</span></button>
                {typeof navigator.share === 'function' && <button type="button" className="btn secondary btn-ico" onClick={() => void navigator.share({ url: invite }).catch(() => undefined)}><Ico name="share" /><span>{t('live.share')}</span></button>}
              </div>
            </div>
          ) : (
            <>
              <h2 className="side-h">{t('game.moves')}</h2>
              <MoveList moves={(g?.sans ?? []).map((san) => ({ san }))} label={t('game.moves')} empty={t('game.noMoves')} current={(g?.sans.length ?? 0) - 1} />
            </>
          )}
          {playing && chatOn && link !== 'lost' && (
            <div className="chips chat-chips" role="group" aria-label={t('chat.label')}>
              {Array.from({ length: CHAT_PHRASES }, (_, k) => (
                <button key={k} type="button" className="chip" onClick={() => send({ t: 'chat', k })}>{t(`chat.phrase${k}`)}</button>
              ))}
            </div>
          )}
          <div className="lesson-foot">
            {ended ? (
              <button type="button" className="btn btn-ico" onClick={() => setSeeBoard(false)}><Ico name="back" /><span>{t('go.back')}</span></button>
            ) : waiting ? (
              <button type="button" className="btn danger-outline btn-ico" onClick={() => send({ t: 'abort' })}><Ico name="x" /><span>{t('live.cancel')}</span></button>
            ) : opponentOffered || theyAskBack ? (
              <>
                <p className="small" style={{ margin: 0 }} role="status"><strong>{t(theyAskBack ? 'live.backAsk' : 'live.drawAsk', { name: theirName })}</strong></p>
                <div className="grid2">
                  <button type="button" className="btn btn-ico" onClick={() => send({ t: theyAskBack ? 'takeback' : 'draw' })}><Ico name="check" /><span>{t('live.accept.short')}</span></button>
                  <button type="button" className="btn secondary btn-ico" onClick={() => send({ t: 'decline' })}><Ico name="x" /><span>{t('live.decline')}</span></button>
                </div>
              </>
            ) : (
              <div className="acts">
                <button type="button" className="act" disabled={!playing || iOffered || (g?.moves.length ?? 0) < 2} onClick={() => send({ t: 'draw' })}><Ico name="draw" /><span>{iOffered ? t('go.asked') : t('game.draw')}</span></button>
                {canBack && <button type="button" className="act" disabled={!playing || iAskBack || (g?.moves.length ?? 0) < (myTurn ? 2 : 1)} onClick={() => send({ t: 'takeback' })}><Ico name="undo" /><span>{iAskBack ? t('go.asked') : t('live.takeback')}</span></button>}
                {(g?.moves.length ?? 0) < 2
                  ? <button type="button" className="act bad" disabled={!playing} onClick={() => send({ t: 'abort' })}><Ico name="x" /><span>{t('live.abort')}</span></button>
                  : <button type="button" className="act bad" disabled={!playing} onClick={() => setAsking(true)}><Ico name="flag" /><span>{t('game.resign')}</span></button>}
              </div>
            )}
          </div>
        </aside>
      </div>
      {asking && <Confirm title={t('go.resignQ')} body={t(g?.rated ? 'go.resignRated' : 'go.resignBot', { name: theirName })} yes={t('game.resign')} no={t('go.stay')} onNo={() => setAsking(false)} onYes={() => { setAsking(false); send({ t: 'resign' }); }} />}
      {reporting && opp && <Sheet title={t('live.reportTitle', { name: theirName })} onClose={() => setReporting(false)}><ReportBlock username={opp.username} gameId={id} startOpen /></Sheet>}
    </div>
  );
}
