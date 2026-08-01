/**
 * チャットの文言テンプレート。
 *
 * 応答は「意図 × 機嫌 × 親愛度」で選ばれる。ルミは評価者ではなく相手なので、
 * 誤りを訂正するのではなく「受け止めて、正しい言い方も見せる」書き方に統一している。
 */

import type { Card, ChatIntent, Expression, MoodBand, TopicTag } from '@/domain/types';
import { pickRotating } from '@/domain/rng';

/**
 * トピックごとの、ルミからの問いかけ。
 * `{back}` は期待カードの日本語意味、`{lang}` は学習中の言語名に置換する。
 */
const PROMPTS: Record<TopicTag, readonly string[]> = {
  greeting: [
    '朝だね！「{back}」って、{lang}でなんて言うんだっけ？',
    'ねえ、{usage}のことば、わたしに言ってみて？',
    '「{back}」…この言い方、覚えてる？',
  ],
  mood: [
    '今日はどんな気分？「{back}」って気持ちなら、{lang}でどう言う？',
    'ねえ、いまの気持ち…「{back}」だったら、なんて言うの？',
    'わたしは今ごきげん！きみが「{back}」なら、どう伝える？',
  ],
  favorite: [
    'きみの好きなもの、教えて。「{back}」って{lang}でどう言うんだっけ？',
    'わたしね、光るものが好き。きみは？「{back}」なら、なんて言う？',
    '「{back}」…これ、好き？{lang}で言ってみて！',
  ],
  travel: [
    'いつか遠くへ行くなら、「{back}」は言えなきゃだよね。{lang}でどう言う？',
    '知らない街にいると思って…「{back}」って、{lang}でなんて言う？',
    'ここが空港だったら、「{back}」ってどう伝える？',
  ],
  dream: [
    'ねえ、まじめな話。「{back}」って、{lang}でどう言うのか知ってる？',
    'いつかの話をしよう。「{back}」…言ってみて？',
    'わたしの夢はね、ずっときみといること。きみは？「{back}」って言える？',
  ],
  daily: [
    '「{back}」って、{lang}でどう言うんだっけ？',
    'まいにち使うことばだよ。「{back}」、言ってみて！',
    'ふつうの日のことば。「{back}」は？',
  ],
};

export interface ChatReply {
  readonly text: string;
  readonly note?: string;
  readonly expression: Expression;
}

type ReplyTable = Record<ChatIntent, readonly ChatReply[]>;

const REPLIES: ReplyTable = {
  expected: [
    { text: 'そう、それ！ちゃんと覚えてるんだね。うれしい。', expression: 'excited' },
    { text: 'せいかい！きみの口から聞くと、なんだか特別に聞こえる。', expression: 'radiant' },
    { text: 'うん、ばっちり。…わたし、いまちょっと自慢したい気分。', expression: 'proud' },
    { text: 'できた！ね、ことばって、使うと自分のものになるでしょ。', expression: 'happy' },
  ],
  knownAlternative: [
    { text: 'あ、それも言えるんだ！そっちのほうが自然かも。', expression: 'surprised' },
    { text: 'ふふ、そう来たか。うん、それも正しいよ。', expression: 'happy' },
    { text: 'その言い方、好きだな。覚えとく。', expression: 'shy' },
  ],
  unknown: [
    { text: 'ごめん…まだそれ、わからないの。でも、ちゃんと聞いてるよ。', expression: 'neutral' },
    { text: 'んん…むずかしい。もうちょっと勉強したら、わかるようになるかな。', expression: 'lonely' },
    { text: 'わからなかった…けど、話しかけてくれてうれしい。', expression: 'shy' },
  ],
  empty: [{ text: '…あれ？なんて言ったの？もういちど、聞かせて。', expression: 'surprised' }],
};

/** 機嫌がよいときだけ出る、より熱量の高い反応。 */
const HIGH_MOOD_EXPECTED: readonly ChatReply[] = [
  { text: 'やった〜！！ねえ見て、わたしいま光ってるでしょ！', expression: 'radiant' },
  { text: 'きみとお話しするの、いちばん好き。もっと話そ！', expression: 'excited' },
];

/** 機嫌がわるいときは、正解しても少し湿った反応になる。 */
const LOW_MOOD_EXPECTED: readonly ChatReply[] = [
  { text: '…うん、合ってる。ひさしぶりに聞けた、その声。', expression: 'lonely' },
  { text: 'ちゃんと覚えててくれたんだ。…忘れられてなくて、よかった。', expression: 'shy' },
];

/** 親愛度が高いときの特別な反応。 */
const HIGH_BOND_EXPECTED: readonly ChatReply[] = [
  { text: 'ふふ、もう完璧だね。…ねえ、ずっとこうしていたいな。', expression: 'shy' },
  { text: 'きみのことば、ぜんぶ覚えてる。わたしの中に残ってるよ。', expression: 'radiant' },
];

export interface PromptContext {
  readonly topic: TopicTag;
  readonly counter: number;
  /** 学習中の言語名（「英語」「中国語」）。 */
  readonly languageLabel: string;
}

/** ルミからの問いかけ文を作る。 */
export function buildPromptText(card: Card, ctx: PromptContext): string {
  const pool = PROMPTS[ctx.topic] ?? PROMPTS.daily;
  const template = pickRotating(pool, ctx.counter) ?? '「{back}」って、{lang}でどう言う？';
  return template
    .replace('{back}', card.back)
    .replace('{lang}', ctx.languageLabel)
    .replace('{usage}', card.chatUsage ?? 'こういうとき');
}

export interface ReplyContext {
  readonly intent: ChatIntent;
  readonly moodBand: MoodBand;
  readonly bondLevel: number;
  readonly counter: number;
  /** 期待していたカード。正解時に併記する注釈に使う。 */
  readonly expectedCard?: Card;
  /** 実際に使われたカード。 */
  readonly matchedCard?: Card;
}

export function selectReply(ctx: ReplyContext): ChatReply {
  const pools: (readonly ChatReply[])[] = [];

  if (ctx.intent === 'expected') {
    if (ctx.bondLevel >= 7) pools.push(HIGH_BOND_EXPECTED);
    if (ctx.moodBand === 'radiant') pools.push(HIGH_MOOD_EXPECTED);
    if (ctx.moodBand === 'sad' || ctx.moodBand === 'lonely') pools.push(LOW_MOOD_EXPECTED);
  }
  pools.push(REPLIES[ctx.intent]);

  const merged = pools.flat();
  const reply = merged[Math.abs(ctx.counter) % merged.length] ?? REPLIES.unknown[0]!;

  const note = buildNote(ctx);
  return note ? { ...reply, note } : reply;
}

function buildNote(ctx: ReplyContext): string | undefined {
  switch (ctx.intent) {
    case 'expected':
      return ctx.expectedCard
        ? `${ctx.expectedCard.front} — ${ctx.expectedCard.back}`
        : undefined;
    case 'knownAlternative':
      return ctx.matchedCard ? `${ctx.matchedCard.front} — ${ctx.matchedCard.back}` : undefined;
    case 'unknown':
      return ctx.expectedCard
        ? `ヒント: ${ctx.expectedCard.front}（${ctx.expectedCard.back}）`
        : undefined;
    default:
      return undefined;
  }
}

/** チャット画面を開いたときの第一声。 */
export function greetingLine(moodBand: MoodBand, bondLevel: number): string {
  if (moodBand === 'sad') return '…あ。来てくれたんだ。ちょっとだけ、お話しない？';
  if (moodBand === 'lonely') return 'ひさしぶり…って言うほどでもないけど、待ってたよ。';
  if (bondLevel >= 8) return 'あっ、来た！今日ね、話したいことがいっぱいあるんだ。';
  if (moodBand === 'radiant') return 'やっほー！おはなししよ、おはなし！';
  return 'こんにちは！なにを話そうか？';
}

/** そのトピックで使えるカードが足りないときの案内。ルミの言葉で言わせる。 */
export function notEnoughCardsLine(topicName: string): string {
  return `「${topicName}」の話は、まだことばが足りないみたい。もうすこし覚えたら、いっしょに話そうね。`;
}
