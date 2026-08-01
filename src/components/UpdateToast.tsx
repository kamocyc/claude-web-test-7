/**
 * アプリ更新のお知らせ。
 *
 * Service Worker が新しいビルドを持っていても、勝手には差し替えない。
 * レッスンの途中で再読み込みされると回答が消えるため、
 * 差し替えの主導権は必ずユーザーに残す。
 */

import { useEffect, useMemo, useState } from 'react';
import { Lumi } from './character/Lumi';
import { Button } from './ui/Button';
import { useServiceWorker } from '@/hooks/usePwa';
import { useAppStore } from '@/store/appStore';
import { unlocksFor } from '@/data/unlocks';
import { bondFromTotalXp } from '@/domain/bond';
import { CHARACTER_NAME } from '@/data/characterLines';
import './UpdateToast.css';

/** オフライン準備完了の通知を自動で閉じるまでの時間。 */
const OFFLINE_TOAST_MS = 5000;

export function UpdateToast() {
  const character = useAppStore((s) => s.character);
  const { needRefresh, offlineReady, update, dismiss } = useServiceWorker();
  const [hiddenOffline, setHiddenOffline] = useState(false);

  const accessories = useMemo(
    () =>
      unlocksFor(bondFromTotalXp(character.bondXp).level)
        .filter((u) => u.kind === 'accessory')
        .map((u) => u.id),
    [character.bondXp],
  );

  // オフライン準備の知らせは情報提供でしかないので、放っておけば消える。
  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const timer = window.setTimeout(() => setHiddenOffline(true), OFFLINE_TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [offlineReady, needRefresh]);

  if (needRefresh) {
    return (
      <aside className="update-toast update-toast--refresh" role="status">
        <div className="update-toast__lumi">
          <Lumi
            stageIndex={character.stageIndex}
            expression="excited"
            size={64}
            accessories={accessories}
            ariaLabel={`${CHARACTER_NAME}が更新を知らせている`}
          />
        </div>
        <div className="update-toast__body">
          <p className="update-toast__title">あたらしいバージョンが来たよ！</p>
          <p className="update-toast__text">
            いま入れかえても、おぼえたことばはそのままだよ。
          </p>
        </div>
        <div className="update-toast__actions">
          <Button size="sm" onClick={update}>
            いれかえる
          </Button>
          <button className="update-toast__later" onClick={dismiss} type="button">
            あとで
          </button>
        </div>
      </aside>
    );
  }

  if (offlineReady && !hiddenOffline) {
    return (
      <aside className="update-toast update-toast--offline" role="status">
        <span className="update-toast__icon" aria-hidden="true">
          ✅
        </span>
        <p className="update-toast__text">
          準備できたよ。ここから先は、電波がなくても学習できるよ。
        </p>
        <button className="update-toast__later" onClick={dismiss} type="button">
          とじる
        </button>
      </aside>
    );
  }

  return null;
}
