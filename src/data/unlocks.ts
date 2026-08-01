/**
 * 親愛度による解放テーブル。
 *
 * 解放は「ご褒美」であると同時に「まだ見ぬものがある」ことを示す装置なので、
 * ロック中も名前だけは見えるようにしている（ずかん画面で「?」表示）。
 */

import type { ChatTopic, Unlock } from '@/domain/types';

export const UNLOCKS: readonly Unlock[] = [
  {
    id: 'exp-basic',
    kind: 'expression',
    bondLevel: 1,
    name: 'きほんの表情',
    description: 'うれしい・ふつう・さみしい・しょんぼり・ごきげん',
    line: 'よろしくね！これからいっぱい、いろんな顔を見せるね。',
  },
  {
    id: 'voice-basic',
    kind: 'voice',
    bondLevel: 1,
    name: 'ボイス I',
    description: 'あいさつ・よろこび・応援の 3 種',
    line: 'わたしの声、聞こえる？',
  },
  {
    id: 'topic-greeting',
    kind: 'topic',
    bondLevel: 1,
    name: '話題「あいさつ」',
    description: 'ルミとあいさつの練習ができる',
    line: 'まずはあいさつから、はじめよっか。',
  },
  {
    id: 'exp-excited',
    kind: 'expression',
    bondLevel: 2,
    name: '表情「わくわく」',
    description: 'いいことがあると目がきらきらする',
    line: 'なんだか、きみといるとわくわくする！',
  },
  {
    id: 'topic-mood',
    kind: 'topic',
    bondLevel: 2,
    name: '話題「今日の気分」',
    description: 'その日の気持ちを学習中のことばで伝えあえる',
    line: 'ねえ、今日はどんな気分？わたしにも教えて。',
  },
  {
    id: 'voice-welcome',
    kind: 'voice',
    bondLevel: 3,
    name: 'ボイス「おかえり」',
    description: 'アプリを開いたときに迎えてくれる',
    line: 'おかえりって、言ってもいい？…えへへ、言いたかったんだ。',
  },
  {
    id: 'acc-ribbon',
    kind: 'accessory',
    bondLevel: 3,
    name: 'アクセサリ「リボン」',
    description: '頭にちいさなリボンをつける',
    line: 'これ、似合うかな？きみに見てほしくて。',
  },
  {
    id: 'exp-shy',
    kind: 'expression',
    bondLevel: 4,
    name: '表情「てれ」',
    description: 'ほめられると顔を赤くする',
    line: 'そんなに褒められると…その、こまる…',
  },
  {
    id: 'topic-favorite',
    kind: 'topic',
    bondLevel: 4,
    name: '話題「すきなもの」',
    description: 'お互いの好きなものを話せる',
    line: 'きみの好きなもの、知りたいな。',
  },
  {
    id: 'voice-pack2',
    kind: 'voice',
    bondLevel: 5,
    name: 'ボイス II',
    description: '励まし・おやすみ・レベルアップの 3 種',
    line: 'もっといろんなことば、きみに言えるようになったよ。',
  },
  {
    id: 'acc-hat',
    kind: 'accessory',
    bondLevel: 5,
    name: 'アクセサリ「まほうのぼうし」',
    description: 'ことばの魔法使いのぼうし',
    line: 'えへん。ことばの魔法使い、ルミです！',
  },
  {
    id: 'topic-travel',
    kind: 'topic',
    bondLevel: 6,
    name: '話題「旅のはなし」',
    description: '行ってみたい場所について話せる',
    line: 'いつか、遠くまで行ってみたいな。きみと。',
  },
  {
    id: 'exp-proud',
    kind: 'expression',
    bondLevel: 6,
    name: '表情「どや」',
    description: '得意げな顔',
    line: 'ふふん、わたしだってやるときはやるんだから。',
  },
  {
    id: 'bg-starry',
    kind: 'background',
    bondLevel: 7,
    name: '背景「星空」',
    description: 'ルミの部屋が星空になる',
    line: '見て、星。きみと見たかったんだ。',
  },
  {
    id: 'voice-long',
    kind: 'voice',
    bondLevel: 7,
    name: 'ボイス「がんばったね」ロング',
    description: '長めのねぎらいボイス',
    line: 'いつも、ほんとうにがんばってるね。ちゃんと見てるよ。',
  },
  {
    id: 'topic-dream',
    kind: 'topic',
    bondLevel: 8,
    name: '話題「ゆめのはなし」',
    description: 'これからのことを話せる',
    line: 'ねえ。きみの夢、聞かせてくれる？',
  },
  {
    id: 'exp-secret',
    kind: 'expression',
    bondLevel: 8,
    name: '表情「ないしょ」',
    description: '内緒話をするときの顔',
    line: '…ちょっと、ないしょの話があるんだけど。',
  },
  {
    id: 'voice-pack3',
    kind: 'voice',
    bondLevel: 9,
    name: 'ボイス III',
    description: '甘え・寝言・お祝いの 3 種',
    line: 'きみの前だと、なんだか素直になっちゃう。',
  },
  {
    id: 'acc-bond',
    kind: 'accessory',
    bondLevel: 10,
    name: 'アクセサリ「きずなの光」',
    description: 'ルミのまわりに温かい光がともる',
    line: 'ずっといっしょだよ。ここまで来てくれて、ありがとう。',
  },
] as const;

export function unlocksFor(bondLevel: number): Unlock[] {
  return UNLOCKS.filter((u) => u.bondLevel <= bondLevel);
}

/** ちょうどそのレベルで解放されるもの（レベルアップ演出用）。 */
export function unlocksAt(bondLevel: number): Unlock[] {
  return UNLOCKS.filter((u) => u.bondLevel === bondLevel);
}

export function isUnlocked(unlockId: string, bondLevel: number): boolean {
  const u = UNLOCKS.find((x) => x.id === unlockId);
  return u !== undefined && u.bondLevel <= bondLevel;
}

/** チャット話題。解放には親愛度と、該当タグの習得枚数の両方が要る。 */
export const CHAT_TOPICS: readonly ChatTopic[] = [
  { id: 'greeting', name: 'あいさつ', icon: '👋', requiredBondLevel: 1, requiredMasteredCards: 2 },
  { id: 'mood', name: '今日の気分', icon: '🌤️', requiredBondLevel: 2, requiredMasteredCards: 3 },
  { id: 'favorite', name: 'すきなもの', icon: '⭐', requiredBondLevel: 4, requiredMasteredCards: 3 },
  { id: 'travel', name: '旅のはなし', icon: '🧳', requiredBondLevel: 6, requiredMasteredCards: 3 },
  { id: 'dream', name: 'ゆめのはなし', icon: '✨', requiredBondLevel: 8, requiredMasteredCards: 3 },
] as const;
