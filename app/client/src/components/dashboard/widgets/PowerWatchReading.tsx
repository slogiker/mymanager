import { PowerWatchTelemetry } from '../../../types';

export function PowerWatchReading({ reading }: { reading?: PowerWatchTelemetry }) {
  if (!reading) return null;
  const live = reading.online && !reading.stale;
  const quality = [reading.estimated ? 'estimated' : null, reading.partial ? 'partial' : null,
    reading.measuredShare !== null ? `${Math.round(reading.measuredShare * 100)}% measured` : null].filter(Boolean).join(' · ');
  return <div className="text-[10px] font-mono text-slate-400" title={[reading.powerSource, reading.powerScope, quality].filter(Boolean).join(' · ')}>
    <span>Power: {live && reading.wattsNow !== null ? `${reading.wattsNow.toFixed(1)} W` : 'unavailable'}</span>
    {!live && reading.wattsLast !== null && <span> · last {reading.wattsLast.toFixed(1)} W</span>}
    {quality && <span> · {quality}</span>}
    {reading.ageSeconds !== null && <span> · {Math.round(reading.ageSeconds)}s old{!live ? ' (stale/offline)' : ''}</span>}
    {live && (reading.rxMbps !== null || reading.txMbps !== null) && <span> · RX {reading.rxMbps?.toFixed(1) ?? '—'} / TX {reading.txMbps?.toFixed(1) ?? '—'} Mbps</span>}
    {live && reading.cpuBusyPct !== null && <span> · CPU {reading.cpuBusyPct.toFixed(1)}%</span>}
    {reading.kwhToday !== null && <span> · {reading.kwhToday.toFixed(2)} kWh today{reading.estimated || reading.partial ? ' (est.)' : ''}</span>}
  </div>;
}
