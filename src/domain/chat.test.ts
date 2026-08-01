import { describe, expect, it } from 'vitest';
import { buildPrompt, classify, topicCardCount, usableCards } from './chat';
import { createProgress, review } from './srs';
import type { Card, CardProgress } from './types';

const T0 = new Date(2026, 7, 1, 12, 0, 0).getTime();

const hello: Card = {
  id: 'hello',
  unitId: 'u1',
  courseId: 'en',
  front: 'Hello',
  back: 'こんにちは',
  kind: 'word',
  tags: ['greeting'],
};
const morning: Card = {
  id: 'morning',
  unitId: 'u1',
  courseId: 'en',
  front: 'Good morning',
  back: 'おはよう',
  kind: 'phrase',
  tags: ['greeting'],
};
const fine: Card = {
  id: 'fine',
  unitId: 'u2',
  courseId: 'en',
  front: "I'm fine",
  back: '元気だよ',
  kind: 'phrase',
  tags: ['mood'],
};

const ALL = [hello, morning, fine];

/** 指定カードを review 段階まで進めた進捗マップを作る。 */
function learned(ids: readonly string[]): Map<string, CardProgress> {
  const map = new Map<string, CardProgress>();
  for (const id of ids) {
    map.set(id, review(createProgress(id), true, T0));
  }
  return map;
}

describe('classify', () => {
  it('期待どおりのフレーズを expected と判定する', () => {
    const r = classify({ input: 'Hello', expectedCard: hello, usableCards: ALL, script: 'latin' });
    expect(r.intent).toBe('expected');
    expect(r.matchedCardId).toBe('hello');
  });

  it('大小文字や記号のゆれを吸収する', () => {
    expect(classify({ input: '  HELLO!  ', expectedCard: hello, usableCards: ALL, script: 'latin' }).intent).toBe(
      'expected',
    );
    expect(classify({ input: 'im fine', expectedCard: fine, usableCards: ALL, script: 'latin' }).intent).toBe(
      'expected',
    );
  });

  it('文中に含まれていれば拾う', () => {
    const r = classify({
      input: 'Good morning, Lumi!',
      expectedCard: morning,
      usableCards: ALL,
      script: 'latin',
    });
    expect(r.intent).toBe('expected');
  });

  it('習得済みの別フレーズは knownAlternative になる', () => {
    const r = classify({ input: 'Good morning', expectedCard: hello, usableCards: ALL, script: 'latin' });
    expect(r.intent).toBe('knownAlternative');
    expect(r.matchedCardId).toBe('morning');
  });

  it('知らない入力は unknown', () => {
    const r = classify({
      input: 'supercalifragilistic',
      expectedCard: hello,
      usableCards: ALL,
      script: 'latin',
    });
    expect(r.intent).toBe('unknown');
    expect(r.matchedCardId).toBeNull();
  });

  it('空入力は empty', () => {
    expect(classify({ input: '   ', expectedCard: hello, usableCards: ALL, script: 'latin' }).intent).toBe('empty');
  });

  it('語の重なりが十分あれば正解とみなす', () => {
    // "Good morning" の 2 語中 2 語が含まれる
    const r = classify({
      input: 'morning good',
      expectedCard: morning,
      usableCards: ALL,
      script: 'latin',
    });
    expect(r.intent).toBe('expected');
  });
});

describe('usableCards', () => {
  it('復習段階に達したカードだけ使える', () => {
    const map = learned(['hello']);
    const usable = usableCards(ALL, map);
    expect(usable.map((c) => c.id)).toEqual(['hello']);
  });

  it('トピックで絞り込める', () => {
    const map = learned(['hello', 'fine']);
    expect(usableCards(ALL, map, 'greeting').map((c) => c.id)).toEqual(['hello']);
    expect(usableCards(ALL, map, 'mood').map((c) => c.id)).toEqual(['fine']);
  });

  it('未学習カードは含まれない', () => {
    expect(usableCards(ALL, new Map())).toHaveLength(0);
  });
});

describe('topicCardCount', () => {
  it('該当タグの習得済み枚数を返す', () => {
    const map = learned(['hello', 'morning', 'fine']);
    expect(topicCardCount(ALL, map, 'greeting')).toBe(2);
    expect(topicCardCount(ALL, map, 'mood')).toBe(1);
    expect(topicCardCount(ALL, map, 'travel')).toBe(0);
  });
});

describe('buildPrompt', () => {
  const text = (c: Card) => `「${c.back}」は？`;

  it('使えるカードが無ければ null', () => {
    expect(buildPrompt('greeting', [], text, 0)).toBeNull();
  });

  it('期待カードが選択肢に含まれる', () => {
    const p = buildPrompt('greeting', ALL, text, 0)!;
    expect(p.choices).toContain(p.expectedCardId);
  });

  it('選択肢に重複がない', () => {
    for (let counter = 0; counter < 12; counter += 1) {
      const p = buildPrompt('greeting', ALL, text, counter)!;
      expect(new Set(p.choices).size).toBe(p.choices.length);
    }
  });

  it('カウンタを進めると期待カードが変わる', () => {
    const ids = new Set<string>();
    for (let counter = 0; counter < ALL.length; counter += 1) {
      ids.add(buildPrompt('greeting', ALL, text, counter)!.expectedCardId);
    }
    expect(ids.size).toBe(ALL.length);
  });

  it('カードが 1 枚でも成立する', () => {
    const p = buildPrompt('greeting', [hello], text, 3)!;
    expect(p.expectedCardId).toBe('hello');
    expect(p.choices).toEqual(['hello']);
  });

  it('問いかけ文が生成関数どおりになる', () => {
    const p = buildPrompt('greeting', [hello], text, 0)!;
    expect(p.text).toBe('「こんにちは」は？');
  });
});

// --- 分かち書きしない言語（中国語）の扱い ---

const zhHello: Card = {
  id: 'zh-hello',
  unitId: 'zh-u1',
  courseId: 'zh',
  front: '你好',
  back: 'こんにちは',
  kind: 'word',
  tags: ['greeting'],
};
const zhMorning: Card = {
  id: 'zh-morning',
  unitId: 'zh-u1',
  courseId: 'zh',
  front: '早上好',
  back: 'おはよう',
  kind: 'phrase',
  tags: ['greeting'],
};

const ZH_ALL = [zhHello, zhMorning];

describe('classify（中国語）', () => {
  it('そのままの入力を expected と判定する', () => {
    const r = classify({ input: '你好', expectedCard: zhHello, usableCards: ZH_ALL, script: 'han' });
    expect(r.intent).toBe('expected');
  });

  it('空白を挟んで入力しても拾う', () => {
    const r = classify({
      input: '早 上 好',
      expectedCard: zhMorning,
      usableCards: ZH_ALL,
      script: 'han',
    });
    expect(r.intent).toBe('expected');
  });

  it('文中に含まれていれば拾う（2 文字から包含とみなす）', () => {
    const r = classify({
      input: '你好，露米！',
      expectedCard: zhHello,
      usableCards: ZH_ALL,
      script: 'han',
    });
    expect(r.intent).toBe('expected');
  });

  it('習得済みの別フレーズは knownAlternative になる', () => {
    const r = classify({
      input: '早上好',
      expectedCard: zhHello,
      usableCards: ZH_ALL,
      script: 'han',
    });
    expect(r.intent).toBe('knownAlternative');
    expect(r.matchedCardId).toBe('zh-morning');
  });

  it('関係のない入力は unknown', () => {
    const r = classify({
      input: '再见',
      expectedCard: zhHello,
      usableCards: ZH_ALL,
      script: 'han',
    });
    expect(r.intent).toBe('unknown');
  });
});
