const test = require('node:test');
const assert = require('node:assert/strict');
const { createServiceHealth } = require('../src/utils/serviceHealth');

test('cold reads return immediately and share a bounded refresh per URL', async () => {
  let now = 1000, calls = 0;
  const pending = [];
  const health = createServiceHealth({ now: () => now, ttl: 100, concurrency: 1,
    probe: url => new Promise(resolve => { calls++; pending.push({url, resolve}); }) });
  assert.deepEqual(health.get('http://a'), { status: 'unknown', lastChecked: null });
  health.get('http://a');
  health.get('http://b');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 1);
  pending.shift().resolve('online');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 2);
  assert.deepEqual(health.get('http://a'), { status: 'online', lastChecked: 1000 });
  now += 101;
  assert.deepEqual(health.get('http://a'), { status: 'online', lastChecked: 1000 });
  pending.shift().resolve('offline');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 3);
  pending.shift().resolve('error');
});
