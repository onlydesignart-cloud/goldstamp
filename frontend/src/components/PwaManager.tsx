'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download, Bell, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'goldstamp_pwa_prompt_dismissed';

export default function PwaManager() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>('unsupported');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Non-blocking
      });
    }

    // Check Notification API support
    if ('Notification' in window) {
      setNotifPermission(Notification.permission);
    }

    // Check standalone mode
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIos(iosDevice);

    const wasDismissed = localStorage.getItem(DISMISS_KEY) === 'true';
    setDismissed(wasDismissed);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Hide install prompt on Super Admin and standalone Table Menu routes
  if (
    pathname?.startsWith('/vault-master-gs-8821') ||
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/menu')
  ) {
    return null;
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        localStorage.setItem('goldstamp_notif_enabled', 'true');
      }
    } catch {
      // Non-blocking
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(DISMISS_KEY, 'true');
  };

  const showInstallBanner = !isStandalone && !dismissed && (deferredPrompt !== null || isIos);
  const showNotifPrompt =
    !dismissed &&
    notifPermission === 'default' &&
    !showInstallBanner &&
    (pathname?.startsWith('/discover') || pathname?.startsWith('/loyalty') || pathname?.startsWith('/rewards'));

  if (!showInstallBanner && !showNotifPrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-auto md:right-5 md:max-w-sm z-40">
      <div className="bg-white border border-amber-200 rounded-2xl shadow-xl p-3.5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
          {showInstallBanner ? <Smartphone className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
        </div>

        <div className="flex-1 min-w-0">
          {showInstallBanner ? (
            <>
              <p className="text-xs font-bold text-slate-900">Install GoldStamp App</p>
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                {isIos && !deferredPrompt
                  ? 'Tap Share in Safari, then "Add to Home Screen" for quick QR check-in.'
                  : 'Add to your Home Screen for instant QR scans & reward alerts.'}
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-bold text-slate-900">Turn on Free Reward Alerts</p>
              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                Get instant alerts when you earn a stamp or unlock a free reward.
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {showInstallBanner && deferredPrompt && (
            <button
              onClick={handleInstall}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-bold transition flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              Install
            </button>
          )}
          {showNotifPrompt && (
            <button
              onClick={handleEnableNotifications}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition"
            >
              Allow
            </button>
          )}
          <button
            onClick={handleDismiss}
            aria-label="Dismiss"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
