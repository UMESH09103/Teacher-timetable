import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone } from 'lucide-react';

const DISMISS_KEY = 'vnrajapur_pwa_banner_dismissed';

export const PwaInstallBanner = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    if (isStandalone) return;

    if (sessionStorage.getItem(DISMISS_KEY) === '1') return;

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Detect iOS Safari (no beforeinstallprompt support)
    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    if (isIos) {
      setShowIosTip(true);
      setVisible(true);
    }

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="print:hidden fixed bottom-20 lg:bottom-5 left-3 right-3 lg:left-auto lg:right-5 lg:w-[360px] z-50">
      <div className="bg-slate-900 text-white rounded-2xl p-3.5 shadow-2xl border border-slate-700/80 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white p-1 shrink-0">
          <img src="/school-logo.png" alt="VNRAJAPUR" className="w-full h-full object-contain" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-xs font-black tracking-wide flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">VNRAJAPUR Web App</span>
          </div>
          {showIosTip ? (
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Share बटण दाबा आणि <strong className="text-white">Add to Home Screen</strong> निवडा.
            </p>
          ) : (
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">
              होम स्क्रीनवर अ‍ॅपसारखे इंस्टॉल करा
            </p>
          )}
        </div>

        {!showIosTip && deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstall}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>इंस्टॉल</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close install prompt"
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
