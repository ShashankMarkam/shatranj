import { Flair } from '../profile/Flair';
import { useEffect, useRef, useState, type ReactNode } from 'react';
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
import { RatingCount } from '../ui/ResultArt';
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
import { Act, BoardCtls, Ctl, MoveStrip, OptRow, Turn, MoveList, OpeningRow, fenAt, lastMarks, fmtClock, LowTime } from './gameParts';
import { Icon } from '../app/Icon';
import { ReportBlock } from './ReportBlock';
import { usePrefs } from '../prefs/prefs';
import { setLastGame } from '../engine/lastGame';
import { Taken } from '../ui/Taken';
import { fenAfter } from '../chess/moves';
import { ConfirmMove } from '../ui/ConfirmMove';
import { useGameSettings } from '../ui/GameSettings';
import { useFocusMode, useHeldMove, useLowTime } from '../ui/gameHooks';

const START = new Chess().fen();

/** The same position with the other side to move, so the board offers your moves while it is the opponent's turn (premove). */
const asIfMyTurn = (fen: string, me: Color): string => { const f = fen.split(' '); f[1] = me; f[3] = '-'; return f.join(' '); };

function Bar({ seat, taken, clock, active, low, end, hideRating }: { seat: GameView['white']; hideRating?: boolean; end?: ReactNode; taken?: ReactNode; clock: number; active: boolean; low: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="player-bar">
      <Avatar avatar={seat?.avatar ?? ''} size={36} />
      <span>
        {seat ? <><strong>{seat.displayName || seat.username} <Flair id={seat.flair} /></strong> <span className="muted small"><span className="wide-only">@{seat.username} </span>{seat.rating !== undefined && !hideRating && <>{seat.rating}{seat.prov ? '?' : ''}</>}</span></> : <span className="muted">{t('live.empty')}</span>}
      </span>
      {taken}
      <span className={`clock${active ? ' run' : ''}${low ? ' low' : ''}`}>{low && <LowTime />}{fmtClock(clock)}</span>
      {end}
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
  const [tab, setTab] = useState<'moves' | 'chat' | 'info'>('moves');
  const [flipped, setFlipped] = useState(false);
  const [sheet, setSheet] = useState<'chat' | 'options' | null>(null); // a phone keeps chat and the rest in sheets
  const [look, setLook] = useState<{ at: number; of: number } | null>(null); // looking back; dropped when a new move arrives
  const [said, setSaid] = useState<{ c: Color; k: number }[]>([]);
  const [heard, setHeard] = useState(0); // how many lines were on screen when Chat was last open
  // every phrase of this game, so the chat tab reads like a conversation
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (chat) setSaid((x) => [...x, { c: chat.c, k: chat.k }]); }, [chat]);
  const [now, setNow] = useState(0);
  const [premove, setPremove] = useState<string | null>(null);
  const prefs = usePrefs();
  const settings = useGameSettings();
  const held = useHeldMove(g?.fen ?? START);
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
    if (!premove || !prefs.premove) return;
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

  useFocusMode(g?.status === 'playing' && !isDaily(g.tc)); // a daily game has no back button of its own
  const yourClock = g && you ? g.clock[you] - (g.running && (g.moves.length % 2 === 1 ? 'b' : 'w') === you ? Math.max(0, now - receivedAt) : 0) : Infinity;
  useLowTime(yourClock, g?.status === 'playing' && !!g && !isDaily(g.tc));

  if (link !== 'connecting' && link !== 'open' && link !== 'lost') {
    return (
      <section className="stack">
        <TopBack to="/play" title={t('live.title')} />
        <Empty>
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
  function reviewIt() {
    if (!g) return;
    const opp = seatOf(them);
    setLastGame({ historyId:g.id, moves: [...g.moves], you: you ?? 'w', botId: opp?.username ?? 'online', botRating: opp?.rating ?? 0, result: g.result ?? '*', opponent: opp?.displayName || opp?.username });
    navigate('/play/review');
  }
  const premoveOn = playing === true && !myTurn && !!you && prefs.premove;
  const boardFen = premoveOn && g && you ? asIfMyTurn(g.fen, you) : (g?.fen ?? START);
  const pre = premove && premoveOn ? { [premove.slice(0, 2) as Square]: ['pick' as const], [premove.slice(2, 4) as Square]: ['pick' as const] } : {};

  const outcome = !g?.result ? t('live.aborted') : g.result === '1/2-1/2' ? t('live.draw') : (g.result === '1-0') === (you === 'w') ? t('live.win') : t('live.loss');
  const status = link === 'lost' ? t('live.reconnecting') : waiting ? t('live.waiting') : ended ? `${outcome} ${g?.reason && g.result ? t(`live.reason.${g.reason}`) : ''}` : myTurn ? t('game.yourMove') : t('live.theirMove', { name: theirName });

  function resign() {
    if (prefs.confirmResign) setAsking(true);
    else send({ t: 'resign' });
  }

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

  const hideRatings = prefs.hideRatings && playing === true;
  const heldMove = myTurn ? held.held : null;
  const at = look && look.of === (g?.moves.length ?? 0) ? look.at : null;
  const setAt = (x: number | null) => setLook(x === null ? null : { at: x, of: g?.moves.length ?? 0 });
  const oldFen = g ? fenAt(g.moves, at) : null;
  const done = ended && !!g && !seeBoard;
  const resultCard = () => {
    if (!g) return null;
    const won = !!g.result && g.result !== '1/2-1/2' && (g.result === '1-0') === (you === 'w');
    const title = !g.result ? t('go.aborted') : g.result === '1/2-1/2' ? t('go.draw') : won ? t('go.won') : t('go.lost');
    return (
      <GameOver
        title={title} outcome={!g.result ? null : g.result === '1/2-1/2' ? 'drew' : won ? 'won' : 'lost'} sub={g.result && g.reason ? t('go.live', { how: t(`live.reason.${g.reason}`), name: theirName, count: nMoves }) : t('live.aborted')}
        rating={change && (
          <div className="card fin-card">
            <span className="muted small">{t('go.rating', { speed: t(`live.speed.${speedOf(g.tc)}`) })}</span>
            <RatingCount from={change.from} to={change.to} />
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
  };
  const stake = g?.stakes?.[you ?? 'w'];
  const unread = tab === 'chat' || sheet === 'chat' ? 0 : said.slice(heard).filter((x) => x.c !== you).length;
  const sign = (n: number) => (n > 0 ? `+${n}` : String(n));

  const chatPane = (
                  <>
                    <div className="chat-log" role="log">
                      {said.map((x, i) => <p key={i} className={x.c === you ? 'me' : ''}>{t(`chat.phrase${x.k}`)}</p>)}
                      {!said.length && <p className="muted small">{t('gm.quiet')}</p>}
                    </div>
                    {playing && <div className="chips" role="group" aria-label={t('chat.label')}>{Array.from({ length: CHAT_PHRASES }, (_, k) => <button key={k} type="button" className="chip" onClick={() => send({ t: 'chat', k })}>{t(`chat.phrase${k}`)}</button>)}</div>}
                  </>
  );
  const infoPane = g && (
                  <>
                    <p className="op-row"><Icon name="clock" size={22} /><span>{isDaily(g.tc) ? t('mygames.dayShort', { count: g.tc.base / 86400 }) : `${g.tc.base / 60}+${g.tc.inc}`} · {t(g.rated ? 'live.rated' : 'live.casual')}</span></p>
                    <div className="vs">{([g.white, g.black] as const).map((x, i) => <span key={i}><Avatar avatar={prefs.hideNames && playing && x === opp ? '' : x?.avatar ?? ''} size={48} /><strong>{x === opp ? theirName : x?.displayName || x?.username}</strong>{x?.rating !== undefined && <span className="muted num">{x.rating}{x.prov ? '?' : ''}</span>}</span>)}</div>
                    {stake && playing && <div className="stakes">{([['win', stake.win], ['draw', stake.draw], ['loss', stake.loss]] as const).map(([k, n]) => <span key={k}><b className={`num ${n > 0 ? 'up' : n < 0 ? 'down' : ''}`}>{sign(n)}</b>{t(`gm.${k}`)}</span>)}</div>}
                    {opp && <button type="button" className="btn secondary compact" onClick={() => { setSheet(null); setReporting(true); }}>{t('live.report')}</button>}
                  </>
  );

  return (
    <div className={`game${done ? ' done' : ''}`} style={{ ['--chrome' as string]: waiting ? '470px' : '300px' }} ref={root}>
      <LeaveGuard when={playing === true && !!g && !isDaily(g.tc)} allow={rematch.go ? '/g/' : undefined} title={t('go.leave')} body={t('go.leaveLive')} stay={t('go.stay')} leave={t('go.leaveYes')} />
      <h1 className="sr-only">{t('live.title')}</h1>
      {link === 'lost' && (
        <div className="card row-between lost" role="alert">
          <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="spinner" aria-hidden="true" /><strong>{t('live.again')}</strong></span>
          <button type="button" className="btn compact btn-ico" onClick={() => location.reload()}><Ico name="refresh" /><span>{t('live.tryNow')}</span></button>
        </div>
      )}
      <div className="game-grid">
        <div className={`game-board${flipped ? ' flipped' : ''}`} style={link === 'lost' ? { opacity: 0.6 } : undefined}>
          <Bar seat={opp && prefs.hideNames && playing ? { ...opp, username: theirName, displayName: theirName, avatar: '', flair: '' } : opp} taken={<Taken fen={oldFen ?? boardFen} by={them} />} hideRating={hideRatings} end={<button type="button" className="ico-btn gear" aria-label={t('gp.title')} title={t('gp.title')} onClick={settings.open}><Ico name="gear" size={20} /></button>} clock={left(them)} active={playing === true && turn === them} low={left(them) < 20_000 && playing === true} />
          <Board fen={oldFen ?? (heldMove ? fenAfter(boardFen, heldMove) ?? boardFen : boardFen)} orientation={(you === 'b') !== flipped ? 'black' : 'white'} interactive={link !== 'lost' && at === null && !heldMove && (myTurn === true || premoveOn)} onMove={(uci) => (!myTurn ? setPremove(uci) : prefs.confirmMove ? held.hold(uci) : send({ t: 'move', uci }))} highlights={at === null ? { ...highlights, ...pre } : lastMarks(g?.moves[at - 1])} />
          <Bar hideRating={hideRatings} seat={seatOf(you ?? 'w')} taken={<Taken fen={oldFen ?? boardFen} by={you ?? 'w'} />} clock={left(you ?? 'w')} active={playing === true && turn === (you ?? 'w')} low={left(you ?? 'w') < 20_000 && playing === true} />
        </div>
        <aside className="side game-side">
          {done ? <div className="side-body">{resultCard()}</div> : (
            <>
              <div className="side-head wide-only">
                <div className="side-tabs" role="tablist">
                  {([['moves', 'game.moves', 'scroll'], ['chat', 'gm.chat', 'chat'], ['info', 'gm.info', 'info']] as const).filter(([k]) => k !== 'chat' || chatOn).map(([k, label, icon]) => (
                    <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setHeard(said.length); }}><span className="tab-ico"><Icon name={icon} size={26} />{k === 'chat' && unread > 0 && <span className="dot" />}</span>{t(label)}</button>
                  ))}
                </div>
              </div>
              <div className="side-body">
                {link === 'lost' ? <p className="status bad" role="status">{t('live.lostTitle')} {t('live.lostClock')}</p>
                  : heldMove ? <ConfirmMove onNo={held.drop} onYes={() => { held.drop(); send({ t: 'move', uci: heldMove }); }} />
                  : <Turn white={turn === 'w'} className={error ? 'bad' : playing ? 'quiet' : ''}>{error ? t(error === 'notSent' ? 'live.notSent' : error === 'busy' ? 'live.link.busy' : 'live.errMove') : status}</Turn>}
                {premove && premoveOn && <button type="button" className="chip" onClick={() => setPremove(null)}>{t('live.cancelPremove')}</button>}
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
                ) : tab === 'moves' ? (
                  <>
                    <OpeningRow moves={g?.moves ?? []} />
                    <MoveStrip n={g?.moves.length ?? 0} at={at} onAt={setAt}>
                      <MoveList moves={(g?.sans ?? []).map((san) => ({ san }))} label={t('game.moves')} empty={t('game.noMoves')} current={(at ?? g?.sans.length ?? 0) - 1} onPick={(i) => setAt(i + 1 >= (g?.moves.length ?? 0) ? null : i + 1)} />
                    </MoveStrip>
                  </>
                ) : tab === 'chat' ? chatPane : infoPane}
              </div>
              <div className="side-foot">
                {ended ? <button type="button" className="btn" onClick={() => setSeeBoard(false)}>{t('go.back')}</button>
                  : waiting ? <button type="button" className="btn danger-outline" onClick={() => send({ t: 'abort' })}>{t('live.cancel')}</button>
                  : opponentOffered || theyAskBack ? (
              <>
                <p className="small" style={{ margin: 0 }} role="status"><strong>{t(theyAskBack ? 'live.backAsk' : 'live.drawAsk', { name: theirName })}</strong></p>
                <div className="grid2">
                  <button type="button" className="btn btn-ico" onClick={() => send({ t: theyAskBack ? 'takeback' : 'draw' })}><Ico name="check" /><span>{t('live.accept.short')}</span></button>
                  <button type="button" className="btn secondary btn-ico" onClick={() => send({ t: 'decline' })}><Ico name="x" /><span>{t('live.decline')}</span></button>
                </div>
              </>
                  ) : null}
                {!waiting && (
                  <>
                  {playing && <div className="ctls wide-only" role="group" aria-label={t('gm.actions')}>
                    <Ctl icon="draw" label={iOffered ? t('go.asked') : t('game.draw')} on={iOffered} disabled={iOffered || (g?.moves.length ?? 0) < 2} onClick={() => send({ t: 'draw' })} />
                    {canBack && <Ctl icon="undo" label={iAskBack ? t('go.asked') : t('bs.undo')} on={iAskBack} disabled={iAskBack || (g?.moves.length ?? 0) < (myTurn ? 2 : 1)} onClick={() => send({ t: 'takeback' })} />}
                    {((g?.moves.length ?? 0) < 2 ? <Ctl icon="close" bad label={t('live.abort')} onClick={() => send({ t: 'abort' })} /> : <Ctl icon="flag" bad label={t('game.resign')} onClick={resign} />)}
                  </div>}
                  {playing && <div className="acts phone-only">
                    <Act icon="scroll" label={t('gm.options')} onClick={() => setSheet('options')} />
                    {chatOn && <Act icon="chat" label={t('gm.chat')} dot={unread > 0} onClick={() => { setSheet('chat'); setHeard(said.length); }} />}
                    <Act icon="draw" label={iOffered ? t('go.asked') : t('game.draw')} disabled={iOffered || (g?.moves.length ?? 0) < 2} onClick={() => send({ t: 'draw' })} />
                    {(g?.moves.length ?? 0) < 2 ? <Act icon="close" label={t('gm.abort')} onClick={() => send({ t: 'abort' })} /> : <Act icon="flag" label={t('game.resign')} onClick={resign} />}
                  </div>}
                  <BoardCtls n={g?.moves.length ?? 0} at={at} onAt={setAt} onFlip={() => setFlipped((f) => !f)} />
                  </>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
      {sheet === 'chat' && <Sheet title={t('gm.chat')} onClose={() => { setSheet(null); setHeard(said.length); }}>{chatPane}</Sheet>}
      {sheet === 'options' && (
        <Sheet title={t('gm.options')} onClose={() => setSheet(null)}>
          {infoPane}
          <div className="list-rows">
            <OptRow icon="flip" label={t('gm.flip')} onClick={() => { setSheet(null); setFlipped((f) => !f); }} />
            <OptRow icon="palette" label={t('gp.title')} onClick={() => { setSheet(null); settings.open(); }} />
            {canBack && <OptRow icon="undo" label={iAskBack ? t('go.asked') : t('bs.undo')} disabled={iAskBack || (g?.moves.length ?? 0) < (myTurn ? 2 : 1)} onClick={() => { setSheet(null); send({ t: 'takeback' }); }} />}
          </div>
        </Sheet>
      )}
      {asking && <Confirm title={t('go.resignQ')} body={t(g?.rated ? 'go.resignRated' : 'go.resignBot', { name: theirName })} yes={t('game.resign')} no={t('go.stay')} onNo={() => setAsking(false)} onYes={() => { setAsking(false); send({ t: 'resign' }); }} />}
      {settings.sheet}
      {reporting && opp && <Sheet title={t('live.reportTitle', { name: theirName })} onClose={() => setReporting(false)}><ReportBlock username={opp.username} gameId={id} startOpen /></Sheet>}
    </div>
  );
}
