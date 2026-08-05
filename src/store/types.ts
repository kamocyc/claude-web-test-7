import type {
  CardId,
  CourseId,
  CardProgress,
  ChatMessage,
  Expression,
  ReminderUrgency,
  StreakState,
  TopicTag,
} from '@/domain/types';
import type { DayKey } from '@/domain/time';

export interface Settings {
  /** リマインド希望時刻。 */
  reminderHour: number;
  reminderMinute: number;
  notificationsEnabled: boolean;
  voiceEnabled: boolean;
  soundEnabled: boolean;
  /** 1 日に導入する新規カードの上限。 */
  dailyNewCardLimit: number;
  /** 1 レッスンに混ぜる文法問題の量。 */
  grammarFocus: GrammarFocus;
  reducedMotion: boolean;
}

/** 文法問題の比重。8 問中の文法問題数に対応する。 */
export type GrammarFocus = 'light' | 'standard' | 'heavy';

/** 1 日分の学習ログ。カレンダー表示と統計に使う。 */
export interface DailyLog {
  readonly day: DayKey;
  readonly lessons: number;
  readonly correct: number;
  readonly total: number;
  readonly gpEarned: number;
  readonly newCardsIntroduced: number;
}

/** 演出待ちのイベント。UI が消化して表示する。 */
export type PendingEvent =
  | { kind: 'levelUp'; level: number }
  | { kind: 'evolve'; stageIndex: number }
  | { kind: 'bondUp'; level: number; unlockIds: readonly string[] }
  | { kind: 'milestone'; days: number }
  | { kind: 'streakBreak' }
  | { kind: 'freezeUsed'; count: number }
  | { kind: 'freezeGranted' };

export interface CharacterState {
  mood: number;
  totalGp: number;
  bondXp: number;
  /** 現在の成長段階。語彙・日数から導出されるが、進化演出のために保持する。 */
  stageIndex: number;
  level: number;
  bondLevel: number;
  /** 未消費の育成ポイント。プレイヤーが「あげる」まで残る。 */
  pendingGp: number;
}

export interface DailyCounters {
  day: DayKey;
  chatBondXp: number;
  chatMood: number;
  petCount: number;
  newCardsIntroduced: number;
  lessonsCompleted: number;
}

export interface ReminderMemo {
  lastNotifiedUrgency: ReminderUrgency | null;
  lastNotifiedDay: DayKey | null;
  /** 文言の回転カウンタ。 */
  counter: number;
}

/** 永続化されるアプリ状態。 */
export interface PersistedState {
  /** 学習中の言語。カード ID の名前空間と一致する。 */
  courseId: CourseId;
  character: CharacterState;
  streak: StreakState;
  settings: Settings;
  progress: Record<CardId, CardProgress>;
  dailyLogs: DailyLog[];
  daily: DailyCounters;
  reminder: ReminderMemo;
  chatLog: ChatMessage[];
  /** セリフの回転カウンタ群。同じ文言の連続を避けるために保持する。 */
  counters: Record<string, number>;
  /** 通算の学習日数（＝ dailyLogs の日数）。成長段階の判定に使う。 */
  totalStudyDays: number;
  createdAt: number;
  lastOpenedAt: number;
  /** オンボーディングを完了したか。 */
  onboarded: boolean;
}

/** 実行時だけの状態（永続化しない）。 */
export interface EphemeralState {
  pendingEvents: PendingEvent[];
  /** ホームでルミが今しゃべっている内容。 */
  speech: { text: string; expression: Expression; at: number } | null;
  savedByFreeze: boolean;
  activeChatTopic: TopicTag | null;
}
