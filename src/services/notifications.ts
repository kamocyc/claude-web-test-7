/**
 * Notification API のラッパ。
 *
 * 通知は「ルミからの呼びかけ」であり、アプリからの事務連絡ではない。
 * 許可要求は必ずユーザーの明示操作（設定画面のトグル）を起点にすること。
 * 起動直後に勝手に requestPermission を呼ぶのは体験としても許可率としても最悪なので行わない。
 */

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export function notificationSupport(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function isNotificationSupported(): boolean {
  return notificationSupport() !== 'unsupported';
}

/** ユーザー操作から呼ぶこと。ブラウザによってはそれ以外では無視される。 */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export interface NotifyOptions {
  readonly title: string;
  readonly body: string;
  /** 同じ tag の通知は置き換えられる。緊急度ごとに積み上がるのを防ぐ。 */
  readonly tag?: string;
  readonly onClick?: () => void;
}

/** 通知を表示する。表示できたら true。 */
export function notify(options: NotifyOptions): boolean {
  if (notificationSupport() !== 'granted') return false;
  try {
    const n = new Notification(options.title, {
      body: options.body,
      tag: options.tag ?? 'lingopal-reminder',
      icon: LUMI_ICON,
      badge: LUMI_ICON,
      silent: false,
    });
    if (options.onClick) {
      n.onclick = () => {
        window.focus();
        options.onClick?.();
        n.close();
      };
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * 通知アイコン。外部ファイルに依存させたくないので data URI の SVG で持つ。
 * ルミの顔の簡略形。
 */
const LUMI_ICON =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#c9b8ff"/><stop offset="1" stop-color="#7c5cff"/>
      </linearGradient></defs>
      <circle cx="32" cy="32" r="30" fill="url(#g)"/>
      <ellipse cx="23" cy="30" rx="4" ry="5" fill="#2b1c4a"/>
      <ellipse cx="41" cy="30" rx="4" ry="5" fill="#2b1c4a"/>
      <circle cx="17" cy="38" r="4" fill="#ff8fb1" opacity="0.8"/>
      <circle cx="47" cy="38" r="4" fill="#ff8fb1" opacity="0.8"/>
      <path d="M27 40 q5 5 10 0" stroke="#2b1c4a" stroke-width="2.5"
            fill="none" stroke-linecap="round"/>
    </svg>`,
  );
