/**
 * デッキの整合性テスト。
 *
 * コンテンツは手で書くものなので、コードより壊れやすい。
 * ID の重複や名前空間の付け忘れは、進捗データを静かに壊すため
 * 「動くけれど間違っている」状態になりやすい。ここで機械的に止める。
 */

import { describe, expect, it } from 'vitest';
import { COURSES, courseMetaOf, courseOf, isCourseId } from './courses';
import { ALL_CARDS, cardById, cardsFor, unitsFor } from './deck';
import type { TopicTag } from '@/domain/types';

const VALID_TAGS: readonly TopicTag[] = [
  'greeting',
  'mood',
  'favorite',
  'travel',
  'dream',
  'daily',
];

describe('コース登録', () => {
  it('英語と中国語が登録されている', () => {
    expect(COURSES.map((c) => c.id).sort()).toEqual(['en', 'zh']);
  });

  it('未知の ID でも既定コースに落ちる', () => {
    expect(courseOf('xx').id).toBe('en');
    expect(courseOf(null).id).toBe('en');
    expect(courseOf(undefined).id).toBe('en');
    expect(isCourseId('xx')).toBe(false);
    expect(isCourseId('zh')).toBe(true);
  });

  it('ドメインに渡すメタ情報はコンテンツを含まない', () => {
    const meta = courseMetaOf('zh');
    expect(meta).toEqual({ id: 'zh', label: '中国語', script: 'han', speechLang: 'zh-CN' });
  });
});

describe('カード ID', () => {
  it('全コースを通じて重複しない', () => {
    const ids = ALL_CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('コースの名前空間が付いている', () => {
    for (const course of COURSES) {
      for (const card of course.cards) {
        expect(card.id.startsWith(`${course.id}-`)).toBe(true);
        expect(card.courseId).toBe(course.id);
      }
    }
  });

  it('ID から引ける（コースを跨いでも）', () => {
    expect(cardById('en-c-hello')?.front).toBe('Hello');
    expect(cardById('zh-c-hello')?.front).toBe('你好');
    expect(cardById('c-hello')).toBeUndefined();
  });
});

describe.each(COURSES)('デッキ: $name', (course) => {
  it('ユニットのカード ID がすべて実在する', () => {
    for (const unit of course.units) {
      expect(unit.cardIds.length).toBeGreaterThan(0);
      for (const id of unit.cardIds) expect(cardById(id)).toBeDefined();
    }
  });

  it('カードはいずれかのユニットに属する', () => {
    const inUnits = new Set(course.units.flatMap((u) => u.cardIds));
    for (const card of course.cards) expect(inUnits.has(card.id)).toBe(true);
  });

  it('表・裏・読みが空でない', () => {
    for (const card of course.cards) {
      expect(card.front.trim().length).toBeGreaterThan(0);
      expect(card.back.trim().length).toBeGreaterThan(0);
      expect(card.reading?.trim().length ?? 0).toBeGreaterThan(0);
    }
  });

  it('タグはすべて既知の話題', () => {
    for (const card of course.cards) {
      expect(card.tags.length).toBeGreaterThan(0);
      for (const tag of card.tags) expect(VALID_TAGS).toContain(tag);
    }
  });

  it('すべての話題にカードがある（チャットが成立する）', () => {
    for (const tag of VALID_TAGS) {
      expect(course.cards.filter((c) => c.tags.includes(tag)).length).toBeGreaterThan(0);
    }
  });

  it('cardsFor / unitsFor が同じ内容を返す', () => {
    expect(cardsFor(course.id)).toBe(course.cards);
    expect(unitsFor(course.id)).toBe(course.units);
  });
});

describe('中国語デッキ', () => {
  const zh = courseOf('zh');

  it('並べ替えトークンを連結すると元の表記に戻る', () => {
    for (const card of zh.cards) {
      if (!card.tokens) continue;
      expect(card.tokens.join('')).toBe(card.front);
    }
  });

  it('複数語のフレーズには語の切れ目がある', () => {
    // 分かち書きしないので、データ側に無いと文字単位に割れてしまう。
    const multiWord = zh.cards.filter((c) => c.kind === 'phrase' && [...c.front].length >= 4);
    expect(multiWord.length).toBeGreaterThan(0);
    for (const card of multiWord) expect(card.tokens?.length ?? 0).toBeGreaterThan(1);
  });

  it('英語コースと同じ数のユニットを持つ', () => {
    expect(zh.units.length).toBe(courseOf('en').units.length);
  });
});
