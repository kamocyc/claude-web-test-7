import { describe, expect, it } from 'vitest';
import {
  DAY_ROLLOVER_HOUR,
  addDays,
  dayKeyOf,
  daysBetween,
  formatDuration,
  formatRelativeDay,
  rolloverAfter,
  todayAt,
} from './time';

function at(y: number, m: number, d: number, h: number, min = 0): number {
  return new Date(y, m - 1, d, h, min, 0, 0).getTime();
}

describe('dayKeyOf', () => {
  it('日中は暦日と一致する', () => {
    expect(dayKeyOf(at(2026, 8, 1, 12))).toBe('2026-08-01');
  });

  it('境界（04:00）を過ぎた直後は当日扱い', () => {
    expect(dayKeyOf(at(2026, 8, 1, 4, 1))).toBe('2026-08-01');
  });

  it('深夜（境界前）は前日扱いになる', () => {
    // 8/2 の 02:00 はまだ「8/1 の学習日」
    expect(dayKeyOf(at(2026, 8, 2, 2))).toBe('2026-08-01');
    expect(dayKeyOf(at(2026, 8, 2, 3, 59))).toBe('2026-08-01');
  });

  it('月・年をまたいでも正しい', () => {
    expect(dayKeyOf(at(2027, 1, 1, 1))).toBe('2026-12-31');
  });
});

describe('daysBetween', () => {
  it('同じ日は 0', () => {
    expect(daysBetween('2026-08-01', '2026-08-01')).toBe(0);
  });

  it('翌日は 1、前日は -1', () => {
    expect(daysBetween('2026-08-01', '2026-08-02')).toBe(1);
    expect(daysBetween('2026-08-02', '2026-08-01')).toBe(-1);
  });

  it('月をまたいでも正しい', () => {
    expect(daysBetween('2026-07-31', '2026-08-01')).toBe(1);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1); // 2026 は平年
  });

  it('うるう年の 2/29 をまたげる', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  });
});

describe('addDays', () => {
  it('前後に動かせる', () => {
    expect(addDays('2026-08-01', 1)).toBe('2026-08-02');
    expect(addDays('2026-08-01', -1)).toBe('2026-07-31');
    expect(addDays('2026-08-01', 0)).toBe('2026-08-01');
  });

  it('daysBetween と往復して一致する', () => {
    for (const n of [-40, -7, -1, 0, 1, 7, 40, 365]) {
      expect(daysBetween('2026-08-01', addDays('2026-08-01', n))).toBe(n);
    }
  });
});

describe('rolloverAfter', () => {
  it('境界前なら当日の 04:00 を返す', () => {
    const r = rolloverAfter(at(2026, 8, 1, 2));
    expect(new Date(r).getHours()).toBe(DAY_ROLLOVER_HOUR);
    expect(new Date(r).getDate()).toBe(1);
  });

  it('境界後なら翌日の 04:00 を返す', () => {
    const r = rolloverAfter(at(2026, 8, 1, 20));
    expect(new Date(r).getHours()).toBe(DAY_ROLLOVER_HOUR);
    expect(new Date(r).getDate()).toBe(2);
  });

  it('常に未来を指す', () => {
    for (const h of [0, 3, 4, 5, 12, 23]) {
      const now = at(2026, 8, 1, h);
      expect(rolloverAfter(now)).toBeGreaterThan(now);
    }
  });
});

describe('todayAt', () => {
  it('同じ暦日の指定時刻を返す', () => {
    const r = todayAt(at(2026, 8, 1, 23), 20, 30);
    const d = new Date(r);
    expect(d.getHours()).toBe(20);
    expect(d.getMinutes()).toBe(30);
    expect(d.getDate()).toBe(1);
  });
});

describe('formatRelativeDay', () => {
  it('近い日は言葉で表す', () => {
    expect(formatRelativeDay('2026-08-01', '2026-08-01')).toBe('今日');
    expect(formatRelativeDay('2026-07-31', '2026-08-01')).toBe('昨日');
    expect(formatRelativeDay('2026-07-30', '2026-08-01')).toBe('おととい');
    expect(formatRelativeDay('2026-07-25', '2026-08-01')).toBe('7日前');
    expect(formatRelativeDay('2026-08-03', '2026-08-01')).toBe('2日後');
  });
});

describe('formatDuration', () => {
  it('分・時間で整形する', () => {
    expect(formatDuration(30_000)).toBe('1分未満');
    expect(formatDuration(90_000)).toBe('1分');
    expect(formatDuration(5 * 60_000)).toBe('5分');
    expect(formatDuration(3_600_000)).toBe('1時間0分');
    expect(formatDuration(3_600_000 + 23 * 60_000)).toBe('1時間23分');
  });

  it('負の値でも壊れない', () => {
    expect(formatDuration(-1000)).toBe('1分未満');
  });
});
