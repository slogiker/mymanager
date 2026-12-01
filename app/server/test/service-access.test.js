const test = require('node:test');
const assert = require('node:assert/strict');
const { canViewService } = require('../src/utils/serviceAccess');

test('explicit permissions override legacy fallback but not privacy', () => {
  const user = { role: 'user' };
  assert.equal(canViewService({title: 'Other', is_private: 0}, user, 1), true);
  assert.equal(canViewService({title: 'Jellyfin', is_private: 0}, user, 0), false);
  assert.equal(canViewService({title: 'Jellyfin', is_private: 1}, user, 1), false);
  assert.equal(canViewService({title: 'Jellyfin', is_private: 0}, user, null), true);
  assert.equal(canViewService({title: 'Other', is_private: 0}, user, null), false);
  assert.equal(canViewService({is_private: 1}, {role: 'owner'}, 0), true);
});
