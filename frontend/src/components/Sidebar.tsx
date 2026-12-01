import React from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  CloudRain,
  Map,
  Activity,
  Layers,
  Bell,
  Truck,
  BarChart3,
  ShieldCheck,
  ShieldAlert,
  Radio,
  Wifi,
  Building2,
  AlertOctagon,
  Users,
  Smartphone,
  UserCheck,
  LogOut,
  Menu
} from 'lucide-react';
import { UserRole } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  activeAlertsCount: number;
  isOpen: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  activeAlertsCount,
  isOpen,
  onToggle,
}) => {
  const { activeCity, setActiveCity, user, setUserRole, portal, setPortal, setAuthModalOpen, logoutUserSession } = useApp();

  const cities = ['All Cities', 'Bengaluru', 'Hyderabad', 'Chennai', 'Pune', 'Vijayawada', 'Mysuru', 'Chikkaballapur'];

  const navItems = [
    ...(portal === 'eoc'
      ? [
          {
            id: 'eoc-war-room',
            label: 'EOC Tactical War Room',
            icon: ShieldAlert,
            badge: 'WAR ROOM'
          }
        ]
      : []),
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'rainfall', label: 'Rainfall Monitoring', icon: CloudRain },
    { id: 'flood-map', label: 'Interactive Flood Map', icon: Map },
    { id: 'risk-analysis', label: 'Street Risk Analysis', icon: Activity },
    { id: 'drainage', label: 'Drainage Management', icon: Layers },
    { id: 'alerts', label: 'Flood Risk Alerts', icon: Bell, badge: activeAlertsCount > 0 ? activeAlertsCount : undefined },
    { id: 'municipal-response', label: 'Municipal Response', icon: Truck },
    { id: 'analytics', label: 'Analytics & Trends', icon: BarChart3 },
  ];

  if (!isOpen) return null;

  return (
    <aside className="w-72 h-full bg-[#0b1329] text-slate-300 flex flex-col border-r border-slate-800 select-none flex-shrink-0 z-30 overflow-hidden">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80 bg-[#070d1e] flex-shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-teal-500/20 font-bold text-lg flex-shrink-0">
              जल
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-white tracking-tight text-base">JalDrishti</h1>
                <span className="text-[10px] font-semibold bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded border border-teal-500/30">
                  v2.4
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium leading-tight truncate">
                Urban Flood Nowcasting System
              </p>
            </div>
          </div>

          {/* 3-Line Menu Toggle to Close Sidebar */}
          <button
            type="button"
            onClick={onToggle}
            className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 transition-colors cursor-pointer flex-shrink-0"
            title="Close navigation sidebar"
            aria-label="Close navigation sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>

        {/* Portal Switch Button */}
        <div className="mt-3.5 p-2 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-white font-bold">
            <span className={`w-2 h-2 rounded-full ${portal === 'public' ? 'bg-amber-400' : 'bg-teal-400'} animate-pulse`} />
            <span>{portal === 'public' ? 'Public User' : 'EOC Command'}</span>
          </div>
          <button
            onClick={() => setPortal(portal === 'eoc' ? 'public' : 'eoc')}
            className="flex items-center gap-1 text-[10px] font-bold text-teal-300 hover:text-white px-2 py-1 rounded bg-teal-500/20 hover:bg-teal-500/30 border border-teal-500/30 transition-colors"
            title="Toggle between EOC Command and Public User views"
          >
            <span>{portal === 'public' ? 'EOC Mode →' : 'Public Mode →'}</span>
          </button>
        </div>

        {/* City Filter Dropdown */}
        <div className="mt-4 pt-3 border-t border-slate-800/60">
          <label className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase flex items-center justify-between mb-1">
            <span className="flex items-center gap-1">
              <Building2 className="w-3 h-3 text-teal-400" />
              Operational Zone
            </span>
            <span className="text-teal-400 text-[10px] font-mono">Live AWS</span>
          </label>
          <select
            value={activeCity}
            onChange={(e) => setActiveCity(e.target.value)}
            className="w-full bg-slate-900/90 text-white text-xs rounded-lg px-2.5 py-1.5 border border-slate-700 focus:outline-none focus:border-teal-500 font-medium transition-colors"
          >
            {cities.map((c) => (
              <option key={c} value={c} className="bg-slate-900 text-white">
                {c === 'All Cities' ? '🇮🇳 All Indian Monitored Cities' : `${c}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Core Modules
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-teal-500/15 text-teal-300 font-semibold border-l-4 border-teal-400 shadow-sm shadow-teal-500/10'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-teal-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full animate-pulse shadow-sm">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Citizen Alert Subscriber Profile - rendered in Public User mode */}
      {portal === 'public' && (
        <div className="p-3 mx-3 mb-3 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
              Alert Subscriber
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono flex items-center gap-1 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Connected
            </span>
          </div>

          <div className="text-xs font-bold text-white truncate">{user.name}</div>
          <div className="text-[11px] text-slate-400 font-mono truncate">{user.phone || user.email || '+91 98765 43210'}</div>
          {user.house_no && (
            <div className="text-[10px] text-slate-300 truncate">
              {user.house_no}{user.ward_no ? ` (${user.ward_no})` : ''}
            </div>
          )}
          <div className="text-[10px] text-teal-400 mt-0.5 truncate font-medium">
            {user.ward_name || user.ward || 'BB Road - Shidlaghatta Circle Underpass Sump'} • {user.district || user.city}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              onClick={() => setAuthModalOpen(true)}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 hover:text-white border border-teal-500/30 text-[11px] font-bold transition-all shadow-xs"
              title="Edit alert subscription profile"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Alert Settings</span>
            </button>
            <button
              onClick={() => logoutUserSession()}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-700/50 transition-colors"
              title="Sign Out to Login Page"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* EOC Tactical Commander Credential Card - only rendered in EOC Command mode */}
      {portal === 'eoc' && (
        <div className="p-3 mx-3 mb-3 rounded-xl bg-slate-900/90 border border-teal-500/30 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              EOC Incident Command
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-mono font-bold border border-teal-500/30">
                VHF CH 16
              </span>
              <button
                onClick={() => logoutUserSession()}
                className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                title="Sign Out to Login Screen"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-xs font-black text-white truncate">{user.name}</div>
          <div className="text-[10px] text-slate-400 font-medium">Chief of Operations • Central EOC</div>
          <div className="text-[10px] text-teal-400 font-mono mt-0.5">Duty Net: 156.800 MHz (Tactical)</div>

          <div className="mt-2.5 pt-2 border-t border-slate-800/80">
            <label className="text-[9px] font-bold uppercase text-slate-400 block mb-1">
              Active Authorization Level:
            </label>
            <select
              value={user.role}
              onChange={(e) => setUserRole(e.target.value as UserRole)}
              className="w-full bg-slate-950 text-white text-xs rounded-lg px-2 py-1.5 border border-slate-700/80 focus:border-teal-500 font-bold cursor-pointer"
            >
              <option value="eoc_chief">EOC Commander (Chief of Ops)</option>
              <option value="ward_engineer">Ward Maintenance Engineer</option>
              <option value="admin">System Admin</option>
            </select>
          </div>
        </div>
      )}

      {/* Experimental Disclaimer Notice */}
      <div className="p-3 bg-[#070d1e] border-t border-slate-800 text-[10px] text-slate-400 flex items-start gap-2">
        <AlertOctagon className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
        <p className="leading-tight">
          <strong className="text-amber-300 font-semibold">Demo Notice:</strong> Risk predictions are experimental estimates for demonstration.
        </p>
      </div>
    </aside>
  );
};
