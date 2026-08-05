/**
 * 永続化のテスト。
 *
 * ここが壊れるとユーザーの学習履歴が消える。
 * 「壊れたデータでも落ちない」ことと「古いデータを捨てない」ことを検証する。
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { SCHEMA_VERSION, STORAGE_KEY, clear, load, save } from './storage';

interface Shape {
  courseId?: string;
  progress?: Record<string, { cardId: string; stage: string }>;
  chatLog?: { id: string; cardId?: string }[];
  totalStudyDays?: number;
  settings?: Record<string, unknown>;
}

const FALLBACK: Shape = { courseId: 'en', progress: {}, chatLog: [], totalStudyDays: 0 };

beforeEach(() => {
  clear();
});

describe('save / load', () => {
  it('保存したものをそのまま読み戻せる', () => {
    const data: Shape = { courseId: 'zh', progress: {}, chatLog: [], totalStudyDays: 12 };
    expect(save(data)).toBe(true);
    expect(load<Shape>(FALLBACK)).toEqual(data);
  });

  it('保存が無ければ初期値を返す', () => {
    expect(load<Shape>(FALLBACK)).toBe(FALLBACK);
  });

  it('JSON が壊れていても落ちず、初期値に戻る', () => {
    window.localStorage.setItem(STORAGE_KEY, '{ this is not json');
    expect(load<Shape>(FALLBACK)).toBe(FALLBACK);
  });

  it('封筒の形が違っても初期値に戻る', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ nope: 1 }));
    expect(load<Shape>(FALLBACK)).toBe(FALLBACK);
  });
});

describe('v1 → v2 マイグレーション（学習言語の導入）', () => {
  /** コースの概念が無かった頃の保存データ。 */
  function writeV1(): void {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 0,
        data: {
          totalStudyDays: 30,
          progress: {
            'c-hello': { cardId: 'c-hello', stage: 'mastered' },
            'c-thankyou': { cardId: 'c-thankyou', stage: 'review' },
          },
          chatLog: [
            { id: 'm1', cardId: 'c-hello' },
            { id: 'm2' },
          ],
        },
      }),
    );
  }

  it('既存の進捗を英語コースのものとして引き継ぐ', () => {
    writeV1();
    const loaded = load<Shape>(FALLBACK);

    expect(loaded.courseId).toBe('en');
    expect(Object.keys(loaded.progress ?? {}).sort()).toEqual(['en-c-hello', 'en-c-thankyou']);
    // 中の cardId も付け替えないと、SRS 更新時に別カードとして増殖する。
    expect(loaded.progress?.['en-c-hello']?.cardId).toBe('en-c-hello');
    expect(loaded.progress?.['en-c-hello']?.stage).toBe('mastered');
  });

  it('学習日数などの他の情報は失われない', () => {
    writeV1();
    expect(load<Shape>(FALLBACK).totalStudyDays).toBe(30);
  });

  it('チャットログの参照も付け替える', () => {
    writeV1();
    const loaded = load<Shape>(FALLBACK);
    expect(loaded.chatLog?.[0]?.cardId).toBe('en-c-hello');
    expect(loaded.chatLog?.[1]?.cardId).toBeUndefined();
  });

  it('移行後に保存すると最新バージョンで書き戻される', () => {
    writeV1();
    save(load<Shape>(FALLBACK));
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(raw.version).toBe(SCHEMA_VERSION);
  });
});


describe('v2 → v3 マイグレーション（文法問題の設定）', () => {
  function writeV2(settings: Record<string, unknown>): void {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        savedAt: 0,
        data: { courseId: 'zh', totalStudyDays: 3, settings },
      }),
    );
  }

  it('増えた設定に既定値が入る', () => {
    writeV2({ dailyNewCardLimit: 20, voiceEnabled: false });
    const loaded = load<Shape>(FALLBACK);
    expect(loaded.settings?.grammarFocus).toBe('standard');
  });

  it('既存の設定は上書きしない', () => {
    writeV2({ dailyNewCardLimit: 20, voiceEnabled: false });
    const loaded = load<Shape>(FALLBACK);
    expect(loaded.settings?.dailyNewCardLimit).toBe(20);
    expect(loaded.settings?.voiceEnabled).toBe(false);
  });

  it('すでに設定済みの値は保つ', () => {
    writeV2({ grammarFocus: 'heavy' });
    expect(load<Shape>(FALLBACK).settings?.grammarFocus).toBe('heavy');
  });

  it('v1 からでも v3 まで通しで上がる', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: 0,
        data: { progress: { 'c-hello': { cardId: 'c-hello', stage: 'review' } }, settings: {} },
      }),
    );
    const loaded = load<Shape>(FALLBACK);
    expect(loaded.courseId).toBe('en');
    expect(loaded.progress?.['en-c-hello']).toBeDefined();
    expect(loaded.settings?.grammarFocus).toBe('standard');
  });
});
