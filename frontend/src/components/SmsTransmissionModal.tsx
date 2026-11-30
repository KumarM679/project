import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Smartphone,
  CheckCircle2,
  X,
  Send,
  AlertTriangle,
  Radio,
  Clock,
  MapPin,
  ShieldCheck,
  PhoneCall,
  Loader2
} from 'lucide-react';

export const SmsTransmissionModal: React.FC = () => {
  const {
    isSmsReceiptModalOpen,
    setIsSmsReceiptModalOpen,
    selectedSmsReceipt,
    dispatchSmsAlertToUserPhone,
    isDispatchingSms,
    user,
    liveLocation,
    reportedFloodLocation,
    addToast
  } = useApp();

  const [customPhone, setCustomPhone] = useState<string>(selectedSmsReceipt?.phone || user.phone || '+91 94480 55501');
  const [customLocation, setCustomLocation] = useState<string>(
    selectedSmsReceipt?.location || reportedFloodLocation?.street_name || (liveLocation ? liveLocation.nearestPlaceName : 'Silk Board Junction Underpass')
  );
  const [customSeverity, setCustomSeverity] = useState<string>(selectedSmsReceipt?.severity || 'CRITICAL');
  const [customMessage, setCustomMessage] = useState<string>(
    'Severe stormwater surge exceeding 45cm. Waterlogged corridor impassable. Divert to elevated arterial overpass.'
  );

  if (!isSmsReceiptModalOpen) return null;

  const handleSendTestSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPhone.trim()) {
      addToast('Please enter a recipient phone number', 'error');
      return;
    }

    try {
      await dispatchSmsAlertToUserPhone({
        phone: customPhone.trim(),
        location: customLocation.trim(),
        message: customMessage.trim(),
        severity: customSeverity
      });
      addToast(`📱 Custom SMS Alert sent to ${customPhone}!`, 'success');
    } catch (err: any) {
      addToast(`Could not dispatch SMS: ${err.message}`, 'error');
    }
  };

  const receipt = selectedSmsReceipt || {
    id: 'preview',
    phone: customPhone,
    recipient: user.name,
    location: customLocation,
    severity: customSeverity,
    sms_body: `🚨 JALDRISHTI EMERGENCY FLOOD ALERT: ${customSeverity.toUpperCase()} flood hazard detected at ${customLocation}. ${customMessage} Helpline: 1533 / 1077. Govt of Karnataka NDMA.`,
    gateway: 'National Disaster Cell Broadcast & Telecom SMS Gateway',
    timestamp: new Date().toLocaleTimeString()
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Modal Header */}
        <div className="bg-[#0b1329] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">Direct SMS Alert to User Phone</h3>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded-full font-bold border border-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Gateway Live
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Disaster alert messages delivered to subscriber mobile phone numbers via Telecom SMS Gateways.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsSmsReceiptModalOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Simulated Mobile Phone Bezel Preview */}
          <div className="bg-slate-900 rounded-2xl p-5 text-white border-2 border-slate-800 shadow-inner relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-[11px]">SENDER:</span>
                <span className="font-bold text-sky-400 font-mono">GOVT-JALDRISHTI</span>
                <span className="text-[10px] bg-sky-950 text-sky-300 px-1.5 py-0.5 rounded border border-sky-800">
                  CELL-BROADCAST
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-400 text-[11px] font-mono">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{receipt.timestamp}</span>
              </div>
            </div>

            {/* Simulated SMS Chat Bubble */}
            <div className="bg-slate-800/90 rounded-2xl p-4 border border-slate-700/80 shadow-md space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  PRIORITY EMERGENCY ADVISORY
                </span>
                <span className="text-[10px] bg-rose-950 text-rose-300 font-bold px-2 py-0.5 rounded border border-rose-800">
                  {receipt.severity.toUpperCase()}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-100 leading-relaxed font-sans">
                {receipt.sms_body}
              </p>
              <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-teal-400" />
                  Target Zone: <strong className="text-slate-200">{receipt.location}</strong>
                </span>
                <span className="text-emerald-400 font-bold flex items-center gap-1 font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Delivered to {receipt.phone}
                </span>
              </div>
            </div>

            {/* Transmission Specs Bar */}
            <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono text-slate-400">
              <div>
                <span className="text-slate-500 block">RECIPIENT SIM</span>
                <strong className="text-emerald-300 font-bold">{receipt.phone}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">SUBSCRIBER</span>
                <strong className="text-slate-200">{receipt.recipient}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">CHAR COUNT</span>
                <strong className="text-slate-200">{receipt.sms_body.length} / 160 GSM-7</strong>
              </div>
              <div>
                <span className="text-slate-500 block">GATEWAY ROUTE</span>
                <strong className="text-sky-300">NDMA Telecom</strong>
              </div>
            </div>
          </div>

          {/* Test / Send Custom SMS Alert Form */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-600" />
                Dispatch Direct SMS Message Alert to Phone
              </h4>
              <span className="text-xs text-slate-500">Live Phone Test</span>
            </div>

            <form onSubmit={handleSendTestSms} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Recipient Mobile Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                    placeholder="+91 94480 55501"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold font-mono text-slate-900 bg-white"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Pre-filled with your registered login phone number ({user.phone || '+91 94480 55501'}).
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hazard Location / Street Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    placeholder="e.g. Silk Board Junction or Ward 12 Underpass"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-medium text-slate-900 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alert Severity Level
                  </label>
                  <select
                    value={customSeverity}
                    onChange={(e) => setCustomSeverity(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-bold bg-white text-slate-800"
                  >
                    <option value="CRITICAL">CRITICAL (Emergency Red)</option>
                    <option value="HIGH">HIGH (Severe Orange)</option>
                    <option value="MODERATE">MODERATE (Advisory Yellow)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    SMS Message Content / Advisory Directive
                  </label>
                  <input
                    type="text"
                    required
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    placeholder="Short safety directive..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-medium text-slate-900 bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>NDMA Standard Cell Broadcast SMS</span>
                </div>

                <button
                  type="submit"
                  disabled={isDispatchingSms}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {isDispatchingSms ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Transmitting SMS...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Dispatch SMS Alert to {customPhone}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-100 px-6 py-3.5 flex items-center justify-between border-t border-slate-200 text-xs">
          <div className="text-slate-500 flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-600" />
            <span>Targeting user phone: <strong className="text-slate-800 font-mono">{customPhone}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="tel:1533"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold"
            >
              <PhoneCall className="w-3.5 h-3.5 text-amber-600" />
              <span>Call Helpline 1533</span>
            </a>
            <button
              onClick={() => setIsSmsReceiptModalOpen(false)}
              className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
