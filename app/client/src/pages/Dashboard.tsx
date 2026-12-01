import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Inbox,
  Code2,
  Wrench,
  Users as UsersIcon,
  ShieldCheck,
  ShieldAlert,
  Sliders,
  LayoutGrid,
  SlidersHorizontal,
  ChevronDown,
  Terminal as TermIcon,
  Folder,
  User as UserIcon,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { useDashboardData } from '../components/dashboard/useDashboardData';

const HomelabBoard = lazy(() => import('../components/dashboard/homelab').then(m => ({ default: m.HomelabBoard })));
const WireguardInspectorModal = lazy(() => import('../components/dashboard/WireguardInspectorModal').then(m => ({ default: m.WireguardInspectorModal })));
const PiholeInspectorModal = lazy(() => import('../components/dashboard/PiholeInspectorModal').then(m => ({ default: m.PiholeInspectorModal })));
const QbittorrentInspectorModal = lazy(() => import('../components/dashboard/QbittorrentInspectorModal').then(m => ({ default: m.QbittorrentInspectorModal })));
const JellyfinInspectorModal = lazy(() => import('../components/dashboard/JellyfinInspectorModal').then(m => ({ default: m.JellyfinInspectorModal })));
const JellyseerrInspectorModal = lazy(() => import('../components/dashboard/JellyseerrInspectorModal').then(m => ({ default: m.JellyseerrInspectorModal })));

const AnalyticsTab = lazy(() => import('../components/dashboard/tabs').then(m => ({ default: m.AnalyticsTab })));
const MessagesTab = lazy(() => import('../components/dashboard/tabs').then(m => ({ default: m.MessagesTab })));
const ProjectsTab = lazy(() => import('../components/dashboard/tabs').then(m => ({ default: m.ProjectsTab })));
const SkillsTab = lazy(() => import('../components/dashboard/tabs').then(m => ({ default: m.SkillsTab })));
const UsersTab = lazy(() => import('../components/dashboard/tabs').then(m => ({ default: m.UsersTab })));

/* -------------------------------------------------------------
   Admin Views Configuration
------------------------------------------------------------- */
const ADMIN_VIEWS = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'messages', label: 'Messages', icon: Inbox },
  { id: 'projects', label: 'Projects', icon: Code2 },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'users', label: 'User Accounts', icon: UsersIcon },
  { id: 'permissions', label: 'Service Permissions', icon: ShieldCheck },
  { id: 'features', label: 'Feature Flags', icon: Sliders },
];

/* -------------------------------------------------------------
   Main Homelab Free-Play Dashboard Page (Coordinator)
------------------------------------------------------------- */
export default function DashboardPage() {
  const {
    user,
    layoutError,
    recoverLayout,
    tab,
    stats,
    nodes,
    services,
    speedtest,
    runningSpeedtest,
    unread,
    loading,
    loadingNodes,
    adminMenuOpen,
    setAdminMenuOpen,
    prefs,
    wgStats,
    piholeStats,
    qbitStats,
    jellyfinStats,
    jellyseerrStats,
    vpnStatus,
    activeInspector,
    setActiveInspector,
    loadAll,
    handleRunSpeedtest,
    selectTab,
    handleUpdateCardLayout,
    handleMoveCardCategory,
  } = useDashboardData();

  return (
    <div className="min-h-screen bg-[#111216] text-slate-200">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 sm:pb-16 sm:pt-24 lg:px-8">
        {/* Navigation & View Bar */}
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3 sm:mb-6 sm:gap-3 sm:pb-4">
          <div className="no-scrollbar flex min-w-0 items-center gap-2 overflow-x-auto">
            <button
              onClick={() => selectTab('board')}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all sm:px-4 ${
                tab === 'board'
                  ? 'bg-red-600 text-white shadow-[0_0_20px_-4px_rgba(239,68,68,0.5)]'
                  : 'bg-[#16181f] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="sm:hidden">Board</span>
              <span className="hidden sm:inline">Homelab Board</span>
            </button>

            {user?.role === 'owner' && (
              <div className="relative shrink-0">
                <button
                  onClick={() => setAdminMenuOpen(v => !v)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all sm:px-3.5 ${
                    tab !== 'board'
                      ? 'bg-slate-800 text-red-400 border-red-500/40'
                      : 'bg-[#16181f] text-slate-400 hover:text-slate-200 border-slate-800'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-red-500" />
                  <span className="whitespace-nowrap">
                    {tab !== 'board' ? (
                      <>
                        <span className="sm:hidden">Manage</span>
                        <span className="hidden sm:inline">Manage: {tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
                      </>
                    ) : (
                      <>
                        <span className="sm:hidden">Manage</span>
                        <span className="hidden sm:inline">Management Hub</span>
                      </>
                    )}
                  </span>
                  {unread > 0 && (
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  )}
                  <ChevronDown className="w-3 h-3 text-slate-500 ml-0.5" />
                </button>

                {adminMenuOpen && (
                  <div className="absolute left-0 mt-2 w-52 rounded-2xl border border-slate-800 bg-[#16181f] p-2 shadow-2xl z-50">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-800/80 mb-1">
                      Admin Management
                    </div>
                    {ADMIN_VIEWS.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => selectTab(v.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
                          tab === v.id ? 'bg-red-500/10 text-red-400 font-bold' : 'text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <v.icon className="w-3.5 h-3.5" />
                          <span>{v.label}</span>
                        </div>
                        {v.id === 'messages' && unread > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-red-600 text-white font-mono">
                            {unread}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Hub Tools */}
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-mono sm:gap-2">
            {/* VPN / Network Status Badge */}
            {vpnStatus && (
              <div
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-mono transition-colors ${
                  vpnStatus.connected
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                }`}
                title={
                  vpnStatus.connected
                    ? `Connected to Homelab (${vpnStatus.isVpn ? 'WireGuard VPN' : 'Home LAN'} · ${vpnStatus.ip})`
                    : `External Connection (${vpnStatus.ip}) - Local .home.arpa services locked`
                }
              >
                {vpnStatus.connected ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="hidden sm:inline">{vpnStatus.isVpn ? 'VPN Active' : 'LAN Active'}</span>
                    <span className="sm:hidden">{vpnStatus.isVpn ? 'VPN' : 'LAN'}</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="hidden sm:inline">External (No VPN)</span>
                    <span className="sm:hidden">No VPN</span>
                  </>
                )}
              </div>
            )}

            {tab !== 'board' && (
              <button
                onClick={() => selectTab('board')}
                className="px-3 py-1.5 rounded-xl border border-slate-800 bg-white/[0.02] text-slate-400 hover:text-white transition-colors"
              >
                ← Back to Board
              </button>
            )}
            {Boolean(user?.flags?.terminal_enabled) && (
              <Link
                to="/terminal"
                className="hidden rounded-xl border border-slate-800 bg-[#16181f] p-2 text-slate-400 transition-colors hover:text-white sm:inline-flex"
                title="SSH Web Terminal"
              >
                <TermIcon className="w-4 h-4" />
              </Link>
            )}
            {Boolean(user?.flags?.files_enabled) && (
              <Link
                to="/files"
                className="hidden rounded-xl border border-slate-800 bg-[#16181f] p-2 text-slate-400 transition-colors hover:text-white sm:inline-flex"
                title="File Browser"
              >
                <Folder className="w-4 h-4" />
              </Link>
            )}
            <Link
              to="/profile"
              className="inline-flex rounded-xl border border-slate-800 bg-[#16181f] p-2 text-slate-400 transition-colors hover:text-white"
              title="User Account & Visibility Settings"
            >
              <UserIcon className="w-4 h-4 text-red-400" />
            </Link>
          </div>
        </div>

        {layoutError && <div role="alert" className="mb-4 rounded-xl border border-amber-500/40 p-3 text-amber-300">{layoutError} <button type="button" className="underline" onClick={recoverLayout}>Refresh board</button></div>}
        <Suspense fallback={<div className="p-12 text-center text-slate-500 flex items-center justify-center gap-3"><div className="w-5 h-5 border-2 border-slate-700 border-t-red-500 rounded-full animate-spin" /><span>Loading view...</span></div>}>
          {/* Board View */}
          {tab === 'board' && (
            <HomelabBoard
              services={services}
              nodes={nodes}
              loadingNodes={loadingNodes}
              speedtest={speedtest}
              vpnConnected={vpnStatus?.connected}
              jellyfinStats={jellyfinStats}
              jellyseerrStats={jellyseerrStats}
              qbitStats={qbitStats}
              wgStats={wgStats}
              piholeStats={piholeStats}
              onRunSpeedtest={handleRunSpeedtest}
              isRunningSpeedtest={runningSpeedtest}
              onUpdateCardLayout={handleUpdateCardLayout}
              onMoveCardCategory={user?.role === 'owner' ? handleMoveCardCategory : undefined}
              onOpenInspector={(type) => setActiveInspector(type)}
              onRefresh={loadAll}
            />
          )}

          {/* Telemetry Inspector Modals (Phase 6) */}
          <WireguardInspectorModal
            open={activeInspector === 'wireguard'}
            onClose={() => setActiveInspector(null)}
            data={wgStats}
            loading={loading}
            onRefresh={loadAll}
          />

          <PiholeInspectorModal
            open={activeInspector === 'pihole'}
            onClose={() => setActiveInspector(null)}
            data={piholeStats}
            loading={loading}
            onRefresh={loadAll}
          />

          <QbittorrentInspectorModal
            open={activeInspector === 'qbittorrent'}
            onClose={() => setActiveInspector(null)}
            data={qbitStats}
            loading={loading}
            onRefresh={loadAll}
          />

          <JellyfinInspectorModal
            open={activeInspector === 'jellyfin'}
            onClose={() => setActiveInspector(null)}
            data={jellyfinStats}
            isOwner={user?.role === 'owner'}
            loading={loading}
            onRefresh={loadAll}
          />

          <JellyseerrInspectorModal
            open={activeInspector === 'jellyseerr'}
            onClose={() => setActiveInspector(null)}
            data={jellyseerrStats}
            isOwner={user?.role === 'owner'}
            loading={loading}
            onRefresh={loadAll}
          />

          {/* Secondary Management Views */}
          {tab === 'analytics' && <AnalyticsTab />}
          {tab === 'messages' && <MessagesTab />}
          {tab === 'projects' && <ProjectsTab />}
          {tab === 'skills' && <SkillsTab />}
          {(tab === 'users' || tab === 'permissions' || tab === 'features') && (
            <UsersTab defaultSubTab={tab === 'permissions' ? 'permissions' : tab === 'features' ? 'features' : 'accounts'} />
          )}
        </Suspense>
      </main>
    </div>
  );
}
