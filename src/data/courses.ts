/**
 * 学習コース（学習対象言語）の登録簿。
 *
 * 言語を増やすときに触るのはこのファイルとデッキだけで済むようにしている。
 * 画面やドメインは「コースが複数ある」ことだけを知り、どの言語かは知らない。
 */

import type { Card, CourseId, CourseMeta, Unit } from '@/domain/types';
import { EN_DECK } from './deck.en';
import { ZH_DECK } from './deck.zh';

export interface Course extends CourseMeta {
  /** 日本語での言語名。 */
  readonly name: string;
  /** その言語自身での呼び名。選択画面で雰囲気を出すために使う。 */
  readonly nativeName: string;
  readonly emoji: string;
  /** 選択画面での一言。 */
  readonly tagline: string;
  /** `reading` 欄の見出し（カナ／ピンイン）。 */
  readonly readingLabel: string;
  /** 並べ替え問題でチップをつなぐ文字。 */
  readonly joiner: string;
  readonly cards: readonly Card[];
  readonly units: readonly Unit[];
}

export const COURSES: readonly Course[] = [
  {
    id: 'en',
    name: '英語',
    nativeName: 'English',
    emoji: '🇬🇧',
    tagline: '世界でいちばん通じることば',
    label: '英語',
    script: 'latin',
    speechLang: 'en-US',
    readingLabel: 'カナ',
    joiner: ' ',
    cards: EN_DECK.cards,
    units: EN_DECK.units,
  },
  {
    id: 'zh',
    name: '中国語',
    nativeName: '中文',
    emoji: '🇨🇳',
    tagline: '漢字が助けてくれることば',
    label: '中国語',
    script: 'han',
    speechLang: 'zh-CN',
    readingLabel: 'ピンイン',
    joiner: '',
    cards: ZH_DECK.cards,
    units: ZH_DECK.units,
  },
];

export const DEFAULT_COURSE_ID: CourseId = 'en';

const BY_ID: ReadonlyMap<CourseId, Course> = new Map(COURSES.map((c) => [c.id, c]));

export function isCourseId(value: unknown): value is CourseId {
  return typeof value === 'string' && BY_ID.has(value as CourseId);
}

/** 未知の ID でも落とさない。保存データが古い・壊れている場合の保険。 */
export function courseOf(id: CourseId | string | null | undefined): Course {
  if (isCourseId(id)) return BY_ID.get(id)!;
  return BY_ID.get(DEFAULT_COURSE_ID)!;
}

/** ドメインに渡す用の、コンテンツを含まない情報。 */
export function courseMetaOf(id: CourseId | string | null | undefined): CourseMeta {
  const c = courseOf(id);
  return { id: c.id, label: c.label, script: c.script, speechLang: c.speechLang };
}
