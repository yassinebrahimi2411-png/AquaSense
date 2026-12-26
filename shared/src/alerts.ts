import { classify, type Param, type Reading } from './evaluate.ts';

export type Alert = {
  id: string; poolId: string; param: Param; openedAt: number;
  acknowledged?: { by: string; at: number };
  resolved?: { measurementId: string; at: number };
};
export type Measurement = {
  id: string; poolId: string; param: Param; reading: Reading; takenAt: number;
  valid: boolean; source: 'DEVICE' | 'MANUAL' | 'DEMO';
};

export const acknowledge = (a: Alert, by: string, at: number): Alert =>
  a.acknowledged ? a : { ...a, acknowledged: { by, at } };

/** Only a newer, valid, compliant, non-demo result for the same pool and parameter resolves. */
export function applyMeasurement(a: Alert, m: Measurement): Alert {
  const resolves = !a.resolved && m.valid && m.source !== 'DEMO' && m.poolId === a.poolId &&
    m.param === a.param && m.takenAt > a.openedAt && classify(m.param, m.reading) === 'COMPLIANT';
  return resolves ? { ...a, resolved: { measurementId: m.id, at: m.takenAt } } : a;
}
