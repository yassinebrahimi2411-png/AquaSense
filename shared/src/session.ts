import { combined, type Reading } from './evaluate.ts';

/** Every value comes from the manufacturer's documentation. There are no defaults. */
export type Reagent = { lot: string; expiresAt: number; minSeconds: number; maxSeconds: number };
export type Context = { sampleId: string; poolId: string; operatorId: string };
export type Step = Context & {
  reading: Reading; reagent: Reagent; addedAt: number; readAt: number; bleachingSuspected?: boolean;
};

export function checkStep(s: Step): string[] {
  const { minSeconds, maxSeconds, expiresAt } = s.reagent;
  const t = (s.readAt - s.addedAt) / 1000;
  const errors: string[] = [];
  if (!(minSeconds >= 0 && maxSeconds >= minSeconds)) errors.push('REAGENT_NOT_CONFIGURED');
  if (!(s.addedAt < expiresAt)) errors.push('REAGENT_EXPIRED');
  if (!(t >= minSeconds)) errors.push('READ_TOO_EARLY');
  if (!(t <= maxSeconds)) errors.push('READ_TOO_LATE');
  if (s.bleachingSuspected) errors.push('DILUTE_AND_RETEST');
  if (s.reading.kind === 'invalid') errors.push('INVALID_READING');
  return errors;
}

export function completeSequence(dpd1: Step | undefined, dpd3: Step, uncertainty = 0) {
  if (!dpd1) return { ok: false as const, errors: ['DPD1_MISSING'] };
  const errors = [...checkStep(dpd1), ...checkStep(dpd3)];
  if (dpd1.sampleId !== dpd3.sampleId) errors.push('SAMPLE_MISMATCH');
  if (dpd1.poolId !== dpd3.poolId) errors.push('POOL_MISMATCH');
  if (dpd1.operatorId !== dpd3.operatorId) errors.push('OPERATOR_MISMATCH');
  if (!(dpd3.addedAt >= dpd1.readAt)) errors.push('DPD3_ADDED_BEFORE_DPD1_READ');
  const cc = combined(dpd1.reading, dpd3.reading, uncertainty);
  if (dpd1.reading.kind === 'value' && dpd3.reading.kind === 'value' && cc.kind === 'invalid')
    errors.push('TOTAL_BELOW_FREE');
  return errors.length
    ? { ok: false as const, errors }
    : { ok: true as const, free: dpd1.reading, total: dpd3.reading, combined: cc };
}
