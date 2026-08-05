/**
 * アプリシェル。画面遷移・タブ・オーバーレイ・リマインドの統括。
 *
 * ルーティングは URL を持たない単純なタブ切り替えにしている。
 * 学習アプリは深いリンクを必要とせず、状態がすべてローカルにあるため。
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { HomeScreen } from './screens/HomeScreen';
import { LessonScreen } from './screens/LessonScreen';
import { ChatScreen } from './screens/ChatScreen';
import { CodexScreen } from './screens/CodexScreen';
import { GrammarScreen } from './screens/GrammarScreen';
import { StatsScreen } from './screens/StatsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { EventOverlay } from './components/EventOverlay';
import { ReminderBanner } from './components/ReminderBanner';
import { UpdateToast } from './components/UpdateToast';
import { useReminder } from './hooks/useReminder';
import { useAppStore } from './store/appStore';
import { unlocksFor } from './data/unlocks';
import { bondFromTotalXp } from './domain/bond';
import { speakAsLumi } from './services/speech';
import type { PendingEvent } from './store/types';
import './styles/global.css';
import './App.css';

type Tab = 'home' | 'chat' | 'grammar' | 'codex' | 'stats' | 'settings';

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'home', icon: '🏠', label: 'ホーム' },
  { id: 'chat', icon: '💬', label: 'はなす' },
  { id: 'grammar', icon: '📘', label: 'ぶんぽう' },
  { id: 'codex', icon: '📔', label: 'ずかん' },
  { id: 'stats', icon: '📊', label: 'きろく' },
  { id: 'settings', icon: '⚙️', label: '設定' },
];

const TAB_TITLE: Record<Tab, string> = {
  home: 'LingoPal',
  chat: 'ルミとはなす',
  grammar: 'ぶんぽう',
  codex: 'ずかん',
  stats: 'がくしゅうのきろく',
  settings: '設定',
};

/**
 * ルート。
 *
 * Service Worker の登録は `UpdateToast` の中で行うため、画面の分岐より
 * 外側に置く。オンボーディング中やレッスン中でも登録が走るようにするため。
 */
export function App() {
  return (
    <>
      <UpdateToast />
      <AppShell />
    </>
  );
}

function AppShell() {
  const onboarded = useAppStore((s) => s.onboarded);
  const settings = useAppStore((s) => s.settings);
  const character = useAppStore((s) => s.character);
  const boot = useAppStore((s) => s.boot);
  const consumeEvent = useAppStore((s) => s.consumeEvent);
  const markFreezeAcknowledged = useAppStore((s) => s.markFreezeAcknowledged);

  const [tab, setTab] = useState<Tab>('home');
  const [inLesson, setInLesson] = useState(false);
  /** 分野別レッスンのとき、そのパックの単元 ID。通常レッスンは null。 */
  const [lessonPack, setLessonPack] = useState<string | null>(null);
  const [event, setEvent] = useState<PendingEvent | null>(null);

  const reminder = useReminder();

  const accessories = useMemo(
    () =>
      unlocksFor(bondFromTotalXp(character.bondXp).level)
        .filter((u) => u.kind === 'accessory')
        .map((u) => u.id),
    [character.bondXp],
  );

  // 起動時に 1 度だけ精算する。
  useEffect(() => {
    boot();
  }, [boot]);

  // ユーザー設定の「動きを減らす」を DOM に反映し、CSS 側で一括無効化する。
  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(settings.reducedMotion);
  }, [settings.reducedMotion]);

  // 演出キューを 1 件ずつ消化する。
  useEffect(() => {
    if (event) return;
    const next = consumeEvent();
    if (next) setEvent(next);
  }, [event, consumeEvent, character, tab, inLesson]);

  const handleSpeak = useCallback(
    (text: string) => {
      if (settings.voiceEnabled) speakAsLumi(text);
    },
    [settings.voiceEnabled],
  );

  const startLesson = useCallback(
    (packId?: string) => {
      setTab('home');
      setLessonPack(packId ?? null);
      setInLesson(true);
      reminder.dismiss();
    },
    [reminder],
  );

  if (!onboarded) return <OnboardingScreen />;

  if (inLesson) {
    return (
      <div className="app app--fullscreen">
        <main className="app__main app__main--lesson">
          <LessonScreen
            key={lessonPack ?? 'core'}
            packId={lessonPack}
            onExit={() => setInLesson(false)}
            onComplete={() => setInLesson(false)}
          />
        </main>
        {event && (
          <EventOverlay
            event={event}
            stageIndex={character.stageIndex}
            accessories={accessories}
            onClose={() => {
              setEvent(null);
              markFreezeAcknowledged();
            }}
            onSpeak={handleSpeak}
          />
        )}
      </div>
    );
  }

  const showReminder =
    reminder.line !== null && reminder.state.urgency !== 'none' && !reminder.dismissed;

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">{TAB_TITLE[tab]}</h1>
      </header>

      <main className="app__main">
        {tab === 'home' && (
          <HomeScreen onStartLesson={startLesson} onOpenChat={() => setTab('chat')} />
        )}
        {tab === 'chat' && <ChatScreen />}
        {tab === 'grammar' && <GrammarScreen />}
        {tab === 'codex' && <CodexScreen />}
        {tab === 'stats' && <StatsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>

      {showReminder && reminder.line && (
        <ReminderBanner
          state={reminder.state}
          line={reminder.line}
          stageIndex={character.stageIndex}
          accessories={accessories}
          onStart={() => {
            if (reminder.state.urgency === 'saved') {
              reminder.dismiss();
              markFreezeAcknowledged();
              setTab('home');
            } else {
              startLesson();
            }
          }}
          onDismiss={() => {
            reminder.dismiss();
            if (reminder.state.urgency === 'saved') markFreezeAcknowledged();
          }}
        />
      )}

      <nav className="tabbar" aria-label="メインナビゲーション">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tabbar__item ${tab === t.id ? 'tabbar__item--active' : ''}`}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? 'page' : undefined}
            type="button"
          >
            <span className="tabbar__icon" aria-hidden="true">
              {t.icon}
            </span>
            <span className="tabbar__label">{t.label}</span>
          </button>
        ))}
      </nav>

      {event && (
        <EventOverlay
          event={event}
          stageIndex={character.stageIndex}
          accessories={accessories}
          onClose={() => {
            setEvent(null);
            markFreezeAcknowledged();
          }}
          onSpeak={handleSpeak}
        />
      )}
    </div>
  );
}
