import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, combined, overall, type Param } from '../src/evaluate.ts';
import { completeSequence, type Step } from '../src/session.ts';
import { acknowledge, applyMeasurement, type Alert, type Measurement } from '../src/alerts.ts';

const v = (value: number) => ({ kind: 'value' as const, value });

test('threshold boundaries', () => {
  const cases: Record<Param, [number, string][]> = {
    ph: [[6.79, 'ALERT'], [6.8, 'WARNING'], [6.95, 'WARNING'], [7, 'COMPLIANT'], [7.4, 'COMPLIANT'], [7.41, 'WARNING'], [7.6, 'WARNING'], [7.61, 'ALERT']],
    freeChlorine: [[0.35, 'ALERT'], [0.4, 'COMPLIANT'], [1.4, 'COMPLIANT'], [1.45, 'WARNING'], [2, 'WARNING'], [2.01, 'ALERT']],
    totalChlorine: [[1.8, 'COMPLIANT'], [1.81, 'WARNING'], [2.4, 'WARNING'], [2.41, 'ALERT']],
    combinedChlorine: [[0.4, 'COMPLIANT'], [0.41, 'WARNING'], [0.6, 'WARNING'], [0.61, 'ALERT']],
  };
  for (const [p, list] of Object.entries(cases))
    for (const [n, s] of list) assert.equal(classify(p as Param, v(n)), s, `${p} ${n}`);
});

test('range, float noise and incomplete data', () => {
  assert.equal(classify('ph', { kind: 'below', value: 6.8 }), 'ALERT');
  assert.equal(classify('freeChlorine', { kind: 'above', value: 1.5 }), 'UNKNOWN');
  assert.equal(classify('combinedChlorine', combined(v(0.7), v(1.1))), 'COMPLIANT');
  assert.equal(combined(v(1), v(0.8)).kind, 'invalid');
  assert.equal(overall({ ph: 'COMPLIANT', freeChlorine: 'COMPLIANT', totalChlorine: 'COMPLIANT', combinedChlorine: 'UNKNOWN' }), 'INCOMPLETE');
});

// Timings below are test fixtures, not reagent specifications.
const reagent = { lot: 'TEST', expiresAt: 1e9, minSeconds: 10, maxSeconds: 60 };
const base = { sampleId: 's1', poolId: 'p1', operatorId: 'o1', reagent };
const one: Step = { ...base, reading: v(1), addedAt: 0, readAt: 20000 };
const three: Step = { ...base, reading: v(1.3), addedAt: 30000, readAt: 50000 };

test('sequential DPD rules', () => {
  assert.equal(completeSequence(one, three).ok, true);
  const errors = (a: Step | undefined, b: Step) => {
    const r = completeSequence(a, b);
    return r.ok ? [] : r.errors;
  };
  assert.deepEqual(errors(undefined, three), ['DPD1_MISSING']);
  assert.ok(errors(one, { ...three, sampleId: 's2' }).includes('SAMPLE_MISMATCH'));
  assert.ok(errors(one, { ...three, readAt: 200000 }).includes('READ_TOO_LATE'));
  assert.ok(errors(one, { ...three, readAt: 31000 }).includes('READ_TOO_EARLY'));
  assert.ok(errors({ ...one, bleachingSuspected: true }, three).includes('DILUTE_AND_RETEST'));
  assert.ok(errors(one, { ...three, reagent: { ...reagent, expiresAt: 1 } }).includes('REAGENT_EXPIRED'));
});

test('acknowledging is not resolving', () => {
  const a: Alert = { id: 'a', poolId: 'p1', param: 'ph', openedAt: 1 };
  const m: Measurement = { id: 'm', poolId: 'p1', param: 'ph', reading: v(7.2), takenAt: 2, valid: true, source: 'MANUAL' };
  const ack = acknowledge(a, 'o1', 2);
  assert.equal(ack.resolved, undefined);
  for (const bad of [{ reading: v(7.5) }, { poolId: 'p2' }, { source: 'DEMO' as const }, { valid: false }, { takenAt: 0 }])
    assert.equal(applyMeasurement(ack, { ...m, ...bad }).resolved, undefined);
  assert.equal(applyMeasurement(ack, m).resolved?.measurementId, 'm');
});
