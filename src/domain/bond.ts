/**
 * 親愛度（Bond）。
 *
 * レベル（GP）が「どれだけ賢くなったか」を表すのに対し、親愛度は
 * 「どれだけ一緒に過ごしたか」を表す。学習量では買えない軸として設計している。
 */

export const MAX_BOND_LEVEL = 10;

/** 親愛度 Lv を 1 上げるのに必要な Bond XP。 */
export function bondXpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(120 * Math.pow(level - 1, 1.25));
}

export interface BondStatus {
  readonly level: number;
  readonly intoLevel: number;
  readonly neededForNext: number;
  readonly progress: number;
  readonly isMax: boolean;
}

export function bondFromTotalXp(totalXp: number): BondStatus {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  while (level < MAX_BOND_LEVEL) {
    const need = bondXpForLevel(level + 1);
    if (remaining < need) break;
    remaining -= need;
    level += 1;
  }
  const isMax = level >= MAX_BOND_LEVEL;
  const neededForNext = isMax ? 0 : bondXpForLevel(level + 1);
  return {
    level,
    intoLevel: remaining,
    neededForNext,
    progress: isMax ? 1 : remaining / neededForNext,
    isMax,
  };
}

/** 親愛度が加算される行動。 */
export type BondAction =
  | { kind: 'feed'; gp: number }
  | { kind: 'chat' }
  | { kind: 'dailyStudy'; streak: number }
  | { kind: 'perfectLesson' }
  | { kind: 'pet' };

/** 1 日あたりのチャットによる Bond XP 上限。 */
export const DAILY_CHAT_BOND_CAP = 30;
/** 1 日あたりの「なでる」回数上限。 */
export const DAILY_PET_CAP = 3;

export function bondXpFor(action: BondAction): number {
  switch (action.kind) {
    case 'feed':
      return Math.floor(action.gp * 0.25);
    case 'chat':
      return 6;
    case 'dailyStudy':
      return 10 + Math.min(action.streak, 20);
    case 'perfectLesson':
      return 8;
    case 'pet':
      return 2;
  }
}

/** 親愛度レベルに応じた呼びかけ方（ルミがプレイヤーをどう呼ぶか）。 */
export function addressStyle(bondLevel: number): string {
  if (bondLevel >= 9) return 'ずっといっしょの';
  if (bondLevel >= 7) return 'だいすきな';
  if (bondLevel >= 5) return 'なかよしの';
  if (bondLevel >= 3) return 'おともだちの';
  return '';
}

/** 親愛度の段階名。ずかん画面などで表示する。 */
export function bondTitle(bondLevel: number): string {
  if (bondLevel >= 10) return 'きずな';
  if (bondLevel >= 8) return 'しんゆう';
  if (bondLevel >= 6) return 'なかよし';
  if (bondLevel >= 4) return 'おともだち';
  if (bondLevel >= 2) return 'かおみしり';
  return 'はじめまして';
}
