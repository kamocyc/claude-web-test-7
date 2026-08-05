import { MOOD_INITIAL } from '@/domain/mood';
import { initialStreak } from '@/domain/streak';
import { dayKeyOf } from '@/domain/time';
import { DEFAULT_COURSE_ID } from '@/data/courses';
import type { DailyCounters, PersistedState, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  reminderHour: 20,
  reminderMinute: 0,
  notificationsEnabled: false,
  voiceEnabled: true,
  soundEnabled: true,
  dailyNewCardLimit: 10,
  grammarFocus: 'standard',
  reducedMotion: false,
};

export function emptyDailyCounters(day: string): DailyCounters {
  return {
    day,
    chatBondXp: 0,
    chatMood: 0,
    petCount: 0,
    newCardsIntroduced: 0,
    lessonsCompleted: 0,
  };
}

export function createInitialState(now = Date.now()): PersistedState {
  const day = dayKeyOf(now);
  return {
    courseId: DEFAULT_COURSE_ID,
    character: {
      mood: MOOD_INITIAL,
      totalGp: 0,
      bondXp: 0,
      stageIndex: 0,
      level: 1,
      bondLevel: 1,
      pendingGp: 0,
    },
    streak: initialStreak(),
    settings: { ...DEFAULT_SETTINGS },
    progress: {},
    dailyLogs: [],
    daily: emptyDailyCounters(day),
    reminder: { lastNotifiedUrgency: null, lastNotifiedDay: null, counter: 0 },
    chatLog: [],
    counters: {},
    totalStudyDays: 0,
    createdAt: now,
    lastOpenedAt: now,
    onboarded: false,
  };
}
