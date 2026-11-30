import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../api/client';
import { FloodAlert } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import {
  BellRing,
  RefreshCw,
  Filter,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Send,
  MessageSquare,
  AlertTriangle,
  Radio,
  FileCheck2,
  Share2,
  Megaphone,
  PlusCircle,
  Volume2,
  VolumeX,
  Smartphone,
  UserCheck
} from 'lucide-react';
import { playDeviceAlertTone, stopDeviceAlertTone, triggerDeviceNotification } from '../utils/soundAlert';

export const AlertsPage: React.FC = () => {
  const {
    activeCity,
    refreshTrigger,
    addToast,
    triggerRefresh,
    portal,
    user,
    setAuthModalOpen,
    reportedFloodLocation,
    setReportedFloodLocation,
    dispatchSmsAlertToUserPhone,
    isDispatchingSms,
    setIsSmsReceiptModalOpen,
    setSelectedSmsReceipt
  } = useApp();
  const [alerts, setAlerts] = useState<FloodAlert[]>([]);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewAlert, setPreviewAlert] = useState<FloodAlert | null>(null);
  const [isSirenActive, setIsSirenActive] = useState(false);

  // Custom public broadcast modal
  const [isCustomBroadcastOpen, setIsCustomBroadcastOpen] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('EMERGENCY FLOOD WARNING: ARTERIAL CORRIDOR AVOIDANCE');
  const [broadcastStreet, setBroadcastStreet] = useState('Silk Board Junction & Outer Ring Road');
  const [broadcastWard, setBroadcastWard] = useState('BTM Layout & Madivala');
  const [broadcastCity, setBroadcastCity] = useState(activeCity === 'All Cities' ? 'Bengaluru' : activeCity);
  const [broadcastSeverity, setBroadcastSeverity] = useState('red');
  const [broadcastMessage, setBroadcastMessage] = useState('Severe waterlogging exceeding 50cm depth. Commuters advised to avoid underpasses.');
  const [broadcastRecommendation, setBroadcastRecommendation] = useState('Divert through elevated flyover. Emergency dewatering pumps mobilized.');
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    api
      .getAlerts({ city: activeCity, severity: severityFilter, status: statusFilter })
      .then((data) => {
        if (isMounted) {
          setAlerts(data.alerts);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Alerts load error:', err);
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeCity, severityFilter, statusFilter, refreshTrigger]);

  const handleGenerateAlerts = async () => {
    setIsGenerating(true);
    try {
      const res = await api.generateAlerts();
      addToast(res.message, res.new_alerts_count > 0 ? 'warning' : 'info');
      // reload
      const data = await api.getAlerts({ city: activeCity, severity: severityFilter, status: statusFilter });
      setAlerts(data.alerts);
    } catch (err: any) {
      addToast(`Alert generation failed: ${err.message}`, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateStatus = async (alertId: number, newStatus: string) => {
    try {
      await api.updateAlertStatus(alertId, newStatus);
      addToast(`Alert status updated to ${newStatus}`, 'success');
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, status: newStatus } : a))
      );
    } catch (err: any) {
      addToast(`Status update failed: ${err.message}`, 'error');
    }
  };

  // Broadcast existing alert directly to public user portal
  const handleBroadcastToPublic = async (alertId: number) => {
    try {
      const res = await api.broadcastAlert({
        alert_id: alertId,
        channel: 'SMS, Citizen Portal & Cell Broadcast'
      });
      addToast(res.message, 'success');

      // Dispatch direct SMS to logged-in user's phone number as well
      const targetAlert = alerts.find((a) => a.id === alertId);
      if (targetAlert) {
        dispatchSmsAlertToUserPhone({
          location: `${targetAlert.street_name} (${targetAlert.ward_name || targetAlert.city})`,
          message: `${targetAlert.severity === 'red' ? 'CRITICAL' : 'HIGH'} hazard. ${targetAlert.recommendation}`,
          severity: targetAlert.severity === 'red' ? 'CRITICAL' : 'HIGH'
        }).catch((e) => console.warn('Broadcast SMS user dispatch error:', e));
      }

      // update state
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === alertId
            ? { ...a, status: 'Broadcasted to Citizens', target_audience: 'Broadcasted to Public Citizens & Emergency Units' }
            : a
        )
      );
      triggerRefresh();
    } catch (err: any) {
      addToast(`Broadcast failed: ${err.message}`, 'error');
    }
  };

  // Issue new custom public emergency broadcast
  const handleCreateCustomBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBroadcasting(true);
    try {
      const res = await api.broadcastAlert({
        title: broadcastTitle,
        street_name: broadcastStreet,
        ward_name: broadcastWard,
        city: broadcastCity,
        severity: broadcastSeverity,
        message: broadcastMessage,
        recommendation: broadcastRecommendation,
        channel: 'SMS, Citizen Portal & Cell Broadcast'
      });

      addToast(`Broadcast published to Public User Portal! Ref: ${res.alert_code}`, 'success');
      setIsCustomBroadcastOpen(false);

      // Dispatch direct SMS alert to user's registered phone
      dispatchSmsAlertToUserPhone({
        location: `${broadcastStreet} (${broadcastWard || broadcastCity})`,
        message: `${broadcastSeverity === 'red' ? 'CRITICAL' : 'HIGH'} hazard. ${broadcastRecommendation}`,
        severity: broadcastSeverity === 'red' ? 'CRITICAL' : 'HIGH'
      }).catch((e) => console.warn('Custom broadcast SMS user dispatch error:', e));

      // Reload alerts
      const data = await api.getAlerts({ city: activeCity, severity: severityFilter, status: statusFilter });
      setAlerts(data.alerts);
      triggerRefresh();
    } catch (err: any) {
      addToast(`Could not broadcast advisory: ${err.message}`, 'error');
    } finally {
      setIsBroadcasting(false);
    }
  };

  const activeCount = alerts.filter((a) => a.status === 'Active').length;
  const broadcastCount = alerts.filter((a) => a.status === 'Broadcasted to Citizens' || a.target_audience.includes('Public')).length;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner with Deduplication Info & Rule Trigger */}
      <div className="civic-card p-5 bg-gradient-to-r from-slate-900 via-navy-900 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400">
              <Radio className="w-4 h-4 animate-pulse" />
            </span>
            <h3 className="font-bold text-base text-white">Emergency Flood Alert Dispatch & Public Broadcast Engine</h3>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl">
            Real-time hydrodynamic evaluation & cell broadcast console. EOC Commander can broadcast emergency flood alerts directly to public citizens, SMS channels, and field responders.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => {
              dispatchSmsAlertToUserPhone();
            }}
            disabled={isDispatchingSms}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors shadow-md cursor-pointer"
            title={`Test dispatching emergency SMS message to your phone (${user.phone || '+91 94480 55501'})`}
          >
            <Smartphone className="w-4 h-4 text-white" />
            <span>Alert Phone Number ({user.phone || '+91 94480 55501'})</span>
          </button>

          <button
            onClick={() => setIsCustomBroadcastOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white transition-colors shadow-md"
            title="Compose and broadcast a new public safety advisory"
          >
            <Megaphone className="w-4 h-4" />
            <span>Broadcast to Public</span>
          </button>

          <button
            onClick={handleGenerateAlerts}
            disabled={isGenerating}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 active:bg-rose-700 transition-colors shadow-lg shadow-rose-900/30 disabled:opacity-50"
          >
            <BellRing className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Evaluating Hydrology...' : 'Evaluate & Generate Alerts'}</span>
          </button>
        </div>
      </div>

      {/* Filter and Status Toolbar */}
      <div className="civic-card p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs flex-wrap">
          <span className="font-bold text-slate-700">Filter Severity:</span>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-teal-500"
          >
            <option value="all">All Severities ({alerts.length})</option>
            <option value="red">🔴 Critical Severe Only</option>
            <option value="orange">🟠 High Advisory Only</option>
            <option value="yellow">🟡 Moderate Watch</option>
          </select>

          <span className="font-bold text-slate-700 ml-2">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-teal-500"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active ({activeCount})</option>
            <option value="Broadcasted to Citizens">📢 Broadcasted to Public ({broadcastCount})</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Active Public Broadcast Channel: <strong>SMS & Citizen Portal Live</strong></span>
        </div>
      </div>

      {/* 🚨 DEDICATED DEVICE ALLOCATION SPOTLIGHT FOR PUBLIC USERS */}
      {portal === 'public' && (
        <div className="civic-card p-5 border-2 border-rose-500 bg-gradient-to-r from-rose-50 via-white to-amber-50 shadow-md space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-rose-600 text-white animate-pulse shadow-sm">
                <Smartphone className="w-5 h-5" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-rose-700">
                    🚨 Emergency Alert Allocated to: <strong className="underline decoration-amber-500">{user.name}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    Device: Armed ({user.phone || '+91 98765 43210'})
                  </span>
                </div>
                <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                  {reportedFloodLocation
                    ? `${reportedFloodLocation.street_name} (${reportedFloodLocation.ward_name})`
                    : (user.ward_name || user.ward || 'Majestic KSR Railway Underpass — Ward 94 Nowcasting Corridor')}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  if (isSirenActive) {
                    stopDeviceAlertTone();
                    setIsSirenActive(false);
                    addToast('Emergency alarm silenced', 'info');
                  } else {
                    setIsSirenActive(true);
                    playDeviceAlertTone('emergency');
                    addToast(`🔊 Audible Siren Sounding for ${reportedFloodLocation?.street_name || user.name}!`, 'warning');
                    setTimeout(() => setIsSirenActive(false), 4500);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all shadow-xs ${
                  isSirenActive
                    ? 'bg-rose-600 text-white animate-pulse border border-white'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold'
                }`}
                title="Play audible siren alarm on this device (No vibration)"
              >
                {isSirenActive ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-white" />
                    <span>Silence Siren ✕</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-slate-950" />
                    <span>Sound Alarm 🔊</span>
                  </>
                )}
              </button>

              <button
                onClick={async () => {
                  const targetStreet = reportedFloodLocation?.street_name || user.ward_name || 'Majestic KSR Railway Underpass';
                  const targetWard = reportedFloodLocation?.ward_name || user.city || 'Monitored Sector';
                  const alertMsg = `🚨 EMERGENCY FLOOD ADVISORY for ${user.name}: Critical water depth at ${targetStreet} (${targetWard}). ${reportedFloodLocation?.recommendation || 'Low spots pooling expected. Ward desilting crew on watch.'}`;

                  await api.dispatchUserAlert({
                    phone: user.phone || '+91 98765 43210',
                    name: user.name,
                    ward_name: `${targetStreet} - ${targetWard}`,
                    custom_message: alertMsg
                  }).catch(() => {});

                  if (user.sound_alerts_enabled !== false) {
                    playDeviceAlertTone('warning');
                  }

                  const sent = await triggerDeviceNotification(
                    `🚨 JalDrishti Device Alert: ${targetStreet}`,
                    alertMsg
                  );
                  if (sent) {
                    addToast(`🔔 Emergency notification dispatched for ${targetStreet} to ${user.name} (${user.phone})!`, 'success');
                  } else {
                    addToast(`Alert sent for ${targetStreet} to ${user.phone}!`, 'info');
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white transition-colors shadow-xs"
                title="Dispatch emergency alert to this device"
              >
                <BellRing className="w-3.5 h-3.5 text-amber-300" />
                <span>Dispatch to My Device</span>
              </button>

              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors shadow-xs"
                title="Edit alert subscription profile & registered phone"
              >
                <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                <span>Alert Settings</span>
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-900 text-white text-xs space-y-1">
            <span className="text-teal-400 font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              Live EOC Advisory Dispatched to {user.name}'s Device:
            </span>
            <p className="text-slate-100 font-semibold leading-relaxed">
              "🚨 <strong>EOC COMMANDER LIVE EMERGENCY ADVISORY:</strong> MODERATE RISK at {user.ward_name || user.ward || 'Majestic KSR Railway Underpass'} — Minor curb pooling expected at low spots. Ward desilting crew on watch. Maintain 20 km/h crawl speed."
            </p>
          </div>
        </div>
      )}

      {/* Alerts Cards List */}
      <div className="space-y-4">
        {alerts.length === 0 ? (
          <div className="civic-card p-8 text-center text-slate-500">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <h4 className="font-bold text-sm text-slate-800">No Active Flood Alerts Matching Filters</h4>
            <p className="text-xs mt-1">Streets in this operational zone are currently operating within safe drainage thresholds.</p>
          </div>
        ) : (
          alerts.map((alert) => {
            const isCritical = alert.severity === 'red';
            const isBroadcasted = alert.status === 'Broadcasted to Citizens' || alert.target_audience.includes('Public');
            return (
              <div
                key={alert.id}
                className={`civic-card p-5 border-l-4 transition-all ${
                  isCritical
                    ? 'border-l-rose-600 bg-rose-50/20'
                    : alert.severity === 'orange'
                    ? 'border-l-orange-500 bg-orange-50/20'
                    : 'border-l-amber-400'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-2">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2.5 rounded-xl font-mono font-bold text-xs flex items-center justify-center ${
                        isCritical ? 'bg-rose-100 text-rose-800' : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {Math.round(alert.risk_score)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <RiskBadge
                          severity={alert.severity}
                          score={alert.risk_score}
                          size="sm"
                          showPulse={isCritical && alert.status === 'Active'}
                        />
                        <span className="text-xs font-mono font-bold text-slate-600">
                          {alert.alert_code}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isBroadcasted
                              ? 'bg-rose-600 text-white animate-pulse'
                              : alert.status === 'Active'
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : alert.status === 'Dispatched'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {alert.status}
                        </span>
                        {isBroadcasted && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-300">
                            ✓ Live on Public Citizen Portal
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-base text-slate-900">{alert.title}</h4>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {alert.city} • {alert.ward_name} • Audience: <strong>{alert.target_audience}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Deduplication Key Tag */}
                  <div className="text-right">
                    <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200 block truncate">
                      Dedup: {alert.deduplication_key}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Issued: {alert.timestamp}
                    </span>
                  </div>
                </div>

                {/* Message Body */}
                <p className="text-xs text-slate-700 font-medium my-2.5 bg-white p-3 rounded-lg border border-slate-200">
                  {alert.message}
                </p>

                {/* Recommendation Pill */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 mb-4 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-teal-700 flex-shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-teal-900 font-semibold">Civic Advisory & Recommendation:</strong>{' '}
                    {alert.recommendation}
                  </div>
                </div>

                {/* Actions & Citizen Notification Preview */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* PRIMARY ACTION: BROADCAST MESSAGE ALERT TO PUBLIC USER */}
                    <button
                      onClick={() => handleBroadcastToPublic(alert.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-xs transition-colors ${
                        isBroadcasted
                          ? 'bg-slate-700 hover:bg-slate-800'
                          : 'bg-rose-600 hover:bg-rose-700'
                      }`}
                      title="Push this alert immediately to the Public Citizen Portal & SMS broadcast"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>{isBroadcasted ? 'Re-Broadcast to Public' : 'Broadcast Alert to Public'}</span>
                    </button>

                    <button
                      onClick={() => setPreviewAlert(alert)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                      <span>Citizen SMS Preview</span>
                    </button>

                    {/* Direct SMS Alert to User Phone */}
                    <button
                      onClick={() => {
                        dispatchSmsAlertToUserPhone({
                          location: `${alert.street_name} (${alert.ward_name || alert.city})`,
                          message: `${alert.severity === 'red' ? 'CRITICAL' : 'HIGH'} flood risk. ${alert.recommendation}`,
                          severity: alert.severity === 'red' ? 'CRITICAL' : 'HIGH'
                        });
                      }}
                      disabled={isDispatchingSms}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-xs transition-colors cursor-pointer"
                      title={`Send direct emergency SMS message alert to your phone (${user.phone || '+91 94480 55501'})`}
                    >
                      <Smartphone className="w-3.5 h-3.5 text-white" />
                      <span>Send SMS to My Phone ({user.phone || '+91 94480 55501'})</span>
                    </button>

                    <button
                      onClick={() => {
                        playDeviceAlertTone(alert.severity === 'red' ? 'emergency' : 'warning');
                        addToast(`🔊 Sounding alert alarm on this device for ${alert.street_name}`, 'warning');
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors"
                      title="Play audible alarm tone on this device"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-amber-700" />
                      <span>Sound Device Alarm</span>
                    </button>
                  </div>

                  {/* Status update buttons */}
                  <div className="flex items-center gap-2">
                    {alert.status === 'Active' && (
                      <button
                        onClick={() => handleUpdateStatus(alert.id, 'Acknowledged')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                      >
                        Acknowledge Alert
                      </button>
                    )}
                    {alert.status !== 'Dispatched' && alert.status !== 'Resolved' && (
                      <button
                        onClick={() => handleUpdateStatus(alert.id, 'Dispatched')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 transition-colors"
                      >
                        Dispatch QRT Crew
                      </button>
                    )}
                    {alert.status !== 'Resolved' && (
                      <button
                        onClick={() => handleUpdateStatus(alert.id, 'Resolved')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Citizen SMS / WhatsApp Advisory Preview Modal */}
      {previewAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#0b1329] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-teal-400" />
                <h4 className="font-bold text-sm">Citizen Cell Broadcast Advisory (Simulated)</h4>
              </div>
              <button onClick={() => setPreviewAlert(null)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-900 text-white font-mono text-xs leading-relaxed space-y-2 border border-slate-800">
                <div className="text-rose-400 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>[GOVT OF {previewAlert.city.toUpperCase()} - NDMA NOWCAST]</span>
                </div>
                <div className="font-semibold text-white">
                  FLOOD RISK ALERT: {previewAlert.street_name}
                </div>
                <div className="text-slate-300">
                  Heavy rainfall & stormwater drain overtopping detected in {previewAlert.ward_name}.
                  Severity: {previewAlert.severity.toUpperCase()} (Score: {Math.round(previewAlert.risk_score)}/100).
                </div>
                <div className="text-teal-300">
                  Advisory: {previewAlert.recommendation}
                </div>
                <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-2">
                  Helpline: 1533 / 1077 • JalDrishti Citizen Portal
                </div>
              </div>

              <div className="text-[11px] text-slate-500">
                Targeted Audience: Citizens within 1.5km geofence radius of {previewAlert.street_name}.
              </div>

              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => {
                    dispatchSmsAlertToUserPhone({
                      location: `${previewAlert.street_name} (${previewAlert.ward_name || previewAlert.city})`,
                      message: `${previewAlert.severity.toUpperCase()} hazard. ${previewAlert.recommendation}`,
                      severity: previewAlert.severity
                    });
                    setPreviewAlert(null);
                  }}
                  className="flex-1 min-w-[200px] py-2 bg-sky-600 text-white text-xs font-bold rounded-lg hover:bg-sky-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Send SMS to My Phone ({user.phone || '+91 94480 55501'})</span>
                </button>
                <button
                  onClick={() => {
                    handleBroadcastToPublic(previewAlert.id);
                    setPreviewAlert(null);
                  }}
                  className="flex-1 min-w-[180px] py-2 bg-rose-600 text-white text-xs font-bold rounded-lg hover:bg-rose-700 transition-colors"
                >
                  Confirm & Broadcast to Public
                </button>
                <button
                  onClick={() => setPreviewAlert(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Public Broadcast Composition Modal */}
      {isCustomBroadcastOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#0b1329] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-teal-400" />
                <h4 className="font-bold text-sm">Issue Emergency Public Flood Advisory Bulletin</h4>
              </div>
              <button onClick={() => setIsCustomBroadcastOpen(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCustomBroadcast} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Advisory Title</label>
                <input
                  type="text"
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-900 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Corridor / Location</label>
                  <input
                    type="text"
                    value={broadcastStreet}
                    onChange={(e) => setBroadcastStreet(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-800"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Administrative Ward</label>
                  <input
                    type="text"
                    value={broadcastWard}
                    onChange={(e) => setBroadcastWard(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-800"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target City</label>
                  <select
                    value={broadcastCity}
                    onChange={(e) => setBroadcastCity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 bg-white"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Pune">Pune</option>
                    <option value="Vijayawada">Vijayawada</option>
                    <option value="Mysuru">Mysuru</option>
                    <option value="Chikkaballapur">Chikkaballapur (Chikkabalupur)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Severity Level</label>
                  <select
                    value={broadcastSeverity}
                    onChange={(e) => setBroadcastSeverity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-slate-800 bg-white"
                  >
                    <option value="red">🔴 Critical Severe (Immediate Avoid)</option>
                    <option value="orange">🟠 High Advisory (Exercise Caution)</option>
                    <option value="yellow">🟡 Moderate Watch</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Emergency Message to Citizens</label>
                <textarea
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recommended Detour / Action</label>
                <textarea
                  value={broadcastRecommendation}
                  onChange={(e) => setBroadcastRecommendation(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-slate-300 p-2 text-slate-800"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomBroadcastOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBroadcasting}
                  className="px-5 py-2 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700 transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{isBroadcasting ? 'Broadcasting...' : 'Broadcast Bulletin to Public'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
