/**
 * SM-2 lite — 間隔反復スケジューラ。
 *
 * オリジナルの SM-2 から 6 段階の自己評価を廃し、正誤の 2 値に単純化している。
 * 学習ゲームでは「どれくらい覚えていたか」を毎問申告させる摩擦のほうが害が大きいため。
 */

import type { Card, CardProgress, CardStage } from './types';
import { MS_PER_DAY } from './time';

export const MIN_EASE = 1.3;
export const MAX_EASE = 2.8;
export const INITIAL_EASE = 2.3;

/** `mastered` と判定する間隔（日）の下限。 */
export const MASTERY_INTERVAL_DAYS = 21;
/** `mastered` と判定する連続正解数の下限。 */
export const MASTERY_CORRECT_STREAK = 3;

/** 未学習カードの初期進捗を作る。 */
export function createProgress(cardId: string): CardProgress {
  return {
    cardId,
    stage: 'new',
    ease: INITIAL_EASE,
    intervalDays: 0,
    dueAt: 0,
    correctStreak: 0,
    lapses: 0,
    reviewCount: 0,
    lastReviewedAt: null,
  };
}

function clampEase(ease: number): number {
  return Math.min(MAX_EASE, Math.max(MIN_EASE, Number(ease.toFixed(3))));
}

function nextStage(interval: number, correctStreak: number): CardStage {
  if (interval >= MASTERY_INTERVAL_DAYS && correctStreak >= MASTERY_CORRECT_STREAK) {
    return 'mastered';
  }
  return interval >= 1 ? 'review' : 'learning';
}

/**
 * 1 回の回答を進捗に反映する。
 *
 * @param progress 現在の進捗
 * @param correct  正解したか
 * @param now      回答時刻（epoch ms）
 */
export function review(progress: CardProgress, correct: boolean, now: number): CardProgress {
  if (!correct) {
    // 誤答: 学習段階へ降格し、同一セッション内で再出題されるよう dueAt を現在にする。
    const wasLearned = progress.stage === 'review' || progress.stage === 'mastered';
    return {
      ...progress,
      stage: 'learning',
      ease: clampEase(progress.ease - 0.2),
      intervalDays: 0,
      dueAt: now,
      correctStreak: 0,
      lapses: progress.lapses + (wasLearned ? 1 : 0),
      reviewCount: progress.reviewCount + 1,
      lastReviewedAt: now,
    };
  }

  const correctStreak = progress.correctStreak + 1;
  let intervalDays: number;
  if (progress.intervalDays <= 0) {
    intervalDays = 1;
  } else if (progress.intervalDays === 1) {
    intervalDays = 3;
  } else {
    intervalDays = Math.max(1, Math.round(progress.intervalDays * progress.ease));
  }

  // 間隔が伸びすぎると事実上の出題停止になるため上限を設ける。
  intervalDays = Math.min(intervalDays, 180);

  return {
    ...progress,
    stage: nextStage(intervalDays, correctStreak),
    ease: clampEase(progress.ease + 0.05),
    intervalDays,
    dueAt: now + intervalDays * MS_PER_DAY,
    correctStreak,
    reviewCount: progress.reviewCount + 1,
    lastReviewedAt: now,
  };
}

/**
 * チャットでフレーズを使ったときの軽い強化。
 * 正式なレビューではないので stage は変えず、次回出題を少し後ろへずらすだけ。
 */
export function reinforce(progress: CardProgress, now: number): CardProgress {
  if (progress.stage === 'new' || progress.intervalDays <= 0) return progress;
  const intervalDays = Math.min(180, Math.round(progress.intervalDays * 1.2));
  return {
    ...progress,
    intervalDays,
    dueAt: now + intervalDays * MS_PER_DAY,
    lastReviewedAt: now,
  };
}

/** 期限が来ている（＝復習すべき）カードか。 */
export function isDue(progress: CardProgress, now: number): boolean {
  return progress.stage !== 'new' && progress.dueAt <= now;
}

export function countMastered(progressById: ReadonlyMap<string, CardProgress>): number {
  let n = 0;
  for (const p of progressById.values()) {
    if (p.stage === 'mastered') n += 1;
  }
  return n;
}

/** 学習に着手済み（`new` 以外）のカード数。 */
export function countSeen(progressById: ReadonlyMap<string, CardProgress>): number {
  let n = 0;
  for (const p of progressById.values()) {
    if (p.stage !== 'new') n += 1;
  }
  return n;
}

export function countDue(progressById: ReadonlyMap<string, CardProgress>, now: number): number {
  let n = 0;
  for (const p of progressById.values()) {
    if (isDue(p, now)) n += 1;
  }
  return n;
}

/** 記憶の定着度（0〜1）。UI のメーター表示に使う。 */
export function retentionOf(progress: CardProgress): number {
  if (progress.stage === 'new') return 0;
  if (progress.stage === 'mastered') return 1;
  const byInterval = Math.min(1, progress.intervalDays / MASTERY_INTERVAL_DAYS);
  const byStreak = Math.min(1, progress.correctStreak / MASTERY_CORRECT_STREAK);
  return Number(((byInterval * 0.65 + byStreak * 0.35) * 0.95).toFixed(3));
}

/** デッキ全体の定着度の平均。 */
export function overallRetention(
  cards: readonly Card[],
  progressById: ReadonlyMap<string, CardProgress>,
): number {
  if (cards.length === 0) return 0;
  let sum = 0;
  for (const card of cards) {
    const p = progressById.get(card.id);
    sum += p ? retentionOf(p) : 0;
  }
  return sum / cards.length;
}
