const http = require('http');
const https = require('https');
const { assertProbeUrl } = require('./netGuard');

async function probeStatus(url) {
  const verdict = await assertProbeUrl(url);
  if (!verdict.ok) return 'unknown';
  return new Promise(resolve => {
    try {
      const client = new URL(url).protocol === 'https:' ? https : http;
      const req = client.get(url, { timeout: 2000 }, res => {
        resolve(res.statusCode < 400 ? 'online' : 'error');
        res.resume();
      });
      req.on('error', () => resolve('offline'));
      req.on('timeout', () => { req.destroy(); resolve('timeout'); });
    } catch { resolve('offline'); }
  });
}

function createServiceHealth({ probe = probeStatus, now = Date.now, ttl = 30000, concurrency = 4, maxEntries = 512 } = {}) {
  const entries = new Map();
  const queue = [];
  let active = 0;
  function drain() {
    while (active < concurrency && queue.length) {
      const [url, entry] = queue.shift();
      active++;
      Promise.resolve().then(() => probe(url)).catch(() => 'offline').then(status => {
        entry.status = status;
        entry.lastChecked = now();
      }).finally(() => { entry.pending = false; active--; drain(); });
    }
  }
  return {
    get(url) {
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return { status: 'unknown', lastChecked: null };
      let entry = entries.get(url);
      if (!entry) {
        if (entries.size >= maxEntries) {
          const oldest = [...entries].find(([, value]) => !value.pending);
          if (!oldest) return { status: 'unknown', lastChecked: null };
          entries.delete(oldest[0]);
        }
        entry = { status: 'unknown', lastChecked: null, pending: false };
        entries.set(url, entry);
      }
      if (!entry.pending && (entry.lastChecked === null || now() - entry.lastChecked >= ttl)) {
        entry.pending = true;
        queue.push([url, entry]);
        drain();
      }
      return { status: entry.status, lastChecked: entry.lastChecked };
    },
  };
}
module.exports = { createServiceHealth, probeStatus };
