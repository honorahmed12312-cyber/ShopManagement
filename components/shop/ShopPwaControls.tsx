'use client';

import { useEffect, useRef, useState } from 'react';
import { CloudOff, Download, RefreshCw, Wifi } from 'lucide-react';
import {
  enforceAccessAndWipeIfBlocked,
  flushSyncQueue,
  refreshOfflineStatus,
  type OfflineStatusEvent,
} from '@/lib/offline-sync';
import type { Lang } from './lang';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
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
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  // Keep latest callback in a ref so parent re-renders (clicks, typing, modals)
  // NEVER re-run the effect or fire extra /api/auth/me DB queries!
  const onSyncedRef = useRef(onSynced);
  useEffect(() => {
    onSyncedRef.current = onSynced;
  }, [onSynced]);

  useEffect(() => {
    setOnline(navigator.onLine);
    refreshOfflineStatus(shopId);

    // Register Service Worker scoped ONLY to cache /shop offline shell & static assets
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {});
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
      // Force check only when reconnecting from offline so blocked users are wiped promptly
      const allowed = await enforceAccessAndWipeIfBlocked({ force: true });
      if (!allowed) return;
      const result = await flushSyncQueue(shopId);
      if (result.synced > 0 && onSyncedRef.current) {
        onSyncedRef.current();
      }
    };
    const onOffline = () => {
      setOnline(false);
    };
    const onVisibility = () => {
      // Respects 15-minute cooldown internally so switching tabs doesn't wake Neon DB
      if (document.visibilityState === 'visible' && navigator.onLine) {
        enforceAccessAndWipeIfBlocked();
      }
    };

    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('shop-offline-status', onStatus);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisibility);

    // On initial mount (online): flush pending queue first; check block status with cooldown
    // (No 60s setInterval! That kept Neon awake 24/7. Every normal API call already checks isActive.)
    if (navigator.onLine) {
      enforceAccessAndWipeIfBlocked().then((allowed) => {
        if (!allowed) return;
        flushSyncQueue(shopId).then((res) => {
          if (res.synced > 0 && onSyncedRef.current) onSyncedRef.current();
        });
      });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('shop-offline-status', onStatus);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [shopId]);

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
    </div>
  );
}
