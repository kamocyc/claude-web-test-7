/**
 * 学習デッキ（日本語話者向け・中国語／簡体字・普通話）。
 *
 * 構成は英語コースと対にしてある。同じ場面のことばが両コースに
 * 存在するので、切り替えても「どこまで進んだか」の感覚が保てる。
 *
 * `reading` はピンイン（声調記号つき）。日本語話者にとって
 * 中国語の壁はまず発音なので、カード表面には常に併記する。
 * `seg` は並べ替え問題の語の切れ目。中国語は分かち書きしないため、
 * 文字単位に割ると語の学習にならない。語のまとまりで持たせている。
 */

import { buildDeck, type RawUnit } from './deckBuilder';

const UNIT_DEFS: readonly RawUnit[] = [
  {
    id: 'u1',
    title: 'はじめのあいさつ',
    subtitle: 'ことばの入り口',
    icon: '🌱',
    cards: [
      { id: 'c-hello', front: '你好', back: 'こんにちは', reading: 'nǐ hǎo', tags: ['greeting'], chatUsage: 'あいさつするとき' },
      { id: 'c-goodmorning', front: '早上好', back: 'おはよう', reading: 'zǎoshang hǎo', seg: '早上 好', tags: ['greeting'], chatUsage: '朝のあいさつ' },
      { id: 'c-goodnight', front: '晚安', back: 'おやすみ', reading: 'wǎn ān', tags: ['greeting'], chatUsage: '寝るまえに' },
      { id: 'c-thankyou', front: '谢谢', back: 'ありがとう', reading: 'xièxie', tags: ['greeting'] },
      { id: 'c-sorry', front: '对不起', back: 'ごめんなさい', reading: 'duìbuqǐ', tags: ['greeting'] },
      { id: 'c-nicetomeet', front: '很高兴认识你', back: 'はじめまして', reading: 'hěn gāoxìng rènshi nǐ', seg: '很 高兴 认识 你', tags: ['greeting'] },
      { id: 'c-howareyou', front: '你好吗', back: '元気ですか？', reading: 'nǐ hǎo ma', seg: '你 好 吗', tags: ['greeting', 'mood'] },
      { id: 'c-seeyou', front: '再见', back: 'またね', reading: 'zàijiàn', tags: ['greeting'] },
      { id: 'c-welcome', front: '不客气', back: 'どういたしまして', reading: 'bú kèqi', seg: '不 客气', tags: ['greeting'] },
      { id: 'c-excuseme', front: '请问', back: 'すみません（たずねるとき）', reading: 'qǐngwèn', tags: ['greeting', 'travel'] },
    ],
  },
  {
    id: 'u2',
    title: 'きもちを言う',
    subtitle: 'うれしい・つかれた',
    icon: '💗',
    cards: [
      { id: 'c-happy', front: '高兴', back: 'うれしい', reading: 'gāoxìng', tags: ['mood'] },
      { id: 'c-sad', front: '难过', back: 'かなしい', reading: 'nánguò', tags: ['mood'] },
      { id: 'c-tired', front: '累', back: 'つかれた', reading: 'lèi', tags: ['mood'] },
      { id: 'c-sleepy', front: '困', back: 'ねむい', reading: 'kùn', tags: ['mood'] },
      { id: 'c-hungry', front: '饿', back: 'おなかがすいた', reading: 'è', tags: ['mood'] },
      { id: 'c-excited', front: '兴奋', back: 'わくわくする', reading: 'xīngfèn', tags: ['mood'] },
      { id: 'c-imfine', front: '我很好', back: '元気だよ', reading: 'wǒ hěn hǎo', seg: '我 很 好', tags: ['mood'], chatUsage: '調子を聞かれたら' },
      { id: 'c-imtired', front: '我累了', back: 'つかれたよ', reading: 'wǒ lèi le', seg: '我 累 了', tags: ['mood'] },
      { id: 'c-imhappy', front: '我很开心', back: 'しあわせだよ', reading: 'wǒ hěn kāixīn', seg: '我 很 开心', tags: ['mood'] },
      { id: 'c-sokind', front: '你真好', back: 'やさしいね', reading: 'nǐ zhēn hǎo', seg: '你 真 好', tags: ['mood'] },
      { id: 'c-nervous', front: '紧张', back: 'きんちょうする', reading: 'jǐnzhāng', tags: ['mood'] },
      { id: 'c-proud', front: '骄傲', back: 'ほこらしい', reading: 'jiāo’ào', tags: ['mood'] },
    ],
  },
  {
    id: 'u3',
    title: 'すきなもの',
    subtitle: 'これ、好きなんだ',
    icon: '⭐',
    cards: [
      { id: 'c-ilike', front: '我喜欢', back: 'それが好き', reading: 'wǒ xǐhuan', seg: '我 喜欢', tags: ['favorite'], chatUsage: '好きなものを伝えるとき' },
      { id: 'c-ilove', front: '我很喜欢这个', back: 'これ大好き', reading: 'wǒ hěn xǐhuan zhège', seg: '我 很 喜欢 这个', tags: ['favorite'] },
      { id: 'c-favorite', front: '我的最爱', back: 'わたしのお気に入り', reading: 'wǒ de zuì ài', seg: '我 的 最爱', tags: ['favorite'] },
      { id: 'c-music', front: '音乐', back: 'おんがく', reading: 'yīnyuè', tags: ['favorite'] },
      { id: 'c-coffee', front: '咖啡', back: 'コーヒー', reading: 'kāfēi', tags: ['favorite'] },
      { id: 'c-book', front: '书', back: '本', reading: 'shū', tags: ['favorite'] },
      { id: 'c-cat', front: '猫', back: 'ねこ', reading: 'māo', tags: ['favorite'] },
      { id: 'c-rain', front: '雨', back: '雨', reading: 'yǔ', tags: ['favorite'] },
      { id: 'c-whatdoyoulike', front: '你喜欢什么', back: '何が好き？', reading: 'nǐ xǐhuan shénme', seg: '你 喜欢 什么', tags: ['favorite'] },
      { id: 'c-metoo', front: '我也是', back: 'わたしも', reading: 'wǒ yě shì', seg: '我 也 是', tags: ['favorite', 'mood'] },
    ],
  },
  {
    id: 'u4',
    title: 'たびのことば',
    subtitle: '遠くへ行くために',
    icon: '🧳',
    cards: [
      { id: 'c-wherestation', front: '车站在哪里', back: '駅はどこですか？', reading: 'chēzhàn zài nǎlǐ', seg: '车站 在 哪里', tags: ['travel'] },
      { id: 'c-howmuch', front: '多少钱', back: 'いくらですか？', reading: 'duōshao qián', seg: '多少 钱', tags: ['travel'] },
      { id: 'c-checkin', front: '我要办入住', back: 'チェックインしたいです', reading: 'wǒ yào bàn rùzhù', seg: '我 要 办 入住', tags: ['travel'] },
      { id: 'c-ticket', front: '车票', back: 'きっぷ', reading: 'chēpiào', tags: ['travel'] },
      { id: 'c-airport', front: '机场', back: 'くうこう', reading: 'jīchǎng', tags: ['travel'] },
      { id: 'c-help', front: '可以帮我吗', back: '助けてもらえますか？', reading: 'kěyǐ bāng wǒ ma', seg: '可以 帮 我 吗', tags: ['travel'] },
      { id: 'c-lost', front: '我迷路了', back: '道に迷いました', reading: 'wǒ mílù le', seg: '我 迷路 了', tags: ['travel'] },
      { id: 'c-onemore', front: '再来一个', back: 'もうひとつください', reading: 'zài lái yí ge', seg: '再 来 一个', tags: ['travel'] },
      { id: 'c-delicious', front: '很好吃', back: 'おいしいです', reading: 'hěn hǎochī', seg: '很 好吃', tags: ['travel', 'favorite'] },
      { id: 'c-bill', front: '买单', back: 'お会計おねがいします', reading: 'mǎidān', tags: ['travel'] },
    ],
  },
  {
    id: 'u5',
    title: 'ゆめのはなし',
    subtitle: 'いつか、いっしょに',
    icon: '✨',
    cards: [
      { id: 'c-dream', front: '梦想', back: 'ゆめ', reading: 'mèngxiǎng', tags: ['dream'] },
      { id: 'c-someday', front: '总有一天', back: 'いつか', reading: 'zǒng yǒu yì tiān', seg: '总 有 一天', tags: ['dream'] },
      { id: 'c-iwantto', front: '我想去', back: '行きたい', reading: 'wǒ xiǎng qù', seg: '我 想 去', tags: ['dream', 'travel'] },
      { id: 'c-together', front: '一起', back: 'いっしょに', reading: 'yìqǐ', tags: ['dream'] },
      { id: 'c-believe', front: '我相信你', back: 'きみを信じてる', reading: 'wǒ xiāngxìn nǐ', seg: '我 相信 你', tags: ['dream'] },
      { id: 'c-keepgoing', front: '加油', back: 'その調子', reading: 'jiāyóu', tags: ['dream', 'mood'] },
      { id: 'c-future', front: '未来', back: 'みらい', reading: 'wèilái', tags: ['dream'] },
      { id: 'c-promise', front: '我答应你', back: 'やくそくだよ', reading: 'wǒ dāying nǐ', seg: '我 答应 你', tags: ['dream'] },
      { id: 'c-neverchange', front: '不会改变', back: 'かわらないよ', reading: 'bú huì gǎibiàn', seg: '不 会 改变', tags: ['dream'] },
      { id: 'c-thankyouforall', front: '谢谢你的一切', back: 'ぜんぶ、ありがとう', reading: 'xièxie nǐ de yíqiè', seg: '谢谢 你 的 一切', tags: ['dream', 'greeting'] },
    ],
  },
  {
    id: 'u6',
    title: 'まいにちのことば',
    subtitle: '暮らしのなかで',
    icon: '🗓️',
    cards: [
      { id: 'c-today', front: '今天', back: 'きょう', reading: 'jīntiān', tags: ['daily'] },
      { id: 'c-tomorrow', front: '明天', back: 'あした', reading: 'míngtiān', tags: ['daily'] },
      { id: 'c-morning', front: '早上', back: 'あさ', reading: 'zǎoshang', tags: ['daily'] },
      { id: 'c-night', front: '晚上', back: 'よる', reading: 'wǎnshang', tags: ['daily'] },
      { id: 'c-study', front: '学习', back: '勉強する', reading: 'xuéxí', tags: ['daily'] },
      { id: 'c-again', front: '再一次', back: 'もういちど', reading: 'zài yí cì', seg: '再 一次', tags: ['daily'] },
      { id: 'c-alittle', front: '一点点', back: 'すこし', reading: 'yìdiǎndiǎn', tags: ['daily'] },
      { id: 'c-everyday', front: '每天', back: 'まいにち', reading: 'měitiān', tags: ['daily'] },
      { id: 'c-letsgo', front: '我们走吧', back: 'いこう', reading: 'wǒmen zǒu ba', seg: '我们 走 吧', tags: ['daily'] },
      { id: 'c-donttworry', front: '别担心', back: 'しんぱいしないで', reading: 'bié dānxīn', seg: '别 担心', tags: ['daily', 'mood'] },
      { id: 'c-almost', front: '快到了', back: 'もうすこし', reading: 'kuài dào le', seg: '快 到 了', tags: ['daily'] },
      { id: 'c-welldone', front: '做得好', back: 'よくできました', reading: 'zuò de hǎo', seg: '做 得 好', tags: ['daily', 'mood'] },
    ],
  },
];

export const ZH_DECK = buildDeck('zh', 'han', UNIT_DEFS);
