/**
 * 永続化。localStorage を使い、スキーマバージョンとマイグレーションを持つ。
 *
 * 学習データはユーザーの資産であり、アプリ更新で壊すのは許されない。
 * 読み込みは常に「壊れていても落ちない」ことを最優先にし、
 * 復元できなければ初期状態に戻す（例外を投げてアプリを起動不能にしない）。
 */

export const STORAGE_KEY = 'lingopal.state.v1';
export const SCHEMA_VERSION = 1;

export interface Envelope<T> {
  readonly version: number;
  readonly savedAt: number;
  readonly data: T;
}

function memoryFallback(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

let cachedStorage: Storage | null = null;

/** localStorage が使えない環境（Safari プライベート等）ではメモリに退避する。 */
function storage(): Storage {
  if (cachedStorage) return cachedStorage;
  try {
    const probe = '__lingopal_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    cachedStorage = window.localStorage;
  } catch {
    cachedStorage = memoryFallback();
  }
  return cachedStorage;
}

export type Migration = (data: unknown) => unknown;

/** バージョン n → n+1 の変換。将来スキーマを変えたらここに追加する。 */
const MIGRATIONS: Record<number, Migration> = {
  // 例: 1: (data) => ({ ...(data as object), newField: default }),
};

export function load<T>(fallback: T): T {
  let raw: string | null;
  try {
    raw = storage().getItem(STORAGE_KEY);
  } catch {
    return fallback;
  }
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw) as Partial<Envelope<unknown>>;
    if (typeof parsed !== 'object' || parsed === null || !('data' in parsed)) return fallback;

    let version = typeof parsed.version === 'number' ? parsed.version : 0;
    let data: unknown = parsed.data;

    while (version < SCHEMA_VERSION) {
      const migrate = MIGRATIONS[version];
      if (!migrate) break;
      data = migrate(data);
      version += 1;
    }

    return data as T;
  } catch {
    // JSON が壊れている。保存内容を捨てて初期状態から始める。
    return fallback;
  }
}

export function save<T>(data: T): boolean {
  const envelope: Envelope<T> = { version: SCHEMA_VERSION, savedAt: Date.now(), data };
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    // 容量超過など。保存できなくてもセッションは続行させる。
    return false;
  }
}

export function clear(): void {
  try {
    storage().removeItem(STORAGE_KEY);
  } catch {
    // 何もできることはない。
  }
}

/** データのエクスポート（バックアップ用 JSON 文字列）。 */
export function exportRaw(): string | null {
  try {
    return storage().getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
