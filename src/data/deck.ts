/**
 * 学習デッキ（日本語話者向け・英語）。
 *
 * デッキは差し替え可能なコンテンツとして独立させている。
 * 他言語コースを追加する場合、このファイルと同形のモジュールを足すだけでよい。
 */

import type { Card, Unit } from '@/domain/types';

interface RawCard {
  id: string;
  front: string;
  back: string;
  reading?: string;
  kind?: 'word' | 'phrase';
  tags?: Card['tags'];
  chatUsage?: string;
}

function unitOf(unitId: string, raws: readonly RawCard[]): Card[] {
  return raws.map((r) => ({
    id: r.id,
    unitId,
    front: r.front,
    back: r.back,
    reading: r.reading,
    kind: r.kind ?? (r.front.includes(' ') ? 'phrase' : 'word'),
    tags: r.tags ?? ['daily'],
    chatUsage: r.chatUsage,
  }));
}

const greetings = unitOf('u1', [
  { id: 'c-hello', front: 'Hello', back: 'こんにちは', reading: 'ハロー', tags: ['greeting'], chatUsage: 'あいさつするとき' },
  { id: 'c-goodmorning', front: 'Good morning', back: 'おはよう', reading: 'グッド モーニング', tags: ['greeting'], chatUsage: '朝のあいさつ' },
  { id: 'c-goodnight', front: 'Good night', back: 'おやすみ', reading: 'グッド ナイト', tags: ['greeting'], chatUsage: '寝るまえに' },
  { id: 'c-thankyou', front: 'Thank you', back: 'ありがとう', reading: 'サンキュー', tags: ['greeting'] },
  { id: 'c-sorry', front: "I'm sorry", back: 'ごめんなさい', reading: 'アイム ソーリー', tags: ['greeting'] },
  { id: 'c-nicetomeet', front: 'Nice to meet you', back: 'はじめまして', reading: 'ナイス トゥ ミート ユー', tags: ['greeting'] },
  { id: 'c-howareyou', front: 'How are you?', back: '元気ですか？', reading: 'ハウ アー ユー', tags: ['greeting', 'mood'] },
  { id: 'c-seeyou', front: 'See you later', back: 'またね', reading: 'シー ユー レイター', tags: ['greeting'] },
  { id: 'c-welcome', front: "You're welcome", back: 'どういたしまして', reading: 'ユア ウェルカム', tags: ['greeting'] },
  { id: 'c-excuseme', front: 'Excuse me', back: 'すみません', reading: 'エクスキューズ ミー', tags: ['greeting', 'travel'] },
]);

const feelings = unitOf('u2', [
  { id: 'c-happy', front: 'happy', back: 'うれしい', reading: 'ハッピー', tags: ['mood'] },
  { id: 'c-sad', front: 'sad', back: 'かなしい', reading: 'サッド', tags: ['mood'] },
  { id: 'c-tired', front: 'tired', back: 'つかれた', reading: 'タイアード', tags: ['mood'] },
  { id: 'c-sleepy', front: 'sleepy', back: 'ねむい', reading: 'スリーピー', tags: ['mood'] },
  { id: 'c-hungry', front: 'hungry', back: 'おなかがすいた', reading: 'ハングリー', tags: ['mood'] },
  { id: 'c-excited', front: 'excited', back: 'わくわくする', reading: 'エキサイテッド', tags: ['mood'] },
  { id: 'c-imfine', front: "I'm fine", back: '元気だよ', reading: 'アイム ファイン', tags: ['mood'], chatUsage: '調子を聞かれたら' },
  { id: 'c-imtired', front: "I'm tired", back: 'つかれたよ', reading: 'アイム タイアード', tags: ['mood'] },
  { id: 'c-imhappy', front: "I'm happy", back: 'しあわせだよ', reading: 'アイム ハッピー', tags: ['mood'] },
  { id: 'c-sokind', front: "That's so kind", back: 'やさしいね', reading: 'ザッツ ソー カインド', tags: ['mood'] },
  { id: 'c-nervous', front: 'nervous', back: 'きんちょうする', reading: 'ナーバス', tags: ['mood'] },
  { id: 'c-proud', front: 'proud', back: 'ほこらしい', reading: 'プラウド', tags: ['mood'] },
]);

const favorites = unitOf('u3', [
  { id: 'c-ilike', front: 'I like it', back: 'それが好き', reading: 'アイ ライク イット', tags: ['favorite'], chatUsage: '好きなものを伝えるとき' },
  { id: 'c-ilove', front: 'I love this', back: 'これ大好き', reading: 'アイ ラブ ジス', tags: ['favorite'] },
  { id: 'c-favorite', front: 'my favorite', back: 'わたしのお気に入り', reading: 'マイ フェイバリット', tags: ['favorite'] },
  { id: 'c-music', front: 'music', back: 'おんがく', reading: 'ミュージック', tags: ['favorite'] },
  { id: 'c-coffee', front: 'coffee', back: 'コーヒー', reading: 'コーヒー', tags: ['favorite'] },
  { id: 'c-book', front: 'a book', back: '本', reading: 'ア ブック', tags: ['favorite'] },
  { id: 'c-cat', front: 'a cat', back: 'ねこ', reading: 'ア キャット', tags: ['favorite'] },
  { id: 'c-rain', front: 'the rain', back: '雨', reading: 'ザ レイン', tags: ['favorite'] },
  { id: 'c-whatdoyoulike', front: 'What do you like?', back: '何が好き？', reading: 'ワット ドゥ ユー ライク', tags: ['favorite'] },
  { id: 'c-metoo', front: 'Me too', back: 'わたしも', reading: 'ミー トゥー', tags: ['favorite', 'mood'] },
]);

const travel = unitOf('u4', [
  { id: 'c-wherestation', front: 'Where is the station?', back: '駅はどこですか？', reading: 'ウェア イズ ザ ステーション', tags: ['travel'] },
  { id: 'c-howmuch', front: 'How much is it?', back: 'いくらですか？', reading: 'ハウ マッチ イズ イット', tags: ['travel'] },
  { id: 'c-checkin', front: "I'd like to check in", back: 'チェックインしたいです', reading: 'アイド ライク トゥ チェックイン', tags: ['travel'] },
  { id: 'c-ticket', front: 'a ticket', back: 'きっぷ', reading: 'ア チケット', tags: ['travel'] },
  { id: 'c-airport', front: 'the airport', back: 'くうこう', reading: 'ジ エアポート', tags: ['travel'] },
  { id: 'c-help', front: 'Can you help me?', back: '助けてもらえますか？', reading: 'キャン ユー ヘルプ ミー', tags: ['travel'] },
  { id: 'c-lost', front: "I'm lost", back: '道に迷いました', reading: 'アイム ロスト', tags: ['travel'] },
  { id: 'c-onemore', front: 'One more, please', back: 'もうひとつください', reading: 'ワン モア プリーズ', tags: ['travel'] },
  { id: 'c-delicious', front: "It's delicious", back: 'おいしいです', reading: 'イッツ デリシャス', tags: ['travel', 'favorite'] },
  { id: 'c-bill', front: 'the bill, please', back: 'お会計おねがいします', reading: 'ザ ビル プリーズ', tags: ['travel'] },
]);

const dreams = unitOf('u5', [
  { id: 'c-dream', front: 'a dream', back: 'ゆめ', reading: 'ア ドリーム', tags: ['dream'] },
  { id: 'c-someday', front: 'someday', back: 'いつか', reading: 'サムデイ', tags: ['dream'] },
  { id: 'c-iwantto', front: 'I want to go', back: '行きたい', reading: 'アイ ウォント トゥ ゴー', tags: ['dream', 'travel'] },
  { id: 'c-together', front: 'together', back: 'いっしょに', reading: 'トゥゲザー', tags: ['dream'] },
  { id: 'c-believe', front: 'I believe in you', back: 'きみを信じてる', reading: 'アイ ビリーブ イン ユー', tags: ['dream'] },
  { id: 'c-keepgoing', front: 'Keep going', back: 'その調子', reading: 'キープ ゴーイング', tags: ['dream', 'mood'] },
  { id: 'c-future', front: 'the future', back: 'みらい', reading: 'ザ フューチャー', tags: ['dream'] },
  { id: 'c-promise', front: 'I promise', back: 'やくそくだよ', reading: 'アイ プロミス', tags: ['dream'] },
  { id: 'c-neverchange', front: "It won't change", back: 'かわらないよ', reading: 'イット ウォント チェンジ', tags: ['dream'] },
  { id: 'c-thankyouforall', front: 'Thank you for everything', back: 'ぜんぶ、ありがとう', reading: 'サンキュー フォー エブリシング', tags: ['dream', 'greeting'] },
]);

const daily = unitOf('u6', [
  { id: 'c-today', front: 'today', back: 'きょう', reading: 'トゥデイ', tags: ['daily'] },
  { id: 'c-tomorrow', front: 'tomorrow', back: 'あした', reading: 'トゥモロー', tags: ['daily'] },
  { id: 'c-morning', front: 'the morning', back: 'あさ', reading: 'ザ モーニング', tags: ['daily'] },
  { id: 'c-night', front: 'the night', back: 'よる', reading: 'ザ ナイト', tags: ['daily'] },
  { id: 'c-study', front: 'to study', back: '勉強する', reading: 'トゥ スタディ', tags: ['daily'] },
  { id: 'c-again', front: 'again', back: 'もういちど', reading: 'アゲイン', tags: ['daily'] },
  { id: 'c-alittle', front: 'a little', back: 'すこし', reading: 'ア リトル', tags: ['daily'] },
  { id: 'c-everyday', front: 'every day', back: 'まいにち', reading: 'エブリデイ', tags: ['daily'] },
  { id: 'c-letsgo', front: "Let's go", back: 'いこう', reading: 'レッツ ゴー', tags: ['daily'] },
  { id: 'c-donttworry', front: "Don't worry", back: 'しんぱいしないで', reading: 'ドント ウォーリー', tags: ['daily', 'mood'] },
  { id: 'c-almost', front: 'almost there', back: 'もうすこし', reading: 'オールモスト ゼア', tags: ['daily'] },
  { id: 'c-welldone', front: 'Well done', back: 'よくできました', reading: 'ウェル ダン', tags: ['daily', 'mood'] },
]);

export const CARDS: readonly Card[] = [
  ...greetings,
  ...feelings,
  ...favorites,
  ...travel,
  ...dreams,
  ...daily,
];

export const UNITS: readonly Unit[] = [
  {
    id: 'u1',
    title: 'はじめのあいさつ',
    subtitle: 'ことばの入り口',
    icon: '🌱',
    cardIds: greetings.map((c) => c.id),
  },
  {
    id: 'u2',
    title: 'きもちを言う',
    subtitle: 'うれしい・つかれた',
    icon: '💗',
    cardIds: feelings.map((c) => c.id),
  },
  {
    id: 'u3',
    title: 'すきなもの',
    subtitle: 'これ、好きなんだ',
    icon: '⭐',
    cardIds: favorites.map((c) => c.id),
  },
  {
    id: 'u4',
    title: 'たびのことば',
    subtitle: '遠くへ行くために',
    icon: '🧳',
    cardIds: travel.map((c) => c.id),
  },
  {
    id: 'u5',
    title: 'ゆめのはなし',
    subtitle: 'いつか、いっしょに',
    icon: '✨',
    cardIds: dreams.map((c) => c.id),
  },
  {
    id: 'u6',
    title: 'まいにちのことば',
    subtitle: '暮らしのなかで',
    icon: '🗓️',
    cardIds: daily.map((c) => c.id),
  },
];

export const CARD_BY_ID: ReadonlyMap<string, Card> = new Map(CARDS.map((c) => [c.id, c]));

export function cardById(id: string): Card | undefined {
  return CARD_BY_ID.get(id);
}
