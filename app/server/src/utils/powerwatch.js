// Optional server-side PowerWatch integration. Never return the configured URL.
const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const text = value => typeof value === 'string' ? value : null;

function normalizeMachine(m) {
  const live = m.online === true && m.stale === false;
  return {
    online: m.online === true, stale: !live, ageSeconds: number(m.age_s),
    wattsNow: live ? number(m.watts_now) : null, wattsLast: number(m.watts_last),
    powerSource: text(m.power_source), powerScope: text(m.power_scope),
    measuredShare: number(m.measured_share), partial: m.partial === true,
    estimated: m.estimated === true, wattsMeasured: live ? number(m.watts_measured) : null,
    wattsAssumed: live ? number(m.watts_assumed) : null,
    kwhToday: number(m.kwh_today), kwhMonth: number(m.kwh_month),
    rxMbps: live ? number(m.rx_mbps) : null, txMbps: live ? number(m.tx_mbps) : null,
    cpuBusyPct: live ? number(m.cpu_busy_pct) : null, hostUptimeSeconds: number(m.host_uptime_s),
    lastSample: typeof m.last_sample === 'string' || typeof m.last_sample === 'number' ? m.last_sample : null,
  };
}

// Deliberate fixed aliases avoid guessing matches from arbitrary hub names.
function nodeKind(node) {
  const name = String(node.name || '').toLowerCase();
  if (name.includes('nextcloud storage') || name === 'nas') return 'nas';
  if (name.includes('compute module')) return 'cm4';
  if (name.includes('raspberry pi 5') || name.includes('pironman')) return 'pi5';
  return null;
}
function machineKind(name) {
  const key = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return ({nas:'nas', nextcloud:'nas', cm4:'cm4', computemodule4:'cm4', pi5:'pi5', rpi5:'pi5', raspberrypi5:'pi5', pironman:'pi5'})[key] || null;
}
function enrichNodes(nodes, summary) {
  if (!Array.isArray(nodes) || !Array.isArray(summary?.machines)) return nodes;
  const matches = new Map();
  for (const m of summary.machines) {
    if (!m || typeof m !== 'object') continue;
    const kind = machineKind(m.name);
    if (kind) matches.set(kind, matches.has(kind) ? null : m);
  }
  return nodes.map(node => {
    const machine = matches.get(nodeKind(node));
    return machine ? { ...node, powerwatch: normalizeMachine(machine) } : node;
  });
}

let cache = null, pending = null;
async function getSummary() {
  const configured = process.env.POWERWATCH_URL?.trim();
  if (!configured) return null;
  if (cache && cache.url === configured && Date.now() < cache.until) {
    const elapsed = (Date.now() - cache.fetchedAt) / 1000;
    const threshold = number(cache.value.totals?.stale_after_s);
    // If the hub did not provide its freshness limit, don't reuse live samples.
    return { ...cache.value, machines: cache.value.machines.map(m => {
      const age = number(m.age_s);
      const ageSeconds = age === null ? null : age + elapsed;
      const stale = threshold === null || ageSeconds === null || ageSeconds > threshold || m.stale !== false;
      return { ...m, age_s: ageSeconds, stale, online: m.online === true && !stale };
    }) };
  }
  if (pending && pending.url === configured) return pending.promise;
  const promise = (async () => {
    try {
      const base = new URL(configured);
      if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) return null;
      const url = new URL('api/v1/summary', base.href.endsWith('/') ? base : base.href + '/');
      const response = await fetch(url, { signal: AbortSignal.timeout(2500), redirect: 'error' });
      if (!response.ok || !response.body) return null;
      let size = 0, chunks = [];
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 1024 * 1024) { await response.body.cancel(); return null; }
        chunks.push(chunk);
      }
      const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (!Array.isArray(value?.machines)) return null;
      value.machines = value.machines.filter(m => m && typeof m === 'object');
      cache = { url: configured, value, fetchedAt: Date.now(), until: Date.now() + 5000 };
      return value;
    } catch { return null; }
  })();
  pending = { url: configured, promise };
  try { return await promise; } finally { if (pending?.promise === promise) pending = null; }
}
module.exports = { normalizeMachine, enrichNodes, getSummary };
