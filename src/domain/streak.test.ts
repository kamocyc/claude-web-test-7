import { describe, expect, it } from 'vitest';
import {
  MAX_FREEZES,
  hasStudiedToday,
  initialStreak,
  isMilestone,
  recordStudy,
  streakAtRisk,
  syncStreak,
} from './streak';
import type { StreakState } from './types';

function streak(patch: Partial<StreakState> = {}): StreakState {
  return { ...initialStreak(), freezes: 0, ...patch };
}

describe('recordStudy', () => {
  it('はじめての学習で 1 日目になる', () => {
    const r = recordStudy(streak(), '2026-08-01', 1);
    expect(r.streak.current).toBe(1);
    expect(r.streak.longest).toBe(1);
    expect(r.isFirstToday).toBe(true);
  });

  it('連続した日なら加算される', () => {
    const r = recordStudy(streak({ current: 4, lastStudyDay: '2026-07-31' }), '2026-08-01', 5);
    expect(r.streak.current).toBe(5);
  });

  it('日が飛んでいたら 1 に戻る', () => {
    const r = recordStudy(streak({ current: 9, lastStudyDay: '2026-07-25' }), '2026-08-01', 10);
    expect(r.streak.current).toBe(1);
  });

  it('同じ日に 2 回目は加算されない', () => {
    const base = streak({ current: 3, lastStudyDay: '2026-08-01' });
    const r = recordStudy(base, '2026-08-01', 3);
    expect(r.streak.current).toBe(3);
    expect(r.isFirstToday).toBe(false);
  });

  it('最長記録は減らない', () => {
    const r = recordStudy(streak({ current: 0, longest: 20, lastStudyDay: null }), '2026-08-01', 1);
    expect(r.streak.longest).toBe(20);
  });

  it('通算 7 日ごとにフリーズが付与される', () => {
    const r = recordStudy(
      streak({ current: 6, lastStudyDay: '2026-07-31', lastFreezeGrantAtDays: 0 }),
      '2026-08-01',
      7,
    );
    expect(r.freezeGranted).toBe(true);
    expect(r.streak.freezes).toBe(1);
    expect(r.streak.lastFreezeGrantAtDays).toBe(7);
  });

  it('フリーズは上限を超えない', () => {
    const r = recordStudy(
      streak({ freezes: MAX_FREEZES, lastStudyDay: '2026-07-31', lastFreezeGrantAtDays: 0 }),
      '2026-08-01',
      14,
    );
    expect(r.freezeGranted).toBe(false);
    expect(r.streak.freezes).toBe(MAX_FREEZES);
  });
});

describe('syncStreak', () => {
  it('未学習の状態では何も起きない', () => {
    const r = syncStreak(streak({ lastStudyDay: null }), '2026-08-01');
    expect(r.broken).toBe(false);
    expect(r.freezesUsed).toBe(0);
  });

  it('今日学習済みなら維持される', () => {
    const r = syncStreak(streak({ current: 5, lastStudyDay: '2026-08-01' }), '2026-08-01');
    expect(r.broken).toBe(false);
    expect(r.streak.current).toBe(5);
  });

  it('昨日学習していれば、今日はまだ猶予中', () => {
    const r = syncStreak(streak({ current: 5, lastStudyDay: '2026-07-31' }), '2026-08-01');
    expect(r.broken).toBe(false);
    expect(r.streak.current).toBe(5);
  });

  it('フリーズが無いまま 1 日空けると途切れる', () => {
    const r = syncStreak(
      streak({ current: 5, longest: 5, lastStudyDay: '2026-07-30', freezes: 0 }),
      '2026-08-01',
    );
    expect(r.broken).toBe(true);
    expect(r.streak.current).toBe(0);
    expect(r.streak.longest).toBe(5);
    expect(r.streak.lastStudyDay).toBeNull();
  });

  it('フリーズが 1 日ぶんを肩代わりする', () => {
    const r = syncStreak(
      streak({ current: 5, lastStudyDay: '2026-07-30', freezes: 1 }),
      '2026-08-01',
    );
    expect(r.broken).toBe(false);
    expect(r.freezesUsed).toBe(1);
    expect(r.streak.freezes).toBe(0);
    expect(r.streak.current).toBe(5);
    // 基準日が昨日に繰り上がり、今日学習すれば連続が続く
    expect(r.streak.lastStudyDay).toBe('2026-07-31');
  });

  it('フリーズが足りない分は救えず途切れる', () => {
    const r = syncStreak(
      streak({ current: 12, lastStudyDay: '2026-07-25', freezes: 2 }),
      '2026-08-01',
    );
    expect(r.broken).toBe(true);
    expect(r.freezesUsed).toBe(2);
    expect(r.streak.freezes).toBe(0);
    expect(r.streak.current).toBe(0);
  });

  it('フリーズ救済後に学習すると連続が伸びる', () => {
    const synced = syncStreak(
      streak({ current: 5, lastStudyDay: '2026-07-30', freezes: 1 }),
      '2026-08-01',
    );
    const recorded = recordStudy(synced.streak, '2026-08-01', 6);
    expect(recorded.streak.current).toBe(6);
  });

  it('冪等: 同じ日に何度呼んでも結果が変わらない', () => {
    const base = streak({ current: 5, lastStudyDay: '2026-07-30', freezes: 1 });
    const once = syncStreak(base, '2026-08-01');
    const twice = syncStreak(once.streak, '2026-08-01');
    expect(twice.streak).toEqual(once.streak);
    expect(twice.freezesUsed).toBe(0);
  });
});

describe('streakAtRisk', () => {
  it('今日学習済みなら失うものはない', () => {
    expect(streakAtRisk(streak({ current: 7, lastStudyDay: '2026-08-01' }), '2026-08-01')).toBe(0);
  });

  it('昨日が最後なら今日ぶんが危ない', () => {
    expect(streakAtRisk(streak({ current: 7, lastStudyDay: '2026-07-31' }), '2026-08-01')).toBe(7);
  });

  it('すでに途切れているなら危険ではない', () => {
    expect(streakAtRisk(streak({ current: 7, lastStudyDay: '2026-07-20' }), '2026-08-01')).toBe(0);
  });
});

describe('hasStudiedToday', () => {
  it('最終学習日が今日かで判定する', () => {
    expect(hasStudiedToday(streak({ lastStudyDay: '2026-08-01' }), '2026-08-01')).toBe(true);
    expect(hasStudiedToday(streak({ lastStudyDay: '2026-07-31' }), '2026-08-01')).toBe(false);
  });
});

describe('isMilestone', () => {
  it('節目の日数だけ true', () => {
    expect(isMilestone(7)).toBe(true);
    expect(isMilestone(30)).toBe(true);
    expect(isMilestone(8)).toBe(false);
  });
});
