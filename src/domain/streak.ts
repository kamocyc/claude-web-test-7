/**
 * ストリーク（連続学習日数）と、ストリークフリーズによる救済。
 *
 * フリーズは「1 日サボっても連続が切れない」保険。7 日ごとに 1 個付与され、
 * 最大 2 個まで持てる。未学習日が発生した際に自動で 1 個消費される。
 * 消費したことはルミが報告し、「守ってもらった」という物語に変換する。
 */

import type { StreakState } from './types';
import { addDays, daysBetween, type DayKey } from './time';

export const MAX_FREEZES = 2;
/** フリーズ 1 個を付与するのに必要な累計学習日数の間隔。 */
export const FREEZE_GRANT_INTERVAL = 7;

export function initialStreak(): StreakState {
  return {
    current: 0,
    longest: 0,
    lastStudyDay: null,
    freezes: 1,
    lastFreezeGrantAtDays: 0,
  };
}

export interface StreakSyncResult {
  readonly streak: StreakState;
  /** ストリークが途切れたか。 */
  readonly broken: boolean;
  /** フリーズを消費して救済した日数。 */
  readonly freezesUsed: number;
}

/**
 * 現在日時に対してストリークを「同期」する。学習していない日をまたいだぶんを精算する。
 * アプリ起動時に呼ぶ。冪等（同じ today で何度呼んでも結果は変わらない）。
 */
export function syncStreak(streak: StreakState, today: DayKey): StreakSyncResult {
  if (streak.lastStudyDay === null) {
    return { streak, broken: false, freezesUsed: 0 };
  }

  const gap = daysBetween(streak.lastStudyDay, today);
  // gap <= 1 は「今日学習済み」か「昨日学習した（今日はまだ猶予中）」。
  if (gap <= 1) {
    return { streak, broken: false, freezesUsed: 0 };
  }

  // 空白日数 = gap - 1（today はまだ終わっていないので数えない）。
  const missedDays = gap - 1;
  const freezesUsed = Math.min(streak.freezes, missedDays);
  const unsavedDays = missedDays - freezesUsed;

  if (unsavedDays > 0) {
    return {
      streak: {
        ...streak,
        current: 0,
        freezes: streak.freezes - freezesUsed,
        // 途切れたので基準日をリセット。次の学習が 1 日目になる。
        lastStudyDay: null,
      },
      broken: true,
      freezesUsed,
    };
  }

  // 全欠席日をフリーズで埋めた。連続は維持され、基準日を昨日へ繰り上げる。
  return {
    streak: {
      ...streak,
      freezes: streak.freezes - freezesUsed,
      lastStudyDay: addDays(today, -1),
    },
    broken: false,
    freezesUsed,
  };
}

export interface StudyRecordResult {
  readonly streak: StreakState;
  /** その日はじめての学習だったか。 */
  readonly isFirstToday: boolean;
  /** 新しくフリーズを獲得したか。 */
  readonly freezeGranted: boolean;
}

/**
 * レッスン完了を記録する。`syncStreak` の後に呼ぶこと。
 *
 * @param totalStudyDays 記録後の通算学習日数（フリーズ付与判定に使う）
 */
export function recordStudy(
  streak: StreakState,
  today: DayKey,
  totalStudyDays: number,
): StudyRecordResult {
  if (streak.lastStudyDay === today) {
    return { streak, isFirstToday: false, freezeGranted: false };
  }

  const continues = streak.lastStudyDay !== null && daysBetween(streak.lastStudyDay, today) === 1;
  const current = continues ? streak.current + 1 : 1;

  // 通算学習日数が FREEZE_GRANT_INTERVAL の倍数を跨いだらフリーズを 1 個付与。
  const grantThreshold = streak.lastFreezeGrantAtDays + FREEZE_GRANT_INTERVAL;
  const shouldGrant = totalStudyDays >= grantThreshold && streak.freezes < MAX_FREEZES;

  return {
    streak: {
      current,
      longest: Math.max(streak.longest, current),
      lastStudyDay: today,
      freezes: shouldGrant ? streak.freezes + 1 : streak.freezes,
      lastFreezeGrantAtDays: shouldGrant ? grantThreshold : streak.lastFreezeGrantAtDays,
    },
    isFirstToday: true,
    freezeGranted: shouldGrant,
  };
}

/** 今日すでに学習したか。 */
export function hasStudiedToday(streak: StreakState, today: DayKey): boolean {
  return streak.lastStudyDay === today;
}

/**
 * 今この瞬間に失うおそれのあるストリーク日数。
 * 今日学習済みなら 0（失うものはない）。
 */
export function streakAtRisk(streak: StreakState, today: DayKey): number {
  if (hasStudiedToday(streak, today)) return 0;
  if (streak.lastStudyDay === null) return 0;
  return daysBetween(streak.lastStudyDay, today) === 1 ? streak.current : 0;
}

/** ストリークの節目（お祝い演出を出す日数）。 */
export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365] as const;

export function isMilestone(days: number): boolean {
  return (STREAK_MILESTONES as readonly number[]).includes(days);
}
