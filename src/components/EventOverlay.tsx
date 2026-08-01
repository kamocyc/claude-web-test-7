/**
 * 演出オーバーレイ。レベルアップ・進化・親愛度アップなどを全画面で祝う。
 *
 * ストアの `pendingEvents` を 1 件ずつ消化する。演出が続けて発生した場合も
 * 重ならずに順番に出る。
 */

import { useEffect, useState } from 'react';
import { Lumi } from './character/Lumi';
import { Button } from './ui/Button';
import { GROWTH_STAGES } from '@/domain/growth';
import { bondTitle } from '@/domain/bond';
import { UNLOCKS } from '@/data/unlocks';
import type { PendingEvent } from '@/store/types';
import './EventOverlay.css';

export interface EventOverlayProps {
  readonly event: PendingEvent;
  readonly stageIndex: number;
  readonly accessories: readonly string[];
  readonly onClose: () => void;
  readonly onSpeak?: (text: string) => void;
}

interface Presentation {
  readonly eyebrow: string;
  readonly title: string;
  readonly body: string;
  readonly expression: Parameters<typeof Lumi>[0]['expression'];
  readonly tone: 'gold' | 'primary' | 'accent' | 'plain';
  readonly stageOverride?: number;
  readonly unlocks?: readonly string[];
}

function present(event: PendingEvent): Presentation {
  switch (event.kind) {
    case 'levelUp':
      return {
        eyebrow: 'LEVEL UP',
        title: `Lv.${event.level} になった！`,
        body: 'きみの集めたことばが、ルミの力になったよ。',
        expression: 'proud',
        tone: 'primary',
      };
    case 'evolve': {
      const stage = GROWTH_STAGES[event.stageIndex] ?? GROWTH_STAGES[0]!;
      return {
        eyebrow: 'EVOLUTION',
        title: stage.name,
        body: stage.caption,
        expression: 'excited',
        tone: 'gold',
        stageOverride: event.stageIndex,
      };
    }
    case 'bondUp':
      return {
        eyebrow: 'BOND',
        title: `親愛度 Lv.${event.level} — ${bondTitle(event.level)}`,
        body: 'いっしょに過ごした時間が、かたちになった。',
        expression: 'shy',
        tone: 'accent',
        unlocks: event.unlockIds,
      };
    case 'milestone':
      return {
        eyebrow: 'STREAK',
        title: `${event.days}日れんぞく！`,
        body: 'ぜんぶ、きみが来てくれた日の数だよ。',
        expression: 'radiant',
        tone: 'gold',
      };
    case 'streakBreak':
      return {
        eyebrow: 'STREAK',
        title: 'ストリークがとぎれちゃった',
        body: 'だいじょうぶ。また今日から、いっしょに数えよう。',
        expression: 'lonely',
        tone: 'plain',
      };
    case 'freezeUsed':
      return {
        eyebrow: 'STREAK FREEZE',
        title: 'ルミが守ってくれた',
        body: `${event.count}日ぶんのストリークを、ルミが受け止めてくれたみたい。`,
        expression: 'shy',
        tone: 'primary',
      };
    case 'freezeGranted':
      return {
        eyebrow: 'ITEM',
        title: 'ストリークフリーズを手に入れた',
        body: 'これがあれば、1日おやすみしても連続はとぎれないよ。',
        expression: 'happy',
        tone: 'primary',
      };
  }
}

export function EventOverlay({
  event,
  stageIndex,
  accessories,
  onClose,
  onSpeak,
}: EventOverlayProps) {
  const p = present(event);
  const [visible, setVisible] = useState(false);
  const unlocked = (p.unlocks ?? [])
    .map((id) => UNLOCKS.find((u) => u.id === id))
    .filter((u): u is (typeof UNLOCKS)[number] => u !== undefined);

  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), 20);
    onSpeak?.(p.body);
    return () => window.clearTimeout(id);
    // イベントが変わるたびに 1 度だけ発話する。
  }, [event, onSpeak, p.body]);

  // Esc で閉じられるようにする（キーボード操作の完結）。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={`overlay ${visible ? 'overlay--in' : ''}`} role="dialog" aria-modal="true">
      <div className={`overlay__glow overlay__glow--${p.tone}`} aria-hidden="true" />
      <div className="overlay__rays" aria-hidden="true" />

      <div className="overlay__content">
        <p className="overlay__eyebrow">{p.eyebrow}</p>

        <div className="overlay__lumi">
          <Lumi
            stageIndex={p.stageOverride ?? stageIndex}
            expression={p.expression}
            size={220}
            accessories={accessories}
          />
        </div>

        <h2 className="overlay__title">{p.title}</h2>
        <p className="overlay__body">{p.body}</p>

        {unlocked.length > 0 && (
          <ul className="overlay__unlocks">
            {unlocked.map((u) => (
              <li key={u.id} className="overlay__unlock">
                <span className="overlay__unlock-kind">{kindLabel(u.kind)}</span>
                <span className="overlay__unlock-name">{u.name}</span>
                <span className="overlay__unlock-line">「{u.line}」</span>
              </li>
            ))}
          </ul>
        )}

        <Button size="lg" onClick={onClose} fullWidth>
          つづける
        </Button>
      </div>
    </div>
  );
}

function kindLabel(kind: (typeof UNLOCKS)[number]['kind']): string {
  switch (kind) {
    case 'expression':
      return '表情';
    case 'voice':
      return 'ボイス';
    case 'accessory':
      return 'アクセサリ';
    case 'topic':
      return '話題';
    case 'background':
      return '背景';
  }
}
