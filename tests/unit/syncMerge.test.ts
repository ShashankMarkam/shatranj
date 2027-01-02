import { describe, expect, it } from 'vitest';
import { EMPTY, merge, stable, type Snapshot } from '../../src/sync/merge';

const prog = (lessonId: string, completedAt: string, xp = 10) => ({ lessonId, unitId: 'u', level: 1, completedAt, perfect: true, mistakes: 0, xp });
const streak = (over: object) => ({ key: 'main' as const, current: 3, best: 5, lastActiveDate: '2026-12-01', freezes: 0, freezeUsedDates: [] as string[], ...over });
const snap = (over: Partial<Snapshot>): Snapshot => ({ ...EMPTY, ...over });

describe('sync merge', () => {
  it('an empty device signing in keeps the cloud copy, and the other way round', () => {
    const cloud = snap({ progress: [prog('a', '2026-12-01')], badges: [{ id: 'first', earnedAt: '2026-12-01' }], streak: streak({}) });
    expect(stable(merge(EMPTY, cloud))).toBe(stable(cloud));
    expect(stable(merge(cloud, EMPTY))).toBe(stable(cloud));
  });

  it('joins progress from two devices and never drops a lesson', () => {
    const m = merge(snap({ progress: [prog('a', '2026-12-01'), prog('b', '2026-12-02')] }), snap({ progress: [prog('b', '2026-12-05', 20), prog('c', '2026-12-03')] }));
    expect(m.progress.map((p) => p.lessonId).sort()).toEqual(['a', 'b', 'c']);
    expect(m.progress.find((p) => p.lessonId === 'b')!.xp).toBe(20);
  });

  it('units keep the furthest status and best test score', () => {
    const m = merge(snap({ units: [{ unitId: 'u1', level: 1, status: 'open', testBest: 6 }] }), snap({ units: [{ unitId: 'u1', level: 1, status: 'done', testBest: 4 }, { unitId: 'u2', level: 1, status: 'locked' }] }));
    expect(m.units.find((u) => u.unitId === 'u1')).toMatchObject({ status: 'done', testBest: 6 });
    expect(m.units).toHaveLength(2);
  });

  it('daily takes the highest of each number, streak the later activity and the best of both bests', () => {
    const m = merge(
      snap({ daily: [{ date: 'd', xp: 10, lessons: 1, puzzles: 5, goalMet: false }], streak: streak({ current: 2, best: 9, lastActiveDate: '2026-12-01', freezeUsedDates: ['2026-11-20'] }) }),
      snap({ daily: [{ date: 'd', xp: 30, lessons: 0, puzzles: 2, goalMet: true }], streak: streak({ current: 4, best: 6, lastActiveDate: '2026-12-03' }) }),
    );
    expect(m.daily[0]).toEqual({ date: 'd', xp: 30, lessons: 1, puzzles: 5, goalMet: true });
    expect(m.streak).toMatchObject({ current: 4, best: 9, lastActiveDate: '2026-12-03', freezeUsedDates: ['2026-11-20'] });
  });

  it('badges keep the earliest date, opening cards the one drilled more, rating the newer read', () => {
    const card = (reps: number) => ({ id: 'l', famId: 'f', side: 'w' as const, box: reps, due: 'x', reps, lapses: 0, introduced: null, added: 'x' });
    const rate = (readAt: string, mappedLevel: number) => ({ key: 'main' as const, site: 'lichess' as const, username: 'u', used: null, mappedLevel, readAt });
    const m = merge(
      snap({ badges: [{ id: 'b', earnedAt: '2026-12-05' }], openingCards: [card(2)], rating: rate('2026-12-01', 2) }),
      snap({ badges: [{ id: 'b', earnedAt: '2026-12-02' }], openingCards: [card(5)], rating: rate('2026-12-09', 4) }),
    );
    expect(m.badges[0].earnedAt).toBe('2026-12-02');
    expect(m.openingCards[0].reps).toBe(5);
    expect(m.rating!.mappedLevel).toBe(4);
  });

  it('puzzle log is de-duplicated, ordered and capped', () => {
    const log = (n: number) => Array.from({ length: n }, (_, i) => ({ puzzleId: `p${i}`, at: `2026-12-01T00:${String(i % 60).padStart(2, '0')}:${String(Math.floor(i / 60)).padStart(2, '0')}`, correct: true }));
    expect(merge(snap({ puzzleLog: log(10) }), snap({ puzzleLog: log(10) })).puzzleLog).toHaveLength(10);
    expect(merge(snap({ puzzleLog: log(2000) }), snap({ puzzleLog: log(3500).map((r) => ({ ...r, puzzleId: `q${r.puzzleId}` })) })).puzzleLog.length).toBe(3000);
  });

  it('is idempotent and order-independent, and a new device adopts the cloud profile', () => {
    const a = snap({ progress: [prog('a', '2026-12-01')], profile: { onboarded: true, startLevel: 3, dailyGoal: 3 } });
    const b = snap({ progress: [prog('b', '2026-12-02')], profile: null });
    expect(stable(merge(a, b))).toBe(stable(merge(b, a)));
    expect(stable(merge(merge(a, b), b))).toBe(stable(merge(a, b)));
    expect(merge(snap({ profile: { onboarded: false, startLevel: null, dailyGoal: 1 } }), a).profile).toEqual(a.profile);
  });

  it('profile: the newest edit of name, username and picture wins; level and goal stay with the set-up device', () => {
    const a = snap({ profile: { onboarded: true, startLevel: 3, dailyGoal: 3, displayName: 'Old', avatar: 'kamal', profileAt: '2026-12-01' } });
    const b = snap({ profile: { onboarded: false, startLevel: null, dailyGoal: 1, displayName: 'New', username: 'new_me', avatar: 'ghoda', profileAt: '2026-12-09' } });
    const m = merge(a, b).profile!;
    expect(m).toMatchObject({ onboarded: true, startLevel: 3, dailyGoal: 3, displayName: 'New', username: 'new_me', avatar: 'ghoda' });
    expect(stable(merge(a, b))).toBe(stable(merge(b, a)));
  });
});

describe('concurrent progress fixes', () => {
  it('preserves review counts and independent device totals', () => {
    const baseline={xp:0,lessons:0,puzzles:0,reviews:0};
    const a=snap({daily:[{date:'d',xp:10,lessons:1,puzzles:0,reviews:3,goalMet:false,baseline,parts:{a:{xp:10,lessons:1,puzzles:0,reviews:3}}}]});
    const b=snap({daily:[{date:'d',xp:15,lessons:1,puzzles:0,reviews:2,goalMet:false,baseline,parts:{b:{xp:15,lessons:1,puzzles:0,reviews:2}}}]});
    const m=merge(a,b);
    expect(m.daily[0]).toMatchObject({xp:25,lessons:2,reviews:5});
    expect(stable(m)).toBe(stable(merge(b,a)));
    expect(stable(m)).toBe(stable(merge(m,a)));
  });
  it('keeps best progress even when original completion dates tie',()=>{
    const a=snap({progress:[{...prog('a','today'),perfect:false,mistakes:3}]});
    const b=snap({progress:[prog('a','today',30)]});
    expect(merge(a,b).progress[0]).toMatchObject({perfect:true,mistakes:0,xp:30});
    expect(stable(merge(a,b))).toBe(stable(merge(b,a)));
  });
});
