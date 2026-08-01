/**
 * リマインドバナー。
 *
 * 画面下からルミが顔を出して呼びかける。緊急度が上がるほど
 * 表情・色・残り時間表示が切迫していく。
 */

import { Lumi } from './character/Lumi';
import { Button } from './ui/Button';
import { reminderCta } from '@/data/reminderLines';
import type { ReminderLine } from '@/data/reminderLines';
import type { ReminderState } from '@/domain/types';
import { MS_PER_MINUTE } from '@/domain/time';
import './ReminderBanner.css';

export interface ReminderBannerProps {
  readonly state: ReminderState;
  readonly line: ReminderLine;
  readonly stageIndex: number;
  readonly accessories: readonly string[];
  readonly onStart: () => void;
  readonly onDismiss: () => void;
}

function formatRemaining(ms: number): string {
  const minutes = Math.ceil(ms / MS_PER_MINUTE);
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? `あと ${h} 時間` : `あと ${h} 時間 ${m} 分`;
  }
  return `あと ${Math.max(1, minutes)} 分`;
}

export function ReminderBanner({
  state,
  line,
  stageIndex,
  accessories,
  onStart,
  onDismiss,
}: ReminderBannerProps) {
  const isCritical = state.urgency === 'urgent' || state.urgency === 'lastCall';

  return (
    <aside
      className={`reminder reminder--${state.urgency}`}
      role="alert"
      aria-live={state.urgency === 'lastCall' ? 'assertive' : 'polite'}
    >
      <div className="reminder__lumi">
        <Lumi
          stageIndex={stageIndex}
          expression={state.expression}
          size={78}
          accessories={accessories}
          ariaLabel={`ルミが呼びかけている（${state.urgency}）`}
        />
      </div>

      <div className="reminder__body">
        <p className="reminder__title">{line.title}</p>
        <p className="reminder__text">{line.text}</p>
        {isCritical && state.streakAtRisk > 0 && (
          <p className="reminder__meta">
            <span className="reminder__flame" aria-hidden="true">
              🔥
            </span>
            {state.streakAtRisk}日のストリーク · {formatRemaining(state.msUntilRollover)}
          </p>
        )}
      </div>

      <div className="reminder__actions">
        <Button size="sm" variant={isCritical ? 'danger' : 'primary'} onClick={onStart}>
          {reminderCta(state.urgency)}
        </Button>
        <button className="reminder__close" onClick={onDismiss} aria-label="あとで" type="button">
          ✕
        </button>
      </div>
    </aside>
  );
}
