import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api, getBackendBaseUrl } from '../api/client';
import { BackendModal } from './BackendModal';
import {
  CloudLightning,
  RefreshCw,
  BellRing,
  Layers,
  Users,
  ShieldAlert,
  LogOut,
  Server,
  Smartphone,
  MessageSquare,
  Menu
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  onOpenDrainageModal: () => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onOpenDrainageModal,
  isSidebarOpen,
  onToggleSidebar,
}) => {
  const {
    activeCity,
    scenario,
    setScenario,
    triggerRefresh,
    addToast,
    portal,
    setPortal,
    user,
    setAuthModalOpen,
    logoutUserSession,
    dispatchSmsAlertToUserPhone,
    isDispatchingSms,
    isAlertMessageOpen,
    openAlertMessage,
    closeAlertMessage
  } = useApp();
  const [isApplyingScenario, setIsApplyingScenario] = useState(false);
  const [isEvaluatingAlerts, setIsEvaluatingAlerts] = useState(false);
  const [isBackendModalOpen, setIsBackendModalOpen] = useState(false);

  const tabTitles: Record<string, { title: string; subtitle: string }> = {
    'eoc-war-room': {
      title: 'EOC Incident Command & Tactical War Room',
      subtitle: 'Multi-agency emergency dispatch, automated underpass interlocks, and citywide sirens'
    },
    dashboard: {
      title: 'Executive Command Dashboard',
      subtitle: 'Real-time citywide rainfall, drainage deficit, and street inundation intelligence'
    },
    rainfall: {
      title: 'Rainfall Telemetry & Accumulation',
      subtitle: 'Automated Weather Stations (AWS), Doppler radar nowcasts, and 24h precipitation trends'
    },
    'flood-map': {
      title: 'Interactive GIS Flood Risk Map',
      subtitle: 'Street-level hydrodynamic risk contours, drainage nodes, and flood monitoring'
    },
    'risk-analysis': {
      title: 'Street-Level Risk Analysis & Explainability',
      subtitle: 'Hydrologic rational formula breakdown: rainfall surplus vs effective drainage conveyance'
    },
    drainage: {
      title: 'Stormwater Drainage Network Management',
      subtitle: 'RCC box canals, catch basins, silt choke levels, and desilting maintenance registry'
    },
    alerts: {
      title: 'Flood Risk Alerts & Deduplication Engine',
      subtitle: 'Configurable multi-tier warnings, cooldown deduplication, and emergency dispatches'
    },
    'municipal-response': {
      title: 'Municipal Emergency Response Triage',
      subtitle: 'Quick Response Team (QRT) assignments, mobile dewatering pumps, and clearance tracking'
    },
    analytics: {
      title: 'Hydro-Informatics & Historical Analytics',
      subtitle: 'Rainfall-runoff correlation, repeat flood hotspots, and municipal clearance SLAs'
    },
  };

  const handleScenarioChange = async (newScenario: 'dry' | 'moderate_shower' | 'monsoon_heavy' | 'cloudburst') => {
    setIsApplyingScenario(true);
    try {
      const res = await api.applyScenario(newScenario);
      setScenario(newScenario);
      addToast(res.description, 'success');
      triggerRefresh();
    } catch (err: any) {
      addToast(`Failed to apply scenario: ${err.message}`, 'error');
    } finally {
      setIsApplyingScenario(false);
    }
  };

  const handleTriggerAlertEngine = async () => {
    setIsEvaluatingAlerts(true);
    try {
      const res = await api.generateAlerts();
      addToast(res.message, res.new_alerts_count > 0 ? 'warning' : 'info');
      triggerRefresh();
    } catch (err: any) {
      addToast(`Alert generation failed: ${err.message}`, 'error');
    } finally {
      setIsEvaluatingAlerts(false);
    }
  };

  const currentInfo = tabTitles[currentTab] || { title: 'Urban Flood Nowcasting', subtitle: 'Civic-tech flood risk prediction' };

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-20 px-6 py-3.5 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Page Title & Breadcrumb with 3-Line Sidebar Open/Close Toggle */}
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="mt-0.5 p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200/90 transition-colors cursor-pointer flex-shrink-0"
            title={isSidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-label={isSidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-0.5">
              <span className="text-teal-700 font-semibold">{activeCity}</span>
              <span>/</span>
              <span className="text-slate-700 font-medium capitalize">{currentTab.replace('-', ' ')}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              {currentInfo.title}
            </h2>
            <p className="text-xs text-slate-500 hidden sm:block">
              {currentInfo.subtitle}
            </p>
          </div>
        </div>

        {/* Action Controls & Scenario Simulator - Dashboard only */}
        {currentTab === 'dashboard' && (
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Scenario Simulator Pill */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-600 px-2 flex items-center gap-1">
                <CloudLightning className="w-3.5 h-3.5 text-amber-600" />
                Scenario:
              </span>
              <select
                value={scenario}
                disabled={isApplyingScenario}
                onChange={(e) => handleScenarioChange(e.target.value as any)}
                className="text-xs font-semibold bg-white rounded-md px-2 py-1 text-slate-800 border border-slate-200 shadow-xs focus:outline-none focus:border-teal-500 cursor-pointer disabled:opacity-50"
              >
                <option value="dry">☀️ Dry Weather (0 mm/h)</option>
                <option value="moderate_shower">🌦️ Moderate Rain (24 mm/h)</option>
                <option value="monsoon_heavy">🌧️ Heavy Monsoon (58 mm/h)</option>
                <option value="cloudburst">⛈️ Cloudburst Event (98.5 mm/h)</option>
              </select>
            </div>

            {/* Quick Alert Evaluation Engine Button */}
            <button
              onClick={handleTriggerAlertEngine}
              disabled={isEvaluatingAlerts}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 active:bg-rose-200 transition-colors shadow-xs disabled:opacity-50"
              title="Evaluate hydrologic risk across all monitored streets and issue deduplicated alerts"
            >
              <BellRing className={`w-3.5 h-3.5 text-rose-600 ${isEvaluatingAlerts ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Evaluate Nowcast</span>
            </button>

            {/* Portal Switcher Pill */}
            <button
              onClick={() => {
                const nextPortal = portal === 'eoc' ? 'public' : 'eoc';
                setPortal(nextPortal);
                addToast(
                  nextPortal === 'public'
                    ? 'Switched to Public User View (Live EOC Advisories Connected)'
                    : 'Switched to EOC Commander View',
                  'info'
                );
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs ${
                portal === 'public'
                  ? 'bg-blue-600 hover:bg-blue-500 text-white'
                  : 'bg-teal-50 text-teal-800 border border-teal-300 hover:bg-teal-100'
              }`}
              title="Toggle between EOC Commander and Public User views"
            >
              {portal === 'public' ? (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 text-blue-200" />
                  <span>Switch to EOC Commander</span>
                </>
              ) : (
                <>
                  <Users className="w-3.5 h-3.5 text-teal-700" />
                  <span>Switch to Public User</span>
                </>
              )}
            </button>

            {/* Drainage Action */}
            <button
              onClick={onOpenDrainageModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-900 transition-colors shadow-xs"
              title="Update drainage maintenance"
            >
              <Layers className="w-3.5 h-3.5 text-teal-400" />
              <span>+ Update Drain</span>
            </button>

            {/* Direct SMS Alert to User Phone */}
            <button
              onClick={() => dispatchSmsAlertToUserPhone()}
              disabled={isDispatchingSms}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-xs transition-colors cursor-pointer"
              title={`Dispatch instant SMS Message Alert to your phone (${user.phone || '+91 94480 55501'})`}
            >
              <Smartphone className="w-3.5 h-3.5 text-white" />
              <span className="hidden sm:inline">SMS to Phone</span>
            </button>

            {/* Open / Close Alert Message Toggle */}
            <button
              onClick={() => {
                if (isAlertMessageOpen) {
                  closeAlertMessage();
                } else {
                  openAlertMessage();
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer ${
                isAlertMessageOpen
                  ? 'bg-rose-700 hover:bg-rose-600 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
              title={isAlertMessageOpen ? 'Close the alert message card' : 'Open the alert message card'}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{isAlertMessageOpen ? 'Close Alert Message ✕' : 'Open Alert Message'}</span>
              <span className="md:hidden">{isAlertMessageOpen ? 'Close' : 'Alert'}</span>
            </button>

            {/* User Account & Alert Subscription Pill */}
            <div className="flex items-center bg-slate-100 rounded-lg border border-slate-300 p-0.5 shadow-xs">
              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-slate-800 hover:text-teal-800 transition-colors"
                title="Manage alert subscription profile & device credentials"
              >
                <div className={`w-2 h-2 rounded-full ${user.role === 'citizen' ? 'bg-blue-600' : 'bg-emerald-600'} animate-pulse`} />
                <span className="truncate max-w-[120px] font-extrabold">{user.name}</span>
                <span className="text-[10px] text-slate-500 hidden md:inline">({user.role === 'citizen' ? 'Citizen' : 'Officer'})</span>
              </button>
              <button
                onClick={() => logoutUserSession()}
                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-slate-200 transition-colors ml-1"
                title="Sign Out to Login Page"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Backend Server Settings */}
            <button
              onClick={() => setIsBackendModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Configure Live Python Backend URL"
            >
              <Server className="w-3.5 h-3.5 text-teal-600" />
              <span className="hidden sm:inline">
                {getBackendBaseUrl() ? 'Live Backend' : 'Demo Mode'}
              </span>
              <div className={`w-1.5 h-1.5 rounded-full ${getBackendBaseUrl() ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            </button>

            {/* Refresh Data */}
            <button
              onClick={() => {
                triggerRefresh();
                addToast('Refreshed telemetry & calculations', 'info');
              }}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 transition-colors"
              title="Refresh Live Telemetry"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Backend URL Configuration Modal */}
      <BackendModal
        isOpen={isBackendModalOpen}
        onClose={() => setIsBackendModalOpen(false)}
        onConnected={() => triggerRefresh()}
      />
    </header>
  );
};
