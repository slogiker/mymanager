const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

test('service lists and preference updates enforce the same visibility', async () => {
  const rows = [
    {id: 1, title: 'Jellyfin', is_private: 0, url: '#', enabled: 1},
    {id: 2, title: 'Other', is_private: 0, url: '#', enabled: 1},
    {id: 3, title: 'Private', is_private: 1, url: '#', enabled: 1},
  ];
  let writes = 0;
  const db = { prepare(sql) { return {
    all() { return sql.includes('service_permissions') ? [{service_id: 1, allowed: 0}, {service_id: 2, allowed: 1}, {service_id: 3, allowed: 1}] : rows; },
    run() { writes++; },
  }; }, transaction(fn) { return fn; } };
  const routes = {};
  const router = {};
  for (const method of ['get', 'patch', 'post', 'put', 'delete']) router[method] = (path, ...handlers) => { routes[`${method} ${path}`] = handlers.at(-1); };
  const original = Module._load;
  Module._load = function(request, parent, ...args) {
    if (parent?.filename.endsWith('/routes/services.js')) {
      if (request === 'express') return {Router: () => router};
      if (request === '../models/db') return db;
      if (request === '../middleware/auth') return {verifyToken() {}};
      if (request === '../middleware/owner') return {requireOwner() {}};
    }
    return original.call(this, request, parent, ...args);
  };
  try { require('../src/routes/services'); } finally { Module._load = original; }
  const user = {id: 7, role: 'user'};
  function response() { return { code: 200, status(n) { this.code = n; return this; }, json(value) { this.body = value; return this; } }; }
  for (const path of ['get /mine', 'get /']) {
    const res = response();
    await routes[path]({user}, res);
    assert.deepEqual(res.body.map(row => row.id), [2]);
  }
  const denied = response();
  routes['patch /mine']({user, body: {preferences: [{service_id: 1}], layoutPrefs: {x: 1}}}, denied);
  assert.equal(denied.code, 403);
  assert.equal(writes, 0);
  const allowed = response();
  routes['patch /mine']({user, body: {preferences: [{service_id: 2}]}}, allowed);
  assert.equal(allowed.code, 200);
  assert.equal(writes, 1);
});
