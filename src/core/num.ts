const UNITS = ['', 'K', 'M', 'B', 'T'];

/** 1234 -> "1.23K". After T it continues aa, ab, ac … so it never runs out of names. */
export function fmt(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 > 0.05 ? n.toFixed(1) : String(Math.floor(n));
  let tier = Math.floor(Math.log10(n) / 3);
  let v = n / Math.pow(1000, tier);
  if (v >= 999.5) {
    v /= 1000;
    tier++;
  }
  const s = v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0);
  if (tier < UNITS.length) return s + UNITS[tier];
  const k = tier - UNITS.length;
  return s + String.fromCharCode(97 + Math.floor(k / 26)) + String.fromCharCode(97 + (k % 26));
}

export function pct(v: number): string {
  const p = v * 100;
  return (Math.abs(p - Math.round(p)) < 0.05 ? String(Math.round(p)) : p.toFixed(1)) + '%';
}

export function dur(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return s % 60 && m < 10 ? `${m}m ${s % 60}s` : `${m}m`;
  return `${s}s`;
}

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
