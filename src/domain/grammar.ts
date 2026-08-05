/**
 * 文法問題の生成。
 *
 * 文法は「知っている」だけでは使えるようにならないので、必ず出題に落とす。
 * 一方で、まだ習っていない単元の文法を出すと理不尽な誤答になるだけなので、
 * **すでに学習に着手した単元の文法だけ**を候補にする。
 *
 * 正誤は文法項目の要となる語（`anchorCardId`）の SRS に反映する。
 * 文法の理解は結局「その語をどう使うか」であり、語彙と別建てにする理由がない。
 */

import type {
  CardId,
  CardProgress,
  CourseMeta,
  GrammarPoint,
  Question,
  UnitId,
} from './types';
import { joinTokens } from './script';
import { shuffle, type Rng } from './rng';

/** 空所を表す記号。データ側もこの表記で書く。 */
export const BLANK = '___';

export interface GrammarPlanInput {
  readonly points: readonly GrammarPoint[];
  readonly progressById: ReadonlyMap<CardId, CardProgress>;
  /** 学習に着手済みの単元。ここに無い単元の文法は出さない。 */
  readonly startedUnitIds: ReadonlySet<UnitId>;
  readonly course: CourseMeta;
  /** 出題する問題数。 */
  readonly count: number;
  readonly rng: Rng;
  /** すでに出題予定のカード。文法問題が同じ語に偏らないようにする。 */
  readonly usedCardIds?: readonly CardId[];
}

/**
 * 出題候補を絞る。
 *
 * 条件は 2 つ。**その課に着手していること**と、**要となる語に触れていること**。
 * 「習っていないことを問われる」体験は、文法学習で最も心が折れる瞬間なので、
 * 課の順序を飛び越えないようにする。
 *
 * 課の条件が要るのは、複数の課の語を組み合わせる構文があるため。
 * 例えば「是…的」は「是」（第3課）を使うが、構文自体は第15課で習う。
 * 要となる語だけを見ていると、第3課の学習者にこれを出してしまう。
 */
export function availablePoints(
  points: readonly GrammarPoint[],
  progressById: ReadonlyMap<CardId, CardProgress>,
  startedUnitIds: ReadonlySet<UnitId>,
): GrammarPoint[] {
  return points.filter((p) => {
    if (!startedUnitIds.has(p.unitId)) return false;
    const progress = progressById.get(p.anchorCardId);
    return progress !== undefined && progress.stage !== 'new';
  });
}

/** 1 枚でも学習に着手したカードがある単元を「着手済み」とみなす。 */
export function startedUnits(
  units: readonly { readonly id: UnitId; readonly cardIds: readonly CardId[] }[],
  progressById: ReadonlyMap<CardId, CardProgress>,
): Set<UnitId> {
  const started = new Set<UnitId>();
  for (const unit of units) {
    const touched = unit.cardIds.some((id) => {
      const p = progressById.get(id);
      return p !== undefined && p.stage !== 'new';
    });
    if (touched) started.add(unit.id);
  }
  return started;
}

/**
 * 文法問題を組み立てる。
 *
 * 同じ文法項目からは 1 問までにして、狭い範囲を連続で問わないようにする。
 */
export function buildGrammarQuestions(input: GrammarPlanInput): Question[] {
  if (input.count <= 0) return [];

  const candidates = shuffle(
    availablePoints(input.points, input.progressById, input.startedUnitIds),
    input.rng,
  );
  const used = new Set(input.usedCardIds ?? []);
  const questions: Question[] = [];

  // 同じ語ばかりにならないよう、未使用の語を持つ文法から先に取る。
  const ordered = [
    ...candidates.filter((p) => !used.has(p.anchorCardId)),
    ...candidates.filter((p) => used.has(p.anchorCardId)),
  ];

  for (const point of ordered) {
    if (questions.length >= input.count) break;
    const question = buildOne(point, input, questions.length);
    if (question) questions.push(question);
  }

  return questions;
}

function buildOne(
  point: GrammarPoint,
  input: GrammarPlanInput,
  index: number,
): Question | null {
  const id = `${point.id}#g${index}`;
  const script = input.course.script;

  // 語順問題があるときは、半分の確率でそちらを出す。
  // 空所補充だけだと「語を選ぶ問題」に慣れてしまい、語順が身につかない。
  const orderQuizzes = point.orderQuizzes ?? [];
  if (orderQuizzes.length > 0 && input.rng() < 0.5) {
    const quiz = orderQuizzes[Math.floor(input.rng() * orderQuizzes.length)]!;
    const tokens = quiz.seg.split(/\s+/).filter(Boolean);
    if (tokens.length >= 2) {
      return {
        id,
        kind: 'grammarOrder',
        cardId: point.anchorCardId,
        prompt: quiz.translation,
        promptSub: point.pattern,
        choices: [],
        answer: joinTokens(tokens, script),
        tokens: shuffleTokens(tokens, script, input.rng),
        script,
        grammarId: point.id,
      };
    }
  }

  const fill = point.fillQuizzes[Math.floor(input.rng() * point.fillQuizzes.length)];
  if (!fill) return null;

  const choices = shuffle([fill.answer, ...fill.distractors], input.rng);
  return {
    id,
    kind: 'grammarFill',
    cardId: point.anchorCardId,
    prompt: fill.sentence,
    promptSub: fill.translation,
    choices,
    answer: fill.answer,
    // 空所補充の解答は 1 語なので、表記体系にかかわらず素直に比較できる。
    script,
    grammarId: point.id,
    completed: fillBlank(fill.sentence, fill.answer, script),
  };
}

/** 空所に答えを入れた文を作る。フィードバックで「完成した形」を見せるため。 */
export function fillBlank(sentence: string, answer: string, script: string): string {
  const filled = sentence.replace(BLANK, answer);
  // 漢字圏は分かち書きしないので、データ上の読みやすさのために入れた空白を畳む。
  return script === 'han' ? filled.replace(/\s+/g, '') : filled.replace(/\s+/g, ' ').trim();
}

/** 並べ替えは「たまたま正解の並び」だと問題にならないので、必ず崩す。 */
function shuffleTokens(tokens: readonly string[], script: 'latin' | 'han', rng: Rng): string[] {
  if (tokens.length <= 1) return [...tokens];
  const original = joinTokens(tokens, script);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const s = shuffle(tokens, rng);
    if (joinTokens(s, script) !== original) return s;
  }
  return [...tokens].reverse();
}
