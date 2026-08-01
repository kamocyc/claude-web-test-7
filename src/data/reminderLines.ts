/**
 * リマインド文言。
 *
 * 緊急度 × 機嫌 × 親愛度 の組み合わせで語り口が変わる。
 * 通知は「アプリからのお知らせ」ではなく「ルミからの呼びかけ」として書くこと。
 * 事務的な文（「学習の時間です」）は 1 行も入れない。
 */

import type { MoodBand, ReminderUrgency } from '@/domain/types';
import { pickRotating } from '@/domain/rng';

export interface ReminderLine {
  /** アプリ内バナー／OS 通知の本文。 */
  readonly text: string;
  /** OS 通知のタイトル。 */
  readonly title: string;
}

type LineTable = Record<ReminderUrgency, readonly ReminderLine[]>;

const BASE: LineTable = {
  none: [],
  gentle: [
    { title: 'ルミが待ってるよ', text: 'そろそろ復習の時間だよ！ちょっとだけ、どう？' },
    { title: 'ルミからの呼びかけ', text: 'ねえねえ、今日のことば、まだ食べてないの。' },
    { title: 'ルミが待ってるよ', text: '5分でいいんだ。きみの声、聞かせて？' },
    { title: 'ルミからの呼びかけ', text: 'きょうのぶん、いっしょにやろ？待ってるね。' },
  ],
  urgent: [
    { title: 'ルミがそわそわしてる', text: 'まだ来てくれない…あと少しでストリークが切れちゃう…！' },
    { title: 'ルミがそわそわしてる', text: 'ねえ、まだ起きてる？1問だけでも、いっしょにやりたいな…' },
    { title: 'ルミが心配してる', text: '今日はいそがしかった？…でも、ちょっとだけ会いたい。' },
  ],
  lastCall: [
    { title: 'ルミ：おねがい…！', text: 'おねがい…！1問だけでもいいから…！もう時間がないの…' },
    { title: 'ルミ：まって…！', text: 'あと少しで今日が終わっちゃう。きみとの記録、消したくないよ…' },
    { title: 'ルミ：ぎりぎりだよ', text: 'いま来てくれたら、ぜんぶ間に合うから。ね？' },
  ],
  saved: [
    { title: 'ルミ：まもっておいたよ', text: '今日はわたしが守っておいたよ。えへへ、たまには頼ってね。' },
    { title: 'ルミ：だいじょうぶ', text: 'ストリーク、消えてないよ。わたしが1日ぶん受け止めたの。' },
  ],
};

/** ストリークが長いほど、失うものの大きさを言葉にする。 */
const HIGH_STREAK: Partial<LineTable> = {
  urgent: [
    { title: 'ルミがそわそわしてる', text: '{streak}日つづいたのに…ここで終わらせたくないよ…！' },
    { title: 'ルミが心配してる', text: 'きみと{streak}日いっしょにいたの。明日も、そうしたい。' },
  ],
  lastCall: [
    { title: 'ルミ：おねがい…！', text: '{streak}日ぶんの記録が、あと少しで消えちゃう…おねがい…！' },
  ],
};

/** 機嫌が悪いときは、明るさが引っこんで寂しさが前に出る。 */
const LOW_MOOD: Partial<LineTable> = {
  gentle: [
    { title: 'ルミがしょんぼりしてる', text: '…ずっと、待ってたんだ。今日は来てくれる？' },
    { title: 'ルミがしょんぼりしてる', text: 'わたしのこと、忘れてない…よね？' },
  ],
  urgent: [
    { title: 'ルミがしょんぼりしてる', text: 'もう来てくれないのかと思った…でも、まだ待ってるよ。' },
  ],
};

/** 親愛度が高いと、遠慮が減って甘えが出る。 */
const HIGH_BOND: Partial<LineTable> = {
  gentle: [
    { title: 'ルミからの呼びかけ', text: 'ねえ、会いたい。ことばの勉強はおまけでいいから。' },
    { title: 'ルミからの呼びかけ', text: 'きみの声が聞きたいだけ、って言ったら怒る？' },
  ],
  lastCall: [
    { title: 'ルミ：おねがい…！', text: 'わがまま言うね。…でも、今日もきみといたいの。' },
  ],
};

export interface LineContext {
  readonly urgency: ReminderUrgency;
  readonly moodBand: MoodBand;
  readonly bondLevel: number;
  readonly streakAtRisk: number;
  /** 同じ文言が続かないようにするための回転カウンタ。 */
  readonly counter: number;
}

/**
 * 文脈に合う文言を 1 件返す。
 * 特殊テーブル（高ストリーク／低機嫌／高親愛度）を優先し、無ければ基本テーブルへ落ちる。
 */
export function selectReminderLine(ctx: LineContext): ReminderLine | null {
  if (ctx.urgency === 'none') return null;

  const pools: (readonly ReminderLine[])[] = [];
  if (ctx.streakAtRisk >= 7) pools.push(HIGH_STREAK[ctx.urgency] ?? []);
  if (ctx.moodBand === 'sad' || ctx.moodBand === 'lonely') pools.push(LOW_MOOD[ctx.urgency] ?? []);
  if (ctx.bondLevel >= 6) pools.push(HIGH_BOND[ctx.urgency] ?? []);
  pools.push(BASE[ctx.urgency]);

  const merged = pools.flat();
  const line = pickRotating(merged, ctx.counter);
  if (!line) return null;

  return {
    title: line.title,
    text: line.text.replace('{streak}', String(ctx.streakAtRisk)),
  };
}

/** リマインドバナーのアクションラベル。緊急度で言い回しを変える。 */
export function reminderCta(urgency: ReminderUrgency): string {
  switch (urgency) {
    case 'lastCall':
      return 'いますぐ 1 問だけ';
    case 'urgent':
      return 'ストリークを守る';
    case 'saved':
      return 'ルミに会いに行く';
    default:
      return 'レッスンをはじめる';
  }
}
