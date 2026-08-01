/**
 * 全コースのカードを横断して引くための索引。
 *
 * 学習進捗はカード ID をキーに 1 つのマップで保持している。
 * ID にコースの名前空間（`en-` / `zh-`）が付いているため、
 * 複数コースの進捗が同じマップに同居しても衝突しない。
 * 逆に言うと、ID から引くときはコースを跨いで探す必要がある。
 */

import type { Card, CourseId, Unit } from '@/domain/types';
import { COURSES, courseOf } from './courses';

/** 全コースのカード。統計（通算の語彙数）にはこちらを使う。 */
export const ALL_CARDS: readonly Card[] = COURSES.flatMap((c) => c.cards);

export const CARD_BY_ID: ReadonlyMap<string, Card> = new Map(ALL_CARDS.map((c) => [c.id, c]));

export function cardById(id: string): Card | undefined {
  return CARD_BY_ID.get(id);
}

/** そのコースで出題・表示するカード。 */
export function cardsFor(courseId: CourseId | string | null | undefined): readonly Card[] {
  return courseOf(courseId).cards;
}

export function unitsFor(courseId: CourseId | string | null | undefined): readonly Unit[] {
  return courseOf(courseId).units;
}
