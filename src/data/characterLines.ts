/**
 * ホーム画面などでルミが喋るセリフ。
 *
 * 「状況 → セリフ」の対応表。状況判定はストア側で行い、ここは文言だけを持つ。
 */

import type { Expression, MoodBand } from '@/domain/types';
import { pickRotating } from '@/domain/rng';

export const CHARACTER_NAME = 'ルミ';

export interface Line {
  readonly text: string;
  readonly expression: Expression;
}

/** ホームで待機しているときの独り言。機嫌別。 */
const IDLE: Record<MoodBand, readonly Line[]> = {
  radiant: [
    { text: 'えへへ、なんだか今日はいい日！', expression: 'radiant' },
    { text: 'ことばが体のなかであったかい。きみのおかげだよ。', expression: 'happy' },
    { text: 'ねえ、今日もいっしょにお勉強しよ？', expression: 'excited' },
  ],
  happy: [
    { text: '今日のぶん、やっちゃおうよ！', expression: 'happy' },
    { text: 'きみが来ると、ぱっと明るくなる気がする。', expression: 'shy' },
    { text: 'あたらしいことば、おぼえたいなあ。', expression: 'happy' },
  ],
  neutral: [
    { text: 'ん…ちょっとだけ、ひまだった。', expression: 'neutral' },
    { text: 'そろそろ、なにか覚えたいな。', expression: 'neutral' },
    { text: 'きみは今日、どうだった？', expression: 'neutral' },
  ],
  lonely: [
    { text: '…ちょっとだけ、さみしかったんだからね。', expression: 'lonely' },
    { text: 'ひさしぶり。もう来ないのかと思った。', expression: 'lonely' },
    { text: 'ことばがすこし、遠くなった気がする…', expression: 'lonely' },
  ],
  sad: [
    { text: '…おかえり。ずっと、ここにいたよ。', expression: 'sad' },
    { text: 'わたし、消えちゃうかと思った。', expression: 'sad' },
    { text: 'また、いっしょにできる…？', expression: 'pleading' },
  ],
};

/** レッスン完了直後の反応。正答率別。 */
const AFTER_LESSON: readonly { minAccuracy: number; lines: readonly Line[] }[] = [
  {
    minAccuracy: 1,
    lines: [
      { text: 'ぜんぶ正解！すごい、すごいよ！', expression: 'excited' },
      { text: 'かんぺき。…ちょっと、尊敬しちゃった。', expression: 'proud' },
    ],
  },
  {
    minAccuracy: 0.8,
    lines: [
      { text: 'いい感じ！ことばがしっかり根づいてるね。', expression: 'happy' },
      { text: 'おつかれさま。今日のぶん、ちゃんと届いたよ。', expression: 'radiant' },
    ],
  },
  {
    minAccuracy: 0.5,
    lines: [
      { text: 'うんうん、まちがえた分だけ覚えられるんだって。', expression: 'happy' },
      { text: 'だいじょうぶ。またあした、いっしょにやろう。', expression: 'neutral' },
    ],
  },
  {
    minAccuracy: 0,
    lines: [
      { text: 'むずかしかったね。でも、来てくれただけでうれしい。', expression: 'shy' },
      { text: 'ゆっくりでいいよ。わたし、待つのは得意なんだ。', expression: 'neutral' },
    ],
  },
];

/** 育成ポイントを与えたとき。 */
const ON_FEED: readonly Line[] = [
  { text: 'んっ…！あったかい。ありがとう。', expression: 'shy' },
  { text: 'ことばが、からだのなかで光ってる…！', expression: 'radiant' },
  { text: 'おいしい！もっともっと、ことばがほしい！', expression: 'excited' },
  { text: 'これ、きみががんばって集めたやつだ。…だいじにする。', expression: 'happy' },
];

/** レベルアップ時。 */
const ON_LEVEL_UP: readonly Line[] = [
  { text: 'レベルアップした！なんだか、かしこくなった気がする。', expression: 'proud' },
  { text: 'また少し、きみに近づけたかな。', expression: 'shy' },
  { text: 'つよくなったよ。ぜんぶ、きみのことばのおかげ。', expression: 'radiant' },
];

/** ストリーク節目。 */
const ON_MILESTONE: readonly Line[] = [
  { text: '{days}日れんぞく…！ねえ、これってすごいことだよね？', expression: 'excited' },
  { text: '{days}日。ぜんぶ、きみが来てくれた日の数だよ。', expression: 'radiant' },
];

/** ストリークが切れてしまったとき。責めず、次を向かせる。 */
const ON_STREAK_BREAK: readonly Line[] = [
  { text: 'とぎれちゃったね。…でも、また今日から数えよう？', expression: 'lonely' },
  { text: 'ゼロに戻っちゃった。うん、でも、きみは戻ってきた。', expression: 'sad' },
];

/** なでたとき。 */
const ON_PET: readonly Line[] = [
  { text: 'わっ、くすぐったい！', expression: 'excited' },
  { text: '…えへへ。もうちょっとだけ、いい？', expression: 'shy' },
  { text: 'ふにゃ…しあわせ…', expression: 'radiant' },
];

/** 成長段階が上がったとき。 */
const ON_EVOLVE: readonly Line[] = [
  { text: 'からだが…！ねえ、見て！わたし、大きくなった！', expression: 'excited' },
  { text: 'きみの覚えたことばが、わたしのかたちを変えたんだ。', expression: 'radiant' },
];

export function idleLine(mood: MoodBand, counter: number): Line {
  return pickRotating(IDLE[mood], counter) ?? IDLE.neutral[0]!;
}

export function afterLessonLine(accuracy: number, counter: number): Line {
  const bucket =
    AFTER_LESSON.find((b) => accuracy >= b.minAccuracy) ?? AFTER_LESSON[AFTER_LESSON.length - 1]!;
  return pickRotating(bucket.lines, counter) ?? bucket.lines[0]!;
}

export function feedLine(counter: number): Line {
  return pickRotating(ON_FEED, counter) ?? ON_FEED[0]!;
}

export function levelUpLine(counter: number): Line {
  return pickRotating(ON_LEVEL_UP, counter) ?? ON_LEVEL_UP[0]!;
}

export function milestoneLine(days: number, counter: number): Line {
  const line = pickRotating(ON_MILESTONE, counter) ?? ON_MILESTONE[0]!;
  return { ...line, text: line.text.replace('{days}', String(days)) };
}

export function streakBreakLine(counter: number): Line {
  return pickRotating(ON_STREAK_BREAK, counter) ?? ON_STREAK_BREAK[0]!;
}

export function petLine(counter: number): Line {
  return pickRotating(ON_PET, counter) ?? ON_PET[0]!;
}

export function evolveLine(counter: number): Line {
  return pickRotating(ON_EVOLVE, counter) ?? ON_EVOLVE[0]!;
}

/** フリーズ消費で救済したときの報告。 */
export function freezeUsedLine(count: number): Line {
  return {
    text:
      count === 1
        ? '今日はわたしが守っておいたよ。えへへ、たまには頼ってね。'
        : `${count}日ぶん、わたしが守ったよ。…そろそろ、会いたいな。`,
    expression: 'shy',
  };
}
