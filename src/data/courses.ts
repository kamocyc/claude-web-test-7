/**
 * 学習コース（学習対象言語）の登録簿。
 *
 * 言語を増やすときに触るのはこのファイルとデッキだけで済むようにしている。
 * 画面やドメインは「コースが複数ある」ことだけを知り、どの言語かは知らない。
 */

import type { Card, CourseId, CourseMeta, Unit } from '@/domain/types';
import { EN_CORE } from './deck.en';
import { ZH_CORE } from './deck.zh';
import { EN_PACK_DECK, ZH_PACK_DECK } from './packs';

/** 準拠するカリキュラム。出典を明示して、教材や試験と行き来できるようにする。 */
export interface Curriculum {
  /** 「HSK 1」のような短いラベル。バッジに使う。 */
  readonly label: string;
  /** 単元構成の根拠。 */
  readonly source: string;
  /** 収録語彙の説明。 */
  readonly coverage: string;
}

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
  readonly curriculum?: Curriculum;
  /** カリキュラム本編と分野別パックを合わせた全カード。 */
  readonly cards: readonly Card[];
  /** カリキュラム本編の単元（課の順）。 */
  readonly units: readonly Unit[];
  /** 分野別パック。本編の進度とは独立している。 */
  readonly packs: readonly Unit[];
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
    cards: [...EN_CORE.cards, ...EN_PACK_DECK.cards],
    units: EN_CORE.units,
    packs: EN_PACK_DECK.units,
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
    curriculum: {
      label: 'HSK 1',
      source: '単元は《HSK标准教程1》全 15 課の構成に沿っています',
      coverage: 'HSK 1 級の語彙 150 語を全て収録（＋各課の例文）',
    },
    cards: [...ZH_CORE.cards, ...ZH_PACK_DECK.cards],
    units: ZH_CORE.units,
    packs: ZH_PACK_DECK.units,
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

/** 分野別パックの 1 つ。存在しなければ undefined。 */
export function packOf(courseId: CourseId | string, packId: string): Unit | undefined {
  return courseOf(courseId).packs.find((p) => p.id === packId);
}
