/**
 * レッスンの出題生成と採点。
 *
 * 出題は「期限切れの復習カードを優先し、不足分を新規カードで埋める」。
 * 新規カードには 1 日あたりの上限を設け、初日に全部食べ尽くして
 * 翌日やることが無くなる、という設計事故を防ぐ。
 */

import type {
  AnswerRecord,
  Card,
  CardId,
  CardProgress,
  CourseMeta,
  LessonResult,
  Question,
  QuestionKind,
  Script,
} from './types';
import { isDue } from './srs';
import { createRng, shuffle, type Rng } from './rng';

/** 1 レッスンの問題数。 */
export const LESSON_SIZE = 8;

export interface LessonPlanInput {
  readonly cards: readonly Card[];
  /** 出題文の言い回しと、解答の表記体系を決める。 */
  readonly course: CourseMeta;
  readonly progressById: ReadonlyMap<CardId, CardProgress>;
  readonly now: number;
  /** その日にすでに導入した新規カード数。 */
  readonly newCardsIntroducedToday: number;
  /** 1 日の新規カード上限。 */
  readonly dailyNewCardLimit: number;
  /** 音声合成が使えるか。false なら `listening` を出さない。 */
  readonly speechAvailable: boolean;
  readonly seed?: number;
  readonly size?: number;
}

/**
 * 出題対象のカードを選ぶ。復習優先 → 新規 → （どちらも尽きたら）定着度の低い順。
 */
export function selectCards(input: LessonPlanInput): Card[] {
  const { cards, progressById, now, newCardsIntroducedToday, dailyNewCardLimit } = input;
  const size = input.size ?? LESSON_SIZE;
  const rng = createRng(input.seed ?? now);

  const due: Card[] = [];
  const fresh: Card[] = [];
  const rest: Card[] = [];

  for (const card of cards) {
    const p = progressById.get(card.id);
    if (!p || p.stage === 'new') {
      fresh.push(card);
    } else if (isDue(p, now)) {
      due.push(card);
    } else {
      rest.push(card);
    }
  }

  // 期限を過ぎているものほど先に出す。
  due.sort((a, b) => {
    const pa = progressById.get(a.id)?.dueAt ?? 0;
    const pb = progressById.get(b.id)?.dueAt ?? 0;
    return pa - pb;
  });

  const newBudget = Math.max(0, dailyNewCardLimit - newCardsIntroducedToday);
  const selected: Card[] = due.slice(0, size);

  if (selected.length < size) {
    selected.push(...fresh.slice(0, Math.min(newBudget, size - selected.length)));
  }

  if (selected.length < size) {
    // 復習も新規も尽きた: 定着度が低い（＝間隔が短い）ものを前倒しで出す。
    const filler = [...rest].sort((a, b) => {
      const pa = progressById.get(a.id)?.intervalDays ?? 0;
      const pb = progressById.get(b.id)?.intervalDays ?? 0;
      return pa - pb;
    });
    selected.push(...filler.slice(0, size - selected.length));
  }

  return shuffle(selected, rng);
}

function pickKind(
  card: Card,
  progress: CardProgress | undefined,
  speechAvailable: boolean,
  rng: Rng,
): QuestionKind {
  // 初見のカードは必ず意味提示から入る。いきなり産出を求めない。
  if (!progress || progress.stage === 'new') return 'meaning';

  const pool: QuestionKind[] = ['meaning', 'recall'];
  if (card.kind === 'phrase' && progress.stage !== 'learning') pool.push('arrange');
  if (speechAvailable) pool.push('listening');

  return pool[Math.floor(rng() * pool.length)] ?? 'meaning';
}

/** 誤答選択肢を作る。同じ答えが混ざらないよう除外する。 */
function distractors(
  correct: string,
  pool: readonly string[],
  count: number,
  rng: Rng,
): string[] {
  const candidates = shuffle(
    pool.filter((v) => v !== correct),
    rng,
  );
  const out: string[] = [];
  for (const c of candidates) {
    if (out.includes(c)) continue;
    out.push(c);
    if (out.length === count) break;
  }
  return out;
}

/** 選ばれたカードから出題を組み立てる。 */
export function buildQuestions(input: LessonPlanInput): Question[] {
  const selected = selectCards(input);
  const rng = createRng((input.seed ?? input.now) + 1);
  const allBacks = input.cards.map((c) => c.back);
  const allFronts = input.cards.map((c) => c.front);

  return selected.map((card, i) => {
    const progress = input.progressById.get(card.id);
    const kind = pickKind(card, progress, input.speechAvailable, rng);
    const id = `${card.id}#${i}`;
    const script = input.course.script;

    switch (kind) {
      case 'recall': {
        const choices = shuffle([card.front, ...distractors(card.front, allFronts, 3, rng)], rng);
        return {
          id,
          kind,
          cardId: card.id,
          prompt: card.back,
          promptSub: `${input.course.label}でどう言う？`,
          choices,
          answer: card.front,
          script,
        };
      }
      case 'arrange': {
        return {
          id,
          kind,
          cardId: card.id,
          prompt: card.back,
          promptSub: `並べ替えて${input.course.label}の文にしよう`,
          choices: [],
          answer: card.front,
          tokens: shuffleTokens(tokensOf(card, script), script, rng),
          script,
        };
      }
      case 'listening': {
        const choices = shuffle([card.back, ...distractors(card.back, allBacks, 3, rng)], rng);
        return {
          id,
          kind,
          cardId: card.id,
          prompt: '',
          promptSub: '聞こえたのはどれ？',
          choices,
          answer: card.back,
          speak: card.front,
          // 聞き取り問題の解答は日本語の意味なので、採点は母語側の規則で行う。
          script: 'latin',
        };
      }
      case 'meaning':
      default: {
        const choices = shuffle([card.back, ...distractors(card.back, allBacks, 3, rng)], rng);
        return {
          id,
          kind: 'meaning',
          cardId: card.id,
          prompt: card.front,
          promptSub: card.reading,
          choices,
          answer: card.back,
          script: 'latin',
        };
      }
    }
  });
}

/** 並べ替えチップの連結文字。分かち書きしない言語では詰めて書く。 */
export function joinerFor(script: Script): string {
  return script === 'han' ? '' : ' ';
}

export function joinTokens(tokens: readonly string[], script: Script): string {
  return tokens.join(joinerFor(script));
}

/**
 * 並べ替えの元になる語の並び。
 *
 * データ側に語の切れ目があればそれを使う。無い場合、ラテン文字は空白で割り、
 * 分かち書きしない言語は文字単位に割る（語の切れ目が無いカードは
 * そもそも短いので、文字単位でも問題として成立する）。
 */
export function tokensOf(card: Card, script: Script): string[] {
  if (card.tokens && card.tokens.length > 0) return [...card.tokens];
  if (script === 'han') return [...card.front].filter((ch) => ch.trim().length > 0);
  return card.front.split(/\s+/).filter(Boolean);
}

/** 並べ替えは「たまたま正解の並び」になると問題が成立しないので、必ず崩す。 */
function shuffleTokens(tokens: readonly string[], script: Script, rng: Rng): string[] {
  if (tokens.length <= 1) return [...tokens];
  const original = joinTokens(tokens, script);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const s = shuffle(tokens, rng);
    if (joinTokens(s, script) !== original) return s;
  }
  // 全要素が同一語などの退避ケース。
  return [...tokens].reverse();
}

/** 回答の正誤判定。表記ゆれ（大小文字・記号・空白）を吸収する。 */
export function isCorrect(question: Question, given: string): boolean {
  const script = question.script;
  return normalizeAnswer(given, script) === normalizeAnswer(question.answer, script);
}

/**
 * 採点用の正規化。
 *
 * 分かち書きしない言語では空白の有無に意味が無いので、まとめて落とす。
 * ラテン文字では語の区切りが意味を持つため、1 個の空白に潰すだけにする。
 */
export function normalizeAnswer(text: string, script: Script = 'latin'): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"’”“„、。！？，]/g, '');
  return script === 'han' ? base.replace(/\s+/g, '') : base.replace(/\s+/g, ' ');
}

export interface ScoreInput {
  readonly answers: readonly AnswerRecord[];
  /** 出題されたユニークなカード数。 */
  readonly uniqueCardCount: number;
  readonly durationMs: number;
  readonly newlyMastered: readonly CardId[];
  readonly newlyIntroduced: readonly CardId[];
}

/**
 * 回答履歴からレッスン結果を集計する。
 *
 * `answers` には再出題ぶんも含まれる。`firstTryCorrect` は
 * 「そのカードで最初の回答が正解だったか」で数え、精度ボーナスの基準にする。
 */
export function scoreLesson(input: ScoreInput): LessonResult {
  const firstAnswerByCard = new Map<CardId, boolean>();
  let combo = 0;
  let maxCombo = 0;
  let correct = 0;

  for (const a of input.answers) {
    if (!firstAnswerByCard.has(a.cardId)) firstAnswerByCard.set(a.cardId, a.correct);
    if (a.correct) {
      correct += 1;
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
    } else {
      combo = 0;
    }
  }

  let firstTryCorrect = 0;
  for (const ok of firstAnswerByCard.values()) if (ok) firstTryCorrect += 1;

  return {
    total: input.uniqueCardCount,
    correct,
    firstTryCorrect,
    maxCombo,
    durationMs: input.durationMs,
    newlyMastered: input.newlyMastered,
    newlyIntroduced: input.newlyIntroduced,
  };
}
