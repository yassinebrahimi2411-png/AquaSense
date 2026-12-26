export type Param = 'ph' | 'freeChlorine' | 'totalChlorine' | 'combinedChlorine';
export type Status = 'COMPLIANT' | 'WARNING' | 'ALERT' | 'UNKNOWN';
/** 'below'/'above' mean outside the validated analytical range; value is that limit. */
export type Reading = { kind: 'value' | 'below' | 'above'; value: number } | { kind: 'invalid' };

// Strips binary floating-point noise (1.1 - 0.7), not measurement precision.
const clean = (n: number) => Math.round(n * 1e9) / 1e9;

// [alert below, compliant from, compliant to, alert above]
const LIMITS: Record<Param, [number, number, number, number]> = {
  ph: [6.8, 7.0, 7.4, 7.6],
  freeChlorine: [0.4, 0.4, 1.4, 2.0],
  totalChlorine: [-Infinity, -Infinity, 1.8, 2.4],
  combinedChlorine: [-Infinity, -Infinity, 0.4, 0.6],
};

export function classify(p: Param, r: Reading): Status {
  if (r.kind === 'invalid' || !Number.isFinite(r.value)) return 'UNKNOWN';
  const v = clean(r.value);
  const [low, from, to, high] = LIMITS[p];
  if (r.kind === 'below') return v <= low ? 'ALERT' : 'UNKNOWN';
  if (r.kind === 'above') return v >= high ? 'ALERT' : 'UNKNOWN';
  if (p !== 'combinedChlorine' && v < 0) return 'UNKNOWN';
  if (v < low || v > high) return 'ALERT';
  return v < from || v > to ? 'WARNING' : 'COMPLIANT';
}

export function combined(free: Reading, total: Reading, uncertainty = 0): Reading {
  if (free.kind !== 'value' || total.kind !== 'value') return { kind: 'invalid' };
  const v = clean(total.value - free.value);
  // A small negative within uncertainty is kept as measured, never zeroed.
  return Number.isFinite(v) && v >= -uncertainty ? { kind: 'value', value: v } : { kind: 'invalid' };
}

export function overall(s: Record<Param, Status>) {
  const all = [s.ph, s.freeChlorine, s.totalChlorine, s.combinedChlorine];
  if (all.includes('ALERT')) return 'URGENT';
  if (all.includes('WARNING')) return 'WATCH';
  return all.every((x) => x === 'COMPLIANT') ? 'EXCELLENT' : 'INCOMPLETE';
}

export const chlorineDosingAllowed = (ph: Status) => ph === 'COMPLIANT';
