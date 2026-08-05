/**
 * デッキ定義から `Card` / `Unit` を組み立てる共通処理。
 *
 * コースを増やしても組み立てのルール（ID の名前空間、語/句の判定、
 * 並べ替えトークンの解釈、語彙表の付与）が食い違わないよう、1 か所に寄せている。
 */

import type { Card, CourseId, DomainId, Script, Unit } from '@/domain/types';

export interface RawCard {
  /** コース内で一意な ID。実際の CardId には `<courseId>-` が付く。 */
  readonly id: string;
  readonly front: string;
  readonly back: string;
  readonly reading?: string;
  readonly kind?: Card['kind'];
  /**
   * 並べ替え問題の語の切れ目を空白区切りで書く。
   * 分かち書きしない言語（中国語）のフレーズにだけ必要。
   */
  readonly seg?: string;
  readonly tags?: Card['tags'];
  readonly chatUsage?: string;
  /**
   * 例文カード。語彙表（`syllabus`）には含めず、単元の練習用として置く。
   * 語彙だけでは語順を扱えないので、各課に数枚ずつ入れている。
   */
  readonly example?: boolean;
}

export interface RawUnit {
  /** コース内で一意な ID。実際の UnitId には `<courseId>-` が付く。 */
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly cards: readonly RawCard[];
  /** 教材上の課番号。カリキュラム準拠の単元だけが持つ。 */
  readonly lessonNo?: number;
  /** この課の語が載っている語彙表（例: `HSK 1`）。例文カードには付かない。 */
  readonly syllabus?: string;
  /** 分野別パックのときの分野。 */
  readonly domain?: DomainId;
}

export interface BuiltDeck {
  readonly cards: readonly Card[];
  readonly units: readonly Unit[];
}

/**
 * 語か句かを判定する。
 * ラテン文字は空白の有無で足りるが、漢字圏は空白が無いので文字数で見る。
 */
function inferKind(raw: RawCard, script: Script): Card['kind'] {
  // 例文は必ず句として扱う（並べ替え問題の対象にする）。
  if (raw.example) return 'phrase';
  if (script === 'han') return [...raw.front].length >= 4 ? 'phrase' : 'word';
  return raw.front.trim().includes(' ') ? 'phrase' : 'word';
}

/** ラテン文字は空白でそのまま割れるので、`seg` を書くのは分かち書きしない言語だけ。 */
function tokensOf(raw: RawCard): readonly string[] | undefined {
  return raw.seg ? raw.seg.split(/\s+/).filter(Boolean) : undefined;
}

export function buildDeck(
  courseId: CourseId,
  script: Script,
  rawUnits: readonly RawUnit[],
  unitKind: Unit['kind'] = 'core',
): BuiltDeck {
  const cards: Card[] = [];
  const units: Unit[] = [];

  for (const rawUnit of rawUnits) {
    const unitId = `${courseId}-${rawUnit.id}`;
    const unitCards = rawUnit.cards.map<Card>((raw) => ({
      id: `${courseId}-${raw.id}`,
      unitId,
      courseId,
      front: raw.front,
      back: raw.back,
      reading: raw.reading,
      kind: raw.kind ?? inferKind(raw, script),
      tokens: tokensOf(raw),
      tags: raw.tags ?? ['daily'],
      chatUsage: raw.chatUsage,
      syllabus: raw.example ? undefined : rawUnit.syllabus,
    }));

    cards.push(...unitCards);
    units.push({
      id: unitId,
      courseId,
      kind: unitKind,
      title: rawUnit.title,
      subtitle: rawUnit.subtitle,
      icon: rawUnit.icon,
      cardIds: unitCards.map((c) => c.id),
      lessonNo: rawUnit.lessonNo,
      syllabus: rawUnit.syllabus,
      domain: rawUnit.domain,
    });
  }

  return { cards, units };
}
