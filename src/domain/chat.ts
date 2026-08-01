/**
 * チャットエンジン。
 *
 * 外部 LLM に依存しないルールベース。プレイヤーの入力を
 *   expected（お題どおり） / knownAlternative（習得済みの別表現） / unknown / empty
 * のいずれかに分類し、`data/chatScripts.ts` のテンプレートから応答を選ぶ。
 *
 * 「学習したフレーズを使う場」であることが本質なので、判定は寛容に倒す。
 * 綴りが少し違っても、意図が伝わっていれば拾って褒める。
 */

import type { Card, CardId, CardProgress, ChatIntent, Script, TopicTag } from './types';
import { normalizeAnswer } from './lesson';

export interface ChatPrompt {
  readonly topic: TopicTag;
  /** ルミの問いかけ。 */
  readonly text: string;
  /** 期待している回答カード。 */
  readonly expectedCardId: CardId;
  /** プレイヤーに提示する選択肢（習得済みカードの `front`）。 */
  readonly choices: readonly CardId[];
}

export interface ClassifyInput {
  readonly input: string;
  readonly expectedCard: Card;
  /** チャットで使用可能な（習得済みの）カード。 */
  readonly usableCards: readonly Card[];
  /** 学習対象言語の表記体系。判定の緩め方が変わる。 */
  readonly script: Script;
}

export interface ClassifyResult {
  readonly intent: ChatIntent;
  /** 実際に使われたと判定されたカード。 */
  readonly matchedCardId: CardId | null;
}

/**
 * 入力を分類する。
 *
 * 完全一致 → 部分一致 → 語の重なり率、の順に緩めて判定する。
 */
export function classify(input: ClassifyInput): ClassifyResult {
  const script = input.script;
  const text = normalizeAnswer(input.input, script);
  if (text.length === 0) return { intent: 'empty', matchedCardId: null };

  const expected = normalizeAnswer(input.expectedCard.front, script);
  if (matches(text, expected, script)) {
    return { intent: 'expected', matchedCardId: input.expectedCard.id };
  }

  for (const card of input.usableCards) {
    if (card.id === input.expectedCard.id) continue;
    if (matches(text, normalizeAnswer(card.front, script), script)) {
      return { intent: 'knownAlternative', matchedCardId: card.id };
    }
  }

  return { intent: 'unknown', matchedCardId: null };
}

/**
 * 完全一致・包含・語重なり 70% 以上のいずれかを一致とみなす。
 *
 * 包含とみなす最短長は表記体系で変える。漢字は 1 文字の情報量が大きいので、
 * ラテン文字と同じ 4 文字を要求すると、ほとんどの語が包含判定に乗らない。
 */
function matches(input: string, target: string, script: Script): boolean {
  if (input === target) return true;
  const minIncludeLength = script === 'han' ? 2 : 4;
  if (target.length >= minIncludeLength && input.includes(target)) return true;

  const inputWords = new Set(input.split(' ').filter(Boolean));
  const targetWords = target.split(' ').filter(Boolean);
  if (targetWords.length === 0) return false;

  let hit = 0;
  for (const w of targetWords) if (inputWords.has(w)) hit += 1;
  return hit / targetWords.length >= 0.7;
}

/** チャットで使えるカード（習得済み or 復習段階に達したもの）を抽出する。 */
export function usableCards(
  cards: readonly Card[],
  progressById: ReadonlyMap<CardId, CardProgress>,
  topic?: TopicTag,
): Card[] {
  return cards.filter((card) => {
    if (topic && !card.tags.includes(topic)) return false;
    const p = progressById.get(card.id);
    return p !== undefined && (p.stage === 'review' || p.stage === 'mastered');
  });
}

/** そのトピックが「学習の面で」開いているか（必要枚数を習得済みか）。 */
export function topicCardCount(
  cards: readonly Card[],
  progressById: ReadonlyMap<CardId, CardProgress>,
  topic: TopicTag,
): number {
  return usableCards(cards, progressById, topic).length;
}

/**
 * お題を組み立てる。期待カードと、それを含む選択肢を返す。
 *
 * @param counter 同じお題が続かないようにするための回転カウンタ
 */
export function buildPrompt(
  topic: TopicTag,
  available: readonly Card[],
  promptText: (card: Card) => string,
  counter: number,
  choiceCount = 4,
): ChatPrompt | null {
  if (available.length === 0) return null;

  const expected = available[Math.abs(counter) % available.length]!;
  const others = available.filter((c) => c.id !== expected.id);

  // 決定的に、しかし毎回同じ並びにならないようカウンタでオフセットする。
  const picked: Card[] = [];
  for (let i = 0; i < others.length && picked.length < choiceCount - 1; i += 1) {
    const idx = (i * 3 + counter) % others.length;
    const candidate = others[Math.abs(idx)]!;
    if (!picked.includes(candidate)) picked.push(candidate);
  }

  const choices = [expected, ...picked];
  // カウンタで回転させて、正解の位置が固定されないようにする。
  const offset = Math.abs(counter) % choices.length;
  const rotated = [...choices.slice(offset), ...choices.slice(0, offset)];

  return {
    topic,
    text: promptText(expected),
    expectedCardId: expected.id,
    choices: rotated.map((c) => c.id),
  };
}
