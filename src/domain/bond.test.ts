import { describe, expect, it } from 'vitest';
import {
  MAX_BOND_LEVEL,
  addressStyle,
  bondFromTotalXp,
  bondTitle,
  bondXpFor,
  bondXpForLevel,
} from './bond';
import {
  DECAY_PER_IDLE_DAY,
  MOOD_MAX,
  applyIdleDecay,
  clampMood,
  expressionFor,
  moodBand,
  moodDeltaFor,
  moodLabel,
} from './mood';

describe('bondFromTotalXp', () => {
  it('0 XP は Lv1', () => {
    expect(bondFromTotalXp(0).level).toBe(1);
  });

  it('ちょうど必要量でレベルが上がる', () => {
    const need = bondXpForLevel(2);
    expect(bondFromTotalXp(need - 1).level).toBe(1);
    expect(bondFromTotalXp(need).level).toBe(2);
  });

  it('上限で止まり isMax が立つ', () => {
    const r = bondFromTotalXp(1_000_000);
    expect(r.level).toBe(MAX_BOND_LEVEL);
    expect(r.isMax).toBe(true);
    expect(r.progress).toBe(1);
    expect(r.neededForNext).toBe(0);
  });

  it('負の値でも壊れない', () => {
    expect(bondFromTotalXp(-100).level).toBe(1);
  });

  it('進捗は 0〜1', () => {
    for (const xp of [0, 50, 119, 120, 800, 5000]) {
      const r = bondFromTotalXp(xp);
      expect(r.progress).toBeGreaterThanOrEqual(0);
      expect(r.progress).toBeLessThanOrEqual(1);
    }
  });
});

describe('bondXpFor', () => {
  it('GP を与えると 25% が親愛度になる', () => {
    expect(bondXpFor({ kind: 'feed', gp: 100 })).toBe(25);
    expect(bondXpFor({ kind: 'feed', gp: 3 })).toBe(0);
  });

  it('ストリークが長いほど日次ボーナスが増える', () => {
    expect(bondXpFor({ kind: 'dailyStudy', streak: 0 })).toBe(10);
    expect(bondXpFor({ kind: 'dailyStudy', streak: 5 })).toBe(15);
    // 20 で頭打ち
    expect(bondXpFor({ kind: 'dailyStudy', streak: 100 })).toBe(30);
  });

  it('チャット・なでるは固定値', () => {
    expect(bondXpFor({ kind: 'chat' })).toBe(6);
    expect(bondXpFor({ kind: 'pet' })).toBe(2);
    expect(bondXpFor({ kind: 'perfectLesson' })).toBe(8);
  });
});

describe('bondTitle / addressStyle', () => {
  it('レベルが上がるほど親密な呼び方になる', () => {
    expect(bondTitle(1)).toBe('はじめまして');
    expect(bondTitle(10)).toBe('きずな');
    expect(addressStyle(1)).toBe('');
    expect(addressStyle(10)).toBe('ずっといっしょの');
  });
});

describe('mood', () => {
  it('範囲外を丸める', () => {
    expect(clampMood(-30)).toBe(0);
    expect(clampMood(500)).toBe(MOOD_MAX);
    expect(clampMood(50.4)).toBe(50);
  });

  it('区分の境界が正しい', () => {
    expect(moodBand(100)).toBe('radiant');
    expect(moodBand(85)).toBe('radiant');
    expect(moodBand(84)).toBe('happy');
    expect(moodBand(65)).toBe('happy');
    expect(moodBand(64)).toBe('neutral');
    expect(moodBand(45)).toBe('neutral');
    expect(moodBand(44)).toBe('lonely');
    expect(moodBand(25)).toBe('lonely');
    expect(moodBand(24)).toBe('sad');
    expect(moodBand(0)).toBe('sad');
  });

  it('区分と表情・ラベルが対応する', () => {
    expect(expressionFor(90)).toBe('radiant');
    expect(expressionFor(10)).toBe('sad');
    expect(moodLabel(90)).toBe('ごきげん');
    expect(moodLabel(10)).toBe('しょんぼり');
  });

  it('放置日数ぶん減衰する', () => {
    expect(applyIdleDecay(100, 0)).toBe(100);
    expect(applyIdleDecay(100, 1)).toBe(100 - DECAY_PER_IDLE_DAY);
    // 下限は 0
    expect(applyIdleDecay(100, 50)).toBe(0);
  });

  it('負の日数は無視する', () => {
    expect(applyIdleDecay(70, -3)).toBe(70);
  });

  it('その日はじめての学習は大きく上がり、2 回目以降は控えめ', () => {
    const first = moodDeltaFor({ kind: 'study', isFirstToday: true, streak: 0 });
    const second = moodDeltaFor({ kind: 'study', isFirstToday: false, streak: 0 });
    expect(first).toBe(18);
    expect(second).toBe(2);
    expect(first).toBeGreaterThan(second);
  });

  it('ストリークが長いほど学習時の上がり幅が大きい（上限あり）', () => {
    expect(moodDeltaFor({ kind: 'study', isFirstToday: true, streak: 5 })).toBe(23);
    expect(moodDeltaFor({ kind: 'study', isFirstToday: true, streak: 100 })).toBe(28);
  });

  it('ストリーク断絶はマイナス', () => {
    expect(moodDeltaFor({ kind: 'streakBreak' })).toBeLessThan(0);
  });
});
