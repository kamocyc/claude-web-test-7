/**
 * 決定的な擬似乱数。
 *
 * 出題順やセリフ選択に `Math.random` を使うとテストが書けないため、
 * シード可能な mulberry32 を用いる。暗号用途には使わないこと。
 */

export type Rng = () => number;

export function createRng(seed: number): Rng {
  let a = Math.floor(seed) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates。元配列は変更しない。 */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i]!;
    const b = out[j]!;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

/** 空配列のときは `undefined` を返す。 */
export function pick<T>(items: readonly T[], rng: Rng): T | undefined {
  if (items.length === 0) return undefined;
  return items[Math.floor(rng() * items.length)];
}

/**
 * 同じ状況で毎回同じ文言が出ないよう、カウンタでずらしながら選ぶ。
 * `counter` は呼び出し側（ストア）が保持する。
 */
export function pickRotating<T>(items: readonly T[], counter: number): T | undefined {
  if (items.length === 0) return undefined;
  return items[Math.abs(Math.floor(counter)) % items.length];
}

/** 文字列から安定したハッシュ値を作る。シードとして使う。 */
export function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
