/**
 * ルミの吹き出し。
 *
 * 一文字ずつ表示する（タイプライタ）ことで「いま話しかけられている」感を出す。
 * ただし `prefers-reduced-motion` と設定 OFF のときは即時全文表示にする。
 */

import { useEffect, useState } from 'react';
import './SpeechBubble.css';

export interface SpeechBubbleProps {
  readonly text: string;
  readonly note?: string;
  /** 話者が変わったことを検知して再アニメーションさせるためのキー。 */
  readonly speechKey?: string | number;
  readonly animated?: boolean;
  readonly tone?: 'default' | 'urgent';
  readonly onSpeak?: () => void;
}

const CHAR_INTERVAL_MS = 34;

export function SpeechBubble({
  text,
  note,
  speechKey,
  animated = true,
  tone = 'default',
  onSpeak,
}: SpeechBubbleProps) {
  const [shown, setShown] = useState(animated ? '' : text);

  useEffect(() => {
    if (!animated) {
      setShown(text);
      return;
    }
    setShown('');
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i >= text.length) window.clearInterval(timer);
    }, CHAR_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [text, animated, speechKey]);

  return (
    <div className={`bubble bubble--${tone}`} key={speechKey}>
      <p className="bubble__text" aria-live="polite">
        {shown}
        {/* テキスト全文はスクリーンリーダー向けに常に読める形で置く */}
        <span className="sr-only">{text}</span>
      </p>
      {note && <p className="bubble__note">{note}</p>}
      {onSpeak && (
        <button className="bubble__speak" onClick={onSpeak} aria-label="声で聞く" type="button">
          🔊
        </button>
      )}
    </div>
  );
}
