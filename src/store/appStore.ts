/**
 * アプリケーションストア。
 *
 * ドメイン層の純粋関数を組み合わせて状態遷移を行う唯一の場所。
 * ここに計算式を直接書かないこと（式は domain/ にあり、テストされている）。
 */

import { create } from 'zustand';
import type {
  AnswerRecord,
  Card,
  CardId,
  CardProgress,
  ChatMessage,
  CourseId,
  Expression,
  LessonResult,
  TopicTag,
} from '@/domain/types';
import { cardById, cardsFor } from '@/data/deck';
import { courseMetaOf } from '@/data/courses';
import { CHAT_TOPICS, unlocksAt } from '@/data/unlocks';
import * as srs from '@/domain/srs';
import * as growth from '@/domain/growth';
import * as bond from '@/domain/bond';
import * as mood from '@/domain/mood';
import * as streakDomain from '@/domain/streak';
import * as chatDomain from '@/domain/chat';
import { scoreLesson } from '@/domain/lesson';
import { dayKeyOf, daysBetween } from '@/domain/time';
import {
  afterLessonLine,
  evolveLine,
  feedLine,
  freezeUsedLine,
  idleLine,
  levelUpLine,
  milestoneLine,
  petLine,
  streakBreakLine,
} from '@/data/characterLines';
import { buildPromptText, greetingLine, selectReply } from '@/data/chatScripts';
import * as storage from '@/services/storage';
import { createInitialState, emptyDailyCounters } from './initial';
import type {
  DailyLog,
  EphemeralState,
  PendingEvent,
  PersistedState,
  Settings,
} from './types';

export interface FeedOutcome {
  readonly gpGiven: number;
  readonly bondXpGained: number;
}

export interface AppStore extends PersistedState, EphemeralState {
  // ---- ライフサイクル ----
  /** 起動時に呼ぶ。放置減衰・ストリーク精算・日次カウンタのリセットを行う。 */
  boot: (now?: number) => void;
  reset: () => void;

  // ---- 設定 ----
  updateSettings: (patch: Partial<Settings>) => void;
  /** 学習対象言語を切り替える。進捗は言語ごとに独立して残る。 */
  setCourse: (courseId: CourseId) => void;
  completeOnboarding: () => void;

  // ---- 学習 ----
  /**
   * レッスン完了を記録し、GP を在庫に積む。
   * 結果画面がそのまま表示できるよう、GP の内訳も返す（再計算させない）。
   */
  completeLesson: (input: {
    answers: readonly AnswerRecord[];
    cardIds: readonly CardId[];
    durationMs: number;
    now?: number;
  }) => { result: LessonResult; breakdown: growth.GpBreakdown; streakAfter: number };

  // ---- 育成 ----
  /** 在庫の GP をルミに与える。 */
  feed: (now?: number) => FeedOutcome;
  pet: (now?: number) => boolean;

  // ---- チャット ----
  openChat: (topic: TopicTag, now?: number) => void;
  sendChat: (text: string, now?: number) => void;
  clearChatLog: () => void;

  // ---- 演出 ----
  consumeEvent: () => PendingEvent | null;
  say: (text: string, expression: Expression, now?: number) => void;
  markFreezeAcknowledged: () => void;

  // ---- 導出値 ----
  progressMap: () => ReadonlyMap<CardId, CardProgress>;
  masteredCount: () => number;
  dueCount: (now?: number) => number;
  availableTopics: () => { topic: (typeof CHAT_TOPICS)[number]; unlocked: boolean; reason: string }[];
}

/** カウンタを 1 進めて返す。セリフの重複を避けるために使う。 */
function bump(counters: Record<string, number>, key: string): number {
  const next = (counters[key] ?? 0) + 1;
  counters[key] = next;
  return next;
}

function toMap(progress: Record<CardId, CardProgress>): Map<CardId, CardProgress> {
  return new Map(Object.entries(progress));
}

const persistedKeys: (keyof PersistedState)[] = [
  'courseId',
  'character',
  'streak',
  'settings',
  'progress',
  'dailyLogs',
  'daily',
  'reminder',
  'chatLog',
  'counters',
  'totalStudyDays',
  'createdAt',
  'lastOpenedAt',
  'onboarded',
];

function pickPersisted(state: AppStore): PersistedState {
  const out = {} as Record<string, unknown>;
  for (const key of persistedKeys) out[key] = state[key];
  return out as unknown as PersistedState;
}

/** チャットログは無限に伸びるので上限を設ける。 */
const CHAT_LOG_LIMIT = 200;

const initialEphemeral: EphemeralState = {
  pendingEvents: [],
  speech: null,
  savedByFreeze: false,
  activeChatTopic: null,
};

export const useAppStore = create<AppStore>((set, get) => ({
  ...storage.load<PersistedState>(createInitialState()),
  ...initialEphemeral,

  boot: (now = Date.now()) => {
    set((state) => {
      const today = dayKeyOf(now);
      const events: PendingEvent[] = [];
      const counters = { ...state.counters };

      // 1. 放置ぶんの機嫌減衰。最後に開いた日ではなく、最後に学習した日を基準にする。
      const lastStudy = state.streak.lastStudyDay;
      const idleDays = lastStudy ? Math.max(0, daysBetween(lastStudy, today) - 1) : 0;
      let nextMood = mood.applyIdleDecay(state.character.mood, idleDays);

      // 2. ストリークの精算。
      const sync = streakDomain.syncStreak(state.streak, today);
      let savedByFreeze = false;
      if (sync.freezesUsed > 0) {
        events.push({ kind: 'freezeUsed', count: sync.freezesUsed });
        savedByFreeze = true;
      }
      if (sync.broken && state.streak.current > 0) {
        nextMood = mood.clampMood(nextMood + mood.moodDeltaFor({ kind: 'streakBreak' }));
        events.push({ kind: 'streakBreak' });
      }

      // 3. 日付が変わっていたら日次カウンタをリセット。
      const daily = state.daily.day === today ? state.daily : emptyDailyCounters(today);

      // 4. 挨拶。イベントがあるならそちらを優先するので、ここでは待機セリフのみ。
      const band = mood.moodBand(nextMood);
      const line =
        events.length > 0
          ? sync.broken
            ? streakBreakLine(bump(counters, 'streakBreak'))
            : freezeUsedLine(sync.freezesUsed)
          : idleLine(band, bump(counters, `idle:${band}`));

      return {
        character: { ...state.character, mood: nextMood },
        streak: sync.streak,
        daily,
        counters,
        lastOpenedAt: now,
        pendingEvents: [...state.pendingEvents, ...events],
        savedByFreeze,
        speech: { text: line.text, expression: line.expression, at: now },
      };
    });
    persist(get());
  },

  reset: () => {
    storage.clear();
    set({ ...createInitialState(), ...initialEphemeral });
  },

  updateSettings: (patch) => {
    set((state) => ({ settings: { ...state.settings, ...patch } }));
    persist(get());
  },

  /**
   * 学習対象言語を切り替える。
   *
   * 進捗はカード ID に言語の名前空間が入っているため、切り替えても
   * 消えずに残り、戻ってくれば続きから再開できる。
   * 一方でチャットの文脈は言語をまたぐと意味が通らないので、ここで畳む。
   */
  setCourse: (courseId) => {
    if (get().courseId === courseId) return;
    set({ courseId, activeChatTopic: null });
    persist(get());
  },

  completeOnboarding: () => {
    set({ onboarded: true });
    persist(get());
  },

  completeLesson: ({ answers, cardIds, durationMs, now = Date.now() }) => {
    const today = dayKeyOf(now);
    const state = get();

    // --- SRS の更新 ---
    const progress = { ...state.progress };
    const newlyMastered: CardId[] = [];
    const newlyIntroduced: CardId[] = [];

    for (const id of cardIds) {
      if (!progress[id] || progress[id]!.stage === 'new') newlyIntroduced.push(id);
    }

    for (const answer of answers) {
      const before = progress[answer.cardId] ?? srs.createProgress(answer.cardId);
      const after = srs.review(before, answer.correct, now);
      if (before.stage !== 'mastered' && after.stage === 'mastered') {
        newlyMastered.push(answer.cardId);
      }
      progress[answer.cardId] = after;
    }

    const result = scoreLesson({
      answers,
      uniqueCardCount: cardIds.length,
      durationMs,
      newlyMastered,
      newlyIntroduced,
    });

    // --- ストリーク ---
    const isNewStudyDay = state.streak.lastStudyDay !== today;
    const totalStudyDays = state.totalStudyDays + (isNewStudyDay ? 1 : 0);
    const record = streakDomain.recordStudy(state.streak, today, totalStudyDays);

    // --- GP（在庫に積むだけ。付与は feed で行う） ---
    const gp = growth.calculateGp(result, record.streak.current, record.isFirstToday);

    // --- 機嫌 ---
    const counters = { ...state.counters };
    let nextMood = mood.clampMood(
      state.character.mood +
        mood.moodDeltaFor({
          kind: 'study',
          isFirstToday: record.isFirstToday,
          streak: record.streak.current,
        }),
    );

    // --- 親愛度 ---
    let bondXp = state.character.bondXp;
    if (record.isFirstToday) {
      bondXp += bond.bondXpFor({ kind: 'dailyStudy', streak: record.streak.current });
    }
    if (result.total > 0 && result.firstTryCorrect === result.total) {
      bondXp += bond.bondXpFor({ kind: 'perfectLesson' });
    }

    const events: PendingEvent[] = [];
    const bondStatus = bond.bondFromTotalXp(bondXp);
    if (bondStatus.level > state.character.bondLevel) {
      events.push({
        kind: 'bondUp',
        level: bondStatus.level,
        unlockIds: unlocksAt(bondStatus.level).map((u) => u.id),
      });
    }

    if (record.freezeGranted) events.push({ kind: 'freezeGranted' });
    if (record.isFirstToday && streakDomain.isMilestone(record.streak.current)) {
      events.push({ kind: 'milestone', days: record.streak.current });
      const line = milestoneLine(record.streak.current, bump(counters, 'milestone'));
      nextMood = mood.clampMood(nextMood + 4);
      void line;
    }

    // --- 日次ログ ---
    const dailyLogs = upsertDailyLog(state.dailyLogs, {
      day: today,
      lessons: 1,
      correct: result.correct,
      total: answers.length,
      gpEarned: gp.total,
      newCardsIntroduced: newlyIntroduced.length,
    });

    const daily = state.daily.day === today ? state.daily : emptyDailyCounters(today);

    const accuracy = result.total === 0 ? 0 : result.firstTryCorrect / result.total;
    const line = afterLessonLine(accuracy, bump(counters, 'afterLesson'));

    set({
      progress,
      streak: record.streak,
      totalStudyDays,
      dailyLogs,
      daily: {
        ...daily,
        newCardsIntroduced: daily.newCardsIntroduced + newlyIntroduced.length,
        lessonsCompleted: daily.lessonsCompleted + 1,
      },
      character: {
        ...state.character,
        mood: nextMood,
        bondXp,
        bondLevel: bondStatus.level,
        pendingGp: state.character.pendingGp + gp.total,
      },
      counters,
      pendingEvents: [...state.pendingEvents, ...events],
      savedByFreeze: false,
      speech: { text: line.text, expression: line.expression, at: now },
    });

    persist(get());
    return { result, breakdown: gp, streakAfter: record.streak.current };
  },

  feed: (now = Date.now()) => {
    const state = get();
    const gpGiven = state.character.pendingGp;
    if (gpGiven <= 0) return { gpGiven: 0, bondXpGained: 0 };

    const counters = { ...state.counters };
    const totalGp = state.character.totalGp + gpGiven;
    const levelInfo = growth.levelFromTotalGp(totalGp);
    const bondXpGained = bond.bondXpFor({ kind: 'feed', gp: gpGiven });
    const bondXp = state.character.bondXp + bondXpGained;
    const bondStatus = bond.bondFromTotalXp(bondXp);

    const masteredWords = srs.countMastered(toMap(state.progress));
    const stage = growth.stageFor(masteredWords, state.totalStudyDays);

    const events: PendingEvent[] = [];
    if (levelInfo.level > state.character.level) {
      events.push({ kind: 'levelUp', level: levelInfo.level });
    }
    if (bondStatus.level > state.character.bondLevel) {
      events.push({
        kind: 'bondUp',
        level: bondStatus.level,
        unlockIds: unlocksAt(bondStatus.level).map((u) => u.id),
      });
    }
    if (stage.index > state.character.stageIndex) {
      events.push({ kind: 'evolve', stageIndex: stage.index });
    }

    const line =
      events.some((e) => e.kind === 'evolve')
        ? evolveLine(bump(counters, 'evolve'))
        : events.some((e) => e.kind === 'levelUp')
          ? levelUpLine(bump(counters, 'levelUp'))
          : feedLine(bump(counters, 'feed'));

    set({
      character: {
        mood: mood.clampMood(state.character.mood + mood.moodDeltaFor({ kind: 'feed' })),
        totalGp,
        bondXp,
        level: levelInfo.level,
        bondLevel: bondStatus.level,
        stageIndex: stage.index,
        pendingGp: 0,
      },
      counters,
      pendingEvents: [...state.pendingEvents, ...events],
      speech: { text: line.text, expression: line.expression, at: now },
    });

    persist(get());
    return { gpGiven, bondXpGained };
  },

  pet: (now = Date.now()) => {
    const state = get();
    const today = dayKeyOf(now);
    const daily = state.daily.day === today ? state.daily : emptyDailyCounters(today);
    if (daily.petCount >= bond.DAILY_PET_CAP) {
      // 上限に達しても操作自体は受け付け、リアクションだけ返す。
      const counters = { ...state.counters };
      const line = petLine(bump(counters, 'pet'));
      set({ counters, speech: { text: line.text, expression: line.expression, at: now } });
      return false;
    }

    const counters = { ...state.counters };
    const line = petLine(bump(counters, 'pet'));
    const bondXp = state.character.bondXp + bond.bondXpFor({ kind: 'pet' });
    const bondStatus = bond.bondFromTotalXp(bondXp);
    const events: PendingEvent[] =
      bondStatus.level > state.character.bondLevel
        ? [
            {
              kind: 'bondUp',
              level: bondStatus.level,
              unlockIds: unlocksAt(bondStatus.level).map((u) => u.id),
            },
          ]
        : [];

    set({
      daily: { ...daily, petCount: daily.petCount + 1 },
      character: {
        ...state.character,
        bondXp,
        bondLevel: bondStatus.level,
        mood: mood.clampMood(state.character.mood + mood.moodDeltaFor({ kind: 'pet' })),
      },
      counters,
      pendingEvents: [...state.pendingEvents, ...events],
      speech: { text: line.text, expression: line.expression, at: now },
    });

    persist(get());
    return true;
  },

  openChat: (topic, now = Date.now()) => {
    const state = get();
    const counters = { ...state.counters };
    const band = mood.moodBand(state.character.mood);
    const available = chatDomain.usableCards(cardsFor(state.courseId), toMap(state.progress), topic);

    const messages: ChatMessage[] = [
      {
        id: `m-${now}-greet`,
        role: 'lumi',
        text: greetingLine(band, state.character.bondLevel),
        at: now,
        expression: mood.expressionFor(state.character.mood),
      },
    ];

    const prompt = chatDomain.buildPrompt(
      topic,
      available,
      (card) =>
        buildPromptText(card, {
          topic,
          counter: bump(counters, `prompt:${topic}`),
          languageLabel: courseMetaOf(state.courseId).label,
        }),
      counters[`prompt:${topic}`] ?? 0,
    );

    if (prompt) {
      messages.push({
        id: `m-${now}-prompt`,
        role: 'lumi',
        text: prompt.text,
        at: now + 1,
        cardId: prompt.expectedCardId,
        expression: 'excited',
      });
    }

    set({
      activeChatTopic: topic,
      chatLog: trimChat([...state.chatLog, ...messages]),
      counters,
    });
    persist(get());
  },

  sendChat: (text, now = Date.now()) => {
    const state = get();
    const topic = state.activeChatTopic;
    if (!topic) return;

    // 直近のルミの発話に紐づくカードが「期待している答え」。
    const lastPrompt = [...state.chatLog].reverse().find((m) => m.role === 'lumi' && m.cardId);
    const expectedCard = lastPrompt?.cardId ? cardById(lastPrompt.cardId) : undefined;
    const usable = chatDomain.usableCards(cardsFor(state.courseId), toMap(state.progress), undefined);

    const classified = expectedCard
      ? chatDomain.classify({
          input: text,
          expectedCard,
          usableCards: usable,
          script: courseMetaOf(state.courseId).script,
        })
      : ({ intent: text.trim() ? 'unknown' : 'empty', matchedCardId: null } as const);

    const counters = { ...state.counters };
    const band = mood.moodBand(state.character.mood);
    const reply = selectReply({
      intent: classified.intent,
      moodBand: band,
      bondLevel: state.character.bondLevel,
      counter: bump(counters, `reply:${classified.intent}`),
      expectedCard,
      matchedCard: classified.matchedCardId ? cardById(classified.matchedCardId) : undefined,
    });

    // --- 報酬（1 日の上限つき） ---
    const today = dayKeyOf(now);
    const daily = state.daily.day === today ? state.daily : emptyDailyCounters(today);
    const rewarded = classified.intent === 'expected' || classified.intent === 'knownAlternative';

    const bondGain = rewarded
      ? Math.min(
          bond.bondXpFor({ kind: 'chat' }),
          Math.max(0, bond.DAILY_CHAT_BOND_CAP - daily.chatBondXp),
        )
      : 0;
    const moodGain = rewarded
      ? Math.min(
          mood.moodDeltaFor({ kind: 'chat' }),
          Math.max(0, mood.DAILY_CHAT_MOOD_CAP - daily.chatMood),
        )
      : 0;

    // 使ったフレーズは記憶を軽く強化する。
    const progress = { ...state.progress };
    if (classified.matchedCardId && progress[classified.matchedCardId]) {
      progress[classified.matchedCardId] = srs.reinforce(progress[classified.matchedCardId]!, now);
    }

    const bondXp = state.character.bondXp + bondGain;
    const bondStatus = bond.bondFromTotalXp(bondXp);
    const events: PendingEvent[] =
      bondStatus.level > state.character.bondLevel
        ? [
            {
              kind: 'bondUp',
              level: bondStatus.level,
              unlockIds: unlocksAt(bondStatus.level).map((u) => u.id),
            },
          ]
        : [];

    const playerMessage: ChatMessage = {
      id: `m-${now}-p`,
      role: 'player',
      text,
      at: now,
      cardId: classified.matchedCardId ?? undefined,
    };
    const lumiMessage: ChatMessage = {
      id: `m-${now}-l`,
      role: 'lumi',
      text: reply.text,
      note: reply.note,
      at: now + 1,
      expression: reply.expression,
    };

    // 次のお題を続けて出し、会話が途切れないようにする。
    const available = chatDomain.usableCards(cardsFor(state.courseId), toMap(progress), topic);
    const nextPrompt = chatDomain.buildPrompt(
      topic,
      available,
      (card) =>
        buildPromptText(card, {
          topic,
          counter: bump(counters, `prompt:${topic}`),
          languageLabel: courseMetaOf(state.courseId).label,
        }),
      counters[`prompt:${topic}`] ?? 0,
    );

    const followUp: ChatMessage[] = nextPrompt
      ? [
          {
            id: `m-${now}-next`,
            role: 'lumi',
            text: nextPrompt.text,
            at: now + 2,
            cardId: nextPrompt.expectedCardId,
            expression: 'happy',
          },
        ]
      : [];

    set({
      progress,
      chatLog: trimChat([...state.chatLog, playerMessage, lumiMessage, ...followUp]),
      daily: {
        ...daily,
        chatBondXp: daily.chatBondXp + bondGain,
        chatMood: daily.chatMood + moodGain,
      },
      character: {
        ...state.character,
        bondXp,
        bondLevel: bondStatus.level,
        mood: mood.clampMood(state.character.mood + moodGain),
      },
      counters,
      pendingEvents: [...state.pendingEvents, ...events],
      speech: { text: reply.text, expression: reply.expression, at: now },
    });

    persist(get());
  },

  clearChatLog: () => {
    set({ chatLog: [] });
    persist(get());
  },

  consumeEvent: () => {
    const state = get();
    const [first, ...rest] = state.pendingEvents;
    if (!first) return null;
    set({ pendingEvents: rest });
    return first;
  },

  say: (text, expression, now = Date.now()) => {
    set({ speech: { text, expression, at: now } });
  },

  markFreezeAcknowledged: () => set({ savedByFreeze: false }),

  progressMap: () => toMap(get().progress),

  masteredCount: () => srs.countMastered(toMap(get().progress)),

  dueCount: (now = Date.now()) => srs.countDue(toMap(get().progress), now),

  availableTopics: () => {
    const state = get();
    const map = toMap(state.progress);
    return CHAT_TOPICS.map((topic) => {
      const count = chatDomain.topicCardCount(cardsFor(state.courseId), map, topic.id);
      const bondOk = state.character.bondLevel >= topic.requiredBondLevel;
      const cardsOk = count >= topic.requiredMasteredCards;
      return {
        topic,
        unlocked: bondOk && cardsOk,
        reason: !bondOk
          ? `親愛度 Lv${topic.requiredBondLevel} で解放`
          : !cardsOk
            ? `このテーマのことばを ${topic.requiredMasteredCards} 個おぼえると解放（あと ${
                topic.requiredMasteredCards - count
              }）`
            : '',
      };
    });
  },
}));

function upsertDailyLog(logs: readonly DailyLog[], entry: DailyLog): DailyLog[] {
  const idx = logs.findIndex((l) => l.day === entry.day);
  if (idx === -1) return [...logs, entry];
  const prev = logs[idx]!;
  const merged: DailyLog = {
    day: entry.day,
    lessons: prev.lessons + entry.lessons,
    correct: prev.correct + entry.correct,
    total: prev.total + entry.total,
    gpEarned: prev.gpEarned + entry.gpEarned,
    newCardsIntroduced: prev.newCardsIntroduced + entry.newCardsIntroduced,
  };
  const next = [...logs];
  next[idx] = merged;
  return next;
}

function trimChat(log: readonly ChatMessage[]): ChatMessage[] {
  return log.length <= CHAT_LOG_LIMIT ? [...log] : log.slice(log.length - CHAT_LOG_LIMIT);
}

/** 状態変化のたびに保存する。書き込みは同期だが、量が小さいので許容範囲。 */
function persist(state: AppStore): void {
  storage.save(pickPersisted(state));
}

/** 現在のコースのカード一覧。カードはストアに持たず、データモジュールから参照する。 */
export function activeCards(state: { courseId: CourseId }): readonly Card[] {
  return cardsFor(state.courseId);
}
