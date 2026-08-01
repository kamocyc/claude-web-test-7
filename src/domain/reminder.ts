/**
 * リマインドの緊急度判定。
 *
 * 本作のリマインドは「通知バッジ」ではなく「キャラクターの発話」である。
 * ストリークが切れるまでの残り時間に応じて、ルミの表情とセリフが段階的に切迫していく。
 * この関数はその段階（urgency）だけを決める純粋関数で、文言の選択は
 * `data/reminderLines.ts` が担当する。
 */

import type { Expression, ReminderState, ReminderUrgency, StreakState } from './types';
import { MS_PER_MINUTE, dayKeyOf, rolloverAfter, todayAt } from './time';
import { hasStudiedToday, streakAtRisk } from './streak';

/** `urgent` に切り替わる時刻（ローカル時間・時）。 */
export const URGENT_HOUR = 23;
/** 残りこの分数を切ったら `lastCall`。 */
export const LAST_CALL_MINUTES = 20;
/** 残りこの分数を切ったら（時刻に関わらず）`urgent`。 */
export const URGENT_MINUTES = 60;

export interface ReminderInput {
  readonly streak: StreakState;
  /** リマインド希望時刻（0〜23 時）。 */
  readonly reminderHour: number;
  readonly reminderMinute: number;
  readonly now: number;
  /**
   * 直近の同期でフリーズによる救済が起きたか。
   * 起きていれば「守っておいたよ」報告を最優先で出す。
   */
  readonly savedByFreeze?: boolean;
}

const EXPRESSION_BY_URGENCY: Record<ReminderUrgency, Expression> = {
  none: 'happy',
  gentle: 'happy',
  urgent: 'pleading',
  lastCall: 'sad',
  saved: 'shy',
};

/**
 * 現在時刻におけるリマインド状態を評価する。
 * UI からは 30 秒間隔で呼ばれる想定なので、副作用を持たせないこと。
 */
export function evaluateReminder(input: ReminderInput): ReminderState {
  const { streak, reminderHour, reminderMinute, now, savedByFreeze } = input;
  const today = dayKeyOf(now);
  const msUntilRollover = Math.max(0, rolloverAfter(now) - now);
  const atRisk = streakAtRisk(streak, today);

  if (savedByFreeze) {
    return {
      urgency: 'saved',
      msUntilRollover,
      streakAtRisk: atRisk,
      expression: EXPRESSION_BY_URGENCY.saved,
    };
  }

  if (hasStudiedToday(streak, today)) {
    return {
      urgency: 'none',
      msUntilRollover,
      streakAtRisk: 0,
      expression: EXPRESSION_BY_URGENCY.none,
    };
  }

  const minutesLeft = msUntilRollover / MS_PER_MINUTE;
  let urgency: ReminderUrgency = 'none';

  if (minutesLeft <= LAST_CALL_MINUTES) {
    urgency = 'lastCall';
  } else if (minutesLeft <= URGENT_MINUTES || now >= todayAt(now, URGENT_HOUR)) {
    urgency = 'urgent';
  } else if (now >= todayAt(now, reminderHour, reminderMinute)) {
    urgency = 'gentle';
  }

  return {
    urgency,
    msUntilRollover,
    streakAtRisk: atRisk,
    expression: EXPRESSION_BY_URGENCY[urgency],
  };
}

/** 緊急度の強さ順（低→高）。1 日 1 回制限の比較に使う。 */
const URGENCY_RANK: Record<ReminderUrgency, number> = {
  none: 0,
  saved: 1,
  gentle: 2,
  urgent: 3,
  lastCall: 4,
};

export function urgencyRank(u: ReminderUrgency): number {
  return URGENCY_RANK[u];
}

/**
 * OS 通知を出すべきか判定する。
 * 同じ学習日のうちに同じ（またはより弱い）緊急度で二重に通知しないようにする。
 */
export function shouldNotify(
  urgency: ReminderUrgency,
  lastNotifiedUrgency: ReminderUrgency | null,
  lastNotifiedDay: string | null,
  today: string,
): boolean {
  if (urgency === 'none') return false;
  if (lastNotifiedDay !== today) return true;
  if (lastNotifiedUrgency === null) return true;
  return urgencyRank(urgency) > urgencyRank(lastNotifiedUrgency);
}
