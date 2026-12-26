import { classify, type Param, type Reading } from '../../shared/src/evaluate.ts';

/** Built by the server from the authenticated session, never from the request body. */
export type Actor = { userId: string; organizationId: string };
export type Input = {
  idempotencyKey: string; poolId: string; param: Param; reading: Reading;
  takenAt: number; source: 'DEVICE' | 'MANUAL';
};
export interface Store<R> {
  poolBelongsTo(poolId: string, organizationId: string): Promise<boolean>;
  /** Must be atomic on (organizationId, idempotencyKey): returns the existing row on repeat. */
  insertOnce(row: R): Promise<R>;
}
export type Row = Input & Actor & { status: string };

export async function record(store: Store<Row>, actor: Actor, i: Input, now = Date.now()) {
  if (!(await store.poolBelongsTo(i.poolId, actor.organizationId))) throw new Error('POOL_NOT_FOUND');
  if (!i.idempotencyKey) throw new Error('KEY_REQUIRED');
  if (!(i.takenAt > 0 && i.takenAt <= now + 300_000)) throw new Error('BAD_TIMESTAMP');
  if (!['DEVICE', 'MANUAL'].includes(i.source)) throw new Error('BAD_SOURCE');
  const status = classify(i.param, i.reading); // recomputed: client status is never trusted
  if (status === 'UNKNOWN' && i.reading.kind === 'invalid') throw new Error('INVALID_READING');
  const row = await store.insertOnce({ ...i, ...actor, status });
  const same = row.poolId === i.poolId && row.param === i.param && row.takenAt === i.takenAt &&
    JSON.stringify(row.reading) === JSON.stringify(i.reading);
  if (!same) throw new Error('KEY_CONFLICT');
  return row;
}
