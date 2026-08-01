import { describe, expect, it } from 'vitest';
import {
  INITIAL_EASE,
  MAX_EASE,
  MIN_EASE,
  countDue,
  countMastered,
  createProgress,
  isDue,
  reinforce,
  retentionOf,
  review,
} from './srs';
import { MS_PER_DAY } from './time';

const T0 = new Date(2026, 7, 1, 12, 0, 0).getTime();

describe('createProgress', () => {
  it('未学習の初期状態を作る', () => {
    const p = createProgress('c1');
    expect(p.stage).toBe('new');
    expect(p.ease).toBe(INITIAL_EASE);
    expect(p.intervalDays).toBe(0);
    expect(isDue(p, T0)).toBe(false);
  });
});

describe('review', () => {
  it('初回正解で 1 日後に設定される', () => {
    const p = review(createProgress('c1'), true, T0);
    expect(p.intervalDays).toBe(1);
    expect(p.stage).toBe('review');
    expect(p.dueAt).toBe(T0 + MS_PER_DAY);
    expect(p.correctStreak).toBe(1);
  });

  it('2 回目の正解で 3 日後になる', () => {
    let p = review(createProgress('c1'), true, T0);
    p = review(p, true, T0 + MS_PER_DAY);
    expect(p.intervalDays).toBe(3);
  });

  it('以降は ease 倍で伸びる', () => {
    let p = review(createProgress('c1'), true, T0);
    p = review(p, true, T0);
    const before = p.intervalDays;
    p = review(p, true, T0);
    expect(p.intervalDays).toBe(Math.round(before * (INITIAL_EASE + 0.1)));
  });

  it('誤答で learning に降格し、即再出題になる', () => {
    let p = review(createProgress('c1'), true, T0);
    p = review(p, false, T0);
    expect(p.stage).toBe('learning');
    expect(p.intervalDays).toBe(0);
    expect(p.dueAt).toBe(T0);
    expect(isDue(p, T0)).toBe(true);
    expect(p.correctStreak).toBe(0);
  });

  it('誤答で ease が下がり、正解で上がる', () => {
    const wrong = review(createProgress('c1'), false, T0);
    expect(wrong.ease).toBeLessThan(INITIAL_EASE);
    const right = review(createProgress('c1'), true, T0);
    expect(right.ease).toBeGreaterThan(INITIAL_EASE);
  });

  it('ease は範囲内に収まる', () => {
    let low = createProgress('c1');
    for (let i = 0; i < 40; i += 1) low = review(low, false, T0);
    expect(low.ease).toBe(MIN_EASE);

    let high = createProgress('c2');
    for (let i = 0; i < 40; i += 1) high = review(high, true, T0);
    expect(high.ease).toBe(MAX_EASE);
  });

  it('十分に間隔が伸びると mastered になる', () => {
    let p = createProgress('c1');
    for (let i = 0; i < 10; i += 1) p = review(p, true, T0);
    expect(p.stage).toBe('mastered');
    expect(p.intervalDays).toBeGreaterThanOrEqual(21);
  });

  it('間隔には上限がある', () => {
    let p = createProgress('c1');
    for (let i = 0; i < 60; i += 1) p = review(p, true, T0);
    expect(p.intervalDays).toBeLessThanOrEqual(180);
  });

  it('習得済みからの誤答は lapse に数える', () => {
    let p = createProgress('c1');
    for (let i = 0; i < 10; i += 1) p = review(p, true, T0);
    const lapsed = review(p, false, T0);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.stage).toBe('learning');
  });

  it('未学習からの誤答は lapse に数えない', () => {
    const p = review(createProgress('c1'), false, T0);
    expect(p.lapses).toBe(0);
  });
});

describe('reinforce', () => {
  it('復習段階のカードは次回が後ろにずれる', () => {
    let p = review(createProgress('c1'), true, T0);
    p = review(p, true, T0);
    const before = p.intervalDays;
    const after = reinforce(p, T0);
    expect(after.intervalDays).toBeGreaterThan(before);
    expect(after.stage).toBe(p.stage);
  });

  it('未学習カードには影響しない', () => {
    const p = createProgress('c1');
    expect(reinforce(p, T0)).toBe(p);
  });
});

describe('集計', () => {
  it('mastered と due を数えられる', () => {
    const map = new Map([
      ['a', createProgress('a')],
      ['b', review(createProgress('b'), true, T0 - 3 * MS_PER_DAY)],
    ]);
    let c = createProgress('c');
    for (let i = 0; i < 10; i += 1) c = review(c, true, T0);
    map.set('c', c);

    expect(countMastered(map)).toBe(1);
    // b は 1 日後が期限で、T0 時点ではすでに過ぎている
    expect(countDue(map, T0)).toBe(1);
  });
});

describe('retentionOf', () => {
  it('未学習は 0、習得済みは 1', () => {
    expect(retentionOf(createProgress('a'))).toBe(0);
    let p = createProgress('b');
    for (let i = 0; i < 10; i += 1) p = review(p, true, T0);
    expect(retentionOf(p)).toBe(1);
  });

  it('途中段階は 0〜1 の範囲', () => {
    const p = review(createProgress('a'), true, T0);
    const r = retentionOf(p);
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThan(1);
  });
});
