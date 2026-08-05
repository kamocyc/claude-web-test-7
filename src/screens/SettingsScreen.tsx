/**
 * 設定画面。
 *
 * 通知の許可要求は必ずこの画面のトグル操作から行う（起動時に勝手に出さない）。
 * データ削除は取り返しがつかないので二段階確認にする。
 */

import { useState } from 'react';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/appStore';
import {
  isNotificationSupported,
  notificationSupport,
  requestNotificationPermission,
} from '@/services/notifications';
import { isSpeechAvailable, speakAsLumi } from '@/services/speech';
import { CHARACTER_NAME } from '@/data/characterLines';
import { COURSES } from '@/data/courses';
import { useInstallPrompt } from '@/hooks/usePwa';
import './SettingsScreen.css';

const NEW_CARD_OPTIONS = [5, 10, 20] as const;

const GRAMMAR_OPTIONS = [
  { id: 'light' as const, label: 'すこし', hint: '8問中1問' },
  { id: 'standard' as const, label: 'ふつう', hint: '8問中3問' },
  { id: 'heavy' as const, label: 'たっぷり', hint: '8問中5問' },
];

export function SettingsScreen() {
  const settings = useAppStore((s) => s.settings);
  const courseId = useAppStore((s) => s.courseId);
  const setCourse = useAppStore((s) => s.setCourse);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const reset = useAppStore((s) => s.reset);
  const streak = useAppStore((s) => s.streak);

  const { canInstall, installed, install } = useInstallPrompt();
  const [permission, setPermission] = useState(() => notificationSupport());
  const [confirmingReset, setConfirmingReset] = useState(false);

  const speechOk = isSpeechAvailable();

  const toggleNotifications = async () => {
    if (settings.notificationsEnabled) {
      updateSettings({ notificationsEnabled: false });
      return;
    }
    const result = await requestNotificationPermission();
    setPermission(result);
    updateSettings({ notificationsEnabled: result === 'granted' });
  };

  return (
    <div className="settings">
      <Panel title="学習することば">
        <p className="settings__lead">
          いつでも切り替えられます。おぼえたことばは言語ごとに別々に記録されるので、
          戻ってくれば続きから再開できます。
        </p>
        <div className="settings__courses" role="radiogroup" aria-label="学習する言語">
          {COURSES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={c.id === courseId}
              className={`settings__course ${c.id === courseId ? 'settings__course--on' : ''}`}
              onClick={() => setCourse(c.id)}
            >
              <span className="settings__course-emoji" aria-hidden="true">
                {c.emoji}
              </span>
              <span className="settings__course-name">{c.name}</span>
              <span className="settings__course-meta">
                {c.cards.length} 語 ／ 読みは{c.readingLabel}
              </span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel title="リマインド">
        <p className="settings__lead">
          ストリークが切れそうな時間になると、{CHARACTER_NAME}が呼びかけてくれます。
        </p>

        <label className="settings__row">
          <span className="settings__label">
            呼びかけの時刻
            <span className="settings__hint">この時刻を過ぎても未学習なら声をかけます</span>
          </span>
          <input
            className="settings__time"
            type="time"
            value={`${pad(settings.reminderHour)}:${pad(settings.reminderMinute)}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(':').map(Number);
              updateSettings({ reminderHour: h ?? 20, reminderMinute: m ?? 0 });
            }}
          />
        </label>

        <div className="settings__row">
          <span className="settings__label">
            OS 通知
            <span className="settings__hint">
              {!isNotificationSupported()
                ? 'この環境では通知が使えません'
                : permission === 'denied'
                  ? 'ブラウザ側でブロックされています。サイト設定から許可してください'
                  : 'アプリを閉じていても呼びかけが届きます'}
            </span>
          </span>
          <Toggle
            checked={settings.notificationsEnabled}
            disabled={!isNotificationSupported() || permission === 'denied'}
            onChange={toggleNotifications}
            label="OS通知"
          />
        </div>

        <div className="settings__note">
          <span aria-hidden="true">❄️</span>
          ストリークフリーズを {streak.freezes} 個 持っています。
          1日おやすみしても、これが自動で守ってくれます。
        </div>
      </Panel>

      <Panel title="音">
        <div className="settings__row">
          <span className="settings__label">
            {CHARACTER_NAME}のボイス
            <span className="settings__hint">
              {speechOk ? '端末の音声合成で読み上げます' : 'この環境では音声合成が使えません'}
            </span>
          </span>
          <Toggle
            checked={settings.voiceEnabled}
            disabled={!speechOk}
            onChange={() => {
              const next = !settings.voiceEnabled;
              updateSettings({ voiceEnabled: next });
              if (next) speakAsLumi('やっほー、聞こえる？');
            }}
            label="ボイス"
          />
        </div>

        <div className="settings__row">
          <span className="settings__label">
            効果音
            <span className="settings__hint">正解・レベルアップなどの音</span>
          </span>
          <Toggle
            checked={settings.soundEnabled}
            onChange={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            label="効果音"
          />
        </div>
      </Panel>

      <Panel title="学習">
        <div className="settings__row settings__row--stack">
          <span className="settings__label">
            1日に出す新しいことば
            <span className="settings__hint">
              多すぎると復習が追いつきません。迷ったら 10 のままで。
            </span>
          </span>
          <div className="settings__segment" role="radiogroup" aria-label="1日の新規カード数">
            {NEW_CARD_OPTIONS.map((n) => (
              <button
                key={n}
                className={`settings__segment-item ${
                  settings.dailyNewCardLimit === n ? 'settings__segment-item--active' : ''
                }`}
                onClick={() => updateSettings({ dailyNewCardLimit: n })}
                role="radio"
                aria-checked={settings.dailyNewCardLimit === n}
                type="button"
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title="文法">
        <div className="settings__row settings__row--stack">
          <span className="settings__label">
            レッスンに混ぜる文法問題
            <span className="settings__hint">
              空所補充と語順の問題です。まちがえると、その場で解説が開きます。
            </span>
          </span>
          <div className="settings__segment" role="radiogroup" aria-label="文法問題の量">
            {GRAMMAR_OPTIONS.map((o) => (
              <button
                key={o.id}
                className={`settings__segment-item ${
                  settings.grammarFocus === o.id ? 'settings__segment-item--active' : ''
                }`}
                onClick={() => updateSettings({ grammarFocus: o.id })}
                role="radio"
                aria-checked={settings.grammarFocus === o.id}
                type="button"
              >
                {o.label}
                <span className="settings__segment-hint">{o.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title="表示">
        <div className="settings__row">
          <span className="settings__label">
            動きを減らす
            <span className="settings__hint">アニメーションを止めます</span>
          </span>
          <Toggle
            checked={settings.reducedMotion}
            onChange={() => updateSettings({ reducedMotion: !settings.reducedMotion })}
            label="動きを減らす"
          />
        </div>
      </Panel>

      <Panel title="アプリ">
        <p className="settings__lead">
          ホーム画面に置くと、ふつうのアプリのように開けます。
          一度ひらけばオフラインでも動くので、電波のない場所でも学習できます。
        </p>
        {installed ? (
          <div className="settings__note">
            <span aria-hidden="true">📱</span>
            アプリとしてインストール済みです。
          </div>
        ) : canInstall ? (
          <Button variant="secondary" fullWidth onClick={() => void install()}>
            ホーム画面に追加する
          </Button>
        ) : (
          <div className="settings__note">
            <span aria-hidden="true">💡</span>
            iOS は Safari の共有メニューから「ホーム画面に追加」を選んでください。
          </div>
        )}
      </Panel>

      <Panel title="データ">
        <p className="settings__lead">
          学習データはこの端末の中だけに保存されます。外部に送信されることはありません。
        </p>
        {confirmingReset ? (
          <div className="settings__danger">
            <p className="settings__danger-text">
              本当に消しますか？{CHARACTER_NAME}との記録、おぼえたことば、ストリークが
              すべて消えて、元に戻せません。
            </p>
            <div className="settings__danger-actions">
              <Button variant="ghost" onClick={() => setConfirmingReset(false)}>
                やめる
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  reset();
                  setConfirmingReset(false);
                }}
              >
                すべて消す
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" fullWidth onClick={() => setConfirmingReset(true)}>
            データを初期化する
          </Button>
        )}
      </Panel>

      <p className="settings__version">LingoPal v1.0.0</p>
    </div>
  );
}

interface ToggleProps {
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly onChange: () => void;
  readonly label: string;
}

function Toggle({ checked, disabled = false, onChange, label }: ToggleProps) {
  return (
    <button
      className={`toggle ${checked ? 'toggle--on' : ''}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      type="button"
    >
      <span className="toggle__knob" />
    </button>
  );
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}
