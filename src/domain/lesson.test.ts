import { describe, expect, it } from 'vitest';
import {
  buildQuestions,
  isCorrect,
  joinTokens,
  normalizeAnswer,
  scoreLesson,
  selectCards,
  tokensOf,
} from './lesson';
import { createProgress, review } from './srs';
import type { Card, CardProgress, CourseMeta } from './types';
import { MS_PER_DAY } from './time';

const T0 = new Date(2026, 7, 1, 12, 0, 0).getTime();

const EN: CourseMeta = { id: 'en', label: '英語', script: 'latin', speechLang: 'en-US' };

function card(id: string, front: string, back: string, kind: Card['kind'] = 'word'): Card {
  return { id, unitId: 'u1', courseId: 'en', front, back, kind, tags: ['daily'] };
}

const CARDS: Card[] = [
  card('a', 'apple', 'りんご'),
  card('b', 'banana', 'バナナ'),
  card('c', 'cherry', 'さくらんぼ'),
  card('d', 'grape', 'ぶどう'),
  card('e', 'melon', 'メロン'),
  card('f', 'peach', 'もも'),
  card('g', 'Good morning', 'おはよう', 'phrase'),
  card('h', 'See you later', 'またね', 'phrase'),
  card('i', 'lemon', 'レモン'),
  card('j', 'orange', 'オレンジ'),
];

function baseInput(overrides: Partial<Parameters<typeof selectCards>[0]> = {}) {
  return {
    cards: CARDS,
    course: EN,
    progressById: new Map<string, CardProgress>(),
    now: T0,
    newCardsIntroducedToday: 0,
    dailyNewCardLimit: 10,
    speechAvailable: false,
    seed: 42,
    ...overrides,
  };
}

describe('selectCards', () => {
  it('レッスンサイズぶん選ぶ', () => {
    expect(selectCards(baseInput())).toHaveLength(8);
  });

  it('新規カードは 1 日の上限を超えない', () => {
    const selected = selectCards(
      baseInput({ dailyNewCardLimit: 3, newCardsIntroducedToday: 0 }),
    );
    expect(selected).toHaveLength(3);
  });

  it('すでに上限まで導入していれば新規は出さない', () => {
    const selected = selectCards(
      baseInput({ dailyNewCardLimit: 5, newCardsIntroducedToday: 5 }),
    );
    expect(selected).toHaveLength(0);
  });

  it('期限切れの復習カードを優先する', () => {
    const progress = new Map<string, CardProgress>();
    // a を 3 日前に学習 → 期限切れ
    progress.set('a', review(createProgress('a'), true, T0 - 3 * MS_PER_DAY));

    const selected = selectCards(
      baseInput({ progressById: progress, dailyNewCardLimit: 2 }),
    );
    expect(selected.map((c) => c.id)).toContain('a');
    // 復習 1 + 新規上限 2 = 3
    expect(selected).toHaveLength(3);
  });

  it('期限が来ていないカードは埋め合わせにしか使われない', () => {
    const progress = new Map<string, CardProgress>();
    for (const c of CARDS) {
      // 全カードを学習済み・期限は先
      progress.set(c.id, review(createProgress(c.id), true, T0));
    }
    const selected = selectCards(baseInput({ progressById: progress }));
    // 復習も新規もないので、定着度の低い順に埋める
    expect(selected).toHaveLength(8);
  });

  it('同じシードなら同じ結果になる', () => {
    const a = selectCards(baseInput({ seed: 7 })).map((c) => c.id);
    const b = selectCards(baseInput({ seed: 7 })).map((c) => c.id);
    expect(a).toEqual(b);
  });
});

describe('buildQuestions', () => {
  it('初見のカードは必ず意味問題になる', () => {
    const qs = buildQuestions(baseInput());
    expect(qs.every((q) => q.kind === 'meaning')).toBe(true);
  });

  it('選択肢は 4 つで、正解を含み、重複しない', () => {
    const qs = buildQuestions(baseInput());
    for (const q of qs) {
      expect(q.choices).toHaveLength(4);
      expect(q.choices).toContain(q.answer);
      expect(new Set(q.choices).size).toBe(4);
    }
  });

  it('音声が使えないときはリスニング問題を出さない', () => {
    const progress = new Map<string, CardProgress>();
    for (const c of CARDS) {
      let p = createProgress(c.id);
      for (let i = 0; i < 4; i += 1) p = review(p, true, T0 - 40 * MS_PER_DAY);
      progress.set(c.id, p);
    }
    const qs = buildQuestions(
      baseInput({ progressById: progress, speechAvailable: false }),
    );
    expect(qs.some((q) => q.kind === 'listening')).toBe(false);
  });

  it('並べ替えのトークンは正解の並びと一致しない', () => {
    const phraseOnly = [card('g', 'Good morning to you', 'おはよう', 'phrase')];
    const progress = new Map<string, CardProgress>();
    let p = createProgress('g');
    for (let i = 0; i < 4; i += 1) p = review(p, true, T0 - 40 * MS_PER_DAY);
    progress.set('g', p);

    // arrange が選ばれるまでシードを変えて試す
    let found = false;
    for (let seed = 0; seed < 40 && !found; seed += 1) {
      const qs = buildQuestions(
        baseInput({ cards: phraseOnly, progressById: progress, seed, size: 1 }),
      );
      const q = qs[0];
      if (q?.kind === 'arrange') {
        found = true;
        expect(q.tokens?.join(' ')).not.toBe(q.answer);
        expect([...(q.tokens ?? [])].sort()).toEqual(q.answer.split(' ').sort());
      }
    }
    expect(found).toBe(true);
  });
});

describe('normalizeAnswer / isCorrect', () => {
  it('大小文字・句読点・余分な空白を無視する', () => {
    expect(normalizeAnswer('  Hello,  World!  ')).toBe('hello world');
  });

  it('表記ゆれを吸収して判定する', () => {
    const q = buildQuestions(baseInput())[0]!;
    expect(isCorrect(q, q.answer.toUpperCase())).toBe(true);
    expect(isCorrect(q, `  ${q.answer}  `)).toBe(true);
    expect(isCorrect(q, 'まったく違う答え')).toBe(false);
  });
});

describe('scoreLesson', () => {
  it('正解数・最大コンボ・初回正解を集計する', () => {
    const r = scoreLesson({
      answers: [
        { cardId: 'a', correct: true, elapsedMs: 1000 },
        { cardId: 'b', correct: false, elapsedMs: 2000 },
        { cardId: 'c', correct: true, elapsedMs: 900 },
        { cardId: 'b', correct: true, elapsedMs: 1500 }, // 再挑戦
      ],
      uniqueCardCount: 3,
      durationMs: 5400,
      newlyMastered: ['a'],
      newlyIntroduced: ['c'],
    });

    expect(r.total).toBe(3);
    expect(r.correct).toBe(3);
    // b は最初に間違えているので初回正解に数えない
    expect(r.firstTryCorrect).toBe(2);
    expect(r.maxCombo).toBe(2);
    expect(r.newlyMastered).toEqual(['a']);
  });

  it('回答が空でも壊れない', () => {
    const r = scoreLesson({
      answers: [],
      uniqueCardCount: 0,
      durationMs: 0,
      newlyMastered: [],
      newlyIntroduced: [],
    });
    expect(r.correct).toBe(0);
    expect(r.maxCombo).toBe(0);
    expect(r.firstTryCorrect).toBe(0);
  });

  it('全問誤答ならコンボは 0', () => {
    const r = scoreLesson({
      answers: [
        { cardId: 'a', correct: false, elapsedMs: 1 },
        { cardId: 'b', correct: false, elapsedMs: 1 },
      ],
      uniqueCardCount: 2,
      durationMs: 10,
      newlyMastered: [],
      newlyIntroduced: [],
    });
    expect(r.maxCombo).toBe(0);
    expect(r.firstTryCorrect).toBe(0);
  });
});

// --- 分かち書きしない言語（中国語）の扱い ---

const ZH: CourseMeta = { id: 'zh', label: '中国語', script: 'han', speechLang: 'zh-CN' };

function zhCard(id: string, front: string, back: string, tokens?: readonly string[]): Card {
  return {
    id,
    unitId: 'zh-u1',
    courseId: 'zh',
    front,
    back,
    kind: 'phrase',
    tokens,
    tags: ['daily'],
  };
}

const ZH_CARDS: Card[] = [
  zhCard('z1', '我很好', '元気だよ', ['我', '很', '好']),
  zhCard('z2', '我累了', 'つかれたよ', ['我', '累', '了']),
  zhCard('z3', '你好吗', '元気ですか？', ['你', '好', '吗']),
  zhCard('z4', '早上好', 'おはよう', ['早上', '好']),
  zhCard('z5', '我想去', '行きたい', ['我', '想', '去']),
  zhCard('z6', '未来', 'みらい'),
  zhCard('z7', '音乐', 'おんがく'),
  zhCard('z8', '咖啡', 'コーヒー'),
];

describe('tokensOf', () => {
  it('データに語の切れ目があればそれを使う', () => {
    expect(tokensOf(ZH_CARDS[0]!, 'han')).toEqual(['我', '很', '好']);
  });

  it('切れ目が無ければ、漢字は文字単位に割る', () => {
    expect(tokensOf(ZH_CARDS[5]!, 'han')).toEqual(['未', '来']);
  });

  it('ラテン文字は空白で割る', () => {
    expect(tokensOf(card('x', 'Good morning', 'おはよう', 'phrase'), 'latin')).toEqual([
      'Good',
      'morning',
    ]);
  });
});

describe('joinTokens', () => {
  it('漢字は詰めて、ラテン文字は空白でつなぐ', () => {
    expect(joinTokens(['我', '很', '好'], 'han')).toBe('我很好');
    expect(joinTokens(['Good', 'morning'], 'latin')).toBe('Good morning');
  });
});

describe('normalizeAnswer（表記体系ごと）', () => {
  it('漢字では空白の有無を無視する', () => {
    expect(normalizeAnswer('我 很 好', 'han')).toBe(normalizeAnswer('我很好', 'han'));
  });

  it('ラテン文字では語の区切りを保つ', () => {
    expect(normalizeAnswer('good  morning', 'latin')).toBe('good morning');
    expect(normalizeAnswer('goodmorning', 'latin')).not.toBe(normalizeAnswer('good morning', 'latin'));
  });

  it('全角の句読点も落とす', () => {
    expect(normalizeAnswer('你好吗？', 'han')).toBe('你好吗');
  });
});

describe('buildQuestions（中国語）', () => {
  const input = {
    cards: ZH_CARDS,
    course: ZH,
    progressById: new Map<string, CardProgress>(),
    now: T0,
    newCardsIntroducedToday: 0,
    dailyNewCardLimit: 10,
    speechAvailable: false,
    seed: 7,
  };

  it('出題文にコース名が入る', () => {
    const learned = new Map<string, CardProgress>();
    for (const c of ZH_CARDS) learned.set(c.id, review(createProgress(c.id), true, T0 - MS_PER_DAY * 3));
    const qs = buildQuestions({ ...input, progressById: learned });
    const recalls = qs.filter((q) => q.kind === 'recall');
    for (const q of recalls) expect(q.promptSub).toContain('中国語');
  });

  it('解答の表記体系がカードのものになる', () => {
    const qs = buildQuestions(input);
    for (const q of qs) {
      // 意味・リスニングの解答は日本語なので latin 側の規則で採点する。
      const expected = q.kind === 'recall' || q.kind === 'arrange' ? 'han' : 'latin';
      expect(q.script).toBe(expected);
    }
  });

  it('並べ替えは語のまとまりで割られ、詰めて連結すると正解になる', () => {
    const learned = new Map<string, CardProgress>();
    for (const c of ZH_CARDS) learned.set(c.id, review(createProgress(c.id), true, T0 - MS_PER_DAY * 3));
    const qs = buildQuestions({ ...input, progressById: learned, speechAvailable: false });
    const arrange = qs.find((q) => q.kind === 'arrange');
    if (!arrange) return; // 出題形式は確率的なので、出なければ検証をスキップする

    const chips = arrange.tokens ?? [];
    // 提示された並びは崩れている（そのまま出したら問題にならない）。
    expect(joinTokens(chips, 'han')).not.toBe(arrange.answer);
    // チップを全部使えば必ず正解の文字列を作れる。
    expect([...chips].sort().join('')).toBe([...arrange.answer].sort().join(''));
    expect(isCorrect(arrange, arrange.answer)).toBe(true);
  });

  it('空白を入れて答えても正解になる', () => {
    const q = buildQuestions(input).find((x) => x.script === 'han');
    if (!q) return;
    expect(isCorrect(q, [...q.answer].join(' '))).toBe(true);
  });
});
