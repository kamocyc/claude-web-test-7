/**
 * 文法データの整合性テスト。
 *
 * 文法項目は解説と出題を兼ねているので、壊れ方が二重になる。
 * 「解説は読めるのに問題が作れない」「問題は出るが解説に飛べない」の
 * どちらも起こさないよう、参照関係を機械的に確かめる。
 */

import { describe, expect, it } from 'vitest';
import { ALL_GRAMMAR, grammarById, grammarFor, grammarForUnit } from './grammar';
import { COURSES, courseOf } from './courses';
import { cardById } from './deck';
import { BLANK } from '@/domain/grammar';

describe('文法項目の参照', () => {
  it('ID が重複しない', () => {
    const ids = ALL_GRAMMAR.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('要となる語のカードが実在し、同じコースに属する', () => {
    for (const point of ALL_GRAMMAR) {
      const card = cardById(point.anchorCardId);
      expect(card, `${point.id} の anchorCardId が存在しない`).toBeDefined();
      expect(card!.courseId).toBe(point.courseId);
    }
  });

  it('紐づく単元が、そのコースの本編に実在する', () => {
    for (const point of ALL_GRAMMAR) {
      const unit = courseOf(point.courseId).units.find((u) => u.id === point.unitId);
      expect(unit, `${point.id} の unitId が本編に無い`).toBeDefined();
    }
  });

  it('要となる語は、その課までに出てくる', () => {
    // 課に着手した時点で出題されるので、要となる語が後の課だと
    // 「まだ習っていない語」で文法を問うことになる。
    for (const point of ALL_GRAMMAR) {
      const units = courseOf(point.courseId).units;
      const pointIndex = units.findIndex((u) => u.id === point.unitId);
      const anchorIndex = units.findIndex((u) => u.cardIds.includes(point.anchorCardId));
      expect(anchorIndex, `${point.id} の anchorCardId が本編に無い`).toBeGreaterThanOrEqual(0);
      expect(anchorIndex, `${point.id}: 要となる語が後の課にある`).toBeLessThanOrEqual(pointIndex);
    }
  });

  it('grammarById / grammarFor / grammarForUnit が一致する', () => {
    for (const point of ALL_GRAMMAR) {
      expect(grammarById(point.id)).toBe(point);
      expect(grammarFor(point.courseId)).toContain(point);
      expect(grammarForUnit(point.unitId)).toContain(point);
    }
    expect(grammarById(undefined)).toBeUndefined();
    expect(grammarById('nope')).toBeUndefined();
  });
});

describe('文法項目の中身', () => {
  it('解説・例文・要約が空でない', () => {
    for (const point of ALL_GRAMMAR) {
      expect(point.title.length, point.id).toBeGreaterThan(0);
      expect(point.pattern.length, point.id).toBeGreaterThan(0);
      expect(point.summary.length, point.id).toBeGreaterThan(0);
      expect(point.explanation.length, point.id).toBeGreaterThanOrEqual(2);
      expect(point.examples.length, point.id).toBeGreaterThanOrEqual(1);
      for (const ex of point.examples) {
        expect(ex.text.length).toBeGreaterThan(0);
        expect(ex.reading.length).toBeGreaterThan(0);
        expect(ex.translation.length).toBeGreaterThan(0);
      }
    }
  });

  it('空所補充は空所を 1 つだけ持ち、正解が選択肢に紛れていない', () => {
    for (const point of ALL_GRAMMAR) {
      expect(point.fillQuizzes.length, point.id).toBeGreaterThanOrEqual(1);
      for (const quiz of point.fillQuizzes) {
        expect(quiz.sentence.split(BLANK).length - 1, `${point.id}: ${quiz.sentence}`).toBe(1);
        expect(quiz.distractors.length, point.id).toBeGreaterThanOrEqual(3);
        expect(quiz.distractors, point.id).not.toContain(quiz.answer);
        expect(new Set(quiz.distractors).size).toBe(quiz.distractors.length);
        expect(quiz.translation.length).toBeGreaterThan(0);
      }
    }
  });

  it('語順問題は 2 語以上に割れる', () => {
    for (const point of ALL_GRAMMAR) {
      for (const quiz of point.orderQuizzes ?? []) {
        expect(quiz.seg.split(/\s+/).filter(Boolean).length, point.id).toBeGreaterThanOrEqual(2);
        expect(quiz.translation.length).toBeGreaterThan(0);
      }
    }
  });
});

describe.each(COURSES)('文法の網羅: $name', (course) => {
  const points = grammarFor(course.id);

  it('文法項目が用意されている', () => {
    expect(points.length).toBeGreaterThanOrEqual(10);
  });

  it('本編の単元の半分以上に文法が紐づいている', () => {
    // 文法を「重点的に」出すには、どの課を学んでいても候補があることが要る。
    const covered = new Set(points.map((p) => p.unitId));
    expect(covered.size).toBeGreaterThanOrEqual(Math.ceil(course.units.length / 2));
  });
});
