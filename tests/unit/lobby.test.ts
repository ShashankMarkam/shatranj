import { describe, expect, it } from 'vitest';
import { LobbyCore, STALE_MS, type Seek } from '../../src/live/lobby';
import type { Seat } from '../../src/live/game';

const seat = (sub: string, rating = 1500): Seat => ({ sub, username: sub, displayName: sub, avatar: '', rating, prov: false });
const seek = (sub: string, rating = 1500, over: Partial<Seek> = {}): Seek => ({ seat: seat(sub, rating), base: 300, inc: 3, rated: true, rating, ...over });

function lobby(blocks: string[] = [], createOk = true) {
  const made: { id: string; a: string; b: string; side: string; rated: boolean }[] = [];
  let n = 0;
  const core = new LobbyCore({
    newId: () => `game${++n}`,
    coin: () => true,
    blockedAmong: async () => new Set(blocks.flatMap((x) => [x, x.split('|').reverse().join('|')])),
    create: async (id, a, b, side, _base, _inc, rated) => { if (createOk) made.push({ id, a: a.sub, b: b.sub, side, rated }); return createOk; },
  });
  return { core, made };
}

describe('quick pairing lobby', () => {
  it('the first player waits; the second is matched at once and the first hears on the next poll, exactly once', async () => {
    const { core, made } = lobby();
    expect(await core.seek(seek('a'), 0)).toEqual({ status: 'waiting' });
    expect(await core.seek(seek('b', 1530), 3000)).toEqual({ status: 'matched', id: 'game1' });
    expect(made).toEqual([{ id: 'game1', a: 'a', b: 'b', side: 'w', rated: true }]);
    expect(await core.seek(seek('a'), 6000)).toEqual({ status: 'matched', id: 'game1' });
    expect(await core.seek(seek('a'), 9000)).toEqual({ status: 'matched', id: 'game1' }); // retry is idempotent
  });
  it('does not deliver an old match to a new search or cancel a newer search', async () => {
    const {core,made}=lobby();
    await core.seek(seek('a',1500,{searchId:'first'}),0);
    await core.seek(seek('b',1500,{searchId:'b-first'}),1);
    expect(await core.seek(seek('a',1500,{searchId:'second'}),2)).toEqual({status:'waiting'});
    await core.cancel('a','first');
    expect(await core.seek(seek('c',1500,{searchId:'c-first'}),3)).toEqual({status:'matched',id:'game2'});
    expect(made).toHaveLength(2);
  });
  it('serializes overlapping seeks so a player is assigned once', async () => {
    const { core, made } = lobby();
    await core.seek(seek('a'), 0);
    const replies = await Promise.all([core.seek(seek('b'), 100), core.seek(seek('c'), 100)]);
    expect(made).toHaveLength(1);
    expect(replies.filter(r => r.status === 'matched')).toHaveLength(1);
    expect(await core.seek(seek('a'), 101)).toEqual({ status: 'matched', id: 'game1' });
  });
  it('does not match different clocks, or a rated with a casual search', async () => {
    const { core, made } = lobby();
    await core.seek(seek('a'), 0);
    expect((await core.seek(seek('b', 1500, { base: 600, inc: 0 }), 100)).status).toBe('waiting');
    expect((await core.seek(seek('c', 1500, { rated: false }), 200)).status).toBe('waiting');
    expect(made).toEqual([]);
  });
  it('waits for the rating gap to close: 100 points at first, wider as time passes', async () => {
    const { core } = lobby();
    await core.seek(seek('a', 1500), 0);
    expect((await core.seek(seek('b', 1700), 1000)).status).toBe('waiting');
    expect((await core.seek(seek('a', 1500), 4000)).status).toBe('waiting');
    expect((await core.seek(seek('b', 1700), 7000)).status).toBe('waiting'); // a's last poll was 3 s ago: both are still looking
    expect((await core.seek(seek('a', 1500), 10_000)).status).toBe('matched'); // 100 + 2 x 50 covers a 200 gap
  });
  it('forgets a player who stopped polling, and a player who cancels', async () => {
    const { core, made } = lobby();
    await core.seek(seek('a'), 0);
    expect((await core.seek(seek('b'), STALE_MS + 1)).status).toBe('waiting'); // a went quiet
    await core.cancel('b');
    expect((await core.seek(seek('c'), STALE_MS + 2)).status).toBe('waiting');
    expect(made).toEqual([]);
  });
  it('never pairs two players where one has blocked the other', async () => {
    const { core, made } = lobby(['a|b']);
    await core.seek(seek('a'), 0);
    expect((await core.seek(seek('b'), 100)).status).toBe('waiting');
    expect((await core.seek(seek('c', 1505), 200)).status).toBe('matched'); // c pairs with the closest allowed player
    expect(made).toHaveLength(1);
  });
  it('keeps both players waiting if the game could not be created', async () => {
    const { core } = lobby([], false);
    await core.seek(seek('a'), 0);
    expect((await core.seek(seek('b'), 100)).status).toBe('waiting');
  });
});
