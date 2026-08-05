/**
 * 永続化。localStorage を使い、スキーマバージョンとマイグレーションを持つ。
 *
 * 学習データはユーザーの資産であり、アプリ更新で壊すのは許されない。
 * 読み込みは常に「壊れていても落ちない」ことを最優先にし、
 * 復元できなければ初期状態に戻す（例外を投げてアプリを起動不能にしない）。
 */

export const STORAGE_KEY = 'lingopal.state.v1';
export const SCHEMA_VERSION = 3;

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

/**
 * バージョン n → n+1 の変換。将来スキーマを変えたらここに追加する。
 *
 * 学習データはユーザーの資産なので、スキーマ変更で捨てない。
 * 変換に失敗した場合だけ初期状態に戻る（`load` が例外を吸収する）。
 */
const MIGRATIONS: Record<number, Migration> = {
  /**
   * v1 → v2: 学習対象言語（コース）の追加。
   *
   * v1 のカード ID は言語の名前空間を持っていなかった（`c-hello`）。
   * v2 ではコースを跨いで進捗を 1 つのマップに置くため、
   * 既存のデータはすべて英語コース（`en-`）のものとして読み替える。
   */
  1: (data) => {
    if (typeof data !== 'object' || data === null) return data;
    const state = data as Record<string, unknown>;

    const rename = (id: string): string => (id.startsWith('c-') ? `en-${id}` : id);

    const progress = state.progress;
    const nextProgress: Record<string, unknown> = {};
    if (typeof progress === 'object' && progress !== null) {
      for (const [id, value] of Object.entries(progress as Record<string, unknown>)) {
        const nextId = rename(id);
        nextProgress[nextId] =
          typeof value === 'object' && value !== null
            ? { ...(value as Record<string, unknown>), cardId: nextId }
            : value;
      }
    }

    const chatLog = Array.isArray(state.chatLog)
      ? state.chatLog.map((m) => {
          if (typeof m !== 'object' || m === null) return m;
          const msg = m as Record<string, unknown>;
          return typeof msg.cardId === 'string' ? { ...msg, cardId: rename(msg.cardId) } : msg;
        })
      : state.chatLog;

    return { ...state, courseId: 'en', progress: nextProgress, chatLog };
  },

  /**
   * v2 → v3: 文法問題の比重設定を追加。
   *
   * 設定オブジェクトは丸ごと保存されるので、キーが増えたら足してやらないと
   * `undefined` のまま画面に出る。既定値は「標準」。
   */
  2: (data) => {
    if (typeof data !== 'object' || data === null) return data;
    const state = data as Record<string, unknown>;
    const settings =
      typeof state.settings === 'object' && state.settings !== null
        ? (state.settings as Record<string, unknown>)
        : {};
    return {
      ...state,
      settings: { grammarFocus: 'standard', ...settings },
    };
  },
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
