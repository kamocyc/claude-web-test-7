import { describe, expect, it } from 'vitest';
import { evaluateReminder, shouldNotify, urgencyRank } from './reminder';
import { initialStreak } from './streak';
import type { StreakState } from './types';

/** ローカル時間の指定時刻を epoch ms で得る（テストの意図を読みやすくする）。 */
function at(y: number, m: number, d: number, h: number, min = 0): number {
  return new Date(y, m - 1, d, h, min, 0, 0).getTime();
}

function streak(patch: Partial<StreakState> = {}): StreakState {
  return { ...initialStreak(), ...patch };
}

const BASE = { reminderHour: 20, reminderMinute: 0 };

describe('evaluateReminder', () => {
  it('今日学習済みなら呼びかけない', () => {
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-08-01' }),
      now: at(2026, 8, 1, 23, 30),
    });
    expect(r.urgency).toBe('none');
    expect(r.streakAtRisk).toBe(0);
  });

  it('リマインド時刻前は呼びかけない', () => {
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-07-31' }),
      now: at(2026, 8, 1, 15, 0),
    });
    expect(r.urgency).toBe('none');
  });

  it('リマインド時刻を過ぎると gentle', () => {
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-07-31' }),
      now: at(2026, 8, 1, 20, 1),
    });
    expect(r.urgency).toBe('gentle');
    expect(r.expression).toBe('happy');
    expect(r.streakAtRisk).toBe(5);
  });

  it('23 時を過ぎると urgent', () => {
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-07-31' }),
      now: at(2026, 8, 1, 23, 5),
    });
    expect(r.urgency).toBe('urgent');
    expect(r.expression).toBe('pleading');
  });

  it('日付切り替え直前は lastCall', () => {
    // 学習日の境界は 04:00。8/1 03:50 はまだ「7/31 の学習日」で、残り 10 分。
    // したがって最終学習日は 7/30 でなければ「今日ぶんは未学習」にならない。
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-07-30' }),
      now: at(2026, 8, 1, 3, 50),
    });
    expect(r.urgency).toBe('lastCall');
    expect(r.expression).toBe('sad');
    expect(r.streakAtRisk).toBe(5);
  });

  it('残り 60 分を切れば、時刻が早くても urgent', () => {
    // 03:10 は 04:00 の境界まで 50 分。23 時判定には掛からないが残り時間で urgent。
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-07-30' }),
      now: at(2026, 8, 1, 3, 10),
    });
    expect(r.urgency).toBe('urgent');
  });

  it('深夜でも、その学習日ぶんを終えていれば呼びかけない', () => {
    // 8/1 の 03:00 は「7/31 の学習日」。7/31 に学習済みなら静かにする。
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-07-31' }),
      now: at(2026, 8, 1, 3, 0),
    });
    expect(r.urgency).toBe('none');
  });

  it('フリーズ救済時は saved が最優先', () => {
    const r = evaluateReminder({
      ...BASE,
      streak: streak({ current: 5, lastStudyDay: '2026-07-31' }),
      now: at(2026, 8, 1, 23, 55),
      savedByFreeze: true,
    });
    expect(r.urgency).toBe('saved');
    expect(r.expression).toBe('shy');
  });

  it('残り時間は常に 0 以上', () => {
    for (const hour of [0, 4, 5, 12, 20, 23]) {
      const r = evaluateReminder({
        ...BASE,
        streak: streak({ lastStudyDay: '2026-07-31' }),
        now: at(2026, 8, 1, hour),
      });
      expect(r.msUntilRollover).toBeGreaterThanOrEqual(0);
    }
  });

  it('リマインド時刻を変えると gentle の開始が動く', () => {
    const early = evaluateReminder({
      reminderHour: 9,
      reminderMinute: 30,
      streak: streak({ lastStudyDay: '2026-07-31' }),
      now: at(2026, 8, 1, 10, 0),
    });
    expect(early.urgency).toBe('gentle');
  });
});

describe('shouldNotify', () => {
  it('urgency が none なら通知しない', () => {
    expect(shouldNotify('none', null, null, '2026-08-01')).toBe(false);
  });

  it('日が変わっていれば通知する', () => {
    expect(shouldNotify('gentle', 'lastCall', '2026-07-31', '2026-08-01')).toBe(true);
  });

  it('同じ日に同じ緊急度は繰り返さない', () => {
    expect(shouldNotify('gentle', 'gentle', '2026-08-01', '2026-08-01')).toBe(false);
  });

  it('同じ日でも緊急度が上がれば通知する', () => {
    expect(shouldNotify('urgent', 'gentle', '2026-08-01', '2026-08-01')).toBe(true);
    expect(shouldNotify('lastCall', 'urgent', '2026-08-01', '2026-08-01')).toBe(true);
  });

  it('緊急度が下がった場合は通知しない', () => {
    expect(shouldNotify('gentle', 'urgent', '2026-08-01', '2026-08-01')).toBe(false);
  });
});

describe('urgencyRank', () => {
  it('切迫するほどランクが上がる', () => {
    expect(urgencyRank('none')).toBeLessThan(urgencyRank('gentle'));
    expect(urgencyRank('gentle')).toBeLessThan(urgencyRank('urgent'));
    expect(urgencyRank('urgent')).toBeLessThan(urgencyRank('lastCall'));
  });
});
