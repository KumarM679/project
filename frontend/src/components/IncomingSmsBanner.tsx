import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Smartphone,
  CheckCircle2,
  X,
  FileText,
  PhoneCall,
  Radio,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  MessageSquare
} from 'lucide-react';

export const IncomingSmsBanner: React.FC = () => {
  const {
    incomingSms,
    isAlertMessageOpen,
    openAlertMessage,
    closeAlertMessage,
    dismissIncomingSms,
    setIsSmsReceiptModalOpen,
    setSelectedSmsReceipt,
    user
  } = useApp();

  // If there is no alert message at all, don't render
  if (!incomingSms) return null;

  // CLOSED STATE: Sleek floating action pill to OPEN the alert message
  if (!isAlertMessageOpen) {
    return (
      <div
        role="region"
        aria-label="Collapsed Alert Message"
        className="fixed top-3 right-4 z-50 animate-in fade-in slide-in-from-top-2"
      >
        <button
          onClick={openAlertMessage}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-950/95 text-white border-2 border-emerald-500 shadow-2xl hover:bg-slate-900 transition-all cursor-pointer ring-4 ring-emerald-500/20 group hover:scale-105 active:scale-95"
          title="Click to Open Alert Message"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping flex-shrink-0" />
          <MessageSquare className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-bold text-slate-100">
            Open Alert Message
          </span>
          <span className="text-[10px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded font-mono font-bold border border-emerald-800">
            {incomingSms.phone}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />
        </button>
      </div>
    );
  }

  // OPEN STATE: Full interactive emergency SMS alert card
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-xl w-[95%] sm:w-full transition-all duration-300 animate-in fade-in slide-in-from-top-4"
    >
      <div className="bg-slate-950/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border-2 border-emerald-500/80 p-4 sm:p-5 relative overflow-hidden ring-4 ring-emerald-500/30">
        {/* Glowing top accent strip */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 animate-pulse" />

        {/* Header bar with Open/Close controls */}
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400">
              <Smartphone className="w-4 h-4 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] tracking-wider font-extrabold uppercase text-emerald-400 flex items-center gap-1">
                  <Radio className="w-3 h-3 text-emerald-400" />
                  Direct SMS Message Delivered
                </span>
                <span className="text-[10px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded font-mono border border-emerald-800">
                  SIM 1
                </span>
              </div>
              <p className="text-xs font-bold text-slate-200">
                To Registered Phone: <span className="text-emerald-300 font-mono font-black">{incomingSms.phone}</span> ({incomingSms.recipient})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-mono hidden sm:inline mr-1">
              {incomingSms.timestamp}
            </span>

            {/* Close Alert Message Button */}
            <button
              onClick={closeAlertMessage}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
              title="Close alert message (can be reopened anytime)"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>

            {/* Dismiss permanently button */}
            <button
              onClick={dismissIncomingSms}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Dismiss & clear alert message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SMS Message Bubble */}
        <div className="bg-slate-900 rounded-xl p-3.5 border border-slate-800/80 mb-3 space-y-1.5 font-mono">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-semibold text-sky-300 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              SENDER: JALDRISHTI-GOVT (Disaster Cell Gateway)
            </span>
            <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              DELIVERED
            </span>
          </div>
          <p className="text-xs text-white leading-relaxed font-sans font-medium">
            {incomingSms.sms_body}
          </p>
        </div>

        {/* Action Controls & Close Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setSelectedSmsReceipt(incomingSms);
                setIsSmsReceiptModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Telecom Receipt</span>
            </button>

            <a
              href="tel:1533"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-all border border-slate-700"
            >
              <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
              <span>Helpline 1533</span>
            </a>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={closeAlertMessage}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer transition-colors"
            >
              Close Alert Message ✕
            </button>
            <button
              onClick={dismissIncomingSms}
              className="text-[11px] text-slate-400 hover:text-rose-400 underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
