import { test } from 'node:test';
import assert from 'node:assert/strict';
import { record, type Input, type Row, type Store } from '../src/record.ts';

test('isolation, duplicates and server-side status', async () => {
  const rows = new Map<string, Row>();
  const store: Store<Row> = {
    poolBelongsTo: async (p, o) => p === 'p1' && o === 'org1',
    insertOnce: async (r) => {
      const k = r.organizationId + r.idempotencyKey;
      if (!rows.has(k)) rows.set(k, r);
      return rows.get(k)!;
    },
  };
  const me = { userId: 'u', organizationId: 'org1' };
  const i: Input = { idempotencyKey: 'k', poolId: 'p1', param: 'ph', reading: { kind: 'value', value: 8 }, takenAt: 1, source: 'MANUAL' };
  assert.equal((await record(store, me, i)).status, 'ALERT');
  await record(store, me, i);
  assert.equal(rows.size, 1);
  await assert.rejects(record(store, me, { ...i, reading: { kind: 'value', value: 7.2 } }), /KEY_CONFLICT/);
  await assert.rejects(record(store, { ...me, organizationId: 'org2' }, i), /POOL_NOT_FOUND/);
});
