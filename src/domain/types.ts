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

/** 分野別パックの識別子。カリキュラム本編とは別に、興味から入るための入口。 */
export type DomainId = 'rail' | 'it' | 'anime';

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
  /**
   * この語が載っている語彙表（例: `HSK 1`）。
   * 教材・試験と突き合わせられるようにするための出典表示であり、
   * 例文カードなど語彙表に無いものは持たない。
   */
  readonly syllabus?: string;
}

/** 単元の種別。カリキュラム本編か、分野別パックか。 */
export type UnitKind = 'core' | 'pack';

export interface Unit {
  readonly id: UnitId;
  readonly courseId: CourseId;
  readonly kind: UnitKind;
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly cardIds: readonly CardId[];
  /** 教材上の課番号（カリキュラム本編のみ）。 */
  readonly lessonNo?: number;
  /** 準拠する語彙表（例: `HSK 1`）。 */
  readonly syllabus?: string;
  /** 分野別パックのときの分野。 */
  readonly domain?: DomainId;
}

/** 分野別パックのメタ情報。 */
export interface Domain {
  readonly id: DomainId;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  /** パックを選んだときにルミが言うこと。 */
  readonly line: string;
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

export type QuestionKind =
  | 'meaning'
  | 'recall'
  | 'arrange'
  | 'listening'
  /** 文中の空所に入る語を選ぶ。文法の要（助詞・語順標識）を狙い撃ちにする。 */
  | 'grammarFill'
  /** 語を並べ替えて文法的に正しい文を作る。語順そのものを問う。 */
  | 'grammarOrder';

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
  /** 文法問題のとき、根拠となる文法項目。解説の表示に使う。 */
  readonly grammarId?: GrammarId;
  /** 空所補充で、空所を埋めたあとの完成文（フィードバックで見せる）。 */
  readonly completed?: string;
}

export type GrammarId = string;

/** 文法項目の例文。 */
export interface GrammarExample {
  readonly text: string;
  readonly reading: string;
  readonly translation: string;
}

/** 空所補充の 1 問。`sentence` の `___` が空所。 */
export interface GrammarFillQuiz {
  readonly sentence: string;
  readonly answer: string;
  /** 誤答の選択肢。同じ文法カテゴリの紛らわしい語を置く。 */
  readonly distractors: readonly string[];
  readonly translation: string;
}

/** 語順の 1 問。`seg` は正しい語順を空白区切りで書いたもの。 */
export interface GrammarOrderQuiz {
  readonly seg: string;
  readonly translation: string;
}

/**
 * 文法項目。
 *
 * 「読める解説」と「出題」を同じデータから作る。解説と問題が別物になると、
 * 間違えた直後に読むべき説明へ辿り着けなくなるため。
 */
export interface GrammarPoint {
  readonly id: GrammarId;
  readonly courseId: CourseId;
  /** この文法が出てくる単元。単元を学び始めると出題対象になる。 */
  readonly unitId: UnitId;
  /**
   * この文法の要となる語のカード。
   *
   * 文法問題の正誤はこのカードの SRS に反映する。文法の理解は結局
   * 「その語をどう使うか」なので、語彙の記憶と別建てにする理由がない。
   */
  readonly anchorCardId: CardId;
  readonly title: string;
  /** 「A + 是 + B」のような型。一覧で最初に目に入る部分。 */
  readonly pattern: string;
  /** 一行の要約。 */
  readonly summary: string;
  /** 本文。段落ごとの配列（`\n` を含めず、1 要素 1 段落にする）。 */
  readonly explanation: readonly string[];
  readonly examples: readonly GrammarExample[];
  /** よくある誤り。「×→○」の形で書く。 */
  readonly pitfalls?: readonly string[];
  readonly fillQuizzes: readonly GrammarFillQuiz[];
  readonly orderQuizzes?: readonly GrammarOrderQuiz[];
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
