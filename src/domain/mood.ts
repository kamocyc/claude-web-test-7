/**
 * 機嫌（Mood）。0〜100。
 *
 * 学習すれば上がり、放置すれば下がる。表情とセリフのトーンを決める唯一の値であり、
 * 「サボるとこの子が寂しがる」という本作の中心的な圧力を担う。
 */

import type { Expression, MoodBand } from './types';

export const MOOD_MAX = 100;
export const MOOD_INITIAL = 70;

/** 未学習 1 日あたりの減衰量。 */
export const DECAY_PER_IDLE_DAY = 22;
/** ストリークが途切れたときの追加ダメージ。 */
export const STREAK_BREAK_PENALTY = 25;
/** 1 日にチャットで得られる機嫌の上限。 */
export const DAILY_CHAT_MOOD_CAP = 12;

export function clampMood(v: number): number {
  return Math.min(MOOD_MAX, Math.max(0, Math.round(v)));
}

export function moodBand(mood: number): MoodBand {
  if (mood >= 85) return 'radiant';
  if (mood >= 65) return 'happy';
  if (mood >= 45) return 'neutral';
  if (mood >= 25) return 'lonely';
  return 'sad';
}

/**
 * 機嫌に対応する既定の表情。イベント演出時はこれを上書きする。
 * `MoodBand` の 5 値はいずれも `Expression` の部分集合になっている。
 */
export function expressionFor(mood: number): Expression {
  return moodBand(mood);
}

const BAND_LABEL: Record<MoodBand, string> = {
  radiant: 'ごきげん',
  happy: 'うれしい',
  neutral: 'ふつう',
  lonely: 'さみしい',
  sad: 'しょんぼり',
};

export function moodLabel(mood: number): string {
  return BAND_LABEL[moodBand(mood)];
}

/** 放置日数ぶんの減衰を適用する。起動時に 1 度だけ呼ぶ。 */
export function applyIdleDecay(mood: number, idleDays: number): number {
  if (idleDays <= 0) return clampMood(mood);
  return clampMood(mood - idleDays * DECAY_PER_IDLE_DAY);
}

/** 機嫌が上がる行動。 */
export type MoodEvent =
  | { kind: 'study'; isFirstToday: boolean; streak: number }
  | { kind: 'feed' }
  | { kind: 'chat' }
  | { kind: 'pet' }
  | { kind: 'streakBreak' };

export function moodDeltaFor(event: MoodEvent): number {
  switch (event.kind) {
    case 'study':
      if (!event.isFirstToday) return 2;
      return 18 + Math.min(event.streak, 10);
    case 'feed':
      return 6;
    case 'chat':
      return 4;
    case 'pet':
      return 1;
    case 'streakBreak':
      return -STREAK_BREAK_PENALTY;
  }
}
