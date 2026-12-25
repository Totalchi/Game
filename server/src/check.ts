/** Everything that comes in was written by a stranger. Nothing passes this file that does not look exactly right. */
export const LIMIT = 12288;
const ID = /^[0-9a-f]{32}$/, B64 = /^[A-Za-z0-9_-]+$/;
export type Rec = Record<string, unknown>;
export const rec = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {});
export const num = (v: unknown, min: number, max: number): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : null);
export const idOf = (v: unknown): string | null => (typeof v === 'string' && ID.test(v) ? v : null);

/** Only the four services that browsers really use may be written to, so nobody can point us at another address. */
const PUSH = [/^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)?push\.services\.mozilla\.com$/, /^([a-z0-9-]+\.)?push\.apple\.com$/, /^([a-z0-9-]+\.)*notify\.windows\.com$/];
export interface Sub { endpoint: string; p256dh: string; auth: string }
export function subOf(v: unknown, local = false): Sub | null {
  const r = rec(v), k = rec(r.keys);
  if (typeof r.endpoint !== 'string' || r.endpoint.length > 1000 || typeof k.p256dh !== 'string' || typeof k.auth !== 'string') return null;
  if (k.p256dh.length !== 87 || k.auth.length !== 22 || !B64.test(k.p256dh) || !B64.test(k.auth)) return null;
  let u: URL;
  try { u = new URL(r.endpoint); } catch { return null; }
  const known = u.protocol === 'https:' && !u.port && !u.username && !u.password && PUSH.some((x) => x.test(u.hostname));
  return known || (local && u.hostname === 'localhost') ? { endpoint: u.href, p256dh: k.p256dh, auth: k.auth } : null;
}

const HOUR = 36e5;
/** Nobody hears a bell between ten in the evening and nine in the morning, on their own clock. `tz` as in getTimezoneOffset. */
export function quiet(at: number, tz: number): number {
  const mine = new Date(at - tz * 6e4), h = mine.getUTCHours() + mine.getUTCMinutes() / 60;
  if (h >= 9 && h < 22) return at;
  const nine = Date.UTC(mine.getUTCFullYear(), mine.getUTCMonth(), mine.getUTCDate() + (h >= 22 ? 1 : 0), 9);
  return nine + tz * 6e4;
}
export const DAY = 24 * HOUR;
/** Twice in a day is enough. */
export const mayRing = (sent: readonly number[], now: number): boolean => sent.filter((t) => now - t < DAY).length < 2;
