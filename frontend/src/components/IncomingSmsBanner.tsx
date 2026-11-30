import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Smartphone, CheckCircle2, X, FileText, PhoneCall, Radio, AlertTriangle } from 'lucide-react';

export const IncomingSmsBanner: React.FC = () => {
  const {
    incomingSms,
    dismissIncomingSms,
    setIsSmsReceiptModalOpen,
    setSelectedSmsReceipt,
    user
  } = useApp();

  // Auto-dismiss after 18 seconds
  useEffect(() => {
    if (!incomingSms) return;
    const timer = setTimeout(() => {
      dismissIncomingSms();
    }, 18000);
    return () => clearTimeout(timer);
  }, [incomingSms, dismissIncomingSms]);

  if (!incomingSms) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-xl w-[95%] sm:w-full transition-all duration-300 animate-in fade-in slide-in-from-top-4"
    >
      <div className="bg-slate-950/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border-2 border-emerald-500/70 p-4 sm:p-5 relative overflow-hidden ring-4 ring-emerald-500/20">
        {/* Glowing top accent strip */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 animate-pulse" />

        {/* Header bar */}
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

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
              {incomingSms.timestamp}
            </span>
            <button
              onClick={dismissIncomingSms}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SMS Message Bubble */}
        <div className="bg-slate-900 rounded-xl p-3 border border-slate-800/80 mb-3 space-y-1.5 font-mono">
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

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setSelectedSmsReceipt(incomingSms);
                setIsSmsReceiptModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all shadow-sm active:scale-95"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Telecom Delivery Receipt</span>
            </button>

            <a
              href="tel:1533"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-all border border-slate-700"
            >
              <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
              <span>Helpline 1533</span>
            </a>
          </div>

          <button
            onClick={dismissIncomingSms}
            className="text-[11px] text-slate-400 hover:text-slate-200 underline cursor-pointer"
          >
            Dismiss Alert
          </button>
        </div>
      </div>
    </div>
  );
};
