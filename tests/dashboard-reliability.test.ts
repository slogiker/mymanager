import { singleFlight } from '../app/client/src/components/dashboard/reliability';
import assert from 'node:assert/strict';
import { test } from 'node:test';
test('coalesces overlapping calls and retries after failure', async () => {
  let calls = 0; let reject!: (e: Error) => void;
  const run = singleFlight(() => { calls++; return new Promise<number>((_, r) => { reject = r; }); });
  const a = run(); const b = run(); assert.equal(calls, 1); assert.equal(a, b);
  reject(new Error('failed')); await assert.rejects(a); await assert.rejects(b);
  const c = run(); assert.equal(calls, 2); reject(new Error('again')); await assert.rejects(c);
});
