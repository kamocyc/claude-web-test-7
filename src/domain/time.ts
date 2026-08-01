/**
 * 「学習日」の境界を扱うユーティリティ。
 *
 * 深夜まで勉強するユーザーが日付をまたいだ瞬間にストリークを失うのは体験として悪い。
 * そこで暦上の日付ではなく、ローカル時間の 04:00 を境界とする「学習日」を用いる。
 */

/** 学習日の切り替わり時刻（ローカル時間・時）。 */
export const DAY_ROLLOVER_HOUR = 4;

export const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 3_600_000;
export const MS_PER_DAY = 86_400_000;

/** 学習日キー（`YYYY-MM-DD`）。同じ学習日に属する時刻は同じキーになる。 */
export type DayKey = string;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** 指定時刻が属する学習日のキーを返す。 */
export function dayKeyOf(at: number, rolloverHour = DAY_ROLLOVER_HOUR): DayKey {
  const d = new Date(at);
  d.setHours(d.getHours() - rolloverHour);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 学習日キーをローカル正午の epoch ms に変換する（日数差の計算用）。 */
export function dayKeyToNoon(key: DayKey): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0).getTime();
}

/** 2 つの学習日キーの差（日数）。`b - a`。 */
export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((dayKeyToNoon(b) - dayKeyToNoon(a)) / MS_PER_DAY);
}

/** 学習日キーを `n` 日進めた（負なら戻した）キーを返す。 */
export function addDays(key: DayKey, n: number): DayKey {
  const d = new Date(dayKeyToNoon(key) + n * MS_PER_DAY);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 指定時刻が属する学習日が終わる（次の学習日に切り替わる）時刻。 */
export function rolloverAfter(at: number, rolloverHour = DAY_ROLLOVER_HOUR): number {
  const d = new Date(at);
  const boundary = new Date(at);
  boundary.setHours(rolloverHour, 0, 0, 0);
  if (d.getHours() >= rolloverHour) {
    boundary.setDate(boundary.getDate() + 1);
  }
  return boundary.getTime();
}

/**
 * 同じ暦日の `hh:mm` を epoch ms で返す。すでに過ぎている場合は翌日を返さず、
 * 過去の時刻をそのまま返す（「その時刻を過ぎたか」の判定に使うため）。
 */
export function todayAt(at: number, hour: number, minute = 0): number {
  const d = new Date(at);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

/** 「3日前」「今日」などの相対表記。 */
export function formatRelativeDay(key: DayKey, today: DayKey): string {
  const diff = daysBetween(key, today);
  if (diff === 0) return '今日';
  if (diff === 1) return '昨日';
  if (diff === 2) return 'おととい';
  if (diff > 0) return `${diff}日前`;
  return `${-diff}日後`;
}

/** ミリ秒を「1時間23分」形式に整形する。 */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / MS_PER_MINUTE));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}時間${minutes}分`;
  if (minutes > 0) return `${minutes}分`;
  return '1分未満';
}
