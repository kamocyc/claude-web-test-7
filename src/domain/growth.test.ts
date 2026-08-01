import { describe, expect, it } from 'vitest';
import {
  GROWTH_STAGES,
  MAX_LEVEL,
  calculateGp,
  levelFromTotalGp,
  requiredForLevel,
  stageFor,
  stageProgress,
} from './growth';
import type { LessonResult } from './types';

function result(patch: Partial<LessonResult> = {}): LessonResult {
  return {
    total: 8,
    correct: 8,
    firstTryCorrect: 8,
    maxCombo: 8,
    durationMs: 60_000,
    newlyMastered: [],
    newlyIntroduced: [],
    ...patch,
  };
}

describe('requiredForLevel', () => {
  it('Lv1 には GP が要らない', () => {
    expect(requiredForLevel(1)).toBe(0);
    expect(requiredForLevel(0)).toBe(0);
  });

  it('レベルが上がるほど必要 GP が増える', () => {
    for (let lv = 2; lv < 20; lv += 1) {
      expect(requiredForLevel(lv + 1)).toBeGreaterThan(requiredForLevel(lv));
    }
  });
});

describe('levelFromTotalGp', () => {
  it('GP が 0 なら Lv1', () => {
    const r = levelFromTotalGp(0);
    expect(r.level).toBe(1);
    expect(r.intoLevel).toBe(0);
  });

  it('負の GP でも壊れない', () => {
    expect(levelFromTotalGp(-500).level).toBe(1);
  });

  it('ちょうど必要量でレベルが上がる', () => {
    const need = requiredForLevel(2);
    expect(levelFromTotalGp(need - 1).level).toBe(1);
    expect(levelFromTotalGp(need).level).toBe(2);
    expect(levelFromTotalGp(need).intoLevel).toBe(0);
  });

  it('レベル内進捗は 0〜1 に収まる', () => {
    for (const gp of [0, 30, 61, 200, 999, 12345]) {
      const r = levelFromTotalGp(gp);
      expect(r.progress).toBeGreaterThanOrEqual(0);
      expect(r.progress).toBeLessThanOrEqual(1);
    }
  });

  it('上限レベルで打ち止めになる', () => {
    const r = levelFromTotalGp(Number.MAX_SAFE_INTEGER);
    expect(r.level).toBe(MAX_LEVEL);
    expect(r.neededForNext).toBe(0);
    expect(r.progress).toBe(1);
  });
});

describe('calculateGp', () => {
  it('全問正解・初回はボーナスと倍率が乗る', () => {
    const gp = calculateGp(result(), 0, true);
    // (8*4=32) + 精度20 + コンボ min(10, floor(8/3)*2=4) = 56 → ×1.5 = 84
    expect(gp.correctPoints).toBe(32);
    expect(gp.accuracyBonus).toBe(20);
    expect(gp.comboBonus).toBe(4);
    expect(gp.dailyMultiplier).toBe(1.5);
    expect(gp.total).toBe(84);
  });

  it('2 回目以降は倍率が乗らない', () => {
    const first = calculateGp(result(), 0, true);
    const second = calculateGp(result(), 0, false);
    expect(second.total).toBeLessThan(first.total);
    expect(second.dailyMultiplier).toBe(1);
  });

  it('精度ボーナスは段階的に決まる', () => {
    const perfect = calculateGp(result({ firstTryCorrect: 8 }), 0, false);
    const high = calculateGp(result({ firstTryCorrect: 7 }), 0, false);
    const mid = calculateGp(result({ firstTryCorrect: 6 }), 0, false);
    const low = calculateGp(result({ firstTryCorrect: 4 }), 0, false);
    expect(perfect.accuracyBonus).toBe(20);
    expect(high.accuracyBonus).toBe(4); // 7/8 = 87.5% → 75% 以上
    expect(mid.accuracyBonus).toBe(4);
    expect(low.accuracyBonus).toBe(0);
  });

  it('ストリークボーナスは 30 で頭打ち', () => {
    expect(calculateGp(result(), 30, false).streakBonus).toBe(30);
    expect(calculateGp(result(), 500, false).streakBonus).toBe(30);
  });

  it('コンボボーナスは 10 で頭打ち', () => {
    expect(calculateGp(result({ maxCombo: 100 }), 0, false).comboBonus).toBe(10);
  });

  it('新しく習得した語ぶんが加算される', () => {
    const gp = calculateGp(result({ newlyMastered: ['a', 'b', 'c'] }), 0, false);
    expect(gp.masteryBonus).toBe(15);
  });

  it('0 問でも例外にならない', () => {
    const gp = calculateGp(result({ total: 0, correct: 0, firstTryCorrect: 0, maxCombo: 0 }), 0, false);
    expect(gp.total).toBe(0);
    expect(Number.isNaN(gp.total)).toBe(false);
  });
});

describe('stageFor', () => {
  it('両方の条件を満たしてはじめて進化する', () => {
    // 語彙は足りているが日数が足りない
    expect(stageFor(1000, 0).index).toBe(0);
    // 日数は足りているが語彙が足りない
    expect(stageFor(0, 1000).index).toBe(0);
    // 両方満たす
    expect(stageFor(10, 2).index).toBe(1);
  });

  it('テーブルの各段階に到達できる', () => {
    for (const stage of GROWTH_STAGES) {
      expect(stageFor(stage.requiredWords, stage.requiredStudyDays).index).toBe(stage.index);
    }
  });

  it('片方だけ突出しても飛び級しない', () => {
    // 語彙は Stage6 相当だが日数は Stage2 相当
    expect(stageFor(700, 5).index).toBe(2);
  });
});

describe('stageProgress', () => {
  it('最終段階では次がない', () => {
    const last = GROWTH_STAGES[GROWTH_STAGES.length - 1]!;
    const p = stageProgress(last.requiredWords, last.requiredStudyDays);
    expect(p.next).toBeNull();
    expect(p.wordProgress).toBe(1);
    expect(p.wordsRemaining).toBe(0);
  });

  it('進捗は 0〜1 に収まり、残りは負にならない', () => {
    for (const [w, d] of [
      [0, 0],
      [5, 1],
      [39, 4],
      [250, 30],
      [10_000, 10_000],
    ] as const) {
      const p = stageProgress(w, d);
      expect(p.wordProgress).toBeGreaterThanOrEqual(0);
      expect(p.wordProgress).toBeLessThanOrEqual(1);
      expect(p.dayProgress).toBeGreaterThanOrEqual(0);
      expect(p.dayProgress).toBeLessThanOrEqual(1);
      expect(p.wordsRemaining).toBeGreaterThanOrEqual(0);
      expect(p.daysRemaining).toBeGreaterThanOrEqual(0);
    }
  });

  it('語彙だけ進んでいると日数側の進捗が遅れて見える', () => {
    const p = stageProgress(40, 2); // Stage1 到達済み、Stage2 は語彙のみ達成
    expect(p.current.index).toBe(1);
    expect(p.wordProgress).toBe(1);
    expect(p.dayProgress).toBeLessThan(1);
    expect(p.daysRemaining).toBe(3);
    expect(p.readyToEvolve).toBe(false);
  });

  it('両条件を満たすと readyToEvolve が立つ', () => {
    // Stage1 を表示中で、Stage2 の条件（40 語 / 5 日）を満たしている
    const p = stageProgress(40, 5, 1);
    expect(p.current.index).toBe(1);
    expect(p.next?.index).toBe(2);
    expect(p.readyToEvolve).toBe(true);
  });

  it('表示中の段階を渡すと、その次の段階への進捗を返す', () => {
    // 条件上は Stage2 相当だが、演出前なので表示は Stage1 のまま
    const shown = stageProgress(40, 5, 1);
    expect(shown.current.index).toBe(1);
    expect(shown.next?.index).toBe(2);

    // 表示が Stage2 に進めば、次は Stage3 を目指す
    const evolved = stageProgress(40, 5, 2);
    expect(evolved.current.index).toBe(2);
    expect(evolved.next?.index).toBe(3);
    expect(evolved.readyToEvolve).toBe(false);
  });

  it('表示段階が範囲外でも壊れない', () => {
    expect(stageProgress(0, 0, -5).current.index).toBe(0);
    expect(stageProgress(0, 0, 999).current.index).toBe(GROWTH_STAGES.length - 1);
    expect(stageProgress(0, 0, 999).next).toBeNull();
  });

  it('省略時は従来どおり条件から段階を導出する', () => {
    expect(stageProgress(40, 5).current.index).toBe(2);
  });

  it('最終段階では readyToEvolve が立たない', () => {
    const last = GROWTH_STAGES[GROWTH_STAGES.length - 1]!;
    expect(stageProgress(9999, 9999, last.index).readyToEvolve).toBe(false);
  });
});
