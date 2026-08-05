/**
 * 文法項目の索引。
 *
 * 解説の閲覧（ぶんぽう画面）と出題（レッスン）の両方がここから引く。
 * 出典を 1 つにしておかないと、間違えた問題の解説へ確実に辿り着けなくなる。
 */

import type { CourseId, GrammarId, GrammarPoint } from '@/domain/types';
import { EN_GRAMMAR } from './grammar.en';
import { ZH_GRAMMAR } from './grammar.zh';

const BY_COURSE: Record<CourseId, readonly GrammarPoint[]> = {
  en: EN_GRAMMAR,
  zh: ZH_GRAMMAR,
};

export const ALL_GRAMMAR: readonly GrammarPoint[] = [...EN_GRAMMAR, ...ZH_GRAMMAR];

const BY_ID: ReadonlyMap<GrammarId, GrammarPoint> = new Map(ALL_GRAMMAR.map((g) => [g.id, g]));

export function grammarFor(courseId: CourseId | string | null | undefined): readonly GrammarPoint[] {
  return BY_COURSE[courseId as CourseId] ?? BY_COURSE.en;
}

export function grammarById(id: GrammarId | undefined): GrammarPoint | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** その単元に紐づく文法項目。単元カードの下に並べて見せる。 */
export function grammarForUnit(unitId: string): readonly GrammarPoint[] {
  return ALL_GRAMMAR.filter((g) => g.unitId === unitId);
}
