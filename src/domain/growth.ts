/**
 * 育成ポイント（GP）・レベル・成長段階。
 *
 * 設計方針:
 *  - GP はレッスン完了時に「在庫」として貯まり、プレイヤーが能動的にルミへ与える。
 *    自動加算にしないのは、与える瞬間を演出の山場にするため。
 *  - 成長段階は「語彙数 AND 学習日数」で決まる。詰め込みでも惰性でも進化しない。
 */

import type { GrowthStage, LessonResult } from './types';

export const MAX_LEVEL = 60;

/** 成長段階テーブル。index 昇順であることが前提。 */
export const GROWTH_STAGES: readonly GrowthStage[] = [
  { index: 0, name: 'コトダマのたね', caption: 'まだ眠っている、ことばの種。', requiredWords: 0, requiredStudyDays: 0 },
  { index: 1, name: 'ふたば', caption: 'ちいさな芽が出て、目が生まれた。', requiredWords: 10, requiredStudyDays: 2 },
  { index: 2, name: 'ちいさなルミ', caption: '手足としっぽ。よちよち歩きはじめた。', requiredWords: 40, requiredStudyDays: 5 },
  { index: 3, name: 'げんきルミ', caption: '耳がぴんと立って、よく喋るように。', requiredWords: 100, requiredStudyDays: 12 },
  { index: 4, name: 'かしこルミ', caption: 'めがねをかけて、むずかしい話もできる。', requiredWords: 220, requiredStudyDays: 25 },
  { index: 5, name: 'ことだまルミ', caption: '文字のオーラをまとう、ことばの守り手。', requiredWords: 400, requiredStudyDays: 45 },
  { index: 6, name: 'ルミナ', caption: '光の翼。きみのことばが、この子を輝かせた。', requiredWords: 700, requiredStudyDays: 80 },
] as const;

/** レベル `n` に上がるために必要な GP。 */
export function requiredForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(60 + 40 * Math.pow(level - 1, 1.35));
}

/** 累計 GP からレベルと、そのレベル内の進捗を求める。 */
export function levelFromTotalGp(totalGp: number): {
  level: number;
  intoLevel: number;
  neededForNext: number;
  progress: number;
} {
  let level = 1;
  let remaining = Math.max(0, totalGp);
  while (level < MAX_LEVEL) {
    const need = requiredForLevel(level + 1);
    if (remaining < need) break;
    remaining -= need;
    level += 1;
  }
  const neededForNext = level >= MAX_LEVEL ? 0 : requiredForLevel(level + 1);
  return {
    level,
    intoLevel: remaining,
    neededForNext,
    progress: neededForNext === 0 ? 1 : remaining / neededForNext,
  };
}

export interface GpBreakdown {
  readonly correctPoints: number;
  readonly accuracyBonus: number;
  readonly masteryBonus: number;
  readonly streakBonus: number;
  readonly comboBonus: number;
  /** デイリー初回倍率（1.5 または 1）。 */
  readonly dailyMultiplier: number;
  readonly total: number;
}

/**
 * レッスン結果から獲得 GP を計算する。内訳も返し、結果画面でそのまま表示する。
 *
 * @param result       レッスン結果
 * @param streak       付与時点の連続学習日数
 * @param isFirstToday その日 1 回目のレッスンか
 */
export function calculateGp(
  result: LessonResult,
  streak: number,
  isFirstToday: boolean,
): GpBreakdown {
  const correctPoints = result.correct * 4;

  const accuracy = result.total === 0 ? 0 : result.firstTryCorrect / result.total;
  let accuracyBonus = 0;
  if (accuracy >= 1) accuracyBonus = 20;
  else if (accuracy >= 0.9) accuracyBonus = 10;
  else if (accuracy >= 0.75) accuracyBonus = 4;

  const masteryBonus = result.newlyMastered.length * 5;
  const streakBonus = Math.min(streak, 30);
  const comboBonus = Math.min(10, Math.floor(result.maxCombo / 3) * 2);
  const dailyMultiplier = isFirstToday ? 1.5 : 1;

  const subtotal = correctPoints + accuracyBonus + masteryBonus + streakBonus + comboBonus;

  return {
    correctPoints,
    accuracyBonus,
    masteryBonus,
    streakBonus,
    comboBonus,
    dailyMultiplier,
    total: Math.floor(subtotal * dailyMultiplier),
  };
}

/** 語彙数と学習日数から、到達している成長段階を求める。 */
export function stageFor(masteredWords: number, studyDays: number): GrowthStage {
  let reached = GROWTH_STAGES[0]!;
  for (const stage of GROWTH_STAGES) {
    if (masteredWords >= stage.requiredWords && studyDays >= stage.requiredStudyDays) {
      reached = stage;
    } else {
      break;
    }
  }
  return reached;
}

export interface StageProgress {
  readonly current: GrowthStage;
  readonly next: GrowthStage | null;
  /** 次段階までの語彙の進捗（0〜1）。 */
  readonly wordProgress: number;
  /** 次段階までの学習日数の進捗（0〜1）。 */
  readonly dayProgress: number;
  readonly wordsRemaining: number;
  readonly daysRemaining: number;
  /** 次段階の条件を満たしており、あとは GP を与えるだけの状態か。 */
  readonly readyToEvolve: boolean;
}

/**
 * 次の成長段階までの進捗を、語彙・日数の 2 軸で返す。
 *
 * @param displayedStageIndex
 *   現在「表示されている」段階。進化演出は GP 付与時に起こるため、
 *   条件を満たしていても演出前は前の段階のままになる。UI の表示と
 *   進捗計算がずれないよう、呼び出し側が表示中の段階を渡せるようにしている。
 *   省略時は条件から導出した段階を使う。
 */
export function stageProgress(
  masteredWords: number,
  studyDays: number,
  displayedStageIndex?: number,
): StageProgress {
  const derived = stageFor(masteredWords, studyDays);
  const current =
    displayedStageIndex === undefined
      ? derived
      : (GROWTH_STAGES[clampStageIndex(displayedStageIndex)] ?? derived);
  const next = GROWTH_STAGES[current.index + 1] ?? null;

  if (!next) {
    return {
      current,
      next: null,
      wordProgress: 1,
      dayProgress: 1,
      wordsRemaining: 0,
      daysRemaining: 0,
      readyToEvolve: false,
    };
  }

  const wordSpan = next.requiredWords - current.requiredWords;
  const daySpan = next.requiredStudyDays - current.requiredStudyDays;

  return {
    current,
    next,
    wordProgress: clamp01(
      wordSpan === 0 ? 1 : (masteredWords - current.requiredWords) / wordSpan,
    ),
    dayProgress: clamp01(daySpan === 0 ? 1 : (studyDays - current.requiredStudyDays) / daySpan),
    wordsRemaining: Math.max(0, next.requiredWords - masteredWords),
    daysRemaining: Math.max(0, next.requiredStudyDays - studyDays),
    readyToEvolve:
      masteredWords >= next.requiredWords && studyDays >= next.requiredStudyDays,
  };
}

function clampStageIndex(index: number): number {
  return Math.min(GROWTH_STAGES.length - 1, Math.max(0, Math.floor(index)));
}

function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.min(1, Math.max(0, v));
}
