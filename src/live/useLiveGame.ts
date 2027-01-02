import { useCallback, useEffect, useRef, useState } from 'react';
import type { Color, GameView } from './game';

export type Link = 'connecting' | 'open' | 'lost' | 'unauthorized' | 'noUsername' | 'off' | 'gone' | 'full' | 'busy';
const WHY: Record<number, Link> = { 401: 'unauthorized', 403: 'noUsername', 503: 'off', 404: 'gone', 409: 'full', 423: 'busy' };

/** One live game over a WebSocket. A pre-flight request says why a connection is refused; after that it reconnects by itself. */
export function useLiveGame(id: string) {
  const [game, setGame] = useState<GameView | null>(null);
  const [link, setLink] = useState<Link>('connecting');
  const [error, setError] = useState('');
  const [rematch, setRematch] = useState<{ asked: Color | null; go: string | null }>({ asked: null, go: null });
  const [receivedAt, setReceivedAt] = useState(0);
  const [you, setYou] = useState<Color | null>(null);
  const [chat, setChat] = useState<{ c: Color; k: number } | null>(null);
  const socket = useRef<WebSocket | null>(null);
  const over = useRef(false);
  const ply = useRef(0);

  useEffect(() => {
    let stop = false;
    let retry = 0;
    const abort = new AbortController();
    over.current = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const connect = async () => {
      if (stop) return;
      try {
        const pre = await fetch(`/api/live/${id}/ws`, { signal: abort.signal });
        if (stop) return;
        if (!pre.ok && pre.status !== 204) {
          // 5xx and unknown statuses are treated as a bad connection and retried; the rest are final answers
          const why = WHY[pre.status];
          if (why && pre.status < 500) return over.current ? undefined : setLink(why); // a finished game stays on screen even if the server has dropped it
          throw new Error(String(pre.status));
        }
        const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/live/${id}/ws`);
        socket.current = ws;
        ws.onopen = () => { if (stop) { ws.close(); return; } if (!over.current) retry = 0; setLink('open'); };
        ws.onmessage = (e) => {
          if (stop || socket.current !== ws) return;
          const m = JSON.parse(String(e.data)) as { t: string; g?: GameView; error?: string; by?: Color; id?: string; c?: Color | null; k?: number };
          if (m.t === 'you') setYou(m.c ?? null);
          else if (m.t === 'state' && m.g) { over.current = m.g.status === 'ended'; ply.current = m.g.moves.length; setGame(m.g); setReceivedAt(Date.now()); setError(''); }
          else if (m.t === 'chat' && m.c && typeof m.k === 'number') setChat({ c: m.c, k: m.k });
          else if (m.t === 'error') setError(m.error ?? '');
          else if (m.t === 'rematch') setRematch((r) => ({ ...r, asked: m.by ?? null }));
          else if (m.t === 'rematch-go') setRematch({ asked: null, go: m.id ?? null });
        };
        // Reconnect even after the game has ended: the server keeps it for a few minutes, so Rematch still works after a dropped connection.
        ws.onclose = () => {
          if (stop || (over.current && retry > 10)) return;
          if (!over.current) setLink('lost');
          timer = setTimeout(() => void connect(), Math.min(1000 * 2 ** retry++, 8000));
        };
      } catch {
        if (stop) return;
        if (!over.current) setLink('lost');
        timer = setTimeout(() => void connect(), Math.min(1000 * 2 ** retry++, 8000));
      }
    };
    void connect();
    return () => { stop = true; abort.abort(); clearTimeout(timer); socket.current?.close(); socket.current = null; };
  }, [id]);

  const send = useCallback((o: { t: string; uci?: string; k?: number }) => {
    // say so when it could not go, and say which position it was meant for
    if (socket.current?.readyState !== WebSocket.OPEN) { setError('notSent'); return false; }
    socket.current.send(JSON.stringify({ ...o, ply: ply.current }));
    return true;
  }, []);
  return { game, link, error, rematch, receivedAt, you, chat, send };
}
