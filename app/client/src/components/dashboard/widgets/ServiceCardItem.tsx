import React, { useState, useRef } from 'react';
import {
  Lock,
  Shield,
  ExternalLink,
  Copy,
  Check,
  Edit2,
  Trash2,
  Activity,
  Film,
  MoreVertical,
} from 'lucide-react';
import { Service, JellyfinStats } from '../../../types';
import { ServiceIcon } from '../common';
import { useIsMobile } from '../homelab/boardGrid';

export interface ServiceCardItemProps {
  service: Service;
  colSpan: number;
  rowSpan: number;
  isOwner?: boolean;
  onCardClick?: (s: Service, e?: React.MouseEvent) => void;
  onEdit?: (s: Service) => void;
  onDelete?: (id: number) => void;
  onInspect?: (type: 'wireguard' | 'pihole' | 'qbittorrent' | 'jellyfin' | 'jellyseerr') => void;
  locked?: boolean;
  jellyfinStats?: JellyfinStats | null;
  noFrame?: boolean;
}

export function ServiceCardItem({
  service: s,
  colSpan,
  rowSpan,
  isOwner = false,
  onCardClick,
  onEdit,
  onDelete,
  onInspect,
  locked = false,
  jellyfinStats,
  noFrame = false,
}: ServiceCardItemProps) {
  const isMobile = useIsMobile();
  const [copied, setCopied] = useState<boolean>(false);

  // Long-press detection (450ms hold to open settings, tap to launch)
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressRef = useRef<boolean>(false);
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPressing, setIsPressing] = useState<boolean>(false);

  const startPress = (clientX: number, clientY: number) => {
    if (!isOwner || !onEdit) return;
    isLongPressRef.current = false;
    startPosRef.current = { x: clientX, y: clientY };
    setIsPressing(true);
    timerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setIsPressing(false);
      try {
        if ('vibrate' in navigator) navigator.vibrate?.([30, 20, 30]);
      } catch {}
      onEdit?.(s);
    }, 450);
  };

  const cancelPress = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsPressing(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!timerRef.current) return;
    const t = e.touches[0];
    const dist = Math.hypot(t.clientX - startPosRef.current.x, t.clientY - startPosRef.current.y);
    if (dist > 10) {
      cancelPress();
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isLongPressRef.current) {
      e.preventDefault();
      e.stopPropagation();
      isLongPressRef.current = false;
      return;
    }
    onCardClick?.(s, e);
  };

  const isOnline = s.status === 'online';
  const isOffline = s.status === 'offline' || s.status === 'timeout';
  const isCompact = colSpan === 1 && rowSpan === 1;
  const isTall = colSpan === 1 && rowSpan >= 2;
  const isExpanded = colSpan >= 2 && rowSpan >= 2;

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (s.url && s.url !== '#') {
      navigator.clipboard.writeText(s.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const cleanUrl =
    s.url && s.url !== '#'
      ? s.url.replace(/^https?:\/\//, '').replace(/\/$/, '')
      : s.description || 'Local Service';

  const frameClasses = noFrame
    ? 'w-full h-full'
    : `w-full h-full rounded-2xl border transition-all duration-150 select-none overflow-hidden ${
        locked
          ? 'border-amber-500/30 bg-[#16181f]/80 opacity-70 hover:opacity-90 hover:border-amber-500/50 hover:shadow-lg'
          : 'border-slate-800/80 bg-gradient-to-b from-[#181a24] to-[#12141c] hover:from-[#1e2230] hover:to-[#161822] hover:border-slate-700/80 hover:shadow-xl'
      }`;

  // Dedicated high-density, touch-optimized layout for mobile view
  if (isMobile) {
    const statusGlow = isOnline
      ? 'bg-emerald-500/25'
      : isOffline
      ? 'bg-rose-500/20'
      : 'bg-slate-500/10';

    return (
      <div
        onClick={handleClick}
        onTouchStart={(e) => startPress(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={cancelPress}
        onTouchMove={handleTouchMove}
        onMouseDown={(e) => {
          if (e.button === 0) startPress(e.clientX, e.clientY);
        }}
        onMouseUp={cancelPress}
        onMouseLeave={cancelPress}
        onContextMenu={(e) => {
          if (isOwner && onEdit) {
            e.preventDefault();
            onEdit(s);
          }
        }}
        role="link"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onCardClick?.(s);
        }}
        className={`group relative flex h-full w-full flex-col justify-between gap-3 overflow-hidden rounded-2xl border p-3 transition-all duration-150 select-none touch-manipulation ${
          isPressing
            ? 'scale-[0.97] border-red-500/50 ring-2 ring-red-500/40 shadow-[0_0_25px_rgba(239,68,68,0.25)]'
            : locked
            ? 'border-amber-500/30 bg-[#16181f]/80 opacity-80 active:scale-[0.98]'
            : 'border-slate-800/80 bg-gradient-to-br from-[#1a1c26] via-[#151720] to-[#111319] active:scale-[0.98] shadow-[0_2px_14px_-6px_rgba(0,0,0,0.9)]'
        }`}
      >
        {/* Ambient status glow keeps card state readable at a glance */}
        <div className={`pointer-events-none absolute -left-8 -top-10 h-24 w-24 rounded-full blur-2xl ${statusGlow}`} />

        {/* Top Row: squircle icon with status pip, VPN / locked badge on the right */}
        <div className="relative flex items-start justify-between gap-2">
          <div className="relative shrink-0">
            <div className={isOffline ? 'opacity-50 grayscale transition-all' : ''}>
              <ServiceIcon icon={s.icon} title={s.title} />
            </div>
            {/* Attached glowing status pip */}
            <span
              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#141620] ${
                isOnline
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                  : isOffline
                  ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.9)]'
                  : 'bg-slate-500'
              }`}
              title={s.status || 'unknown'}
            />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {locked ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-mono font-semibold uppercase tracking-wide text-amber-300">
                <Lock className="h-2.5 w-2.5" />
                VPN
              </span>
            ) : s.requires_vpn ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/20 bg-purple-500/10 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wide text-purple-300">
                <Shield className="h-2.5 w-2.5" />
                VPN
              </span>
            ) : null}
          </div>
        </div>

        {/* Bottom Area: title (up to 2 lines) and one live detail line */}
        <div className="relative min-w-0">
          <div className="line-clamp-2 text-[13px] font-semibold leading-snug text-slate-100">
            {s.title || 'Untitled'}
          </div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-[10px] leading-none">
            {s.liveStat ? (
              <span className="truncate font-semibold text-red-400">{s.liveStat}</span>
            ) : isOffline ? (
              <span className="truncate text-rose-400/80">Unreachable</span>
            ) : (
              <span className="truncate text-slate-500">{cleanUrl}</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handleClick}
      onMouseDown={(e) => {
        if (e.button === 0) startPress(e.clientX, e.clientY);
      }}
      onMouseUp={cancelPress}
      onMouseLeave={cancelPress}
      onContextMenu={(e) => {
        if (isOwner && onEdit) {
          e.preventDefault();
          onEdit(s);
        }
      }}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onCardClick?.(s);
      }}
      className={`group relative flex flex-col justify-between cursor-pointer select-none overflow-hidden transition-all duration-150 ${frameClasses} ${
        isPressing ? 'scale-[0.97] ring-2 ring-red-500/50' : ''
      } ${
        isCompact ? 'p-2.5' : isTall ? 'p-3' : isExpanded ? 'p-3.5' : 'p-3'
      }`}
    >
      {/* CASE 1: 1x1 Compact Tile */}
      {isCompact ? (
        <div className="flex flex-col justify-between h-full">
          <div className="flex items-start justify-between gap-1">
            <div className="flex items-center gap-2 min-w-0 pr-1">
              <ServiceIcon icon={s.icon} title={s.title} />
              <div className="min-w-0">
                <div className="font-bold text-xs text-slate-100 group-hover:text-red-400 transition-colors truncate flex items-center gap-1">
                  <span className="truncate">{s.title || 'Untitled'}</span>
                  {locked && <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                </div>
              </div>
            </div>

            {/* Hover Actions in 1x1 */}
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-[#16181f]/90 rounded-md p-0.5 border border-slate-700/60 shadow shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="p-0.5 text-slate-400 hover:text-white rounded"
                title="Copy URL"
              >
                {copied ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onEdit?.(s);
                  }}
                  className="p-0.5 text-slate-400 hover:text-white rounded"
                  title="Edit"
                >
                  <Edit2 className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>

          {/* Bottom Info: URL / Stat and Status Dot */}
          <div className="flex items-center justify-between text-[10px] font-mono pt-1 text-slate-500 border-t border-slate-800/40">
            <span className="truncate pr-1">{s.liveStat || cleanUrl}</span>
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isOnline ? 'bg-emerald-400 animate-pulse' : isOffline ? 'bg-rose-500' : 'bg-slate-500'
              }`}
            />
          </div>
        </div>
      ) : isTall ? (
        /* CASE 2: 1-Column Tall (1x2+) */
        <div className="flex flex-col justify-between h-full space-y-2">
          <div>
            <div className="flex items-center justify-between">
              <ServiceIcon icon={s.icon} title={s.title} />
              <div
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono border ${
                  isOnline
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : isOffline
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isOnline ? 'bg-emerald-400' : isOffline ? 'bg-rose-500' : 'bg-slate-500'
                  }`}
                />
                <span>{s.status || 'unknown'}</span>
              </div>
            </div>

            <div className="mt-2">
              <div className="font-bold text-xs text-slate-100 group-hover:text-red-400 transition-colors truncate flex items-center gap-1">
                <span className="truncate">{s.title || 'Untitled'}</span>
                {locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
              </div>
              <span className="text-[10px] font-mono text-slate-500 truncate block mt-0.5">
                {cleanUrl}
              </span>
            </div>

            {s.description && (
              <p className="text-[11px] text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                {s.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px]">
            {s.liveStat ? (
              <span className="text-red-400 font-mono truncate">{s.liveStat}</span>
            ) : (
              <span className="text-slate-500 font-mono capitalize">{s.category || 'Service'}</span>
            )}

            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={handleCopy}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                title="Copy URL"
              >
                {copied ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
              </button>
              {isOwner && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onEdit?.(s);
                  }}
                  className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                  title="Edit"
                >
                  <Edit2 className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : isExpanded ? (
        /* CASE 3: Multi-column Expanded (2x2+) */
        <div className="flex flex-col justify-between h-full space-y-3">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <ServiceIcon icon={s.icon} title={s.title} />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-100 group-hover:text-red-400 transition-colors truncate flex items-center gap-1.5">
                    <span>{s.title || 'Untitled'}</span>
                    {locked ? (
                      <Lock className="w-3 h-3 text-amber-400 shrink-0" title="VPN or LAN required" />
                    ) : (
                      <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 truncate block mt-0.5">
                    {cleanUrl}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {locked ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30">
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                    VPN
                  </span>
                ) : s.requires_vpn ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20">
                    <Shield className="w-2.5 h-2.5 text-purple-400" />
                    VPN
                  </span>
                ) : null}

                <div
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider border ${
                    isOnline
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : isOffline
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOnline ? 'bg-emerald-400 animate-pulse' : isOffline ? 'bg-rose-500' : 'bg-slate-500'
                    }`}
                  />
                  <span>{s.status || 'unknown'}</span>
                </div>

                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                    title="Copy URL"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                  {isOwner && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onEdit?.(s);
                        }}
                        className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                        title="Edit"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDelete?.(s.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {s.description && (
              <p className="text-xs text-slate-300 mt-2.5 line-clamp-2 leading-relaxed">
                {s.description}
              </p>
            )}

            {/* Jellyfin stream snippet */}
            {(s.telemetryType === 'jellyfin' || s.title.toLowerCase().includes('jellyfin')) && jellyfinStats && (
              <div className="mt-2.5 p-2 rounded-xl bg-purple-950/25 border border-purple-500/20">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <div className="flex items-center gap-1.5 text-purple-300 font-bold">
                    <Film className="w-3.5 h-3.5 text-purple-400" />
                    <span>Jellyfin Media</span>
                  </div>
                  <span className="text-purple-400 text-[10px]">
                    {jellyfinStats.activeStreamCount || 0} active stream{jellyfinStats.activeStreamCount === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-mono text-[11px]">{s.liveStat || s.status || 'unknown'}</span>
            <span className="text-[10px] text-slate-500 font-mono capitalize">{s.category || 'Services'}</span>
          </div>
        </div>
      ) : (
        /* CASE 4: Standard 2x1 Horizontal Card */
        <div className="flex items-center justify-between gap-3 h-full">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <ServiceIcon icon={s.icon} title={s.title} />
            <div className="min-w-0">
              <div className="font-bold text-xs text-slate-100 group-hover:text-red-400 transition-colors truncate flex items-center gap-1.5">
                <span className="truncate">{s.title || 'Untitled'}</span>
                {locked ? (
                  <Lock className="w-3 h-3 text-amber-400 shrink-0" title="VPN or LAN required" />
                ) : (
                  <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                )}
              </div>
              <span className="text-[10px] font-mono text-slate-500 truncate block mt-0.5">
                {cleanUrl}
              </span>
              {s.liveStat && (
                <span className="text-[10px] text-red-400 font-mono truncate block mt-0.5 font-semibold">
                  {s.liveStat}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {locked ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30">
                <Lock className="w-2.5 h-2.5 text-amber-400" />
                VPN
              </span>
            ) : s.requires_vpn ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20">
                <Shield className="w-2.5 h-2.5 text-purple-400" />
                VPN
              </span>
            ) : null}

            <div
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider border ${
                isOnline
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : isOffline
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOnline ? 'bg-emerald-400 animate-pulse' : isOffline ? 'bg-rose-500' : 'bg-slate-500'
                }`}
              />
              <span>{s.status || 'unknown'}</span>
            </div>

            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {s.telemetryType && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onInspect?.(s.telemetryType!);
                  }}
                  className="p-1 text-slate-400 hover:text-emerald-400 rounded hover:bg-slate-800"
                  title="Inspect telemetry"
                >
                  <Activity className="w-3 h-3 text-emerald-400" />
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                title="Copy URL"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onEdit?.(s);
                    }}
                    className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                    title="Edit"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onDelete?.(s.id);
                    }}
                    className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
