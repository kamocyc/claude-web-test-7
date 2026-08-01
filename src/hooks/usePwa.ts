/**
 * PWA（インストールと更新）まわりのブラウザ API ラッパ。
 *
 * 非対応ブラウザ・非 PWA 環境（開発サーバ、iOS Safari のインストール導線なし）でも
 * 例外を出さず、単に「できない」を返すことを最優先にしている。
 * 学習の中核機能をインストール状態に依存させてはいけない。
 */

import { useCallback, useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Chromium 系だけが投げる非標準イベント。
 * 型定義が lib.dom に無いため、必要な形だけをここで宣言する。
 */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: readonly string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** すでにホーム画面／アプリとして開かれているか。 */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (window.navigator as { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

export interface InstallState {
  /** インストールを提案できるか（＝ブラウザが導線を渡してくれたか）。 */
  readonly canInstall: boolean;
  readonly installed: boolean;
  /** インストールを促す。ユーザー操作の中から呼ぶこと。 */
  readonly install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

export function useInstallPrompt(): InstallState {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isStandalone());

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      // 既定のミニバーを止め、設定画面の導線に一本化する。
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return 'unavailable' as const;
    try {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      // プロンプトは 1 度しか使えない。結果に関わらず捨てる。
      setDeferred(null);
      return outcome;
    } catch {
      setDeferred(null);
      return 'unavailable' as const;
    }
  }, [deferred]);

  return { canInstall: deferred !== null && !installed, installed, install };
}

export interface ServiceWorkerState {
  /** 新しいバージョンが待機中。 */
  readonly needRefresh: boolean;
  /** 初回のキャッシュが済み、オフラインでも起動できる。 */
  readonly offlineReady: boolean;
  /** 新しいバージョンを適用して再読み込みする。 */
  readonly update: () => void;
  /** 通知を閉じる（次回起動時に改めて適用される）。 */
  readonly dismiss: () => void;
}

export function useServiceWorker(): ServiceWorkerState {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // タブを開きっぱなしにする使い方に備えて、1 時間ごとに更新を確認する。
      if (!registration) return;
      window.setInterval(() => void registration.update(), 60 * 60 * 1000);
    },
  });

  const dismiss = useCallback(() => {
    setNeedRefresh(false);
    setOfflineReady(false);
  }, [setNeedRefresh, setOfflineReady]);

  const update = useCallback(() => {
    void updateServiceWorker(true);
  }, [updateServiceWorker]);

  return { needRefresh, offlineReady, update, dismiss };
}
