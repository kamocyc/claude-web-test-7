/**
 * デッキの整合性テスト。
 *
 * コンテンツは手で書くものなので、コードより壊れやすい。
 * ID の重複や名前空間の付け忘れは、進捗データを静かに壊すため
 * 「動くけれど間違っている」状態になりやすい。ここで機械的に止める。
 */

import { describe, expect, it } from 'vitest';
import { COURSES, courseMetaOf, courseOf, isCourseId } from './courses';
import { ALL_CARDS, cardById, cardsFor, packsFor, unitsFor } from './deck';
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
    expect(cardById('zh-w-ni')?.front).toBe('你');
    // 名前空間の無い ID は引けない（v1 データがそのまま紛れ込まないように）。
    expect(cardById('c-hello')).toBeUndefined();
  });
});

describe.each(COURSES)('デッキ: $name', (course) => {
  it('ユニットのカード ID がすべて実在する', () => {
    for (const unit of [...course.units, ...course.packs]) {
      expect(unit.cardIds.length).toBeGreaterThan(0);
      for (const id of unit.cardIds) expect(cardById(id)).toBeDefined();
    }
  });

  it('カードはいずれかの単元またはパックに属する', () => {
    const inUnits = new Set([...course.units, ...course.packs].flatMap((u) => u.cardIds));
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

  it('cardsFor / unitsFor / packsFor が同じ内容を返す', () => {
    expect(cardsFor(course.id)).toBe(course.cards);
    expect(unitsFor(course.id)).toBe(course.units);
    expect(packsFor(course.id)).toBe(course.packs);
  });

  it('本編の単元は core、パックは pack と印が付いている', () => {
    for (const unit of course.units) expect(unit.kind).toBe('core');
    for (const pack of course.packs) expect(pack.kind).toBe('pack');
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

  it('《HSK标准教程1》と同じ 15 課で構成されている', () => {
    expect(zh.units.length).toBe(15);
    expect(zh.units.map((u) => u.lessonNo)).toEqual([...Array(15)].map((_, i) => i + 1));
  });

  it('全ての単元が HSK 1 の語彙表に紐づいている', () => {
    for (const unit of zh.units) expect(unit.syllabus).toBe('HSK 1');
  });
});


/**
 * HSK 1 級の語彙表（150 語）。
 *
 * 出典: 汉办公布の HSK（2.0）1 級語彙表。
 * これは「デッキがカリキュラムに準拠している」ことの検査基準そのものなので、
 * デッキ側を編集したときに一緒に書き換えてはいけない。
 */
const HSK1_WORDS: readonly string[] = [
  '爱', '八', '爸爸', '杯子', '北京', '本', '不客气', '不', '菜', '茶',
  '吃', '出租车', '打电话', '大', '的', '点', '电脑', '电视', '电影', '东西',
  '都', '读', '对不起', '多', '多少', '儿子', '二', '饭店', '飞机', '分钟',
  '高兴', '个', '工作', '狗', '汉语', '好', '号', '喝', '和', '很',
  '后面', '回', '会', '几', '家', '叫', '今天', '九', '开', '看',
  '看见', '块', '来', '老师', '了', '冷', '里', '六', '妈妈', '吗',
  '买', '猫', '没关系', '没有', '米饭', '明天', '名字', '哪', '哪儿', '那',
  '呢', '能', '你', '年', '女儿', '朋友', '漂亮', '苹果', '七', '钱',
  '前面', '请', '去', '热', '人', '认识', '三', '商店', '上', '上午',
  '少', '谁', '什么', '十', '时候', '是', '书', '水', '水果', '睡觉',
  '说', '四', '岁', '他', '她', '太', '天气', '听', '同学', '喂',
  '我', '我们', '五', '喜欢', '下', '下午', '下雨', '先生', '现在', '想',
  '小', '小姐', '些', '写', '谢谢', '星期', '学生', '学习', '学校', '一',
  '衣服', '医生', '医院', '椅子', '一点儿', '有', '月', '在', '再见', '怎么',
  '怎么样', '这', '中国', '中午', '住', '桌子', '字', '昨天', '做', '坐',
];

describe('中国語コースの HSK 1 準拠', () => {
  const zh = courseOf('zh');
  const syllabusWords = zh.cards
    .filter((c) => c.syllabus === 'HSK 1')
    .map((c) => c.front);

  it('語彙表がちょうど 150 語である（テスト側の取り違え検知）', () => {
    expect(HSK1_WORDS.length).toBe(150);
    expect(new Set(HSK1_WORDS).size).toBe(150);
  });

  it('HSK 1 の 150 語を過不足なく収録している', () => {
    expect([...syllabusWords].sort()).toEqual([...HSK1_WORDS].sort());
  });

  it('語彙表に無い語に HSK 1 の印を付けていない', () => {
    const extra = syllabusWords.filter((w) => !HSK1_WORDS.includes(w));
    expect(extra).toEqual([]);
  });

  it('例文カードは語彙表に数えない', () => {
    const examples = zh.cards.filter((c) => c.kind === 'phrase' && c.syllabus === undefined);
    expect(examples.length).toBeGreaterThan(0);
    for (const card of examples) expect(HSK1_WORDS).not.toContain(card.front);
  });

  it('パックのカードは語彙表に紐づかない（本編と混ざらない）', () => {
    const packIds = new Set(zh.packs.flatMap((p) => p.cardIds));
    for (const card of zh.cards.filter((c) => packIds.has(c.id))) {
      expect(card.syllabus).toBeUndefined();
    }
  });
});
