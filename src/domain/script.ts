/**
 * 表記体系ごとの、文字列の扱い。
 *
 * 「語をどうつなぐか」「採点でどこまで揺れを許すか」は言語ではなく
 * 表記体系の性質なので、ここに集約している。出題（lesson）と文法（grammar）の
 * 両方から使うため、独立したモジュールにして循環参照を避けている。
 */

import type { Script } from './types';

/** 並べ替えチップの連結文字。分かち書きしない言語では詰めて書く。 */
export function joinerFor(script: Script): string {
  return script === 'han' ? '' : ' ';
}

export function joinTokens(tokens: readonly string[], script: Script): string {
  return tokens.join(joinerFor(script));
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
