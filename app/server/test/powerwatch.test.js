const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalizeMachine, enrichNodes } = require('../src/utils/powerwatch');

test('enriches known nodes without replacing existing metrics', () => {
  const nodes = [{ id: '192.168.1.41', name: 'Nextcloud Storage', cpu: {load: '2'} }];
  const result = enrichNodes(nodes, { machines: [{name:'nas', online:true, stale:false, age_s:12, watts_now:45.87, measured_share:0, estimated:true, partial:false, power_scope:'whole_machine', rx_mbps:2}] });
  assert.equal(result[0].powerwatch.wattsNow, 45.87);
  assert.equal(result[0].powerwatch.measuredShare, 0);
  assert.equal(result[0].powerwatch.rxMbps, 2);
  assert.deepEqual(result[0].cpu, nodes[0].cpu);
});

test('stale or offline samples never expose current values', () => {
  for (const sample of [{online:true,stale:true},{online:false,stale:false}]) {
    const result = normalizeMachine({...sample,watts_now:42,watts_last:39,rx_mbps:5,tx_mbps:2,cpu_busy_pct:8});
    assert.equal(result.wattsNow, null);
    assert.equal(result.rxMbps, null);
    assert.equal(result.cpuBusyPct, null);
    assert.equal(result.wattsLast, 39);
  }
});


test('route enriches owner only and leaves other roles and outage unchanged', async () => {
  const http = require('node:http');
  const express = require('express');
  const jwt = require('jsonwebtoken');
  const Monitor = require('../src/models/SystemMonitor');
  const original = Monitor.prototype.getNodes;
  Monitor.prototype.getNodes = async () => [{ id:'test', name:'Nextcloud Storage', status:'online' }];
  let requests = 0;
  const hub = http.createServer((req, res) => { requests++; res.setHeader('content-type','application/json'); res.end(JSON.stringify({totals:{stale_after_s:240},machines:[{name:'nas',online:true,stale:false,age_s:1,watts_now:12}]})); });
  await new Promise(resolve => hub.listen(0, '127.0.0.1', resolve));
  process.env.POWERWATCH_URL = `http://127.0.0.1:${hub.address().port}`;
  process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters';
  const app = express(); app.use('/system', require('../src/routes/system'));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/system/nodes`;
  const get = role => fetch(base,{headers:{authorization:'Bearer '+jwt.sign({role},process.env.JWT_SECRET)}}).then(r=>r.json());
  try {
    assert.equal((await get('user'))[0].powerwatch, undefined);
    assert.equal((await get('admin'))[0].powerwatch, undefined);
    assert.equal(requests, 0);
    assert.equal((await get('owner'))[0].powerwatch.wattsNow, 12);
    assert.equal((await get('owner'))[0].powerwatch.wattsNow, 12);
    assert.equal(requests, 1);
    process.env.POWERWATCH_URL = 'http://127.0.0.1:1';
    assert.equal((await get('owner'))[0].powerwatch, undefined);
  } finally { Monitor.prototype.getNodes = original; server.close(); hub.close(); delete process.env.POWERWATCH_URL; }
});
