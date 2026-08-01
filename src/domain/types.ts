/**
 * ドメイン型定義。
 *
 * このファイル（および domain/ 配下すべて）は React・ブラウザ API に依存しない。
 * すべて純粋なデータと純粋関数で構成する。
 */

export type CardId = string;
export type UnitId = string;

/** 学習コース（学習対象言語）の識別子。 */
export type CourseId = 'en' | 'zh';

/**
 * 表記体系。出題や採点の挙動を分ける唯一の軸にしている。
 * 言語 ID で分岐すると言語を足すたびに分岐が増えるため、性質で持つ。
 */
export type Script = 'latin' | 'han';

/**
 * コースのうち、ドメイン計算に必要な情報だけを抜き出したもの。
 * カード本体（`data/`）に依存せずに出題を組み立てるために分けている。
 */
export interface CourseMeta {
  readonly id: CourseId;
  /** 文中で使う言い方。「{label}でどう言う？」のように差し込む。 */
  readonly label: string;
  readonly script: Script;
  /** TTS に渡す BCP 47 言語タグ。 */
  readonly speechLang: string;
}

/** チャット話題とカードを結びつけるタグ。 */
export type TopicTag = 'greeting' | 'mood' | 'favorite' | 'travel' | 'dream' | 'daily';

/** 学習カード（単語またはフレーズ）。 */
export interface Card {
  readonly id: CardId;
  readonly unitId: UnitId;
  readonly courseId: CourseId;
  /** 学習対象言語の表記。 */
  readonly front: string;
  /** 母語（日本語）の意味。 */
  readonly back: string;
  /** 発音の補助表記（英語ならカナ、中国語ならピンイン）。 */
  readonly reading?: string;
  readonly kind: 'word' | 'phrase';
  /**
   * 並べ替え問題で使う語の区切り。
   * 中国語のように分かち書きしない言語では、文字単位に割ると
   * 語の学習にならないので、データ側で語の切れ目を持たせる。
   */
  readonly tokens?: readonly string[];
  readonly tags: readonly TopicTag[];
  /** チャットで使う際の文脈ヒント。 */
  readonly chatUsage?: string;
}

export interface Unit {
  readonly id: UnitId;
  readonly courseId: CourseId;
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly cardIds: readonly CardId[];
}

/** SRS カードの状態遷移。 */
export type CardStage = 'new' | 'learning' | 'review' | 'mastered';

/** 1 枚のカードに対する学習進捗。 */
export interface CardProgress {
  readonly cardId: CardId;
  readonly stage: CardStage;
  /** SM-2 の易しさ係数。1.3〜2.8。 */
  readonly ease: number;
  /** 次回出題までの日数。 */
  readonly intervalDays: number;
  /** 次回出題予定時刻（epoch ms）。 */
  readonly dueAt: number;
  /** 連続正解数。 */
  readonly correctStreak: number;
  /** 通算の忘却（正解後の誤答）回数。 */
  readonly lapses: number;
  readonly reviewCount: number;
  readonly lastReviewedAt: number | null;
}

export type QuestionKind = 'meaning' | 'recall' | 'arrange' | 'listening';

/** 出題 1 問。選択肢はあらかじめシャッフル済み。 */
export interface Question {
  readonly id: string;
  readonly kind: QuestionKind;
  readonly cardId: CardId;
  readonly prompt: string;
  readonly promptSub?: string;
  /** 選択式のときの選択肢。`arrange` では未使用。 */
  readonly choices: readonly string[];
  readonly answer: string;
  /** `arrange` 用の並べ替えチップ（シャッフル済み）。 */
  readonly tokens?: readonly string[];
  /** TTS で読み上げるテキスト（`listening` のみ）。 */
  readonly speak?: string;
  /** 解答の表記体系。採点の正規化とチップの連結に使う。 */
  readonly script: Script;
}

export interface AnswerRecord {
  readonly cardId: CardId;
  readonly correct: boolean;
  /** 回答にかかったミリ秒。 */
  readonly elapsedMs: number;
}

/** レッスン 1 回分の結果。GP 計算の入力になる。 */
export interface LessonResult {
  readonly total: number;
  readonly correct: number;
  /** 誤答を含まず一発で正解した問題数。 */
  readonly firstTryCorrect: number;
  readonly maxCombo: number;
  readonly durationMs: number;
  /** このレッスンで初めて `mastered` に到達したカード。 */
  readonly newlyMastered: readonly CardId[];
  /** このレッスンで初めて出題された（`new` から進んだ）カード。 */
  readonly newlyIntroduced: readonly CardId[];
}

/** ルミの表情。SVG の描き分けキー。 */
export type Expression =
  | 'radiant'
  | 'happy'
  | 'neutral'
  | 'lonely'
  | 'sad'
  | 'excited'
  | 'pleading'
  | 'shy'
  | 'proud'
  | 'sleepy'
  | 'surprised';

/** 機嫌の区分。 */
export type MoodBand = 'radiant' | 'happy' | 'neutral' | 'lonely' | 'sad';

export interface GrowthStage {
  readonly index: number;
  readonly name: string;
  readonly caption: string;
  readonly requiredWords: number;
  readonly requiredStudyDays: number;
}

/** ストリークが切れるまでの緊急度。 */
export type ReminderUrgency = 'none' | 'gentle' | 'urgent' | 'lastCall' | 'saved';

export interface ReminderState {
  readonly urgency: ReminderUrgency;
  /** 日付が切り替わるまでの残りミリ秒。 */
  readonly msUntilRollover: number;
  /** 失いかけているストリーク日数。 */
  readonly streakAtRisk: number;
  readonly expression: Expression;
}

export type UnlockKind = 'expression' | 'voice' | 'accessory' | 'topic' | 'background';

export interface Unlock {
  readonly id: string;
  readonly kind: UnlockKind;
  readonly bondLevel: number;
  readonly name: string;
  readonly description: string;
  /** 解放時にルミが言うセリフ。 */
  readonly line: string;
}

export type ChatRole = 'lumi' | 'player';

export interface ChatMessage {
  readonly id: string;
  readonly role: ChatRole;
  readonly text: string;
  /** 併記する翻訳・注釈。 */
  readonly note?: string;
  readonly at: number;
  /** このメッセージで使われた学習カード。 */
  readonly cardId?: CardId;
  readonly expression?: Expression;
}

export type ChatIntent =
  | 'expected'
  | 'knownAlternative'
  | 'unknown'
  | 'empty';

export interface ChatTopic {
  readonly id: TopicTag;
  readonly name: string;
  readonly icon: string;
  readonly requiredBondLevel: number;
  /** このトピックを開くのに必要な、該当タグの習得済みカード数。 */
  readonly requiredMasteredCards: number;
}

/** ストリークの状態。 */
export interface StreakState {
  readonly current: number;
  readonly longest: number;
  /** 最後にレッスンを完了した「学習日」のキー（YYYY-MM-DD）。 */
  readonly lastStudyDay: string | null;
  /** 保有しているストリークフリーズ。 */
  readonly freezes: number;
  /** フリーズを付与した最後の学習日数（7 日ごとの付与判定に使う）。 */
  readonly lastFreezeGrantAtDays: number;
}
