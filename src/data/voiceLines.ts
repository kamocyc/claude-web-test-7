/**
 * ボイスライン。Web Speech API で読み上げる。
 *
 * 追加アセットを持たないので、端末の TTS が使えない環境では自動的に無音になる
 * （UI は吹き出しのみ表示され、体験は壊れない）。
 */

export type VoiceEvent =
  | 'greet'
  | 'welcomeBack'
  | 'correct'
  | 'cheer'
  | 'levelUp'
  | 'evolve'
  | 'feed'
  | 'goodnight'
  | 'praiseLong'
  | 'spoiled'
  | 'bondMax';

export interface VoiceLine {
  readonly event: VoiceEvent;
  readonly text: string;
  /** 解放に必要な親愛度レベル。 */
  readonly bondLevel: number;
  readonly label: string;
}

export const VOICE_LINES: readonly VoiceLine[] = [
  { event: 'greet', bondLevel: 1, label: 'あいさつ', text: 'やっほー、待ってたよ！' },
  { event: 'correct', bondLevel: 1, label: 'せいかい', text: 'せいかい！' },
  { event: 'cheer', bondLevel: 1, label: 'おうえん', text: 'その調子、いけるいける！' },
  { event: 'welcomeBack', bondLevel: 3, label: 'おかえり', text: 'おかえり。会いたかったんだよ。' },
  { event: 'feed', bondLevel: 1, label: 'ごはん', text: 'んっ、あったかい。ありがとう。' },
  { event: 'levelUp', bondLevel: 5, label: 'レベルアップ', text: 'レベルアップ！つよくなったよ！' },
  { event: 'goodnight', bondLevel: 5, label: 'おやすみ', text: 'おやすみ。いいゆめ見てね。' },
  {
    event: 'praiseLong',
    bondLevel: 7,
    label: 'ねぎらい（ロング）',
    text: 'いつも、ほんとうにがんばってるね。ちゃんと見てるよ。すごいなあって、思ってる。',
  },
  { event: 'spoiled', bondLevel: 9, label: 'あまえ', text: 'ねえ、もうちょっとだけ、ここにいて。' },
  { event: 'evolve', bondLevel: 1, label: 'しんか', text: 'からだが変わっていく…！見て、見て！' },
  {
    event: 'bondMax',
    bondLevel: 10,
    label: 'きずな',
    text: 'ずっといっしょだよ。ここまで来てくれて、ありがとう。',
  },
] as const;

export function voiceLineFor(event: VoiceEvent, bondLevel: number): VoiceLine | undefined {
  const line = VOICE_LINES.find((v) => v.event === event);
  if (!line || line.bondLevel > bondLevel) return undefined;
  return line;
}

export function unlockedVoiceLines(bondLevel: number): VoiceLine[] {
  return VOICE_LINES.filter((v) => v.bondLevel <= bondLevel);
}
