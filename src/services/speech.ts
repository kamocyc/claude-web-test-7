/**
 * Web Speech API（SpeechSynthesis）のラッパ。
 *
 * 非対応環境・音声リストが空の環境でも例外を投げず、静かに no-op になること。
 * 学習の中核機能を音声に依存させてはいけないので、失敗は常に「無音」で吸収する。
 */

export interface SpeakOptions {
  readonly lang?: string;
  readonly pitch?: number;
  readonly rate?: number;
  readonly volume?: number;
}

/** ルミの声。小さくて明るい声を作るためピッチを上げる。 */
export const LUMI_VOICE: SpeakOptions = { lang: 'ja-JP', pitch: 1.6, rate: 1.02, volume: 1 };
/**
 * 学習対象言語の読み上げ。聞き取りやすさ優先で少し遅く。
 * 言語はコースごとに変わるので、呼び出し側から渡す。
 */
export function learningVoice(lang: string): SpeakOptions {
  return { lang, pitch: 1, rate: 0.85, volume: 1 };
}

function synth(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null;
  return window.speechSynthesis ?? null;
}

export function isSpeechAvailable(): boolean {
  return synth() !== null && typeof window.SpeechSynthesisUtterance === 'function';
}

let cachedVoices: SpeechSynthesisVoice[] = [];

function loadVoices(): SpeechSynthesisVoice[] {
  const s = synth();
  if (!s) return [];
  const voices = s.getVoices();
  if (voices.length > 0) cachedVoices = voices;
  return cachedVoices;
}

if (typeof window !== 'undefined' && synth()) {
  // Chrome は初回同期呼び出しで空配列を返すため、非同期イベントで温める。
  loadVoices();
  synth()?.addEventListener?.('voiceschanged', loadVoices);
}

/** 指定言語に最も合う音声を選ぶ。完全一致 → 言語コード前方一致 → 既定。 */
function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = loadVoices();
  if (voices.length === 0) return undefined;
  const base = lang.split('-')[0] ?? lang;
  return (
    voices.find((v) => v.lang === lang) ??
    voices.find((v) => v.lang.replace('_', '-').startsWith(base)) ??
    undefined
  );
}

export function cancelSpeech(): void {
  try {
    synth()?.cancel();
  } catch {
    // 一部ブラウザは cancel でも例外を投げることがある。無視してよい。
  }
}

/**
 * テキストを読み上げる。読み上げ開始できたら true。
 * 直前の発話は打ち切る（連打しても声が重ならないように）。
 */
export function speak(text: string, options: SpeakOptions = {}): boolean {
  const s = synth();
  if (!s || !text.trim() || typeof window.SpeechSynthesisUtterance !== 'function') return false;

  try {
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = options.lang ?? 'ja-JP';
    u.lang = lang;
    u.pitch = options.pitch ?? 1;
    u.rate = options.rate ?? 1;
    u.volume = options.volume ?? 1;
    const voice = pickVoice(lang);
    if (voice) u.voice = voice;
    s.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function speakAsLumi(text: string): boolean {
  return speak(text, LUMI_VOICE);
}

export function speakLearning(text: string, lang: string): boolean {
  return speak(text, learningVoice(lang));
}
