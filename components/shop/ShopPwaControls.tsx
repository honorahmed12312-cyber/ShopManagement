'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloudOff, Download, MessageCircle, RefreshCw, ShieldAlert, Wifi, X } from 'lucide-react';
import {
  OFFLINE_LEASE_EVENT,
  enforceAccessAndWipeIfBlocked,
  evaluateOfflineLeaseStatus,
  flushSyncQueue,
  refreshOfflineStatus,
  type OfflineLeaseStatus,
  type OfflineStatusEvent,
} from '@/lib/offline-sync';
import type { Lang } from './lang';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function formatRemaining(ms: number, isUr: boolean): string {
  if (ms < 60 * 1000) {
    const secs = Math.max(1, Math.ceil(ms / 1000));
    return isUr ? `${secs} سیکنڈ` : `${secs}s`;
  }
  const totalHours = Math.max(1, Math.ceil(ms / (60 * 60 * 1000)));
  return isUr ? `${totalHours} گھنٹے` : `${totalHours}h`;
}

export function ShopPwaControls({
  shopId,
  lang = 'en',
  onSynced,
}: {
  shopId: string;
  lang?: Lang;
  onSynced?: () => void;
}) {
  const isUr = lang === 'ur';
  const [mounted, setMounted] = useState(false);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [lease, setLease] = useState<OfflineLeaseStatus | null>(null);
  const [warnDismissed, setWarnDismissed] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  // Keep latest callback in a ref so parent re-renders (clicks, typing, modals)
  // NEVER re-run the effect or fire extra /api/auth/me DB queries!
  const onSyncedRef = useRef(onSynced);
  useEffect(() => {
    onSyncedRef.current = onSynced;
  }, [onSynced]);

  useEffect(() => {
    setMounted(true);
    setOnline(navigator.onLine);
    refreshOfflineStatus(shopId);

    const autoVerifyInFlight = { current: false };
    const checkLease = () => {
      evaluateOfflineLeaseStatus(shopId)
        .then(async (status) => {
          // If the device is currently online and the lease looks warned/expired
          // (e.g. from earlier offline time or stale cooldown), silently verify ONCE
          // with the server before EVER showing an offline popup!
          if (
            navigator.onLine &&
            (status.warning || status.locked) &&
            !autoVerifyInFlight.current
          ) {
            autoVerifyInFlight.current = true;
            try {
              const allowed = await enforceAccessAndWipeIfBlocked({ force: true, shopId });
              if (!allowed) return;
              const refreshed = await evaluateOfflineLeaseStatus(shopId);
              setLease(refreshed);
              return;
            } finally {
              autoVerifyInFlight.current = false;
            }
          }
          setLease(status);
        })
        .catch(() => {});
    };
    checkLease();

    // Register Service Worker scoped ONLY to cache /shop offline shell & static assets
    if ('serviceWorker' in navigator) {
      const isLocal =
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch(() => {});
      if (isLocal && typeof caches !== 'undefined') {
        caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys
                .filter((k) => k.startsWith('hisab-static-'))
                .map((k) => caches.delete(k))
            )
          )
          .catch(() => {});
      }
    }

    // Detect standalone installed mode
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) setInstalled(true);

    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    const onStatus = (e: Event) => {
      const detail = (e as CustomEvent<OfflineStatusEvent>).detail;
      if (!detail || detail.shopId !== shopId) return;
      setOnline(detail.online);
      setSyncing(detail.syncing);
      setPendingCount(detail.pendingCount);
    };
    const onOnline = async () => {
      setOnline(true);
      setVerifyError('');
      // Force check only when reconnecting from offline so blocked users are wiped promptly
      const allowed = await enforceAccessAndWipeIfBlocked({ force: true, shopId });
      if (!allowed) return;
      checkLease();
      const result = await flushSyncQueue(shopId);
      if (result.synced > 0 && onSyncedRef.current) {
        onSyncedRef.current();
      }
    };
    const onOffline = () => {
      setOnline(false);
      checkLease();
    };
    const onVisibility = () => {
      checkLease();
      // Respects 15-minute cooldown internally so switching tabs doesn't wake Neon DB
      if (document.visibilityState === 'visible' && navigator.onLine) {
        enforceAccessAndWipeIfBlocked({ shopId });
      }
    };
    const onLeaseEvent = () => {
      setWarnDismissed(false);
      checkLease();
    };

    // Pure local timer (0 network / 0 DB queries): checks 5-day offline lease every 5 minutes
    const leaseTimer = window.setInterval(checkLease, 5 * 60 * 1000);

    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('shop-offline-status', onStatus);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener(OFFLINE_LEASE_EVENT, onLeaseEvent);
    document.addEventListener('visibilitychange', onVisibility);

    // On initial mount (online): flush pending queue first; check block status with cooldown
    // (No 60s setInterval! That kept Neon awake 24/7. Every normal API call already checks isActive.)
    if (navigator.onLine) {
      enforceAccessAndWipeIfBlocked({ shopId }).then((allowed) => {
        if (!allowed) return;
        checkLease();
        flushSyncQueue(shopId).then((res) => {
          if (res.synced > 0 && onSyncedRef.current) onSyncedRef.current();
        });
      });
    }

    return () => {
      window.clearInterval(leaseTimer);
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('shop-offline-status', onStatus);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener(OFFLINE_LEASE_EVENT, onLeaseEvent);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [shopId]);

  async function handleVerifyOnline() {
    setVerifyError('');
    if (!navigator.onLine) {
      setVerifyError(
        isUr
          ? 'ابھی بھی انٹرنیٹ بند ہے۔ براہِ کرم Wi-Fi یا موبائل ڈیٹا آن کر کے دوبارہ کوشش کریں۔'
          : 'Still offline. Please turn on Wi-Fi or mobile data and try again.'
      );
      return;
    }
    setVerifying(true);
    try {
      const allowed = await enforceAccessAndWipeIfBlocked({ force: true, shopId });
      if (!allowed) return;
      const next = await evaluateOfflineLeaseStatus(shopId);
      setLease(next);
      if (next.locked) {
        setVerifyError(
          isUr
            ? 'سرور سے رابطہ نہیں ہو سکا۔ براہِ کرم انٹرنیٹ چیک کریں۔'
            : 'Could not reach server to verify. Please check your internet connection.'
        );
        return;
      }
      const res = await flushSyncQueue(shopId);
      if (res.synced > 0 && onSyncedRef.current) onSyncedRef.current();
    } catch {
      setVerifyError(
        isUr
          ? 'تصدیق ناکام ہو گئی۔ براہِ کرم دوبارہ کوشش کریں۔'
          : 'Verification failed. Please try again.'
      );
    } finally {
      setVerifying(false);
    }
  }

  async function handleManualSync() {
    if (!navigator.onLine || syncing) return;
    const res = await flushSyncQueue(shopId);
    if (res.synced > 0 && onSyncedRef.current) onSyncedRef.current();
  }

  async function handleInstallClick() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    if (choice?.outcome === 'accepted') {
      setInstalled(true);
    }
    setInstallPrompt(null);
  }

  // Only show the offline warning/lock when genuinely unverified after 4/5 days offline.
  // While connected to internet, warning never interrupts the user.
  const leaseLocked = Boolean(lease?.locked);
  const leaseWarning = Boolean(!online && lease?.warning && !lease?.locked && !warnDismissed);

  return (
    <div className="inline-flex items-center gap-1.5">
      {/* Live Online / Offline / Sync Pill */}
      {syncing ? (
        <span
          className={`inline-flex items-center gap-1 rounded-xl bg-sky-500/30 border border-sky-300/40 px-2 py-1 text-[10.5px] font-bold text-white ${
            isUr ? 'font-urdu' : ''
          }`}
          title="Syncing offline changes..."
        >
          <RefreshCw className="w-3 h-3 animate-spin" />
          <span className="hidden md:inline">
            {isUr ? `سنک ${pendingCount}...` : `Sync ${pendingCount}...`}
          </span>
        </span>
      ) : !online ? (
        <span
          className={`inline-flex items-center gap-1 rounded-xl bg-amber-500/90 border border-amber-200/70 px-2 py-1 text-[10.5px] font-extrabold text-[#1a1400] shadow-xs ${
            isUr ? 'font-urdu' : ''
          }`}
          title={isUr ? 'آف لائن موڈ — ڈیٹا محفوظ ہو رہا ہے' : 'Offline Mode — saving locally'}
        >
          <CloudOff className="w-3 h-3 shrink-0" />
          <span>
            {pendingCount > 0
              ? `${isUr ? 'آف لائن' : 'Offline'} (${pendingCount})`
              : isUr
                ? 'آف لائن'
                : 'Offline'}
          </span>
        </span>
      ) : pendingCount > 0 ? (
        <button
          type="button"
          onClick={handleManualSync}
          className={`inline-flex items-center gap-1 rounded-xl bg-amber-400 hover:bg-amber-300 border border-white/50 px-2 py-1 text-[10.5px] font-extrabold text-[#1a1400] cursor-pointer transition ${
            isUr ? 'font-urdu' : ''
          }`}
          title="Click to sync pending offline entries"
        >
          <RefreshCw className="w-3 h-3 shrink-0" />
          <span>
            {isUr ? `سنک کریں (${pendingCount})` : `Sync (${pendingCount})`}
          </span>
        </button>
      ) : (
        <span
          className={`inline-flex items-center gap-1 rounded-xl bg-emerald-500/22 border border-emerald-300/35 px-2 py-1 text-[10.5px] font-bold text-emerald-100 ${
            isUr ? 'font-urdu' : ''
          }`}
          title={isUr ? 'آن لائن اور محفوظ' : 'Online & Synced (Offline Ready)'}
        >
          <Wifi className="w-3 h-3 text-emerald-300 shrink-0" />
          <span className="hidden xl:inline">{isUr ? 'آن لائن' : 'Online'}</span>
        </span>
      )}

      {/* One-Click Install App Button (shown when Chrome/Edge/Android supports install) */}
      {!installed && installPrompt && (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`inline-flex items-center gap-1 rounded-xl bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] px-2.5 py-1 text-[10.5px] font-extrabold shadow-xs cursor-pointer transition ${
            isUr ? 'font-urdu' : ''
          }`}
          title="Install onlinekhataapp for Offline Use"
        >
          <Download className="w-3 h-3 shrink-0" />
          <span className="hidden sm:inline">{isUr ? 'ایپ انسٹال' : 'Install App'}</span>
        </button>
      )}

      {/* Day 3–4 Offline Warning Banner (Centered Mid-Screen, Larger & Clear) */}
      {mounted &&
        leaseWarning &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 pointer-events-none no-print"
            dir={isUr ? 'rtl' : 'ltr'}
          >
            <div className="pointer-events-auto relative w-full max-w-lg rounded-3xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-[#1a1400] border-2 border-amber-200 shadow-[0_24px_70px_-10px_rgba(245,158,11,0.55)] px-6 py-5 text-center space-y-3">
              <button
                type="button"
                onClick={() => setWarnDismissed(true)}
                aria-label="Close warning"
                className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4 text-[#1a1400]" />
              </button>
              <div className="mx-auto w-12 h-12 rounded-2xl bg-[#1a1400]/12 border border-[#1a1400]/15 flex items-center justify-center">
                <CloudOff className="w-6 h-6 text-[#1a1400]" />
              </div>
              <div className={`text-base sm:text-lg font-black leading-snug ${isUr ? 'font-urdu' : ''}`}>
                {isUr
                  ? `تصدیق کے لیے ${formatRemaining(lease!.remainingMs, true)} میں انٹرنیٹ کنیکٹ کرنا ضروری ہے۔`
                  : `Connect internet within ${formatRemaining(lease!.remainingMs, false)} to keep offline access active.`}
              </div>
              <p className={`text-xs font-bold text-[#1a1400]/80 ${isUr ? 'font-urdu' : ''}`}>
                {isUr
                  ? 'آپ کا آف لائن ڈیٹا محفوظ ہے۔ وقت ختم ہونے سے پہلے ایک بار نیٹ آن کر لیں۔'
                  : 'Your offline data is safe. Turn on internet once before time runs out.'}
              </p>
              <div className="pt-1 flex items-center justify-center gap-2.5">
                {online && (
                  <button
                    type="button"
                    onClick={handleVerifyOnline}
                    disabled={verifying}
                    className="rounded-xl bg-[#1a1400] text-amber-300 hover:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-60 shadow-md"
                  >
                    {verifying ? '...' : isUr ? 'ابھی تصدیق کریں' : 'Verify Now'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWarnDismissed(true)}
                  className="rounded-xl bg-white/75 hover:bg-white text-[#1a1400] px-4 py-2 text-xs sm:text-sm font-extrabold cursor-pointer transition"
                >
                  {isUr ? 'ٹھیک ہے' : 'Got it'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Hard Lock Overlay: 4+ Days Offline OR Device Clock Rollback */}
      {mounted &&
        leaseLocked &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-slate-950/88 backdrop-blur-lg flex items-center justify-center p-4 no-print"
            dir={isUr ? 'rtl' : 'ltr'}
          >
            <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-[0_30px_90px_-15px_rgba(0,0,0,0.65)] overflow-hidden">
              <div className="bg-gradient-to-r from-[#0f2942] via-[#173f66] to-[#0f2942] px-6 py-5 text-center text-white">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center mb-3">
                  <ShieldAlert className="w-8 h-8 text-amber-300" />
                </div>
                <h2 className={`text-lg sm:text-xl font-extrabold leading-tight ${isUr ? 'font-urdu' : ''}`}>
                  {lease?.reason === 'clock_tamper'
                    ? isUr
                      ? 'سسٹم کی تاریخ تبدیل ہو گئی ہے'
                      : 'System Date Changed'
                    : isUr
                      ? 'انٹرنیٹ تصدیق ضروری ہے'
                      : 'Internet Verification Required'}
                </h2>
                <p className="text-[11px] font-semibold text-sky-100/80 mt-1">
                  onlinekhataapp • Security Check
                </p>
              </div>

              <div className="p-5 sm:p-6 space-y-4 text-center">
                <p className={`text-sm font-medium text-slate-700 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                  {lease?.reason === 'clock_tamper'
                    ? isUr
                      ? 'آپ کے کمپیوٹر یا موبائل کی تاریخ پیچھے کی گئی ہے۔ ایپ دوبارہ استعمال کرنے کے لیے ایک بار انٹرنیٹ کنیکٹ کر کے اکاؤنٹ کی تصدیق کریں۔'
                      : 'Your device date appears to have been moved backward. Please connect to the internet once to verify your account and continue.'
                    : isUr
                      ? 'آپ 5 دن سے زیادہ آف لائن ہیں۔ اکاؤنٹ کو جاری رکھنے کے لیے ایک بار انٹرنیٹ کنیکٹ کر کے تصدیق کریں۔ آپ کا آف لائن ڈیٹا محفوظ ہے۔'
                      : 'You have been offline for more than 5 days. Please connect to the internet once to verify your active account. All your offline data is safe.'}
                </p>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border bg-slate-50 border-slate-200 text-slate-700">
                  {online ? (
                    <>
                      <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isUr ? 'انٹرنیٹ آن ہے' : 'Internet Connected'}</span>
                    </>
                  ) : (
                    <>
                      <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                      <span>{isUr ? 'آف لائن — نیٹ آن کریں' : 'Offline — Turn on Internet'}</span>
                    </>
                  )}
                </div>

                {verifyError && (
                  <div className={`rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700 ${isUr ? 'font-urdu' : ''}`}>
                    {verifyError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleVerifyOnline}
                  disabled={verifying}
                  className={`w-full rounded-2xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white py-3 px-4 text-sm font-extrabold shadow-md transition cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2 ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${verifying ? 'animate-spin' : ''}`} />
                  <span>
                    {verifying
                      ? isUr
                        ? 'تصدیق ہو رہی ہے...'
                        : 'Verifying...'
                      : isUr
                        ? 'نیٹ چیک کریں اور تصدیق کریں'
                        : 'Connect Internet & Verify'}
                  </span>
                </button>

                <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-center gap-1.5 flex-wrap">
                  <span className={isUr ? 'font-urdu' : ''}>
                    {isUr ? 'مدد یا تجدید کے لیے رابطہ:' : 'Support / Renewal:'}
                  </span>
                  <a
                    href="https://wa.me/923155063557"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-extrabold text-emerald-700 hover:underline"
                    dir="ltr"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>03155063557</span>
                  </a>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
