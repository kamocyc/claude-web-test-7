/**
 * リマインドの常駐評価。
 *
 * 30 秒おきに緊急度を再評価し、上がったタイミングで OS 通知を出す。
 * タイマーは 1 本だけ持ち、タブが非表示のあいだも動かす（Notification を出したいため）。
 * 復帰時（visibilitychange）には即時再評価して、スリープ中の遅延を取り戻す。
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { evaluateReminder, shouldNotify } from '@/domain/reminder';
import type { ReminderState } from '@/domain/types';
import { dayKeyOf } from '@/domain/time';
import { moodBand } from '@/domain/mood';
import { selectReminderLine, type ReminderLine } from '@/data/reminderLines';
import { notify } from '@/services/notifications';
import { useAppStore } from '@/store/appStore';

const TICK_MS = 30_000;

export interface ReminderView {
  readonly state: ReminderState;
  readonly line: ReminderLine | null;
  /** バナーを閉じる。次に緊急度が上がるまで再表示しない。 */
  readonly dismiss: () => void;
  readonly dismissed: boolean;
}

export function useReminder(): ReminderView {
  const streak = useAppStore((s) => s.streak);
  const settings = useAppStore((s) => s.settings);
  const character = useAppStore((s) => s.character);
  const reminderMemo = useAppStore((s) => s.reminder);
  const savedByFreeze = useAppStore((s) => s.savedByFreeze);

  const [now, setNow] = useState(() => Date.now());
  const [dismissedAt, setDismissedAt] = useState<string | null>(null);
  // 通知の重複を防ぐ記録。永続化された値を初期値に使う。
  const notifiedRef = useRef({
    urgency: reminderMemo.lastNotifiedUrgency,
    day: reminderMemo.lastNotifiedDay,
  });

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, TICK_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const state = useMemo(
    () =>
      evaluateReminder({
        streak,
        reminderHour: settings.reminderHour,
        reminderMinute: settings.reminderMinute,
        now,
        savedByFreeze,
      }),
    [streak, settings.reminderHour, settings.reminderMinute, now, savedByFreeze],
  );

  const line = useMemo(
    () =>
      selectReminderLine({
        urgency: state.urgency,
        moodBand: moodBand(character.mood),
        bondLevel: character.bondLevel,
        streakAtRisk: state.streakAtRisk,
        counter: reminderMemo.counter,
      }),
    [state, character.mood, character.bondLevel, reminderMemo.counter],
  );

  // --- OS 通知 ---
  useEffect(() => {
    if (!settings.notificationsEnabled || !line) return;
    // 画面を見ているときに通知を重ねるのは邪魔なので、非表示のときだけ出す。
    if (document.visibilityState === 'visible') return;

    const today = dayKeyOf(now);
    if (!shouldNotify(state.urgency, notifiedRef.current.urgency, notifiedRef.current.day, today)) {
      return;
    }

    const sent = notify({
      title: line.title,
      body: line.text,
      tag: 'lingopal-reminder',
      onClick: () => window.focus(),
    });

    if (sent) {
      notifiedRef.current = { urgency: state.urgency, day: today };
      useAppStore.setState((s) => ({
        reminder: {
          lastNotifiedUrgency: state.urgency,
          lastNotifiedDay: today,
          counter: s.reminder.counter + 1,
        },
      }));
    }
  }, [state.urgency, line, settings.notificationsEnabled, now]);

  const dismiss = useCallback(() => {
    setDismissedAt(`${dayKeyOf(Date.now())}:${state.urgency}`);
  }, [state.urgency]);

  const dismissed = dismissedAt === `${dayKeyOf(now)}:${state.urgency}`;

  return { state, line, dismiss, dismissed };
}
