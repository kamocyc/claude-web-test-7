import { describe, expect, it } from 'vitest';
import {
  BLANK,
  availablePoints,
  buildGrammarQuestions,
  fillBlank,
  startedUnits,
} from './grammar';
import { buildQuestions, isCorrect } from './lesson';
import { createProgress, review } from './srs';
import { createRng } from './rng';
import type { Card, CardProgress, CourseMeta, GrammarPoint } from './types';

const T0 = new Date(2026, 7, 1, 12, 0, 0).getTime();
const ZH: CourseMeta = { id: 'zh', label: '中国語', script: 'han', speechLang: 'zh-CN' };

function card(id: string, unitId: string, front: string, back: string): Card {
  return { id, unitId, courseId: 'zh', front, back, kind: 'word', tags: ['daily'] };
}

const CARDS: Card[] = [
  card('c-shi', 'u1', '是', '〜である'),
  card('c-hen', 'u1', '很', 'とても'),
  card('c-zai', 'u2', '在', '〜にいる'),
  card('c-le', 'u3', '了', '〜した'),
  card('c-a', 'u1', '我', 'わたし'),
  card('c-b', 'u1', '你', 'あなた'),
  card('c-c', 'u2', '他', 'かれ'),
  card('c-d', 'u2', '她', 'かのじょ'),
  card('c-e', 'u3', '好', 'よい'),
  card('c-f', 'u3', '茶', 'お茶'),
];

const UNITS = [
  { id: 'u1', cardIds: ['c-shi', 'c-hen', 'c-a', 'c-b'] },
  { id: 'u2', cardIds: ['c-zai', 'c-c', 'c-d'] },
  { id: 'u3', cardIds: ['c-le', 'c-e', 'c-f'] },
];

function point(patch: Partial<GrammarPoint> & Pick<GrammarPoint, 'id' | 'unitId' | 'anchorCardId'>): GrammarPoint {
  return {
    courseId: 'zh',
    title: 'テスト文法',
    pattern: 'A + X + B',
    summary: 'ようやく',
    explanation: ['せつめい1', 'せつめい2'],
    examples: [{ text: '我是学生', reading: 'wǒ shì xuésheng', translation: 'わたしは学生です' }],
    fillQuizzes: [
      { sentence: `我 ${BLANK} 学生。`, answer: '是', distractors: ['很', '在', '了'], translation: 'わたしは学生です。' },
    ],
    ...patch,
  };
}

const POINTS: GrammarPoint[] = [
  point({ id: 'g-shi', unitId: 'u1', anchorCardId: 'c-shi' }),
  point({ id: 'g-hen', unitId: 'u1', anchorCardId: 'c-hen' }),
  point({
    id: 'g-zai',
    unitId: 'u2',
    anchorCardId: 'c-zai',
    orderQuizzes: [{ seg: '我 在 家', translation: 'わたしは家にいます。' }],
  }),
  point({ id: 'g-le', unitId: 'u3', anchorCardId: 'c-le' }),
];

/** 指定カードを学習済みにした進捗マップ。 */
function learned(ids: readonly string[]): Map<string, CardProgress> {
  const map = new Map<string, CardProgress>();
  for (const id of ids) map.set(id, review(createProgress(id), true, T0));
  return map;
}

describe('startedUnits', () => {
  it('1 枚でも着手していれば、その単元は着手済み', () => {
    expect(startedUnits(UNITS, learned(['c-a']))).toEqual(new Set(['u1']));
  });

  it('未着手のカードしか無い単元は含まれない', () => {
    const map = new Map<string, CardProgress>([['c-a', createProgress('c-a')]]);
    expect(startedUnits(UNITS, map).size).toBe(0);
  });

  it('進捗が空なら何も着手していない', () => {
    expect(startedUnits(UNITS, new Map()).size).toBe(0);
  });
});

describe('availablePoints', () => {
  it('着手した単元の、触れた語の文法だけを候補にする', () => {
    const progress = learned(['c-shi']);
    const started = startedUnits(UNITS, progress);
    const available = availablePoints(POINTS, progress, started);
    expect(available.map((p) => p.id)).toEqual(['g-shi']);
  });

  it('単元に着手していれば、要となる語が別の課でも出る', () => {
    // 「是…的」のように、前の課の語を使う構文を想定したケース。
    const crossUnit = point({ id: 'g-cross', unitId: 'u3', anchorCardId: 'c-shi' });
    const progress = learned(['c-shi', 'c-e']);
    const started = startedUnits(UNITS, progress);
    expect(availablePoints([crossUnit], progress, started).map((p) => p.id)).toEqual(['g-cross']);
  });

  it('単元に着手していなければ、要となる語を知っていても出さない', () => {
    const crossUnit = point({ id: 'g-cross', unitId: 'u3', anchorCardId: 'c-shi' });
    const progress = learned(['c-shi']); // u3 には触れていない
    const started = startedUnits(UNITS, progress);
    expect(availablePoints([crossUnit], progress, started)).toEqual([]);
  });

  it('何も学んでいなければ候補はゼロ', () => {
    expect(availablePoints(POINTS, new Map(), new Set())).toEqual([]);
  });
});

describe('buildGrammarQuestions', () => {
  const progress = learned(['c-shi', 'c-hen', 'c-zai', 'c-le']);
  const started = startedUnits(UNITS, progress);

  function build(count: number, seed = 5) {
    return buildGrammarQuestions({
      points: POINTS,
      progressById: progress,
      startedUnitIds: started,
      course: ZH,
      count,
      rng: createRng(seed),
    });
  }

  it('要求した数だけ作る', () => {
    expect(build(2)).toHaveLength(2);
    expect(build(4)).toHaveLength(4);
  });

  it('候補より多くは作らない', () => {
    expect(build(10).length).toBeLessThanOrEqual(POINTS.length);
  });

  it('0 問なら何も作らない', () => {
    expect(build(0)).toEqual([]);
  });

  it('同じ文法項目を重複させない', () => {
    const ids = build(4).map((q) => q.grammarId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('文法問題は根拠の文法項目を持ち、正解できる形になっている', () => {
    for (const q of build(4)) {
      expect(q.grammarId).toBeTruthy();
      expect(q.kind === 'grammarFill' || q.kind === 'grammarOrder').toBe(true);
      expect(isCorrect(q, q.answer)).toBe(true);
    }
  });

  it('空所補充には選択肢と完成文が付く', () => {
    const fills = build(4).filter((q) => q.kind === 'grammarFill');
    expect(fills.length).toBeGreaterThan(0);
    for (const q of fills) {
      expect(q.choices).toContain(q.answer);
      expect(q.choices.length).toBe(4);
      expect(q.completed).toBeTruthy();
      expect(q.completed).not.toContain(BLANK);
    }
  });

  it('語順問題のチップは正解の並びのままにならない', () => {
    // 語順問題が選ばれる seed を探す（形式は確率的に決まるため）。
    for (let seed = 0; seed < 30; seed += 1) {
      const order = build(4, seed).find((q) => q.kind === 'grammarOrder');
      if (!order) continue;
      expect(order.tokens!.join('')).not.toBe(order.answer);
      expect([...order.tokens!].sort().join('')).toBe([...order.answer].sort().join(''));
      return;
    }
    throw new Error('語順問題が一度も出題されなかった');
  });

  it('正誤は要となる語の SRS に返る', () => {
    for (const q of build(4)) {
      const p = POINTS.find((x) => x.id === q.grammarId)!;
      expect(q.cardId).toBe(p.anchorCardId);
    }
  });
});

describe('fillBlank', () => {
  it('漢字圏では空白を畳む', () => {
    expect(fillBlank(`我 ${BLANK} 学生。`, '是', 'han')).toBe('我是学生。');
  });

  it('ラテン文字では語の区切りを残す', () => {
    expect(fillBlank(`I ${BLANK} fine.`, 'am', 'latin')).toBe('I am fine.');
  });
});

describe('レッスン全体に占める文法問題', () => {
  const progress = learned(['c-shi', 'c-hen', 'c-zai', 'c-le']);
  const started = startedUnits(UNITS, progress);

  function lesson(grammarCount: number) {
    return buildQuestions({
      cards: CARDS,
      course: ZH,
      progressById: progress,
      now: T0,
      newCardsIntroducedToday: 0,
      dailyNewCardLimit: 10,
      speechAvailable: false,
      seed: 11,
      grammarPoints: POINTS,
      grammarCount,
      startedUnitIds: started,
    });
  }

  it('設定した数だけ文法問題が混ざり、総数は変わらない', () => {
    for (const count of [0, 1, 3]) {
      const questions = lesson(count);
      expect(questions).toHaveLength(8);
      expect(questions.filter((q) => q.grammarId !== undefined)).toHaveLength(count);
    }
  });

  it('文法問題を出さない設定なら 1 問も混ざらない', () => {
    expect(lesson(0).every((q) => q.grammarId === undefined)).toBe(true);
  });

  it('文法の候補が無ければ語彙問題で埋まる', () => {
    const questions = buildQuestions({
      cards: CARDS,
      course: ZH,
      progressById: progress,
      now: T0,
      newCardsIntroducedToday: 0,
      dailyNewCardLimit: 10,
      speechAvailable: false,
      seed: 11,
      grammarPoints: [],
      grammarCount: 3,
      startedUnitIds: started,
    });
    expect(questions).toHaveLength(8);
    expect(questions.every((q) => q.grammarId === undefined)).toBe(true);
  });
});
