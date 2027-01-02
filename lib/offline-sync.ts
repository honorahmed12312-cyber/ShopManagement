'use client';

import type { ProductItem, RegisterResponse, RegisterRow } from '@/components/shop/types';
import { formatNum, formatQty, round2 } from '@/lib/format';
import { generateTxnId, sanitizeTxnId } from '@/lib/txn-id';
import {
  clearShopOfflineViewCache,
  countSyncQueueForShop,
  deleteSyncQueueItem,
  enqueueSyncItem,
  getAllRegisterCacheForShop,
  getGenericCache,
  getIdMapForShop,
  getRegisterCache,
  getSyncQueueForShop,
  putGenericCache,
  putIdMapping,
  putRegisterCache,
  updateSyncQueueItem,
  type SyncQueueItem,
} from '@/lib/offline-db';

export interface OfflineStatusEvent {
  shopId: string;
  online: boolean;
  syncing: boolean;
  pendingCount: number;
  lastSyncedAt: number | null;
  lastError: string | null;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const syncingLocks = new Map<string, boolean>();
let lastSyncedAtMap = new Map<string, number>();

export function makeTempId(prefix: 'prod' | 'exp' | 'cust' | 'ctx' | 'vend' | 'vtx'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `offline_${prefix}_${rand}`;
}

export function isOfflineTempId(id?: string | null): boolean {
  return Boolean(
    id &&
      (id.startsWith('offline_prod_') ||
        id.startsWith('offline_exp_') ||
        id.startsWith('offline_cust_') ||
        id.startsWith('offline_ctx_') ||
        id.startsWith('offline_vend_') ||
        id.startsWith('offline_vtx_'))
  );
}

function getTodayPktIso(): string {
  const now = new Date();
  const pkt = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const y = pkt.getUTCFullYear();
  const m = String(pkt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(pkt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const OFFLINE_DATA_CHANGED_EVENT = 'shop-offline-data-changed';

export interface OfflineDataChangedDetail {
  shopId: string;
  date: string;
}

export function emitOfflineDataChanged(shopId: string, date: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<OfflineDataChangedDetail>(OFFLINE_DATA_CHANGED_EVENT, {
      detail: { shopId, date },
    })
  );
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function safeSeedRegisterCacheFromSSR(
  shopId: string,
  date: string,
  ssrData: RegisterResponse
): Promise<'seeded' | 'use-offline'> {
  if (typeof window === 'undefined') return 'seeded';
  const pendingCount = await countSyncQueueForShop(shopId).catch(() => 0);
  if (!navigator.onLine || pendingCount > 0) {
    // NEVER overwrite newer offline data with stale SW-cached HTML SSR props!
    return 'use-offline';
  }
  await putRegisterCache(shopId, date, ssrData, { isOnlineSnapshot: true }).catch(() => {});
  return 'seeded';
}

const warmedShops = new Set<string>();
const SHOP_SHELL_CACHE_NAME = 'hisab-shop-shell-v58';
const STATIC_CACHE_NAME = 'hisab-static-v58';

async function directCacheShopRoutes(routes: string[]): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const shellCache = await caches.open(SHOP_SHELL_CACHE_NAME);
    const staticCache = await caches.open(STATIC_CACHE_NAME);

    await Promise.all(
      routes.map(async (route) => {
        try {
          const parsed = new URL(route, window.location.origin);
          if (parsed.origin !== window.location.origin) return;
          const res = await fetchWithTimeout(
            parsed.pathname + parsed.search,
            { credentials: 'include', headers: { Accept: 'text/html' } },
            8000
          ).catch(() => null);
          if (!res || !res.ok || res.redirected) return;

          const htmlText = await res.clone().text().catch(() => '');
          await shellCache.put(parsed.pathname, res.clone());

          // Also cache JS/CSS chunks referenced by that route so offline hydration works
          const assetUrls = new Set<string>();
          const re = /(?:src|href)=["'](\/_next\/static\/[^"'#?]+(?:\?[^"'#]*)?)["']/g;
          let m: RegExpExecArray | null;
          while ((m = re.exec(htmlText)) !== null) {
            assetUrls.add(m[1]);
          }
          await Promise.all(
            Array.from(assetUrls).map(async (assetUrl) => {
              try {
                const exists = await staticCache.match(assetUrl);
                if (exists) return;
                const aRes = await fetch(assetUrl);
                if (aRes && aRes.ok) {
                  await staticCache.put(assetUrl, aRes.clone());
                }
              } catch {
                // ignore individual chunk error
              }
            })
          );
        } catch {
          // ignore route error
        }
      })
    );
  } catch {
    // ignore Cache Storage errors
  }
}

export async function isShopRouteCachedOffline(pathname: string): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const keys = await caches.keys();
    const shellKeys = keys.filter((k) => k.startsWith('hisab-shop-shell'));
    for (const k of shellKeys) {
      const c = await caches.open(k);
      const match = await c.match(pathname, { ignoreSearch: true });
      if (match) return true;
    }
    return false;
  } catch {
    return false;
  }
}

const WARM_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes — saves Neon CU hours on repeat loads
const ACCESS_CHECK_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes — lets Neon scale-to-zero cleanly
export const OFFLINE_LEASE_MAX_MS = 5 * 24 * 60 * 60 * 1000; // 5 days (120 hours) max offline usage
export const OFFLINE_LEASE_WARN_MS = 4 * 24 * 60 * 60 * 1000; // Warning after 4 days offline
const CLOCK_ROLLBACK_TOLERANCE_MS = 10 * 60 * 1000; // 10 min tolerance for minor clock drift
const LEASE_LAST_VERIFIED_KEY = 'shop_last_verified_at';
const LEASE_MAX_SEEN_KEY = 'shop_max_seen_at';
const LEASE_WRITE_THROTTLE_MS = 5 * 60 * 1000; // Throttle passive IndexedDB lease writes
export const OFFLINE_LEASE_EVENT = 'shop-offline-lease';

export interface OfflineLeaseStatus {
  locked: boolean;
  warning: boolean;
  reason: 'none' | 'expired' | 'clock_tamper';
  elapsedMs: number;
  remainingMs: number;
  lastVerifiedAt: number | null;
}

interface StoredLeaseData {
  lastVerifiedAt: number;
  maxSeenAt: number;
}

let lastPassiveLeaseWriteAt = 0;

function emitLeaseUpdated() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OFFLINE_LEASE_EVENT));
}

function readLeaseFromLocal(): StoredLeaseData | null {
  try {
    const lv = Number(window.localStorage.getItem(LEASE_LAST_VERIFIED_KEY) || 0);
    const ms = Number(window.localStorage.getItem(LEASE_MAX_SEEN_KEY) || 0);
    if (!Number.isFinite(lv) || lv <= 0) return null;
    return {
      lastVerifiedAt: lv,
      maxSeenAt: Number.isFinite(ms) && ms > 0 ? Math.max(ms, lv) : lv,
    };
  } catch {
    return null;
  }
}

function writeLeaseToLocal(data: StoredLeaseData) {
  try {
    window.localStorage.setItem(LEASE_LAST_VERIFIED_KEY, String(data.lastVerifiedAt));
    window.localStorage.setItem(LEASE_MAX_SEEN_KEY, String(data.maxSeenAt));
  } catch {
    // ignore storage errors
  }
}

export function clearOfflineLease() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEASE_LAST_VERIFIED_KEY);
    window.localStorage.removeItem(LEASE_MAX_SEEN_KEY);
  } catch {
    // ignore
  }
}

export async function markOnlineVerified(
  shopId?: string | null,
  options?: { force?: boolean }
): Promise<void> {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (!options?.force && now - lastPassiveLeaseWriteAt < LEASE_WRITE_THROTTLE_MS) {
    return;
  }
  lastPassiveLeaseWriteAt = now;

  const local = readLeaseFromLocal();
  const next: StoredLeaseData = {
    lastVerifiedAt: now,
    maxSeenAt: Math.max(local?.maxSeenAt ?? 0, now),
  };
  writeLeaseToLocal(next);

  if (shopId) {
    const idb = await getGenericCache<StoredLeaseData>('reportsCache', `offline_lease:${shopId}`).catch(() => null);
    if (idb && idb.maxSeenAt > next.maxSeenAt) {
      // Only update from real server time when called via online success; trust now
      next.maxSeenAt = now;
    }
    await putGenericCache('reportsCache', shopId, `offline_lease:${shopId}`, next).catch(() => {});
  }
  emitLeaseUpdated();
}

export async function evaluateOfflineLeaseStatus(
  shopId?: string | null
): Promise<OfflineLeaseStatus> {
  if (typeof window === 'undefined') {
    return {
      locked: false,
      warning: false,
      reason: 'none',
      elapsedMs: 0,
      remainingMs: OFFLINE_LEASE_MAX_MS,
      lastVerifiedAt: null,
    };
  }

  const now = Date.now();
  const local = readLeaseFromLocal();
  const idb = shopId
    ? await getGenericCache<StoredLeaseData>('reportsCache', `offline_lease:${shopId}`).catch(() => null)
    : null;

  // Dual-storage check: deleting localStorage alone cannot reset an expired lease if IndexedDB still has it
  const lastVerifiedAt =
    local && idb
      ? Math.max(local.lastVerifiedAt, idb.lastVerifiedAt)
      : local?.lastVerifiedAt ?? idb?.lastVerifiedAt ?? null;
  const maxSeenAt = Math.max(local?.maxSeenAt ?? 0, idb?.maxSeenAt ?? 0);

  // First-time migration grace: initialize once if neither storage has a lease yet
  if (!lastVerifiedAt || lastVerifiedAt <= 0) {
    const init: StoredLeaseData = { lastVerifiedAt: now, maxSeenAt: now };
    writeLeaseToLocal(init);
    if (shopId) {
      await putGenericCache('reportsCache', shopId, `offline_lease:${shopId}`, init).catch(() => {});
    }
    return {
      locked: false,
      warning: false,
      reason: 'none',
      elapsedMs: 0,
      remainingMs: OFFLINE_LEASE_MAX_MS,
      lastVerifiedAt: now,
    };
  }

  // Clock rollback detection: if device clock was moved backward > 10 minutes
  if (maxSeenAt > 0 && now < maxSeenAt - CLOCK_ROLLBACK_TOLERANCE_MS) {
    return {
      locked: true,
      warning: false,
      reason: 'clock_tamper',
      elapsedMs: OFFLINE_LEASE_MAX_MS,
      remainingMs: 0,
      lastVerifiedAt,
    };
  }

  // Advance high-water mark so user can't rewind clock later
  const updatedMaxSeen = Math.max(maxSeenAt, now);
  if (updatedMaxSeen > maxSeenAt) {
    const merged: StoredLeaseData = { lastVerifiedAt, maxSeenAt: updatedMaxSeen };
    writeLeaseToLocal(merged);
    if (shopId && now - lastPassiveLeaseWriteAt >= LEASE_WRITE_THROTTLE_MS) {
      lastPassiveLeaseWriteAt = now;
      await putGenericCache('reportsCache', shopId, `offline_lease:${shopId}`, merged).catch(() => {});
    }
  }

  const elapsedMs = Math.max(0, now - lastVerifiedAt);
  const remainingMs = Math.max(0, OFFLINE_LEASE_MAX_MS - elapsedMs);

  if (elapsedMs >= OFFLINE_LEASE_MAX_MS) {
    return {
      locked: true,
      warning: false,
      reason: 'expired',
      elapsedMs,
      remainingMs: 0,
      lastVerifiedAt,
    };
  }

  if (elapsedMs >= OFFLINE_LEASE_WARN_MS) {
    return {
      locked: false,
      warning: true,
      reason: 'none',
      elapsedMs,
      remainingMs,
      lastVerifiedAt,
    };
  }

  return {
    locked: false,
    warning: false,
    reason: 'none',
    elapsedMs,
    remainingMs,
    lastVerifiedAt,
  };
}

function readCooldownTs(key: string, storage: 'local' | 'session'): number {
  try {
    const raw = (storage === 'local' ? window.localStorage : window.sessionStorage).getItem(key);
    const num = Number(raw || 0);
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

function writeCooldownTs(key: string, storage: 'local' | 'session', ts: number) {
  try {
    (storage === 'local' ? window.localStorage : window.sessionStorage).setItem(key, String(ts));
  } catch {
    // ignore storage quota errors
  }
}

export async function warmOfflineCaches(
  shopId: string,
  todayIso: string,
  supportShopId?: string | null
): Promise<void> {
  const warmKey = `${shopId}:${supportShopId || 'owner'}`;
  if (typeof window === 'undefined' || !navigator.onLine || warmedShops.has(warmKey)) return;

  const qs = supportShopId ? `?tenantId=${encodeURIComponent(supportShopId)}` : '';
  const routes = [
    `/shop${qs}`,
    `/shop/reports${qs}`,
    `/shop/khata${qs}`,
    `/shop/vendors${qs}`,
    `/shop/history${qs}`,
  ];

  // Skip warming entirely if already warmed within the last 30 min AND core shells are cached
  const coolKey = `shop_offline_warmed_at_${warmKey}`;
  const lastWarmed = readCooldownTs(coolKey, 'local');
  const recentlyWarmed = Date.now() - lastWarmed < WARM_COOLDOWN_MS;
  if (recentlyWarmed) {
    const [hasReports, hasKhata, hasVendors, hasHistory] = await Promise.all([
      isShopRouteCachedOffline('/shop/reports'),
      isShopRouteCachedOffline('/shop/khata'),
      isShopRouteCachedOffline('/shop/vendors'),
      isShopRouteCachedOffline('/shop/history'),
    ]);
    if (hasReports && hasKhata && hasVendors && hasHistory) {
      warmedShops.add(warmKey);
      return;
    }
  }

  warmedShops.add(warmKey);

  // Lazy delay (3s) so initial page render finishes smoothly without a DB burst
  await new Promise((r) => window.setTimeout(r, 3000));
  if (!navigator.onLine) {
    warmedShops.delete(warmKey);
    return;
  }

  // Only fetch HTML shells that are NOT already cached
  const missingRoutes: string[] = [];
  for (const r of routes) {
    const pathOnly = r.split('?')[0];
    const cached = await isShopRouteCachedOffline(pathOnly);
    if (!cached || !recentlyWarmed) {
      missingRoutes.push(r);
    }
  }

  // 1. Cache missing HTML shells + static chunks directly
  const directWarmPromise =
    missingRoutes.length > 0 ? directCacheShopRoutes(missingRoutes) : Promise.resolve();

  // 2. Keep active SW in sync for missing routes only
  if (missingRoutes.length > 0 && 'serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => {
        reg.active?.postMessage({ type: 'WARM_SHOP_ROUTES', routes: missingRoutes });
      })
      .catch(() => {});
  }

  // 3. Warm only core offline data caches once every 30 min (no background sales-overview burst)
  try {
    const toDate = new Date(`${todayIso}T00:00:00Z`);
    const fromDate = new Date(toDate);
    fromDate.setUTCDate(fromDate.getUTCDate() - 29);
    const fromIso = fromDate.toISOString().slice(0, 10);
    const tq = `tenantId=${encodeURIComponent(shopId)}`;

    const urls: Array<{
      store: 'reportsCache' | 'overviewCache';
      key: string;
      url: string;
    }> = [
      {
        store: 'reportsCache',
        key: `${shopId}:${fromIso}:${todayIso}`,
        url: `/api/shop/reports?${tq}&from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(todayIso)}`,
      },
      {
        store: 'reportsCache',
        key: `customers:${shopId}`,
        url: `/api/shop/customers?${tq}`,
      },
      {
        store: 'reportsCache',
        key: `vendors:${shopId}`,
        url: `/api/shop/vendors?${tq}`,
      },
      {
        store: 'reportsCache',
        key: `history:${shopId}`,
        url: `/api/shop/history?${tq}&from=${encodeURIComponent(todayIso)}&to=${encodeURIComponent(todayIso)}`,
      },
    ];

    await Promise.all([
      directWarmPromise,
      ...urls.map(async (item) => {
        if (!navigator.onLine) return;
        const res = await fetchWithTimeout(
          item.url,
          { cache: 'no-store', headers: { 'x-expected-tenant-id': shopId } },
          6000
        ).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json) await putGenericCache(item.store, shopId, item.key, json).catch(() => {});
        }
      }),
    ]);

    writeCooldownTs(coolKey, 'local', Date.now());
  } catch {
    warmedShops.delete(warmKey);
  }
}

export function emitOfflineStatus(
  shopId: string,
  partial: Partial<Omit<OfflineStatusEvent, 'shopId'>>
) {
  if (typeof window === 'undefined') return;
  const online = partial.online ?? navigator.onLine;
  const detail: OfflineStatusEvent = {
    shopId,
    online,
    syncing: partial.syncing ?? Boolean(syncingLocks.get(shopId)),
    pendingCount: partial.pendingCount ?? 0,
    lastSyncedAt: partial.lastSyncedAt ?? lastSyncedAtMap.get(shopId) ?? null,
    lastError: partial.lastError ?? null,
  };
  window.dispatchEvent(new CustomEvent('shop-offline-status', { detail }));
}

export async function refreshOfflineStatus(shopId: string): Promise<number> {
  try {
    const pendingCount = await countSyncQueueForShop(shopId);
    emitOfflineStatus(shopId, { pendingCount, online: navigator.onLine });
    return pendingCount;
  } catch {
    return 0;
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function recalculateRegister(reg: RegisterResponse): RegisterResponse {
  // Match server shop-register-service.ts EXACTLY:
  // When purchasedQty > 0, row.totalCost is the sum of day purchase costs.
  // When purchasedQty === 0 && soldQty > 0, row.totalCost is the sum of day sale costs.
  const purchaseTotal = round2(
    reg.rows.reduce((s, r) => s + (r.purchasedQty > 0 ? r.totalCost : 0), 0)
  );
  const productSale = round2(reg.rows.reduce((s, r) => s + r.totalSelling, 0));
  const udhaarSales = round2(reg.rows.reduce((s, r) => s + (r.udhaarAmount ?? 0), 0));
  const khataPayments = reg.kpis.todayKhataPayments ?? 0;
  const totalSale = round2(productSale + khataPayments);
  const saleProfit = round2(reg.rows.reduce((s, r) => s + r.profit, 0));
  const saleCost = round2(productSale - saleProfit);
  const marginPct = productSale > 0 ? round2((saleProfit / productSale) * 100) : 0;

  const totalStockPurchaseValue = round2(
    reg.allProducts.reduce(
      (s, p) => s + Math.max(0, p.currentStock) * p.purchaseRate,
      0
    )
  );
  const totalStockValue = round2(
    reg.allProducts.reduce(
      (s, p) => s + Math.max(0, p.currentStock) * p.sellingRate,
      0
    )
  );
  const potentialStockProfit = round2(totalStockValue - totalStockPurchaseValue);
  const potentialStockMargin =
    totalStockPurchaseValue > 0
      ? round2((potentialStockProfit / totalStockPurchaseValue) * 100)
      : 0;

  const otherExpenses = round2(
    reg.todayDetails.expenses.reduce((s, e) => s + e.amount, 0)
  );
  const netProfit = round2(saleProfit - otherExpenses);

  const lowStockAlerts = reg.allProducts
    .filter((p) => {
      const limit = p.lowStockAlert ?? reg.shop.lowStockThreshold;
      return p.currentStock <= limit;
    })
    .map((p) => ({
      id: p.id,
      shopId: p.shopId,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      unit: p.unit,
      currentStock: round2(p.currentStock),
      threshold: p.lowStockAlert ?? reg.shop.lowStockThreshold,
    }));

  const weeklySummary = reg.weeklySummary.map((w) =>
    w.date === reg.date
      ? {
          ...w,
          purchase: purchaseTotal,
          sale: totalSale,
          profit: saleProfit,
        }
      : w
  );

  const soldTodayAll = round2(productSale + udhaarSales);

  return {
    ...reg,
    kpis: {
      ...reg.kpis,
      todayPurchase: purchaseTotal,
      todayPurchaseCount: reg.rows.filter((r) => r.purchasedQty > 0).length,
      todaySale: totalSale,
      todayProductSale: productSale,
      todayKhataPayments: khataPayments,
      todayUdhaarSales: udhaarSales,
      todaySaleCost: saleCost,
      todayProfit: saleProfit,
      todayMarginPct: marginPct,
      totalStockValue,
      totalStockPurchaseValue,
      potentialStockProfit,
      potentialStockMargin,
    },
    weeklySummary,
    todayDetails: {
      ...reg.todayDetails,
      totalPurchaseCost: purchaseTotal,
      totalSalesAmount: totalSale,
      productSalesAmount: productSale,
      khataPaymentsToday: khataPayments,
      udhaarSalesToday: udhaarSales,
      grossProfit: saleProfit,
      otherExpenses,
      netProfit,
    },
    lowStockAlerts,
    stockAfterSale: {
      totalStockBeforeSale: round2(totalStockValue + soldTodayAll),
      soldToday: soldTodayAll,
      remainingStock: totalStockValue,
      remainingStockCost: totalStockPurchaseValue,
    },
  };
}

async function getOrSynthesizeRegister(
  shopId: string,
  date: string
): Promise<RegisterResponse | null> {
  const exact = await getRegisterCache(shopId, date);
  if (exact) return structuredClone(exact);

  const all = await getAllRegisterCacheForShop(shopId);
  if (all.length === 0) return null;
  all.sort((a, b) => b.updatedAt - a.updatedAt);
  const latest = all[0].data;

  const target = new Date(`${date}T00:00:00Z`);
  const weeklySummary = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(target);
    d.setUTCDate(target.getUTCDate() - (6 - i));
    const iso = d.toISOString().slice(0, 10);
    const match = all.find((c) => c.date === iso);
    return {
      date: iso,
      label: DAY_NAMES[d.getUTCDay()],
      purchase: match?.data.kpis.todayPurchase ?? 0,
      sale: match?.data.kpis.todaySale ?? 0,
      profit: match?.data.kpis.todayProfit ?? 0,
    };
  });

  const rows: RegisterRow[] = latest.allProducts.map((p) => ({
    shopId,
    productId: p.id,
    date,
    nameEn: p.nameEn,
    nameUr: p.nameUr,
    unit: p.unit,
    purchasedQty: 0,
    soldQty: 0,
    purchaseRate: p.purchaseRate,
    sellingRate: p.sellingRate,
    totalCost: 0,
    totalSelling: 0,
    profit: 0,
    marginPct:
      p.purchaseRate > 0
        ? round2(((p.sellingRate - p.purchaseRate) / p.purchaseRate) * 100)
        : 0,
    currentStock: p.currentStock,
    lowStockAlert: p.lowStockAlert,
    hasPastHistory: p.hasPastHistory,
  }));

  return recalculateRegister({
    ...latest,
    date,
    rows,
    weeklySummary,
    todayDetails: {
      totalPurchaseCost: 0,
      totalSalesAmount: 0,
      productSalesAmount: 0,
      khataPaymentsToday: 0,
      udhaarSalesToday: 0,
      grossProfit: 0,
      otherExpenses: 0,
      netProfit: 0,
      expenses: [],
    },
    kpis: { ...latest.kpis, todayKhataPayments: 0 },
  });
}

async function syncProductAcrossCachedDates(
  shopId: string,
  excludeDate: string | null,
  updater: (reg: RegisterResponse) => RegisterResponse
): Promise<void> {
  const all = await getAllRegisterCacheForShop(shopId);
  await Promise.all(
    all
      .filter((entry) => entry.date !== excludeDate)
      .map((entry) => putRegisterCache(shopId, entry.date, updater(structuredClone(entry.data))))
  );
}

async function syncWeeklySummaryPointAcrossDates(
  shopId: string,
  mutatedReg: RegisterResponse
): Promise<void> {
  const all = await getAllRegisterCacheForShop(shopId);
  await Promise.all(
    all
      .filter(
        (entry) =>
          entry.date !== mutatedReg.date &&
          entry.data.weeklySummary.some((w) => w.date === mutatedReg.date)
      )
      .map((entry) => {
        const copy = structuredClone(entry.data);
        copy.weeklySummary = copy.weeklySummary.map((w) =>
          w.date === mutatedReg.date
            ? {
                ...w,
                purchase: mutatedReg.kpis.todayPurchase,
                sale: mutatedReg.kpis.todaySale,
                profit: mutatedReg.kpis.todayProfit,
              }
            : w
        );
        return putRegisterCache(shopId, entry.date, copy);
      })
  );
}

async function handleOfflineMutation(
  shopId: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  pathname: string,
  url: URL,
  body: Record<string, unknown> | null,
  rawPathWithQuery: string
): Promise<Response | null> {
  const dateParam =
    String(body?.date ?? '').trim() ||
    url.searchParams.get('date') ||
    getTodayPktIso();

  // 1. ADD ITEM: POST /api/shop/items
  if (method === 'POST' && pathname === '/api/shop/items') {
    const reg = await getOrSynthesizeRegister(shopId, dateParam);
    if (!reg) return jsonResponse({ error: 'Offline cache not ready yet. Connect once to load shop.' }, 503);

    const nameEn = String(body?.nameEn ?? '').trim();
    const nameUr = body?.nameUr ? String(body.nameUr).trim() : null;
    const unit = String(body?.unit ?? 'Pcs').trim() || 'Pcs';
    const purchaseRate = Number(body?.purchaseRate ?? 0);
    const sellingRate = Number(body?.sellingRate ?? 0);
    const purchaseQty = Number(body?.purchaseQty ?? 0);
    const openingStock = Number(body?.openingStock ?? 0);
    const lowStockAlert =
      body?.lowStockAlert !== undefined && body?.lowStockAlert !== '' && body?.lowStockAlert !== null
        ? Number(body.lowStockAlert)
        : null;

    if (!nameEn || purchaseRate < 0 || sellingRate < 0 || purchaseQty < 0) {
      return jsonResponse({ error: 'Please provide valid product name, rates, and quantities.' }, 400);
    }

    const createNewProduct = Boolean(body?.createNewProduct);
    const existing = createNewProduct
      ? undefined
      : reg.allProducts.find((p) => p.nameEn.toLowerCase() === nameEn.toLowerCase());

    let finalNameEn = nameEn;
    if (createNewProduct) {
      const taken = new Set(reg.allProducts.map((p) => p.nameEn.toLowerCase()));
      if (taken.has(finalNameEn.toLowerCase())) {
        const [yyyy, mm, dd] = dateParam.split('-');
        const dateTag = yyyy && mm && dd ? `${dd}-${mm}-${yyyy}` : dateParam;
        finalNameEn = `${nameEn} (${dateTag})`;
        let seq = 2;
        while (taken.has(finalNameEn.toLowerCase())) {
          finalNameEn = `${nameEn} (${dateTag} #${seq})`;
          seq += 1;
        }
      }
    }

    const tempId = existing ? existing.id : makeTempId('prod');
    const newStock = round2((existing ? existing.currentStock : Math.max(0, openingStock)) + purchaseQty);

    const updatedProduct: ProductItem = {
      id: tempId,
      shopId,
      nameEn: finalNameEn,
      nameUr: nameUr ?? existing?.nameUr ?? null,
      unit,
      purchaseRate: round2(purchaseRate),
      sellingRate: round2(sellingRate),
      currentStock: newStock,
      lowStockAlert,
      hasPastHistory: existing?.hasPastHistory ?? false,
    };

    const nextReg = structuredClone(reg);
    if (existing) {
      nextReg.allProducts = nextReg.allProducts.map((p) => (p.id === existing.id ? updatedProduct : p));
    } else {
      nextReg.allProducts.push(updatedProduct);
    }

    const existingRow = nextReg.rows.find((r) => r.productId === tempId);
    const marginPct = purchaseRate > 0 ? round2(((sellingRate - purchaseRate) / purchaseRate) * 100) : 0;
    if (existingRow) {
      const hadPurchase = existingRow.purchasedQty > 0;
      existingRow.nameEn = nameEn;
      existingRow.nameUr = updatedProduct.nameUr;
      existingRow.unit = unit;
      existingRow.purchaseRate = round2(purchaseRate);
      existingRow.sellingRate = round2(sellingRate);
      existingRow.purchasedQty = round2(existingRow.purchasedQty + purchaseQty);
      existingRow.totalCost = hadPurchase
        ? round2(existingRow.totalCost + purchaseQty * purchaseRate)
        : round2(purchaseQty * purchaseRate);
      existingRow.currentStock = newStock;
      existingRow.lowStockAlert = lowStockAlert;
      existingRow.marginPct = marginPct;
    } else {
      nextReg.rows.push({
        shopId,
        productId: tempId,
        date: dateParam,
        nameEn: finalNameEn,
        nameUr: updatedProduct.nameUr,
        unit,
        purchasedQty: round2(purchaseQty),
        soldQty: 0,
        purchaseRate: round2(purchaseRate),
        sellingRate: round2(sellingRate),
        totalCost: round2(purchaseQty * purchaseRate),
        totalSelling: 0,
        profit: 0,
        marginPct,
        currentStock: newStock,
        lowStockAlert,
        hasPastHistory: false,
      });
    }

    const updatedReg = recalculateRegister(nextReg);
    await putRegisterCache(shopId, dateParam, updatedReg);
    await syncProductAcrossCachedDates(shopId, dateParam, (r) => {
      if (existing) {
        r.allProducts = r.allProducts.map((p) => (p.id === existing.id ? updatedProduct : p));
      } else {
        r.allProducts.push(updatedProduct);
      }
      const otherRow = r.rows.find((x) => x.productId === tempId);
      if (otherRow) {
        otherRow.currentStock = newStock;
        otherRow.purchaseRate = updatedProduct.purchaseRate;
        otherRow.sellingRate = updatedProduct.sellingRate;
      }
      return recalculateRegister(r);
    });
    await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body,
      tempId: existing ? null : tempId,
      tempKind: existing ? null : 'product',
      label: `Add Item: ${finalNameEn}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);

    return jsonResponse({ ok: true, offline: true, tenantId: shopId, product: updatedProduct }, 201);
  }

  // 2. EDIT ITEM: PATCH /api/shop/items/:productId
  const itemMatch = pathname.match(/^\/api\/shop\/items\/([^/]+)$/);
  if (method === 'PATCH' && itemMatch) {
    const productId = decodeURIComponent(itemMatch[1]);
    const reg = await getOrSynthesizeRegister(shopId, dateParam);
    if (!reg) return jsonResponse({ error: 'Offline cache not ready.' }, 503);

    const existing = reg.allProducts.find((p) => p.id === productId);
    if (!existing) return jsonResponse({ error: 'Product not found in cache.' }, 404);

    const nameEn = String(body?.nameEn ?? existing.nameEn).trim();
    const nameUr =
      body?.nameUr !== undefined ? (body.nameUr ? String(body.nameUr).trim() : null) : existing.nameUr;
    const unit = String(body?.unit ?? existing.unit).trim() || existing.unit;
    const purchaseRate =
      body?.purchaseRate !== undefined ? Number(body.purchaseRate) : existing.purchaseRate;
    const sellingRate =
      body?.sellingRate !== undefined ? Number(body.sellingRate) : existing.sellingRate;
    const baseStock =
      body?.currentStock !== undefined ? Number(body.currentStock) : existing.currentStock;
    const stockAction =
      body?.stockAction === 'add' || body?.stockAction === 'minus' ? body.stockAction : null;
    const stockChangeQty = Number(body?.stockChangeQty ?? 0);
    const lowStockAlert =
      body?.lowStockAlert !== undefined
        ? body.lowStockAlert === '' || body.lowStockAlert === null
          ? null
          : Number(body.lowStockAlert)
        : existing.lowStockAlert;

    let finalStock = baseStock;
    if (stockAction === 'add' && stockChangeQty > 0) finalStock = baseStock + stockChangeQty;
    if (stockAction === 'minus' && stockChangeQty > 0) {
      finalStock = baseStock - stockChangeQty;
      if (finalStock < 0) {
        return jsonResponse({ error: 'Minus quantity cannot exceed current stock.' }, 400);
      }
    }
    finalStock = round2(finalStock);

    const sourceDateParam =
      typeof body?.sourceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.sourceDate)
        ? body.sourceDate
        : '';
    const dateChanged = Boolean(sourceDateParam && sourceDateParam !== dateParam);
    let movedPurchasedQty = 0;

    if (dateChanged) {
      const sourceReg = await getRegisterCache(shopId, sourceDateParam);
      if (sourceReg) {
        const nextSource = structuredClone(sourceReg);
        const srcRow = nextSource.rows.find((r) => r.productId === productId);
        if (srcRow && srcRow.purchasedQty > 0) {
          movedPurchasedQty = srcRow.purchasedQty;
          srcRow.purchasedQty = 0;
          if (srcRow.soldQty <= 0 && (srcRow.udhaarQty ?? 0) <= 0) {
            nextSource.rows = nextSource.rows.filter((r) => r.productId !== productId);
          } else {
            srcRow.totalCost = round2(srcRow.soldQty * srcRow.purchaseRate);
          }
          const updatedSource = recalculateRegister(nextSource);
          await putRegisterCache(shopId, sourceDateParam, updatedSource);
          await syncWeeklySummaryPointAcrossDates(shopId, updatedSource);
        }
      }
    }

    const nextReg = structuredClone(reg);
    nextReg.allProducts = nextReg.allProducts.map((p) =>
      p.id === productId
        ? { ...p, nameEn, nameUr, unit, purchaseRate: round2(purchaseRate), sellingRate: round2(sellingRate), currentStock: finalStock, lowStockAlert }
        : p
    );
    let row = nextReg.rows.find((r) => r.productId === productId);
    const addedQty = (stockAction === 'add' && stockChangeQty > 0 ? stockChangeQty : 0) + movedPurchasedQty;
    if (!row && addedQty > 0) {
      row = {
        shopId,
        productId,
        date: dateParam,
        nameEn,
        nameUr,
        unit,
        purchasedQty: 0,
        soldQty: 0,
        purchaseRate: round2(purchaseRate),
        sellingRate: round2(sellingRate),
        totalCost: 0,
        totalSelling: 0,
        profit: 0,
        marginPct: purchaseRate > 0 ? round2(((sellingRate - purchaseRate) / purchaseRate) * 100) : 0,
        currentStock: finalStock,
        lowStockAlert,
        udhaarQty: 0,
        udhaarAmount: 0,
        hasPastHistory: existing.hasPastHistory,
      };
      nextReg.rows.push(row);
    }
    if (row) {
      row.nameEn = nameEn;
      row.nameUr = nameUr;
      row.unit = unit;
      row.purchaseRate = round2(purchaseRate);
      row.sellingRate = round2(sellingRate);
      row.currentStock = finalStock;
      row.lowStockAlert = lowStockAlert;
      if (addedQty > 0) {
        row.purchasedQty = round2(row.purchasedQty + addedQty);
      }
      // Only update purchase cost if purchased today; NEVER overwrite already-recorded
      // sale totals/profit when editing a product's rate!
      if (row.purchasedQty > 0) {
        row.totalCost = round2(row.purchasedQty * purchaseRate);
      }
      row.marginPct = purchaseRate > 0 ? round2(((sellingRate - purchaseRate) / purchaseRate) * 100) : 0;
    }

    const updatedReg = recalculateRegister(nextReg);
    await putRegisterCache(shopId, dateParam, updatedReg);
    await syncProductAcrossCachedDates(shopId, dateParam, (r) => {
      r.allProducts = r.allProducts.map((p) =>
        p.id === productId
          ? { ...p, nameEn, nameUr, unit, purchaseRate: round2(purchaseRate), sellingRate: round2(sellingRate), currentStock: finalStock, lowStockAlert }
          : p
      );
      const otherRow = r.rows.find((x) => x.productId === productId);
      if (otherRow) {
        otherRow.nameEn = nameEn;
        otherRow.nameUr = nameUr;
        otherRow.unit = unit;
        otherRow.currentStock = finalStock;
        otherRow.lowStockAlert = lowStockAlert;
      }
      return recalculateRegister(r);
    });
    await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
    await enqueueSyncItem({
      shopId,
      method: 'PATCH',
      path: rawPathWithQuery,
      body,
      label: `Edit Item: ${nameEn}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    if (dateChanged) emitOfflineDataChanged(shopId, sourceDateParam);
    emitOfflineDataChanged(shopId, dateParam);

    return jsonResponse({ ok: true, offline: true, tenantId: shopId, currentStock: finalStock });
  }

  // 3. DELETE ITEM / DAY ENTRY: DELETE /api/shop/items/:productId
  if (method === 'DELETE' && itemMatch) {
    const productId = decodeURIComponent(itemMatch[1]);
    const scope = url.searchParams.get('scope') || 'day';
    const force = url.searchParams.get('force') === 'true';
    const reg = await getOrSynthesizeRegister(shopId, dateParam);
    if (!reg) return jsonResponse({ error: 'Offline cache not ready.' }, 503);

    const existing = reg.allProducts.find((p) => p.id === productId);
    if (!existing) return jsonResponse({ error: 'Product not found in cache.' }, 404);
    if (scope === 'product' && existing.hasPastHistory && !force) {
      return jsonResponse({ error: 'Past records exist — protected from delete.' }, 403);
    }

    const nextReg = structuredClone(reg);
    let deletedScope: 'day' | 'product' = scope === 'product' ? 'product' : 'day';
    if (deletedScope === 'product' || !existing.hasPastHistory) {
      deletedScope = 'product';
      nextReg.allProducts = nextReg.allProducts.filter((p) => p.id !== productId);
      nextReg.rows = nextReg.rows.filter((r) => r.productId !== productId);
      const updatedReg = recalculateRegister(nextReg);
      await putRegisterCache(shopId, dateParam, updatedReg);
      await syncProductAcrossCachedDates(shopId, dateParam, (r) => {
        r.allProducts = r.allProducts.filter((p) => p.id !== productId);
        r.rows = r.rows.filter((x) => x.productId !== productId);
        return recalculateRegister(r);
      });
      await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
    } else {
      const row = nextReg.rows.find((r) => r.productId === productId);
      let adjStock = existing.currentStock;
      if (row) {
        adjStock = Math.max(0, round2(existing.currentStock - row.purchasedQty + row.soldQty));
        row.purchasedQty = 0;
        row.soldQty = 0;
        row.totalCost = 0;
        row.totalSelling = 0;
        row.profit = 0;
        row.udhaarQty = 0;
        row.udhaarAmount = 0;
        row.currentStock = adjStock;
        nextReg.allProducts = nextReg.allProducts.map((p) =>
          p.id === productId ? { ...p, currentStock: adjStock } : p
        );
      }
      const updatedReg = recalculateRegister(nextReg);
      await putRegisterCache(shopId, dateParam, updatedReg);
      await syncProductAcrossCachedDates(shopId, dateParam, (r) => {
        r.allProducts = r.allProducts.map((p) =>
          p.id === productId ? { ...p, currentStock: adjStock } : p
        );
        const otherRow = r.rows.find((x) => x.productId === productId);
        if (otherRow) otherRow.currentStock = adjStock;
        return recalculateRegister(r);
      });
      await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
    }

    await enqueueSyncItem({
      shopId,
      method: 'DELETE',
      path: rawPathWithQuery,
      body: null,
      label: `Delete: ${existing.nameEn}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);

    return jsonResponse({ ok: true, offline: true, tenantId: shopId, deletedScope });
  }

  // 4. RECORD SALE: POST /api/shop/sales
  if (method === 'POST' && pathname === '/api/shop/sales') {
    const reg = await getOrSynthesizeRegister(shopId, dateParam);
    if (!reg) return jsonResponse({ error: 'Offline cache not ready.' }, 503);

    const productId = String(body?.productId ?? '').trim();
    const isCredit = Boolean(body?.isCredit);
    const product = reg.allProducts.find((p) => p.id === productId);
    if (!product) return jsonResponse({ error: 'Product not found in cache.' }, 404);

    const rawQty =
      body?.quantity !== undefined && body?.quantity !== '' && body?.quantity !== null
        ? Number(body.quantity)
        : null;
    const rawAmt =
      body?.amount !== undefined && body?.amount !== '' && body?.amount !== null
        ? Number(body.amount)
        : null;
    const isAmountMode = rawAmt !== null;
    const sellingRate =
      body?.sellingRate !== undefined && body?.sellingRate !== '' && body?.sellingRate !== null
        ? Number(body.sellingRate)
        : product.sellingRate;

    if (isAmountMode && sellingRate <= 0) {
      return jsonResponse({ error: 'Selling rate must be greater than 0 to sell by amount.' }, 400);
    }

    const exactQty = isAmountMode ? rawAmt! / sellingRate : rawQty!;
    const quantity = Math.round((exactQty + Number.EPSILON) * 1000) / 1000;
    if (!quantity || quantity <= 0) {
      return jsonResponse({ error: 'Enter a valid quantity or amount.' }, 400);
    }
    if (product.currentStock < quantity) {
      return jsonResponse(
        { error: `Not enough stock! Available: ${product.currentStock} ${product.unit}.` },
        400
      );
    }

    const totalCost = round2(exactQty * product.purchaseRate);
    const totalSelling = isAmountMode ? round2(rawAmt!) : round2(exactQty * sellingRate);
    const profit = round2(totalSelling - totalCost);
    const newStock = round2(product.currentStock - quantity);

    const nextReg = structuredClone(reg);
    nextReg.allProducts = nextReg.allProducts.map((p) =>
      p.id === productId ? { ...p, currentStock: newStock, sellingRate: round2(sellingRate) } : p
    );
    let row = nextReg.rows.find((r) => r.productId === productId);
    if (!row) {
      row = {
        shopId,
        productId,
        date: dateParam,
        nameEn: product.nameEn,
        nameUr: product.nameUr,
        unit: product.unit,
        purchasedQty: 0,
        soldQty: 0,
        purchaseRate: product.purchaseRate,
        sellingRate: round2(sellingRate),
        totalCost: 0,
        totalSelling: 0,
        profit: 0,
        marginPct:
          product.purchaseRate > 0
            ? round2(((sellingRate - product.purchaseRate) / product.purchaseRate) * 100)
            : 0,
        currentStock: newStock,
        lowStockAlert: product.lowStockAlert,
        udhaarQty: 0,
        udhaarAmount: 0,
      };
      nextReg.rows.push(row);
    }
    row.soldQty = round2(row.soldQty + quantity);
    row.currentStock = newStock;
    row.sellingRate = round2(sellingRate);
    // Match server shop-register-service.ts: keep row.totalCost as purchase cost if purchased today
    if (row.purchasedQty === 0) {
      row.totalCost = round2(row.totalCost + totalCost);
    }
    row.marginPct =
      row.purchaseRate > 0
        ? round2(((row.sellingRate - row.purchaseRate) / row.purchaseRate) * 100)
        : 0;
    if (isCredit) {
      row.udhaarQty = round2((row.udhaarQty ?? 0) + quantity);
      row.udhaarAmount = round2((row.udhaarAmount ?? 0) + totalSelling);
    } else {
      row.totalSelling = round2(row.totalSelling + totalSelling);
      row.profit = round2(row.profit + profit);
    }

    const updatedReg = recalculateRegister(nextReg);
    await putRegisterCache(shopId, dateParam, updatedReg);
    await syncProductAcrossCachedDates(shopId, dateParam, (r) => {
      r.allProducts = r.allProducts.map((p) =>
        p.id === productId ? { ...p, currentStock: newStock, sellingRate: round2(sellingRate) } : p
      );
      const otherRow = r.rows.find((x) => x.productId === productId);
      if (otherRow) otherRow.currentStock = newStock;
      return recalculateRegister(r);
    });
    await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);

    // Mirror offline Udhaar sale into Khata Customers cache so it appears immediately offline
    let offlineCustomerId: string | null = null;
    if (isCredit) {
      const custState = await loadOfflineCustomers(shopId);
      const custId = makeTempId('cust');
      const txId = makeTempId('ctx');
      offlineCustomerId = custId;
      const creditNote = String(body?.notes ?? '').trim();
      const txNote = creditNote || `Udhaar sale (${quantity} ${product.unit} ${product.nameEn})`;
      custState.customers.unshift({
        id: custId,
        shopId,
        name: '',
        phone: null,
        cnic: null,
        city: null,
        address: null,
        creditLimit: null,
        openingBalance: 0,
        notes: creditNote || `Auto-created from Udhaar sale (${product.nameEn})`,
        totalCredit: totalSelling,
        totalPaid: 0,
        balanceDue: totalSelling,
        overLimit: false,
        txCount: 1,
        transactions: [
          {
            id: txId,
            type: 'CREDIT',
            amount: totalSelling,
            entryDate: dateParam,
            referenceNo: null,
            notes: txNote,
            createdAt: new Date().toISOString(),
          },
        ],
      });
      await saveOfflineCustomers(shopId, recalculateCustomerSummary(custState));
    }

    // Mirror offline sale (grouped by transactionId) into History cache
    const saleTxnId = sanitizeTxnId(body?.transactionId) || generateTxnId(dateParam);
    const saleNoteRaw = body?.notes ? String(body.notes).trim() : null;
    await appendOfflineHistorySale(shopId, {
      txnId: saleTxnId,
      isCredit,
      entryDate: dateParam,
      note: saleNoteRaw,
      item: {
        productId: product.id,
        rawQty: quantity,
        unit: product.unit,
        sellingRate: round2(sellingRate),
        name: product.nameEn,
        nameUr: product.nameUr ?? null,
        qtyLabel: `${formatQty(quantity)} ${product.unit}`,
        rateLabel: `@ ${formatNum(round2(sellingRate))}`,
        amount: totalSelling,
      },
    });

    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body: { ...(body || {}), transactionId: saleTxnId },
      tempId: offlineCustomerId,
      tempKind: offlineCustomerId ? 'customer' : null,
      label: `Sale${isCredit ? ' (Udhaar)' : ''}: ${product.nameEn}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);

    return jsonResponse(
      {
        ok: true,
        offline: true,
        tenantId: shopId,
        isCredit,
        transactionId: saleTxnId,
        customerId: offlineCustomerId,
        sale: {
          productId,
          nameEn: product.nameEn,
          nameUr: product.nameUr,
          unit: product.unit,
          quantity,
          sellingRate: round2(sellingRate),
          totalSelling,
          currentStock: newStock,
        },
      },
      201
    );
  }

  // 5. RECORD PURCHASE / RESTOCK: POST /api/shop/purchases
  if (method === 'POST' && pathname === '/api/shop/purchases') {
    const reg = await getOrSynthesizeRegister(shopId, dateParam);
    if (!reg) return jsonResponse({ error: 'Offline cache not ready.' }, 503);

    const productId = String(body?.productId ?? '').trim();
    const quantity = Number(body?.quantity ?? 0);
    const product = reg.allProducts.find((p) => p.id === productId);
    if (!product || quantity <= 0) {
      return jsonResponse({ error: 'Select a product and valid quantity.' }, 400);
    }
    const purchaseRate =
      body?.purchaseRate !== undefined && body?.purchaseRate !== ''
        ? Number(body.purchaseRate)
        : product.purchaseRate;
    const sellingRate =
      body?.sellingRate !== undefined && body?.sellingRate !== ''
        ? Number(body.sellingRate)
        : product.sellingRate;
    const newStock = round2(product.currentStock + quantity);

    const nextReg = structuredClone(reg);
    nextReg.allProducts = nextReg.allProducts.map((p) =>
      p.id === productId
        ? { ...p, currentStock: newStock, purchaseRate: round2(purchaseRate), sellingRate: round2(sellingRate) }
        : p
    );
    let row = nextReg.rows.find((r) => r.productId === productId);
    if (!row) {
      row = {
        shopId,
        productId,
        date: dateParam,
        nameEn: product.nameEn,
        nameUr: product.nameUr,
        unit: product.unit,
        purchasedQty: 0,
        soldQty: 0,
        purchaseRate: round2(purchaseRate),
        sellingRate: round2(sellingRate),
        totalCost: 0,
        totalSelling: 0,
        profit: 0,
        marginPct: purchaseRate > 0 ? round2(((sellingRate - purchaseRate) / purchaseRate) * 100) : 0,
        currentStock: newStock,
        lowStockAlert: product.lowStockAlert,
      };
      nextReg.rows.push(row);
    }
    const hadPurchase = row.purchasedQty > 0;
    row.purchasedQty = round2(row.purchasedQty + quantity);
    row.purchaseRate = round2(purchaseRate);
    row.sellingRate = round2(sellingRate);
    // Match server: once a row has purchases today, row.totalCost represents purchase cost
    row.totalCost = hadPurchase
      ? round2(row.totalCost + quantity * purchaseRate)
      : round2(quantity * purchaseRate);
    row.currentStock = newStock;
    row.marginPct =
      purchaseRate > 0 ? round2(((sellingRate - purchaseRate) / purchaseRate) * 100) : 0;

    const updatedReg = recalculateRegister(nextReg);
    await putRegisterCache(shopId, dateParam, updatedReg);
    await syncProductAcrossCachedDates(shopId, dateParam, (r) => {
      r.allProducts = r.allProducts.map((p) =>
        p.id === productId
          ? { ...p, currentStock: newStock, purchaseRate: round2(purchaseRate), sellingRate: round2(sellingRate) }
          : p
      );
      const otherRow = r.rows.find((x) => x.productId === productId);
      if (otherRow) otherRow.currentStock = newStock;
      return recalculateRegister(r);
    });
    await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body,
      label: `Purchase: ${product.nameEn}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);

    return jsonResponse({ ok: true, offline: true, tenantId: shopId }, 201);
  }

  // 6. ADD EXPENSE: POST /api/shop/expenses
  if (method === 'POST' && pathname === '/api/shop/expenses') {
    const reg = await getOrSynthesizeRegister(shopId, dateParam);
    if (!reg) return jsonResponse({ error: 'Offline cache not ready.' }, 503);

    const title = String(body?.title ?? '').trim() || 'Daily Expense';
    const amount = Number(body?.amount ?? 0);
    if (amount <= 0) return jsonResponse({ error: 'Amount must be greater than 0.' }, 400);

    const tempId = makeTempId('exp');
    const nextReg = structuredClone(reg);
    nextReg.todayDetails.expenses.push({
      id: tempId,
      shopId,
      title,
      amount: round2(amount),
    });

    await putRegisterCache(shopId, dateParam, recalculateRegister(nextReg));
    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body,
      tempId,
      tempKind: 'expense',
      label: `Expense: ${title}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);

    return jsonResponse(
      { ok: true, offline: true, tenantId: shopId, expense: { id: tempId, title, amount: round2(amount) } },
      201
    );
  }

  // 7. DELETE EXPENSE: DELETE /api/shop/expenses/:expenseId
  const expMatch = pathname.match(/^\/api\/shop\/expenses\/([^/]+)$/);
  if (method === 'DELETE' && expMatch) {
    const expenseId = decodeURIComponent(expMatch[1]);
    const all = await getAllRegisterCacheForShop(shopId);
    for (const entry of all) {
      if (entry.data.todayDetails.expenses.some((e) => e.id === expenseId)) {
        const nextReg = structuredClone(entry.data);
        nextReg.todayDetails.expenses = nextReg.todayDetails.expenses.filter(
          (e) => e.id !== expenseId
        );
        await putRegisterCache(shopId, entry.date, recalculateRegister(nextReg));
      }
    }

    await enqueueSyncItem({
      shopId,
      method: 'DELETE',
      path: rawPathWithQuery,
      body: null,
      label: 'Delete Expense',
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);

    return jsonResponse({ ok: true, offline: true, tenantId: shopId });
  }

  // 8. CREATE CUSTOMER: POST /api/shop/customers
  if (method === 'POST' && pathname === '/api/shop/customers') {
    const name = String(body?.name ?? '').trim();
    if (!name) return jsonResponse({ error: 'Customer name is required.' }, 400);
    const openingBalance = round2(Number(body?.openingBalance ?? 0));
    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      return jsonResponse({ error: 'Opening balance must be a non-negative number.' }, 400);
    }
    const rawLimit = body?.creditLimit;
    const creditLimit =
      rawLimit !== undefined && rawLimit !== null && String(rawLimit).trim() !== ''
        ? round2(Number(rawLimit))
        : null;

    const custId = makeTempId('cust');
    const newCustomer: OfflineCustomerRow = {
      id: custId,
      shopId,
      name,
      phone: String(body?.phone ?? '').trim() || null,
      cnic: String(body?.cnic ?? '').trim() || null,
      city: String(body?.city ?? '').trim() || null,
      address: String(body?.address ?? '').trim() || null,
      creditLimit,
      openingBalance,
      notes: String(body?.notes ?? '').trim() || null,
      totalCredit: 0,
      totalPaid: 0,
      balanceDue: openingBalance,
      overLimit: creditLimit !== null && creditLimit > 0 && openingBalance > creditLimit,
      txCount: 0,
      transactions: [],
    };

    const state = await loadOfflineCustomers(shopId);
    state.customers.unshift(newCustomer);
    // Track added opening balance in lifetime credit total
    state.summary.totalCreditGiven = round2(state.summary.totalCreditGiven + openingBalance);
    await saveOfflineCustomers(shopId, recalculateCustomerSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body,
      tempId: custId,
      tempKind: 'customer',
      label: `Add Customer: ${name}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true, customer: newCustomer }, 201);
  }

  // 9. UPDATE CUSTOMER: PATCH /api/shop/customers/:customerId
  const custMatch = pathname.match(/^\/api\/shop\/customers\/([^/]+)$/);
  if (method === 'PATCH' && custMatch) {
    const customerId = decodeURIComponent(custMatch[1]);
    const state = await loadOfflineCustomers(shopId);
    const existing = state.customers.find((c) => c.id === customerId);
    if (!existing) return jsonResponse({ error: 'Customer not found in cache.' }, 404);

    const name = body?.name !== undefined ? String(body.name).trim() : existing.name;
    if (!name) return jsonResponse({ error: 'Customer name cannot be empty.' }, 400);

    const prevOpening = existing.openingBalance;
    const openingBalance =
      body?.openingBalance !== undefined ? round2(Number(body.openingBalance)) : existing.openingBalance;
    let creditLimit = existing.creditLimit;
    if (body?.creditLimit !== undefined) {
      creditLimit =
        body.creditLimit === null || String(body.creditLimit).trim() === ''
          ? null
          : round2(Number(body.creditLimit));
    }

    existing.name = name;
    if (body?.phone !== undefined) existing.phone = String(body.phone).trim() || null;
    if (body?.cnic !== undefined) existing.cnic = String(body.cnic).trim() || null;
    if (body?.city !== undefined) existing.city = String(body.city).trim() || null;
    if (body?.address !== undefined) existing.address = String(body.address).trim() || null;
    if (body?.notes !== undefined) existing.notes = String(body.notes).trim() || null;
    existing.creditLimit = creditLimit;
    existing.openingBalance = openingBalance;
    existing.balanceDue = round2(openingBalance + existing.totalCredit - existing.totalPaid);
    existing.overLimit =
      creditLimit !== null && creditLimit > 0 && existing.balanceDue > creditLimit;

    state.summary.totalCreditGiven = round2(
      Math.max(0, state.summary.totalCreditGiven + (openingBalance - prevOpening))
    );
    await saveOfflineCustomers(shopId, recalculateCustomerSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'PATCH',
      path: rawPathWithQuery,
      body,
      label: `Edit Customer: ${name}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true, customer: existing });
  }

  // 10. DELETE CUSTOMER: DELETE /api/shop/customers/:customerId
  if (method === 'DELETE' && custMatch) {
    const customerId = decodeURIComponent(custMatch[1]);
    const state = await loadOfflineCustomers(shopId);
    const target = state.customers.find((c) => c.id === customerId);
    state.customers = state.customers.filter((c) => c.id !== customerId);
    if (target) {
      state.summary.totalCreditGiven = round2(
        Math.max(0, state.summary.totalCreditGiven - target.openingBalance - target.totalCredit)
      );
      state.summary.totalRecovered = round2(
        Math.max(0, state.summary.totalRecovered - target.totalPaid)
      );
    }
    await saveOfflineCustomers(shopId, recalculateCustomerSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'DELETE',
      path: rawPathWithQuery,
      body: null,
      label: `Delete Customer${target?.name ? `: ${target.name}` : ''}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true });
  }

  // 11. ADD CUSTOMER TX (CREDIT / PAYMENT): POST /api/shop/customers/:customerId/transactions
  const custTxMatch = pathname.match(/^\/api\/shop\/customers\/([^/]+)\/transactions$/);
  if (method === 'POST' && custTxMatch) {
    const customerId = decodeURIComponent(custTxMatch[1]);
    const state = await loadOfflineCustomers(shopId);
    const customer = state.customers.find((c) => c.id === customerId);
    if (!customer) return jsonResponse({ error: 'Customer not found in cache.' }, 404);

    const type: 'CREDIT' | 'PAYMENT' = body?.type === 'PAYMENT' ? 'PAYMENT' : 'CREDIT';
    const amount = round2(Number(body?.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      return jsonResponse({ error: 'Amount must be greater than 0.' }, 400);
    }
    const entryDate = String(body?.entryDate ?? '').trim() || getTodayPktIso();
    const txId = makeTempId('ctx');
    const tx: OfflineCustomerTx = {
      id: txId,
      type,
      amount,
      entryDate,
      referenceNo: String(body?.referenceNo ?? '').trim() || null,
      notes: String(body?.notes ?? '').trim() || null,
      createdAt: new Date().toISOString(),
    };

    customer.transactions.unshift(tx);
    customer.txCount = customer.transactions.length;
    customer.totalCredit = round2(
      customer.transactions.filter((t) => t.type === 'CREDIT').reduce((s, t) => s + t.amount, 0)
    );
    customer.totalPaid = round2(
      customer.transactions.filter((t) => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0)
    );
    customer.balanceDue = round2(customer.openingBalance + customer.totalCredit - customer.totalPaid);
    customer.overLimit =
      customer.creditLimit !== null &&
      customer.creditLimit > 0 &&
      customer.balanceDue > customer.creditLimit;

    if (type === 'CREDIT') {
      state.summary.totalCreditGiven = round2(state.summary.totalCreditGiven + amount);
    } else {
      state.summary.totalRecovered = round2(state.summary.totalRecovered + amount);
      // Mirror server: Khata payment received goes straight into Today's Sale!
      const reg = await getRegisterCache(shopId, entryDate);
      if (reg) {
        const nextReg = structuredClone(reg);
        nextReg.kpis.todayKhataPayments = round2((nextReg.kpis.todayKhataPayments ?? 0) + amount);
        const updatedReg = recalculateRegister(nextReg);
        await putRegisterCache(shopId, entryDate, updatedReg);
        await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
      }
    }

    let autoCleared = false;
    if (type === 'PAYMENT' && customer.balanceDue <= 0) {
      state.customers = state.customers.filter((c) => c.id !== customerId);
      autoCleared = true;
    }

    await saveOfflineCustomers(shopId, recalculateCustomerSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body,
      tempId: txId,
      tempKind: 'customerTx',
      label: `${type === 'PAYMENT' ? 'Khata Payment' : 'Give Udhaar'}: ${customer.name || 'Customer'}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, entryDate);
    return jsonResponse(
      { ok: true, offline: true, transaction: tx, balanceDue: customer.balanceDue, autoCleared },
      201
    );
  }

  // 12. DELETE CUSTOMER TX: DELETE /api/shop/customers/:customerId/transactions?txId=...
  if (method === 'DELETE' && custTxMatch) {
    const customerId = decodeURIComponent(custTxMatch[1]);
    const txId = url.searchParams.get('txId') || '';
    if (!txId) return jsonResponse({ error: 'txId is required.' }, 400);

    const state = await loadOfflineCustomers(shopId);
    const customer = state.customers.find((c) => c.id === customerId);
    if (customer) {
      const removed = customer.transactions.find((t) => t.id === txId);
      customer.transactions = customer.transactions.filter((t) => t.id !== txId);
      customer.txCount = customer.transactions.length;
      customer.totalCredit = round2(
        customer.transactions.filter((t) => t.type === 'CREDIT').reduce((s, t) => s + t.amount, 0)
      );
      customer.totalPaid = round2(
        customer.transactions.filter((t) => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0)
      );
      customer.balanceDue = round2(
        customer.openingBalance + customer.totalCredit - customer.totalPaid
      );
      customer.overLimit =
        customer.creditLimit !== null &&
        customer.creditLimit > 0 &&
        customer.balanceDue > customer.creditLimit;

      if (removed) {
        if (removed.type === 'CREDIT') {
          state.summary.totalCreditGiven = round2(
            Math.max(0, state.summary.totalCreditGiven - removed.amount)
          );
        } else {
          state.summary.totalRecovered = round2(
            Math.max(0, state.summary.totalRecovered - removed.amount)
          );
          const reg = await getRegisterCache(shopId, removed.entryDate);
          if (reg) {
            const nextReg = structuredClone(reg);
            nextReg.kpis.todayKhataPayments = round2(
              Math.max(0, (nextReg.kpis.todayKhataPayments ?? 0) - removed.amount)
            );
            const updatedReg = recalculateRegister(nextReg);
            await putRegisterCache(shopId, removed.entryDate, updatedReg);
            await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
          }
        }
      }
      await saveOfflineCustomers(shopId, recalculateCustomerSummary(state));
    }

    await enqueueSyncItem({
      shopId,
      method: 'DELETE',
      path: rawPathWithQuery,
      body: null,
      label: 'Delete Khata Entry',
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true });
  }

  // 12b. CREATE VENDOR: POST /api/shop/vendors
  if (method === 'POST' && pathname === '/api/shop/vendors') {
    const name = String(body?.name ?? '').trim();
    if (!name) return jsonResponse({ error: 'Vendor name is required.' }, 400);
    const openingBalance = round2(Number(body?.openingBalance ?? 0));
    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      return jsonResponse({ error: 'Opening balance must be a non-negative number.' }, 400);
    }

    const vendorId = makeTempId('vend');
    const newVendor: OfflineVendorRow = {
      id: vendorId,
      shopId,
      name,
      companyName: String(body?.companyName ?? '').trim() || null,
      phone: String(body?.phone ?? '').trim() || null,
      city: String(body?.city ?? '').trim() || null,
      address: String(body?.address ?? '').trim() || null,
      category: String(body?.category ?? '').trim() || null,
      openingBalance,
      notes: String(body?.notes ?? '').trim() || null,
      totalPurchased: 0,
      totalPaid: 0,
      balanceDue: openingBalance,
      txCount: 0,
      transactions: [],
    };

    const state = await loadOfflineVendors(shopId);
    state.vendors.unshift(newVendor);
    await saveOfflineVendors(shopId, recalculateVendorSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body,
      tempId: vendorId,
      tempKind: 'vendor',
      label: `Add Vendor: ${name}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true, vendor: newVendor }, 201);
  }

  // 12c. UPDATE VENDOR: PATCH /api/shop/vendors/:vendorId
  const vendMatch = pathname.match(/^\/api\/shop\/vendors\/([^/]+)$/);
  if (method === 'PATCH' && vendMatch) {
    const vendorId = decodeURIComponent(vendMatch[1]);
    const state = await loadOfflineVendors(shopId);
    const existing = state.vendors.find((v) => v.id === vendorId);
    if (!existing) return jsonResponse({ error: 'Vendor not found in cache.' }, 404);

    const name = body?.name !== undefined ? String(body.name).trim() : existing.name;
    if (!name) return jsonResponse({ error: 'Vendor name cannot be empty.' }, 400);

    const openingBalance =
      body?.openingBalance !== undefined
        ? round2(Number(body.openingBalance))
        : existing.openingBalance;
    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      return jsonResponse({ error: 'Invalid opening balance.' }, 400);
    }

    existing.name = name;
    if (body?.companyName !== undefined) existing.companyName = String(body.companyName).trim() || null;
    if (body?.phone !== undefined) existing.phone = String(body.phone).trim() || null;
    if (body?.city !== undefined) existing.city = String(body.city).trim() || null;
    if (body?.address !== undefined) existing.address = String(body.address).trim() || null;
    if (body?.category !== undefined) existing.category = String(body.category).trim() || null;
    if (body?.notes !== undefined) existing.notes = String(body.notes).trim() || null;
    existing.openingBalance = openingBalance;
    existing.balanceDue = round2(openingBalance + existing.totalPurchased - existing.totalPaid);

    await saveOfflineVendors(shopId, recalculateVendorSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'PATCH',
      path: rawPathWithQuery,
      body,
      label: `Edit Vendor: ${name}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true, vendor: existing });
  }

  // 12d. DELETE VENDOR: DELETE /api/shop/vendors/:vendorId
  if (method === 'DELETE' && vendMatch) {
    const vendorId = decodeURIComponent(vendMatch[1]);
    const state = await loadOfflineVendors(shopId);
    const target = state.vendors.find((v) => v.id === vendorId);
    state.vendors = state.vendors.filter((v) => v.id !== vendorId);
    await saveOfflineVendors(shopId, recalculateVendorSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'DELETE',
      path: rawPathWithQuery,
      body: null,
      label: `Delete Vendor${target?.name ? `: ${target.name}` : ''}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true });
  }

  // 12e. ADD VENDOR TX (PURCHASE / PAYMENT): POST /api/shop/vendors/:vendorId/transactions
  const vendTxMatch = pathname.match(/^\/api\/shop\/vendors\/([^/]+)\/transactions$/);
  if (method === 'POST' && vendTxMatch) {
    const vendorId = decodeURIComponent(vendTxMatch[1]);
    const state = await loadOfflineVendors(shopId);
    const vendor = state.vendors.find((v) => v.id === vendorId);
    if (!vendor) return jsonResponse({ error: 'Vendor not found in cache.' }, 404);

    const type: 'PURCHASE' | 'PAYMENT' = body?.type === 'PAYMENT' ? 'PAYMENT' : 'PURCHASE';
    const amount = round2(Number(body?.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      return jsonResponse({ error: 'Amount must be greater than 0.' }, 400);
    }
    const entryDate = String(body?.entryDate ?? '').trim() || getTodayPktIso();
    const txId = makeTempId('vtx');
    const tx: OfflineVendorTx = {
      id: txId,
      type,
      amount,
      entryDate,
      referenceNo: String(body?.referenceNo ?? '').trim() || null,
      notes: String(body?.notes ?? '').trim() || null,
      createdAt: new Date().toISOString(),
    };

    vendor.transactions.unshift(tx);
    vendor.transactions.sort((a, b) => {
      if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
      return b.createdAt.localeCompare(a.createdAt);
    });
    vendor.txCount = vendor.transactions.length;
    vendor.totalPurchased = round2(
      vendor.transactions.filter((t) => t.type === 'PURCHASE').reduce((s, t) => s + t.amount, 0)
    );
    vendor.totalPaid = round2(
      vendor.transactions.filter((t) => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0)
    );
    vendor.balanceDue = round2(vendor.openingBalance + vendor.totalPurchased - vendor.totalPaid);

    await saveOfflineVendors(shopId, recalculateVendorSummary(state));

    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body,
      tempId: txId,
      tempKind: 'vendorTx',
      label: `${type === 'PAYMENT' ? 'Vendor Payment' : 'Vendor Purchase'}: ${vendor.name}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, entryDate);
    return jsonResponse({ ok: true, offline: true, transaction: tx }, 201);
  }

  // 12f. DELETE VENDOR TX: DELETE /api/shop/vendors/:vendorId/transactions?txId=...
  if (method === 'DELETE' && vendTxMatch) {
    const vendorId = decodeURIComponent(vendTxMatch[1]);
    const txId = url.searchParams.get('txId') || '';
    if (!txId) return jsonResponse({ error: 'txId is required.' }, 400);

    const state = await loadOfflineVendors(shopId);
    const vendor = state.vendors.find((v) => v.id === vendorId);
    if (vendor) {
      vendor.transactions = vendor.transactions.filter((t) => t.id !== txId);
      vendor.txCount = vendor.transactions.length;
      vendor.totalPurchased = round2(
        vendor.transactions.filter((t) => t.type === 'PURCHASE').reduce((s, t) => s + t.amount, 0)
      );
      vendor.totalPaid = round2(
        vendor.transactions.filter((t) => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0)
      );
      vendor.balanceDue = round2(vendor.openingBalance + vendor.totalPurchased - vendor.totalPaid);
      await saveOfflineVendors(shopId, recalculateVendorSummary(state));
    }

    await enqueueSyncItem({
      shopId,
      method: 'DELETE',
      path: rawPathWithQuery,
      body: null,
      label: 'Delete Vendor Entry',
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, dateParam);
    return jsonResponse({ ok: true, offline: true });
  }

  // 13. OFFLINE SALE RETURN: POST /api/shop/history/return (FULL_TXN or single ITEM partial/full)
  if (method === 'POST' && pathname === '/api/shop/history/return') {
    const mode = body?.mode === 'ITEM' ? 'ITEM' : 'FULL_TXN';
    const txnId = String(body?.txnId ?? '').trim();
    const saleIdParam = body?.saleId ? String(body.saleId).trim() : '';
    const productIdParam = body?.productId ? String(body.productId).trim() : '';
    const requestedQty =
      body?.returnQty !== undefined && body?.returnQty !== null && body?.returnQty !== ''
        ? Number(body.returnQty)
        : null;

    const entryDateParam =
      typeof body?.entryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.entryDate)
        ? body.entryDate
        : null;
    const historyState = await loadOfflineHistory(shopId);
    const entryIdx = historyState.entries.findIndex(
      (e) =>
        e.category === 'SALE' &&
        e.txnId === txnId &&
        (!entryDateParam || e.entryDate === entryDateParam)
    );
    const entry = entryIdx >= 0 ? historyState.entries[entryIdx] : null;
    if (!entry) {
      return jsonResponse(
        { error: 'Transaction not found in offline cache (maybe already returned).' },
        404
      );
    }

    const isCredit = entry.subType === 'KHATA_SALE';
    const entryDate = entry.entryDate || dateParam;

    // Helper: restore stock & reduce sold metrics in registerCache + sync across cached dates
    const applyRegisterReturn = async (
      itemsToReverse: Array<{
        productId?: string;
        name: string;
        qty: number;
        amount: number;
      }>
    ) => {
      const reg = await getRegisterCache(shopId, entryDate);
      if (!reg) return;
      const nextReg = structuredClone(reg);
      const stockUpdates = new Map<string, number>();

      for (const rev of itemsToReverse) {
        const prod = nextReg.allProducts.find(
          (p) =>
            (rev.productId && p.id === rev.productId) ||
            p.nameEn.toLowerCase() === rev.name.toLowerCase()
        );
        if (!prod) continue;
        const nextStock = round2(prod.currentStock + rev.qty);
        prod.currentStock = nextStock;
        stockUpdates.set(prod.id, nextStock);

        const row = nextReg.rows.find((r) => r.productId === prod.id);
        if (row) {
          row.soldQty = round2(Math.max(0, row.soldQty - rev.qty));
          row.currentStock = nextStock;
          const returnCost = round2(rev.qty * prod.purchaseRate);
          if (row.purchasedQty === 0) {
            row.totalCost = round2(Math.max(0, row.totalCost - returnCost));
          }
          if (isCredit) {
            row.udhaarQty = round2(Math.max(0, (row.udhaarQty ?? 0) - rev.qty));
            row.udhaarAmount = round2(Math.max(0, (row.udhaarAmount ?? 0) - rev.amount));
          } else {
            row.totalSelling = round2(Math.max(0, row.totalSelling - rev.amount));
            const returnProfit = round2(rev.amount - returnCost);
            row.profit = round2(Math.max(0, row.profit - returnProfit));
          }
        }
      }

      const updatedReg = recalculateRegister(nextReg);
      await putRegisterCache(shopId, entryDate, updatedReg);
      if (stockUpdates.size > 0) {
        await syncProductAcrossCachedDates(shopId, entryDate, (r) => {
          r.allProducts = r.allProducts.map((p) =>
            stockUpdates.has(p.id) ? { ...p, currentStock: stockUpdates.get(p.id)! } : p
          );
          for (const row of r.rows) {
            if (stockUpdates.has(row.productId)) {
              row.currentStock = stockUpdates.get(row.productId)!;
            }
          }
          return recalculateRegister(r);
        });
      }
      await syncWeeklySummaryPointAcrossDates(shopId, updatedReg);
    };

    // Helper: adjust/remove linked Khata customer credit entry offline
    const applyKhataReturn = async (refundAmt: number) => {
      if (!isCredit) return;
      const custState = await loadOfflineCustomers(shopId);
      let changed = false;
      for (let i = custState.customers.length - 1; i >= 0; i--) {
        const cust = custState.customers[i];
        const txIdx = cust.transactions.findIndex(
          (t) =>
            t.type === 'CREDIT' &&
            ((t.notes || '').includes(txnId) ||
              (t.entryDate === entryDate && Math.abs(t.amount - refundAmt) < 0.01))
        );
        if (txIdx < 0) continue;
        const tx = cust.transactions[txIdx];
        const nextAmt = round2(tx.amount - refundAmt);
        if (nextAmt <= 0.01) {
          cust.transactions.splice(txIdx, 1);
        } else {
          tx.amount = nextAmt;
        }
        cust.txCount = cust.transactions.length;
        cust.totalCredit = round2(
          cust.transactions.filter((t) => t.type === 'CREDIT').reduce((s, t) => s + t.amount, 0)
        );
        cust.totalPaid = round2(
          cust.transactions.filter((t) => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0)
        );
        cust.balanceDue = round2(cust.openingBalance + cust.totalCredit - cust.totalPaid);
        custState.summary.totalCreditGiven = round2(
          Math.max(0, custState.summary.totalCreditGiven - refundAmt)
        );
        if (!cust.name.trim() && cust.openingBalance === 0 && cust.transactions.length === 0) {
          custState.customers.splice(i, 1);
        }
        changed = true;
        break;
      }
      if (changed) {
        await saveOfflineCustomers(shopId, recalculateCustomerSummary(custState));
      }
    };

    if (mode === 'ITEM') {
      const itemIdx = entry.items.findIndex(
        (it) =>
          (saleIdParam && it.saleId === saleIdParam) ||
          (productIdParam && it.productId === productIdParam)
      );
      if (itemIdx < 0) {
        return jsonResponse({ error: 'Item not found in this offline bill.' }, 404);
      }
      const item = entry.items[itemIdx];
      const origQty = item.rawQty ?? 1;
      const sellingRate = item.sellingRate ?? (origQty > 0 ? item.amount / origQty : 0);
      const qtyToReturn =
        requestedQty !== null && Number.isFinite(requestedQty)
          ? Math.round((requestedQty + Number.EPSILON) * 1000) / 1000
          : origQty;
      if (!Number.isFinite(qtyToReturn) || qtyToReturn <= 0 || qtyToReturn > origQty + 0.0001) {
        return jsonResponse({ error: 'Invalid return quantity.' }, 400);
      }
      const isFullLine = qtyToReturn >= origQty - 0.0001;
      const actualReturnQty = isFullLine ? origQty : qtyToReturn;
      const returnAmount = isFullLine
        ? round2(item.amount)
        : round2(actualReturnQty * sellingRate);

      await applyRegisterReturn([
        {
          productId: item.productId,
          name: item.name,
          qty: actualReturnQty,
          amount: returnAmount,
        },
      ]);
      await applyKhataReturn(returnAmount);

      if (isFullLine) {
        entry.items.splice(itemIdx, 1);
      } else {
        const nextQty = round2(origQty - actualReturnQty);
        item.rawQty = nextQty;
        item.qtyLabel = `${formatQty(nextQty)} ${item.unit || 'Pcs'}`;
        item.amount = round2(Math.max(0, item.amount - returnAmount));
      }

      if (entry.items.length === 0) {
        historyState.entries.splice(entryIdx, 1);
      } else {
        entry.totalAmount = round2(entry.items.reduce((s, it) => s + it.amount, 0));
        entry.subtitle = `${entry.items.length} ${entry.items.length === 1 ? 'item' : 'items'}`;
        entry.title =
          entry.items.length === 1
            ? entry.items[0].name
            : entry.items.length === 2
            ? `${entry.items[0].name} + ${entry.items[1].name}`
            : `${entry.items[0].name}, ${entry.items[1].name} +${entry.items.length - 2} more`;
      }

      historyState.summary = recomputeHistorySummary(historyState.entries);
      await putGenericCache('reportsCache', shopId, `history:${shopId}`, historyState);
      await appendOfflineReturnLog(shopId, {
        entryDate,
        txnId: txnId || null,
        productName: item.name,
        qty: actualReturnQty,
        unit: item.unit || 'Pcs',
        amount: returnAmount,
        isCredit,
        mode: 'ITEM',
      });

      await enqueueSyncItem({
        shopId,
        method: 'POST',
        path: rawPathWithQuery,
        body: {
          ...(body || {}),
          txnId,
          productId: item.productId || productIdParam || undefined,
          returnQty: actualReturnQty,
        },
        label: `Return Item: ${item.name}`,
        createdAt: Date.now(),
        retries: 0,
      });
      await refreshOfflineStatus(shopId);
      emitOfflineDataChanged(shopId, entryDate);

      return jsonResponse({
        ok: true,
        offline: true,
        mode: 'ITEM',
        tenantId: shopId,
        returnedQty: actualReturnQty,
        returnedUnit: item.unit || 'Pcs',
        productName: item.name,
        returnedAmount: returnAmount,
      });
    }

    // FULL_TXN offline return
    const itemsToReverse = entry.items.map((it) => ({
      productId: it.productId,
      name: it.name,
      qty: it.rawQty ?? 1,
      amount: it.amount,
    }));
    const returnedAmount = round2(entry.totalAmount);
    await applyRegisterReturn(itemsToReverse);
    await applyKhataReturn(returnedAmount);

    historyState.entries.splice(entryIdx, 1);
    historyState.summary = recomputeHistorySummary(historyState.entries);
    await putGenericCache('reportsCache', shopId, `history:${shopId}`, historyState);
    await appendOfflineReturnLog(shopId, {
      entryDate,
      txnId: txnId || null,
      productName:
        itemsToReverse.length === 1
          ? itemsToReverse[0].name
          : `${itemsToReverse[0].name} +${itemsToReverse.length - 1} more`,
      qty: itemsToReverse.length,
      unit: itemsToReverse.length === 1 ? entry.items[0]?.unit || 'Pcs' : 'items',
      amount: returnedAmount,
      isCredit,
      mode: 'FULL_TXN',
    });

    await enqueueSyncItem({
      shopId,
      method: 'POST',
      path: rawPathWithQuery,
      body: { ...(body || {}), txnId },
      label: `Return Bill: ${txnId}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, entryDate);

    return jsonResponse({
      ok: true,
      offline: true,
      mode: 'FULL_TXN',
      tenantId: shopId,
      returnedItems: itemsToReverse.length,
      returnedAmount,
    });
  }

  // 14. OFFLINE CHANGE SALE BILL DATE: PATCH /api/shop/history/date
  if (method === 'PATCH' && pathname === '/api/shop/history/date') {
    const txnId = String(body?.txnId ?? '').trim();
    const oldDateStr =
      typeof body?.oldDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.oldDate)
        ? body.oldDate
        : '';
    const newDateStr =
      typeof body?.newDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.newDate)
        ? body.newDate
        : '';
    const todayIso = getTodayPktIso();
    if (!newDateStr || newDateStr > todayIso) {
      return jsonResponse({ error: 'Select today or a past date.' }, 400);
    }

    const historyState = await loadOfflineHistory(shopId);
    const entry = historyState.entries.find(
      (e) =>
        e.category === 'SALE' &&
        e.txnId === txnId &&
        (!oldDateStr || e.entryDate === oldDateStr)
    );
    if (!entry) {
      return jsonResponse({ error: 'Sale bill not found in offline cache.' }, 404);
    }
    const actualOldDate = entry.entryDate;
    if (actualOldDate !== newDateStr) {
      entry.entryDate = newDateStr;
      entry.id = `sale-${newDateStr}-${entry.txnId}`;
      historyState.summary = recomputeHistorySummary(historyState.entries);
      await putGenericCache('reportsCache', shopId, `history:${shopId}`, historyState);

      if (entry.subType === 'KHATA_SALE' && txnId) {
        const custState = await loadOfflineCustomers(shopId);
        let custChanged = false;
        for (const c of custState.customers) {
          for (const tx of c.transactions) {
            if (tx.type === 'CREDIT' && tx.entryDate === actualOldDate && (tx.notes || '').includes(`[${txnId}]`)) {
              tx.entryDate = newDateStr;
              custChanged = true;
            }
          }
        }
        if (custChanged) {
          await saveOfflineCustomers(shopId, recalculateCustomerSummary(custState));
        }
      }
    }

    await enqueueSyncItem({
      shopId,
      method: 'PATCH',
      path: rawPathWithQuery,
      body: { ...(body || {}), txnId, oldDate: actualOldDate, newDate: newDateStr },
      label: `Move Bill Date: ${txnId} → ${newDateStr}`,
      createdAt: Date.now(),
      retries: 0,
    });
    await refreshOfflineStatus(shopId);
    emitOfflineDataChanged(shopId, actualOldDate);
    emitOfflineDataChanged(shopId, newDateStr);

    return jsonResponse({
      ok: true,
      offline: true,
      tenantId: shopId,
      oldDate: actualOldDate,
      newDate: newDateStr,
    });
  }

  return null;
}

interface OfflineCustomerTx {
  id: string;
  type: 'CREDIT' | 'PAYMENT';
  amount: number;
  entryDate: string;
  referenceNo: string | null;
  notes: string | null;
  createdAt: string;
}

interface OfflineCustomerRow {
  id: string;
  shopId: string;
  name: string;
  phone: string | null;
  cnic: string | null;
  city: string | null;
  address: string | null;
  creditLimit: number | null;
  openingBalance: number;
  notes: string | null;
  totalCredit: number;
  totalPaid: number;
  balanceDue: number;
  overLimit: boolean;
  txCount: number;
  transactions: OfflineCustomerTx[];
}

interface OfflineCustomersCache {
  tenantId: string;
  summary: {
    customerCount: number;
    totalCreditGiven: number;
    totalRecovered: number;
    totalReceivable: number;
    pendingCustomers: number;
    overLimitCount: number;
  };
  customers: OfflineCustomerRow[];
}

function emptyOfflineCustomers(shopId: string): OfflineCustomersCache {
  return {
    tenantId: shopId,
    summary: {
      customerCount: 0,
      totalCreditGiven: 0,
      totalRecovered: 0,
      totalReceivable: 0,
      pendingCustomers: 0,
      overLimitCount: 0,
    },
    customers: [],
  };
}

function recalculateCustomerSummary(state: OfflineCustomersCache): OfflineCustomersCache {
  const totalReceivable = round2(
    state.customers.reduce((sum, c) => sum + (c.balanceDue > 0 ? c.balanceDue : 0), 0)
  );
  const pendingCustomers = state.customers.filter((c) => c.balanceDue > 0).length;
  const overLimitCount = state.customers.filter((c) => c.overLimit).length;
  return {
    ...state,
    summary: {
      customerCount: state.customers.length,
      totalCreditGiven: round2(state.summary.totalCreditGiven),
      totalRecovered: round2(state.summary.totalRecovered),
      totalReceivable,
      pendingCustomers,
      overLimitCount,
    },
  };
}

async function loadOfflineCustomers(shopId: string): Promise<OfflineCustomersCache> {
  const cached = await getGenericCache<OfflineCustomersCache>('reportsCache', `customers:${shopId}`);
  if (!cached || !Array.isArray(cached.customers)) return emptyOfflineCustomers(shopId);
  return structuredClone(cached);
}

async function saveOfflineCustomers(shopId: string, state: OfflineCustomersCache): Promise<void> {
  await putGenericCache('reportsCache', shopId, `customers:${shopId}`, state);
}

interface OfflineVendorTx {
  id: string;
  type: 'PURCHASE' | 'PAYMENT';
  amount: number;
  entryDate: string;
  referenceNo: string | null;
  notes: string | null;
  createdAt: string;
}

interface OfflineVendorRow {
  id: string;
  shopId: string;
  name: string;
  companyName: string | null;
  phone: string | null;
  city: string | null;
  address: string | null;
  category: string | null;
  openingBalance: number;
  notes: string | null;
  totalPurchased: number;
  totalPaid: number;
  balanceDue: number;
  txCount: number;
  transactions: OfflineVendorTx[];
}

interface OfflineVendorsCache {
  tenantId: string;
  summary: {
    vendorCount: number;
    totalPurchases: number;
    totalPayments: number;
    totalPayable: number;
    pendingVendors: number;
  };
  vendors: OfflineVendorRow[];
}

function emptyOfflineVendors(shopId: string): OfflineVendorsCache {
  return {
    tenantId: shopId,
    summary: {
      vendorCount: 0,
      totalPurchases: 0,
      totalPayments: 0,
      totalPayable: 0,
      pendingVendors: 0,
    },
    vendors: [],
  };
}

function recalculateVendorSummary(state: OfflineVendorsCache): OfflineVendorsCache {
  let totalPurchases = 0;
  let totalPayments = 0;
  let totalPayable = 0;
  let pendingVendors = 0;

  for (const v of state.vendors) {
    const opening = round2(Number(v.openingBalance || 0));
    const purchased = round2(
      v.transactions.filter((t) => t.type === 'PURCHASE').reduce((s, t) => s + t.amount, 0)
    );
    const paid = round2(
      v.transactions.filter((t) => t.type === 'PAYMENT').reduce((s, t) => s + t.amount, 0)
    );
    const balanceDue = round2(opening + purchased - paid);
    v.openingBalance = opening;
    v.totalPurchased = purchased;
    v.totalPaid = paid;
    v.balanceDue = balanceDue;
    v.txCount = v.transactions.length;

    totalPurchases = round2(totalPurchases + opening + purchased);
    totalPayments = round2(totalPayments + paid);
    if (balanceDue > 0) {
      totalPayable = round2(totalPayable + balanceDue);
      pendingVendors += 1;
    }
  }

  return {
    ...state,
    summary: {
      vendorCount: state.vendors.length,
      totalPurchases,
      totalPayments,
      totalPayable,
      pendingVendors,
    },
  };
}

async function loadOfflineVendors(shopId: string): Promise<OfflineVendorsCache> {
  const cached = await getGenericCache<OfflineVendorsCache>('reportsCache', `vendors:${shopId}`);
  if (!cached || !Array.isArray(cached.vendors)) return emptyOfflineVendors(shopId);
  return structuredClone(cached);
}

async function saveOfflineVendors(shopId: string, state: OfflineVendorsCache): Promise<void> {
  await putGenericCache('reportsCache', shopId, `vendors:${shopId}`, state);
}

interface OfflineHistoryEntry {
  id: string;
  txnId: string;
  category: 'SALE' | 'PURCHASE' | 'EXPENSE' | 'KHATA' | 'VENDOR';
  subType:
    | 'CASH_SALE'
    | 'KHATA_SALE'
    | 'STOCK_PURCHASE'
    | 'EXPENSE'
    | 'KHATA_PAYMENT'
    | 'KHATA_CREDIT'
    | 'VENDOR_PAYMENT'
    | 'VENDOR_PURCHASE';
  direction: 'IN' | 'OUT' | 'CREDIT';
  title: string;
  subtitle: string | null;
  partyLabel: string | null;
  referenceNo: string | null;
  paymentMode: string;
  entryDate: string;
  timestamp: string;
  totalAmount: number;
  note: string | null;
  items: Array<{
    saleId?: string;
    productId?: string;
    rawQty?: number;
    unit?: string;
    sellingRate?: number;
    name: string;
    nameUr?: string | null;
    qtyLabel: string;
    rateLabel?: string;
    amount: number;
  }>;
}

interface OfflineHistoryCache {
  tenantId: string;
  from: string | null;
  to: string | null;
  summary: {
    totalCount: number;
    salesCount: number;
    salesTotal: number;
    purchasesTotal: number;
    expensesTotal: number;
    khataReceivedTotal: number;
    vendorPaidTotal: number;
  };
  entries: OfflineHistoryEntry[];
}

function recomputeHistorySummary(entries: OfflineHistoryEntry[]): OfflineHistoryCache['summary'] {
  return {
    totalCount: entries.length,
    salesCount: entries.filter((e) => e.category === 'SALE').length,
    salesTotal: round2(
      entries
        .filter((e) => e.subType === 'CASH_SALE' || e.subType === 'KHATA_PAYMENT')
        .reduce((s, e) => s + e.totalAmount, 0)
    ),
    purchasesTotal: round2(
      entries.filter((e) => e.category === 'PURCHASE').reduce((s, e) => s + e.totalAmount, 0)
    ),
    expensesTotal: round2(
      entries.filter((e) => e.category === 'EXPENSE').reduce((s, e) => s + e.totalAmount, 0)
    ),
    khataReceivedTotal: round2(
      entries.filter((e) => e.subType === 'KHATA_PAYMENT').reduce((s, e) => s + e.totalAmount, 0)
    ),
    vendorPaidTotal: round2(
      entries.filter((e) => e.subType === 'VENDOR_PAYMENT').reduce((s, e) => s + e.totalAmount, 0)
    ),
  };
}

async function loadOfflineHistory(shopId: string): Promise<OfflineHistoryCache> {
  const cached = await getGenericCache<OfflineHistoryCache>('reportsCache', `history:${shopId}`);
  if (!cached || !Array.isArray(cached.entries)) {
    return {
      tenantId: shopId,
      from: null,
      to: null,
      summary: {
        totalCount: 0,
        salesCount: 0,
        salesTotal: 0,
        purchasesTotal: 0,
        expensesTotal: 0,
        khataReceivedTotal: 0,
        vendorPaidTotal: 0,
      },
      entries: [],
    };
  }
  return structuredClone(cached);
}

async function appendOfflineHistorySale(
  shopId: string,
  payload: {
    txnId: string;
    isCredit: boolean;
    entryDate: string;
    note: string | null;
    item: OfflineHistoryEntry['items'][number];
  }
): Promise<void> {
  const state = await loadOfflineHistory(shopId);
  const existing = state.entries.find((e) => e.txnId === payload.txnId && e.category === 'SALE');
  if (existing) {
    existing.items.push(payload.item);
    existing.totalAmount = round2(existing.totalAmount + payload.item.amount);
    existing.timestamp = new Date().toISOString();
    existing.subtitle = `${existing.items.length} items`;
    existing.title =
      existing.items.length === 2
        ? `${existing.items[0].name} + ${existing.items[1].name}`
        : `${existing.items[0].name}, ${existing.items[1].name} +${existing.items.length - 2} more`;
  } else {
    state.entries.unshift({
      id: `sale-${payload.txnId}`,
      txnId: payload.txnId,
      category: 'SALE',
      subType: payload.isCredit ? 'KHATA_SALE' : 'CASH_SALE',
      direction: payload.isCredit ? 'CREDIT' : 'IN',
      title: payload.item.name,
      subtitle: '1 item',
      partyLabel: payload.isCredit ? 'Customer Khata (Udhaar)' : 'Walk-in Customer',
      referenceNo: null,
      paymentMode: payload.isCredit ? 'KHATA / UDHAAR' : 'CASH PAID',
      entryDate: payload.entryDate,
      timestamp: new Date().toISOString(),
      totalAmount: payload.item.amount,
      note: payload.note,
      items: [payload.item],
    });
  }
  state.summary = recomputeHistorySummary(state.entries);
  await putGenericCache('reportsCache', shopId, `history:${shopId}`, state);
}

interface OverviewPoint {
  key: string;
  label: string;
  sales: number;
  profit: number;
}

interface OverviewPayload {
  period: 'week' | 'month' | 'year';
  points: OverviewPoint[];
  offline?: boolean;
}

async function computeOfflineOverview(
  shopId: string,
  period: 'week' | 'month' | 'year',
  anchorIso: string
): Promise<OverviewPayload> {
  const [cached, all] = await Promise.all([
    getGenericCache<OverviewPayload>('overviewCache', `${shopId}:${period}:${anchorIso}`),
    getAllRegisterCacheForShop(shopId),
  ]);
  const byDate = new Map(all.map((e) => [e.date, e]));
  const anchor = new Date(`${anchorIso}T00:00:00Z`);

  // Helper: compute exact delta (live - onlineBaseline) for a cached register date
  const deltaFor = (entry: (typeof all)[number]) => {
    const baseSale = entry.onlineBaseline?.sale ?? 0;
    const baseProfit = entry.onlineBaseline?.grossProfit ?? 0;
    return {
      sales: round2(entry.data.kpis.todaySale - baseSale),
      profit: round2(entry.data.kpis.todayProfit - baseProfit),
    };
  };

  if (period === 'week') {
    const dow = anchor.getUTCDay();
    const diffToMon = dow === 0 ? -6 : 1 - dow;
    const start = new Date(anchor);
    start.setUTCDate(start.getUTCDate() + diffToMon);
    const cachedByKey = new Map((cached?.points ?? []).map((p) => [p.key, p]));

    const points = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const entry = byDate.get(iso);
      if (entry) {
        return {
          key: iso,
          label: DAY_NAMES[d.getUTCDay()],
          sales: round2(entry.data.kpis.todaySale),
          profit: round2(entry.data.kpis.todayProfit),
        };
      }
      const prev = cachedByKey.get(iso);
      return {
        key: iso,
        label: DAY_NAMES[d.getUTCDay()],
        sales: round2(prev?.sales ?? 0),
        profit: round2(prev?.profit ?? 0),
      };
    });
    return { period, points, offline: true };
  }

  if (period === 'month') {
    const year = anchor.getUTCFullYear();
    const month = anchor.getUTCMonth();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const buckets = [
      { from: 1, to: 6, label: '1–6' },
      { from: 7, to: 12, label: '7–12' },
      { from: 13, to: 18, label: '13–18' },
      { from: 19, to: 24, label: '19–24' },
      { from: 25, to: daysInMonth, label: `25–${daysInMonth}` },
    ];
    const cachedByKey = new Map((cached?.points ?? []).map((p) => [p.key, p]));

    const points = buckets.map((b) => {
      const key = `${year}-${month + 1}-${b.label}`;
      if (cachedByKey.has(key)) {
        const base = cachedByKey.get(key)!;
        let sales = base.sales;
        let profit = base.profit;
        for (const e of all) {
          const dt = new Date(`${e.date}T00:00:00Z`);
          if (dt.getUTCFullYear() === year && dt.getUTCMonth() === month) {
            const day = dt.getUTCDate();
            if (day >= b.from && day <= b.to) {
              const d = deltaFor(e);
              sales += d.sales;
              profit += d.profit;
            }
          }
        }
        return { key, label: b.label, sales: round2(sales), profit: round2(profit) };
      }

      let sales = 0;
      let profit = 0;
      for (const e of all) {
        const dt = new Date(`${e.date}T00:00:00Z`);
        if (dt.getUTCFullYear() === year && dt.getUTCMonth() === month) {
          const day = dt.getUTCDate();
          if (day >= b.from && day <= b.to) {
            sales += e.data.kpis.todaySale;
            profit += e.data.kpis.todayProfit;
          }
        }
      }
      return { key, label: b.label, sales: round2(sales), profit: round2(profit) };
    });
    return { period, points, offline: true };
  }

  const year = anchor.getUTCFullYear();
  const cachedByKey = new Map((cached?.points ?? []).map((p) => [p.key, p]));
  const points = MONTH_NAMES.map((label, mIdx) => {
    const key = `${year}-${mIdx + 1}`;
    if (cachedByKey.has(key)) {
      const base = cachedByKey.get(key)!;
      let sales = base.sales;
      let profit = base.profit;
      for (const e of all) {
        const dt = new Date(`${e.date}T00:00:00Z`);
        if (dt.getUTCFullYear() === year && dt.getUTCMonth() === mIdx) {
          const d = deltaFor(e);
          sales += d.sales;
          profit += d.profit;
        }
      }
      return { key, label, sales: round2(sales), profit: round2(profit) };
    }

    let sales = 0;
    let profit = 0;
    for (const e of all) {
      const dt = new Date(`${e.date}T00:00:00Z`);
      if (dt.getUTCFullYear() === year && dt.getUTCMonth() === mIdx) {
        sales += e.data.kpis.todaySale;
        profit += e.data.kpis.todayProfit;
      }
    }
    return { key, label, sales: round2(sales), profit: round2(profit) };
  });
  return { period, points, offline: true };
}

interface OfflineReturnLog {
  entryDate: string;
  txnId: string | null;
  productName: string;
  qty: number;
  unit: string;
  amount: number;
  isCredit: boolean;
  mode: 'ITEM' | 'FULL_TXN';
}

async function appendOfflineReturnLog(
  shopId: string,
  entry: OfflineReturnLog
): Promise<void> {
  const cached = await getGenericCache<OfflineReturnLog[]>(
    'reportsCache',
    `returns:${shopId}`
  );
  const list = Array.isArray(cached) ? [...cached] : [];
  list.unshift(entry);
  await putGenericCache('reportsCache', shopId, `returns:${shopId}`, list.slice(0, 500));
}

interface DayDetails {
  purchases: Array<{
    nameEn: string;
    nameUr: string | null;
    qty: number;
    unit: string;
    amount: number;
  }>;
  sales: Array<{
    nameEn: string;
    nameUr: string | null;
    qty: number;
    unit: string;
    amount: number;
    profit: number;
    isCredit: boolean;
  }>;
  expenses: Array<{ title: string; amount: number }>;
  khataPayments: Array<{ customerName: string; amount: number; notes: string | null }>;
  vendorTxns: Array<{
    vendorName: string;
    type: 'PURCHASE' | 'PAYMENT';
    amount: number;
    notes: string | null;
  }>;
  returns?: Array<{
    txnId: string | null;
    productName: string;
    qty: number;
    unit: string;
    amount: number;
    isCredit: boolean;
    mode: 'ITEM' | 'FULL_TXN';
  }>;
}

interface ReportDailyRow {
  date: string;
  purchase: number;
  sale: number;
  grossProfit: number;
  expenses: number;
  vendorPaid?: number;
  returnsTotal?: number;
  netProfit: number;
  details?: DayDetails;
}

interface CachedReportPayload {
  tenantId?: string;
  from?: string;
  to?: string;
  totals?: ReportDailyRow;
  dailyRows?: ReportDailyRow[];
  snapshot?: {
    productCount: number;
    stockCostValue: number;
    stockSellingValue: number;
    potentialStockProfit: number;
    potentialStockMarginPct: number;
    vendorCount: number;
    totalVendorPayable: number;
    customerCount: number;
    totalCustomerReceivable: number;
  };
}

async function computeOfflineReport(
  shopId: string,
  fromIso: string,
  toIso: string
) {
  const [cached, all, custCache, vendCache, returnsCache] = await Promise.all([
    getGenericCache<CachedReportPayload>('reportsCache', `${shopId}:${fromIso}:${toIso}`),
    getAllRegisterCacheForShop(shopId),
    getGenericCache<OfflineCustomersCache>('reportsCache', `customers:${shopId}`),
    getGenericCache<OfflineVendorsCache>('reportsCache', `vendors:${shopId}`),
    getGenericCache<OfflineReturnLog[]>('reportsCache', `returns:${shopId}`),
  ]);

  // Start with cached baseline rows (if any) and ALWAYS overlay live registerCache rows
  const rowMap = new Map<string, ReportDailyRow>();
  if (cached?.dailyRows) {
    for (const r of cached.dailyRows) {
      if (r.date >= fromIso && r.date <= toIso) {
        rowMap.set(r.date, { ...r });
      }
    }
  }

  for (const e of all) {
    if (e.date >= fromIso && e.date <= toIso) {
      const prev = rowMap.get(e.date);
      const purchasesDetails = e.data.rows
        .filter((r) => r.purchasedQty > 0)
        .map((r) => ({
          nameEn: r.nameEn,
          nameUr: r.nameUr ?? null,
          qty: round2(r.purchasedQty),
          unit: r.unit,
          amount: round2(r.totalCost),
        }));
      const salesDetails = e.data.rows
        .filter((r) => r.soldQty > 0)
        .flatMap((r) => {
          const out: DayDetails['sales'] = [];
          const creditQty = r.udhaarQty ?? 0;
          const creditAmt = r.udhaarAmount ?? 0;
          const cashQty = round2(Math.max(0, r.soldQty - creditQty));
          if (cashQty > 0 || r.totalSelling > 0) {
            out.push({
              nameEn: r.nameEn,
              nameUr: r.nameUr ?? null,
              qty: cashQty > 0 ? cashQty : r.soldQty,
              unit: r.unit,
              amount: round2(r.totalSelling),
              profit: round2(r.profit),
              isCredit: false,
            });
          }
          if (creditQty > 0 || creditAmt > 0) {
            out.push({
              nameEn: r.nameEn,
              nameUr: r.nameUr ?? null,
              qty: round2(creditQty),
              unit: r.unit,
              amount: round2(creditAmt),
              profit: 0,
              isCredit: true,
            });
          }
          return out;
        });
      const expenseDetails = e.data.todayDetails.expenses.map((ex) => ({
        title: ex.title,
        amount: round2(ex.amount),
      }));

      // Overlay any offline khata payments recorded on this date
      const khataPayDetails: DayDetails['khataPayments'] = [];
      if (custCache?.customers) {
        for (const c of custCache.customers) {
          for (const tx of c.transactions) {
            if (tx.type === 'PAYMENT' && tx.entryDate === e.date) {
              khataPayDetails.push({
                customerName: c.name.trim() || 'Unnamed Customer',
                amount: round2(tx.amount),
                notes: tx.notes ?? null,
              });
            }
          }
        }
      }

      const cachedReturnsForDate = prev?.details?.returns ?? [];
      const offlineReturnsForDate = Array.isArray(returnsCache)
        ? returnsCache.filter((rt) => rt.entryDate === e.date)
        : [];
      const mergedReturns =
        offlineReturnsForDate.length > 0
          ? offlineReturnsForDate.map((rt) => ({
              txnId: rt.txnId,
              productName: rt.productName,
              qty: rt.qty,
              unit: rt.unit,
              amount: rt.amount,
              isCredit: rt.isCredit,
              mode: rt.mode,
            }))
          : cachedReturnsForDate;
      const dayReturnsTotal = round2(
        mergedReturns.reduce((sum, rt) => sum + rt.amount, 0)
      );

      const liveRow: ReportDailyRow = {
        date: e.date,
        purchase: round2(e.data.kpis.todayPurchase),
        sale: round2(e.data.kpis.todaySale),
        grossProfit: round2(e.data.kpis.todayProfit),
        expenses: round2(e.data.todayDetails.otherExpenses),
        vendorPaid: round2(prev?.vendorPaid ?? 0),
        returnsTotal: dayReturnsTotal,
        netProfit: round2(e.data.todayDetails.netProfit),
        details: {
          purchases: purchasesDetails,
          sales: salesDetails,
          expenses: expenseDetails,
          khataPayments:
            khataPayDetails.length > 0
              ? khataPayDetails
              : prev?.details?.khataPayments ?? [],
          vendorTxns: prev?.details?.vendorTxns ?? [],
          returns: mergedReturns,
        },
      };
      const hasActivity =
        liveRow.purchase > 0 ||
        liveRow.sale > 0 ||
        liveRow.grossProfit !== 0 ||
        liveRow.expenses > 0 ||
        (liveRow.vendorPaid ?? 0) > 0 ||
        dayReturnsTotal > 0 ||
        liveRow.details!.sales.length > 0 ||
        rowMap.has(e.date);
      if (hasActivity) {
        rowMap.set(e.date, liveRow);
      }
    }
  }

  const dailyRows = Array.from(rowMap.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const totals = dailyRows.reduce(
    (acc, r) => ({
      purchase: round2(acc.purchase + r.purchase),
      sale: round2(acc.sale + r.sale),
      grossProfit: round2(acc.grossProfit + r.grossProfit),
      expenses: round2(acc.expenses + r.expenses),
      vendorPaid: round2(acc.vendorPaid + (r.vendorPaid ?? 0)),
      returnsTotal: round2(acc.returnsTotal + (r.returnsTotal ?? 0)),
      netProfit: round2(acc.netProfit + r.netProfit),
    }),
    {
      purchase: 0,
      sale: 0,
      grossProfit: 0,
      expenses: 0,
      vendorPaid: 0,
      returnsTotal: 0,
      netProfit: 0,
    }
  );

  // ALWAYS take live stock snapshot from most recently updated registerCache entry
  const latest = [...all].sort((a, b) => b.updatedAt - a.updatedAt)[0]?.data;
  const cachedSnap = cached?.snapshot;

  return {
    tenantId: shopId,
    from: fromIso,
    to: toIso,
    totals,
    dailyRows,
    offline: true,
    snapshot: {
      productCount: latest?.allProducts.length ?? cachedSnap?.productCount ?? 0,
      stockCostValue: latest?.kpis.totalStockPurchaseValue ?? cachedSnap?.stockCostValue ?? 0,
      stockSellingValue: latest?.kpis.totalStockValue ?? cachedSnap?.stockSellingValue ?? 0,
      potentialStockProfit:
        latest?.kpis.potentialStockProfit ?? cachedSnap?.potentialStockProfit ?? 0,
      potentialStockMarginPct:
        latest?.kpis.potentialStockMargin ?? cachedSnap?.potentialStockMarginPct ?? 0,
      vendorCount: vendCache?.summary?.vendorCount ?? cachedSnap?.vendorCount ?? 0,
      totalVendorPayable:
        vendCache?.summary?.totalPayable ?? cachedSnap?.totalVendorPayable ?? 0,
      customerCount: custCache?.summary?.customerCount ?? cachedSnap?.customerCount ?? 0,
      totalCustomerReceivable:
        custCache?.summary?.totalReceivable ?? cachedSnap?.totalCustomerReceivable ?? 0,
    },
  };
}

function replaceTempIds(
  item: SyncQueueItem,
  idMap: Map<string, string>
): { path: string; body: Record<string, unknown> | null } {
  let path = item.path;
  let body = item.body ? { ...item.body } : null;

  for (const [tempId, realId] of idMap.entries()) {
    if (path.includes(tempId)) {
      path = path.replaceAll(tempId, realId);
    }
    if (body && body.productId === tempId) {
      body.productId = realId;
    }
    if (body && body.vendorId === tempId) {
      body.vendorId = realId;
    }
  }
  return { path, body };
}

export async function flushSyncQueue(
  shopId: string
): Promise<{ synced: number; remaining: number; failed: number }> {
  if (typeof window === 'undefined' || !navigator.onLine) {
    const remaining = await countSyncQueueForShop(shopId).catch(() => 0);
    return { synced: 0, remaining, failed: 0 };
  }
  if (syncingLocks.get(shopId)) {
    const remaining = await countSyncQueueForShop(shopId).catch(() => 0);
    return { synced: 0, remaining, failed: 0 };
  }

  syncingLocks.set(shopId, true);
  let synced = 0;
  let failed = 0;
  let lastError: string | null = null;

  try {
    const queue = await getSyncQueueForShop(shopId);
    emitOfflineStatus(shopId, { syncing: true, pendingCount: queue.length, online: true });
    if (queue.length === 0) {
      return { synced: 0, remaining: 0, failed: 0 };
    }

    const idMap = await getIdMapForShop(shopId);

    for (const item of queue) {
      if (!navigator.onLine) break;
      const { path, body } = replaceTempIds(item, idMap);

      try {
        const res = await fetch(path, {
          method: item.method,
          cache: 'no-store',
          headers: {
            'Content-Type': 'application/json',
            'x-expected-tenant-id': shopId,
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        });

        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (item.tempId && item.tempKind === 'product' && data?.product?.id) {
            idMap.set(item.tempId, data.product.id);
            await putIdMapping(shopId, item.tempId, data.product.id);
          } else if (item.tempId && item.tempKind === 'expense' && data?.expense?.id) {
            idMap.set(item.tempId, data.expense.id);
            await putIdMapping(shopId, item.tempId, data.expense.id);
          } else if (item.tempId && item.tempKind === 'customer') {
            const realCustId = data?.customer?.id || data?.customerId;
            if (realCustId) {
              idMap.set(item.tempId, realCustId);
              await putIdMapping(shopId, item.tempId, realCustId);
            }
          } else if (item.tempId && item.tempKind === 'customerTx' && data?.transaction?.id) {
            idMap.set(item.tempId, data.transaction.id);
            await putIdMapping(shopId, item.tempId, data.transaction.id);
          } else if (item.tempId && item.tempKind === 'vendor' && data?.vendor?.id) {
            idMap.set(item.tempId, data.vendor.id);
            await putIdMapping(shopId, item.tempId, data.vendor.id);
          } else if (item.tempId && item.tempKind === 'vendorTx' && data?.transaction?.id) {
            idMap.set(item.tempId, data.transaction.id);
            await putIdMapping(shopId, item.tempId, data.transaction.id);
          }
          if (item.id !== undefined) await deleteSyncQueueItem(item.id);
          synced++;
        } else if (res.status === 404 && item.method === 'DELETE') {
          // Already removed on server — safe to clear queue item
          if (item.id !== undefined) await deleteSyncQueueItem(item.id);
          synced++;
        } else if (res.status === 400 || res.status === 403 || res.status === 404) {
          // Permanent validation failure — drop to avoid blocking later entries forever
          const errJson = await res.json().catch(() => ({}));
          lastError = errJson.error || `Sync skipped (${res.status}): ${item.label}`;
          if (item.id !== undefined) await deleteSyncQueueItem(item.id);
          failed++;
        } else {
          // Transient server error — stop queue and retry later
          lastError = `Server busy (${res.status}), will retry.`;
          await updateSyncQueueItem({
            ...item,
            retries: item.retries + 1,
            lastError,
          });
          failed++;
          break;
        }
      } catch {
        lastError = 'Network lost during sync.';
        failed++;
        break;
      }
    }

    if (synced > 0) {
      lastSyncedAtMap.set(shopId, Date.now());
    }
  } finally {
    syncingLocks.set(shopId, false);
    const remaining = await countSyncQueueForShop(shopId).catch(() => 0);
    emitOfflineStatus(shopId, {
      syncing: false,
      pendingCount: remaining,
      online: navigator.onLine,
      lastError,
    });
  }

  const remaining = await countSyncQueueForShop(shopId).catch(() => 0);
  return { synced, remaining, failed };
}

let accessCheckInFlight = false;
let wipeInProgress = false;

export async function wipeOfflineAccessAndRedirect(
  target: '/suspended' | '/login' = '/suspended'
): Promise<void> {
  if (typeof window === 'undefined' || wipeInProgress) return;
  wipeInProgress = true;

  try {
    // 1. Wipe cached offline pages/views & lease timestamps so blocked/logged-out users
    // cannot use the app offline — while SAFELY PRESERVING `syncQueue` & `idMap` so
    // zero unsynced offline entries are ever lost if they re-activate or log back in!
    clearOfflineLease();
    await clearShopOfflineViewCache();

    // 2. Ask Service Worker to delete cached /shop HTML shells
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration().catch(() => null);
      reg?.active?.postMessage({ type: 'CLEAR_SHOP_CACHE' });
      navigator.serviceWorker.controller?.postMessage({ type: 'CLEAR_SHOP_CACHE' });
    }
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys().catch(() => [] as string[]);
      await Promise.all(
        keys.filter((k) => k.startsWith('hisab-shop-shell')).map((k) => caches.delete(k))
      );
    }

    // 3. Clear session cookie server-side
    await fetch('/api/auth/logout', { method: 'POST', cache: 'no-store' }).catch(() => {});
  } finally {
    window.location.replace(target);
  }
}

/**
 * Checks live server account status with a 15-minute cooldown (unless force=true on reconnect).
 * Lets Neon PostgreSQL scale-to-zero after 5 minutes of inactivity to save free CU hours.
 * Note: Every normal API call (/register, /sales, /items, etc.) already checks isActive server-side.
 */
export async function enforceAccessAndWipeIfBlocked(options?: {
  force?: boolean;
  shopId?: string | null;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.onLine || accessCheckInFlight || wipeInProgress) {
    return true;
  }

  const coolKey = 'shop_last_access_check_at';
  if (!options?.force) {
    const last = readCooldownTs(coolKey, 'session');
    if (Date.now() - last < ACCESS_CHECK_COOLDOWN_MS) {
      return true;
    }
  }

  accessCheckInFlight = true;
  try {
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    writeCooldownTs(coolKey, 'session', Date.now());
    if (res.status === 401) {
      await wipeOfflineAccessAndRedirect('/login');
      return false;
    }
    if (res.status === 403) {
      const data = await res.json().catch(() => ({}));
      if (data?.code === 'ACCOUNT_BLOCKED' || data?.code === 'SHOP_SUSPENDED' || data?.blocked) {
        await wipeOfflineAccessAndRedirect('/suspended');
        return false;
      }
    }
    if (res.ok) {
      await markOnlineVerified(options?.shopId, { force: true });
    }
    return true;
  } catch {
    // Ignore temporary network errors — keep offline access for active users
    return true;
  } finally {
    accessCheckInFlight = false;
  }
}

export async function offlineAwareShopFetch(
  expectedTenantId: string,
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const method = String(init.method || 'GET').toUpperCase() as
    | 'GET'
    | 'POST'
    | 'PATCH'
    | 'DELETE';
  const url = new URL(input, window.location.origin);
  const pathname = url.pathname;
  const headers = new Headers(init.headers);
  headers.set('x-expected-tenant-id', expectedTenantId);

  let parsedBody: Record<string, unknown> | null = null;
  if (init.body && typeof init.body === 'string') {
    try {
      parsedBody = JSON.parse(init.body) as Record<string, unknown>;
    } catch {
      parsedBody = null;
    }
  }

  // Ensure every POST mutation carries a stable clientRequestId so retries/flushes NEVER double-add
  let requestBodyToSend = init.body;
  if (method === 'POST' && parsedBody && !parsedBody.clientRequestId) {
    const reqRand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 14).toUpperCase()
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
    parsedBody = { ...parsedBody, clientRequestId: `REQ-${reqRand}` };
    requestBodyToSend = JSON.stringify(parsedBody);
  }

  const isOnline = navigator.onLine;

  // ONLINE PATH
  if (isOnline) {
    // Flush any queued offline mutations before reading fresh register, khata, or vendors data
    if (
      method === 'GET' &&
      (pathname === '/api/shop/register' ||
        pathname === '/api/shop/customers' ||
        pathname === '/api/shop/vendors')
    ) {
      const pendingBefore = await countSyncQueueForShop(expectedTenantId).catch(() => 0);
      if (pendingBefore > 0) {
        await flushSyncQueue(expectedTenantId);
      }
    }

    try {
      const response = await fetchWithTimeout(
        input,
        {
          ...init,
          ...(requestBodyToSend !== undefined ? { body: requestBodyToSend } : {}),
          cache: 'no-store',
          headers,
        },
        // Generous 25s timeout for online writes so Neon cold-starts NEVER abort mid-write and cause duplicate replay!
        method === 'GET' ? 10000 : 25000
      );

      if (response.status >= 502) {
        // Bad gateway / proxy offline — treat as unreachable and fall through to offline engine
        throw new Error(`Upstream offline (${response.status})`);
      }

      if (response.status === 403) {
        const errClone = await response.clone().json().catch(() => ({}));
        if (
          errClone?.code === 'ACCOUNT_BLOCKED' ||
          errClone?.code === 'SHOP_SUSPENDED'
        ) {
          await wipeOfflineAccessAndRedirect('/suspended');
          return response;
        }
      }

      if (response.status === 409) {
        window.location.reload();
        return response;
      }

      if (response.status === 401) {
        await wipeOfflineAccessAndRedirect('/login');
        return response;
      }

      // Passive lease refresh on any successful online shop API call (0 extra DB queries!)
      if (response.ok) {
        markOnlineVerified(expectedTenantId).catch(() => {});
      }

      // Cache successful GET responses for instant offline access later
      if (response.ok && method === 'GET') {
        if (pathname === '/api/shop/register') {
          const pendingNow = await countSyncQueueForShop(expectedTenantId).catch(() => 0);
          if (pendingNow === 0) {
            const json = (await response.clone().json().catch(() => null)) as RegisterResponse | null;
            if (json?.date && json?.shop?.id) {
              await putRegisterCache(expectedTenantId, json.date, json, { isOnlineSnapshot: true }).catch(() => {});
              lastSyncedAtMap.set(expectedTenantId, Date.now());
              await refreshOfflineStatus(expectedTenantId);
            }
          }
        } else if (pathname === '/api/shop/sales-overview') {
          const period = url.searchParams.get('period') || 'week';
          const date = url.searchParams.get('date') || getTodayPktIso();
          response.clone().json().then((json) => {
            putGenericCache('overviewCache', expectedTenantId, `${expectedTenantId}:${period}:${date}`, json).catch(() => {});
          }).catch(() => {});
        } else if (pathname === '/api/shop/reports') {
          const from = url.searchParams.get('from') || '';
          const to = url.searchParams.get('to') || '';
          response.clone().json().then((json) => {
            putGenericCache('reportsCache', expectedTenantId, `${expectedTenantId}:${from}:${to}`, json).catch(() => {});
          }).catch(() => {});
        } else if (pathname === '/api/shop/customers') {
          const pendingNow = await countSyncQueueForShop(expectedTenantId).catch(() => 0);
          if (pendingNow === 0) {
            response.clone().json().then((json) => {
              if (json && Array.isArray(json.customers)) {
                putGenericCache('reportsCache', expectedTenantId, `customers:${expectedTenantId}`, json).catch(() => {});
              }
            }).catch(() => {});
          }
        } else if (pathname === '/api/shop/vendors') {
          const pendingNow = await countSyncQueueForShop(expectedTenantId).catch(() => 0);
          if (pendingNow === 0) {
            response.clone().json().then((json) => {
              if (json && Array.isArray(json.vendors)) {
                putGenericCache('reportsCache', expectedTenantId, `vendors:${expectedTenantId}`, json).catch(() => {});
              }
            }).catch(() => {});
          }
        } else if (pathname === '/api/shop/history') {
          const pendingNow = await countSyncQueueForShop(expectedTenantId).catch(() => 0);
          if (pendingNow === 0) {
            response.clone().json().then((json) => {
              if (json && Array.isArray(json.entries)) {
                putGenericCache('reportsCache', expectedTenantId, `history:${expectedTenantId}`, json).catch(() => {});
              }
            }).catch(() => {});
          }
        }
      }

      // Mirror successful online sales/returns straight into history cache
      if (response.ok && method === 'POST') {
        if (pathname === '/api/shop/sales' && parsedBody?.productId) {
          response
            .clone()
            .json()
            .then(async (json) => {
              const all = await getAllRegisterCacheForShop(expectedTenantId);
              const latest = [...all].sort((a, b) => b.updatedAt - a.updatedAt)[0]?.data;
              const prod = latest?.allProducts.find((p) => p.id === parsedBody?.productId);
              if (!prod || !json?.sale) return;
              const qty = round2(Number(json.sale.quantity ?? parsedBody?.quantity ?? 0));
              const rate = round2(Number(json.sale.sellingRate ?? prod.sellingRate));
              const amt = round2(Number(json.sale.totalSelling ?? qty * rate));
              const txnId = String(json.transactionId || parsedBody?.transactionId || generateTxnId(String(parsedBody?.date || getTodayPktIso())));
              await appendOfflineHistorySale(expectedTenantId, {
                txnId,
                isCredit: Boolean(json.isCredit ?? parsedBody?.isCredit),
                entryDate: String(parsedBody?.date || getTodayPktIso()),
                note: parsedBody?.notes ? String(parsedBody.notes).trim() : null,
                item: {
                  saleId: json.sale.id ? String(json.sale.id) : undefined,
                  productId: prod.id,
                  rawQty: qty,
                  unit: prod.unit,
                  sellingRate: rate,
                  name: prod.nameEn,
                  nameUr: prod.nameUr ?? null,
                  qtyLabel: `${formatQty(qty)} ${prod.unit}`,
                  rateLabel: `@ ${formatNum(rate)}`,
                  amount: amt,
                },
              });
            })
            .catch(() => {});
        } else if (pathname === '/api/shop/history/return' && parsedBody?.txnId) {
          response
            .clone()
            .json()
            .then(async (retJson) => {
              const state = await loadOfflineHistory(expectedTenantId);
              if (parsedBody?.mode === 'FULL_TXN') {
                state.entries = state.entries.filter((e) => e.txnId !== parsedBody?.txnId);
              }
              state.summary = recomputeHistorySummary(state.entries);
              await putGenericCache('reportsCache', expectedTenantId, `history:${expectedTenantId}`, state);
              if (retJson?.ok) {
                await appendOfflineReturnLog(expectedTenantId, {
                  entryDate: String(retJson.entryDate || getTodayPktIso()),
                  txnId: parsedBody?.txnId ? String(parsedBody.txnId) : null,
                  productName: String(
                    retJson.productName ||
                      (Array.isArray(retJson.items) && retJson.items[0]?.name
                        ? retJson.items.length === 1
                          ? retJson.items[0].name
                          : `${retJson.items[0].name} +${retJson.items.length - 1} more`
                        : 'Returned Bill')
                  ),
                  qty: Number(retJson.returnedQty ?? retJson.returnedItems ?? 1),
                  unit: String(retJson.returnedUnit || 'items'),
                  amount: round2(Number(retJson.returnedAmount ?? 0)),
                  isCredit: Boolean(retJson.isCredit),
                  mode: retJson.mode === 'ITEM' ? 'ITEM' : 'FULL_TXN',
                });
              }
            })
            .catch(() => {});
        }
      }

      return response;
    } catch (err) {
      // CRITICAL: If an online WRITE (POST/PATCH/DELETE) timed out or aborted while internet is ON,
      // the server may ALREADY have committed the row! NEVER enqueue a blind offline duplicate.
      const isWrite = method === 'POST' || method === 'PATCH' || method === 'DELETE';
      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || err.message.toLowerCase().includes('abort'));
      if (isWrite && navigator.onLine && isAbort) {
        return jsonResponse(
          {
            error:
              'Server is taking longer than usual. Please close & refresh to check if it was already saved before trying again.',
          },
          504
        );
      }
      // Network genuinely dropped mid-request — gracefully fall through to offline engine below!
    }
  }

  // OFFLINE ENGINE PATH
  emitOfflineStatus(expectedTenantId, { online: false });

  if (method === 'GET' && pathname === '/api/shop/products/search') {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const all = await getAllRegisterCacheForShop(expectedTenantId);
    all.sort((a, b) => b.updatedAt - a.updatedAt);
    const latest = all[0]?.data;
    const list = latest?.allProducts ?? [];
    const matched = q
      ? list.filter(
          (p) =>
            p.id.toLowerCase().includes(q) ||
            p.nameEn.toLowerCase().includes(q) ||
            (p.nameUr?.toLowerCase().includes(q) ?? false)
        )
      : list;
    return jsonResponse({
      tenantId: expectedTenantId,
      query: q,
      offline: true,
      // Customer-safe fields ONLY (no purchaseRate / cost / profit)
      products: matched.slice(0, 40).map((p) => ({
        id: p.id,
        nameEn: p.nameEn,
        nameUr: p.nameUr,
        unit: p.unit,
        sellingRate: p.sellingRate,
        currentStock: p.currentStock,
      })),
    });
  }

  if (method === 'GET' && pathname === '/api/shop/register') {
    const date = url.searchParams.get('date') || getTodayPktIso();
    const cached = await getOrSynthesizeRegister(expectedTenantId, date);
    if (cached) {
      await refreshOfflineStatus(expectedTenantId);
      return jsonResponse({ ...cached, offline: true });
    }
    return jsonResponse(
      { error: 'No offline data saved yet. Please connect to internet once to load your shop.' },
      503
    );
  }

  if (method === 'GET' && pathname === '/api/shop/sales-overview') {
    const p = url.searchParams.get('period');
    const period: 'week' | 'month' | 'year' =
      p === 'month' || p === 'year' ? p : 'week';
    const date = url.searchParams.get('date') || getTodayPktIso();
    const data = await computeOfflineOverview(expectedTenantId, period, date);
    return jsonResponse(data);
  }

  if (method === 'GET' && pathname === '/api/shop/reports') {
    const to = url.searchParams.get('to') || getTodayPktIso();
    const dt = new Date(`${to}T00:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() - 29);
    const from = url.searchParams.get('from') || dt.toISOString().slice(0, 10);
    const data = await computeOfflineReport(expectedTenantId, from, to);
    return jsonResponse(data);
  }

  if (method === 'GET' && pathname === '/api/shop/customers') {
    const state = await loadOfflineCustomers(expectedTenantId);
    await refreshOfflineStatus(expectedTenantId);
    return jsonResponse({ ...state, offline: true });
  }

  if (method === 'GET' && pathname === '/api/shop/vendors') {
    const state = await loadOfflineVendors(expectedTenantId);
    await refreshOfflineStatus(expectedTenantId);
    return jsonResponse({ ...state, offline: true });
  }

  if (method === 'GET' && pathname === '/api/shop/history') {
    const [state, allReg] = await Promise.all([
      loadOfflineHistory(expectedTenantId),
      getAllRegisterCacheForShop(expectedTenantId),
    ]);
    const fromParam = url.searchParams.get('from');
    const toParam = url.searchParams.get('to');
    const mergedEntries: OfflineHistoryEntry[] = [...state.entries];

    // Overlay any live registerCache activity for dates that don't have history entries yet
    // (guarantees Bills & Returns NEVER looks empty offline when Profit & Reports has data!)
    for (const regEntry of allReg) {
      const d = regEntry.date;
      if (fromParam && d < fromParam) continue;
      if (toParam && d > toParam) continue;

      const hasSalesForDate = mergedEntries.some((e) => e.entryDate === d && e.category === 'SALE');
      const hasPurchForDate = mergedEntries.some((e) => e.entryDate === d && e.category === 'PURCHASE');
      const hasExpForDate = mergedEntries.some((e) => e.entryDate === d && e.category === 'EXPENSE');

      if (!hasSalesForDate) {
        for (const r of regEntry.data.rows) {
          if (r.soldQty <= 0) continue;
          const creditQty = r.udhaarQty ?? 0;
          const cashQty = round2(Math.max(0, r.soldQty - creditQty));
          if (cashQty > 0 || r.totalSelling > 0) {
            mergedEntries.push({
              id: `cache-sale-${d}-${r.productId}`,
              txnId: `SL-${d.replace(/[^0-9]/g, '')}-${r.productId.slice(-4).toUpperCase()}`,
              category: 'SALE',
              subType: 'CASH_SALE',
              direction: 'IN',
              title: r.nameEn,
              subtitle: '1 item',
              partyLabel: 'Walk-in Customer',
              referenceNo: null,
              paymentMode: 'CASH PAID',
              entryDate: d,
              timestamp: new Date(`${d}T12:00:00Z`).toISOString(),
              totalAmount: round2(r.totalSelling),
              note: null,
              items: [
                {
                  productId: r.productId,
                  rawQty: cashQty > 0 ? cashQty : r.soldQty,
                  unit: r.unit,
                  sellingRate: r.sellingRate,
                  name: r.nameEn,
                  nameUr: r.nameUr ?? null,
                  qtyLabel: `${formatQty(cashQty > 0 ? cashQty : r.soldQty)} ${r.unit}`,
                  rateLabel: `@ ${formatNum(r.sellingRate)}`,
                  amount: round2(r.totalSelling),
                },
              ],
            });
          }
          if (creditQty > 0 || (r.udhaarAmount ?? 0) > 0) {
            mergedEntries.push({
              id: `cache-usale-${d}-${r.productId}`,
              txnId: `SL-${d.replace(/[^0-9]/g, '')}-${r.productId.slice(-4).toUpperCase()}`,
              category: 'SALE',
              subType: 'KHATA_SALE',
              direction: 'CREDIT',
              title: r.nameEn,
              subtitle: '1 item',
              partyLabel: 'Customer Khata (Udhaar)',
              referenceNo: null,
              paymentMode: 'KHATA / UDHAAR',
              entryDate: d,
              timestamp: new Date(`${d}T12:00:00Z`).toISOString(),
              totalAmount: round2(r.udhaarAmount ?? 0),
              note: null,
              items: [
                {
                  productId: r.productId,
                  rawQty: creditQty,
                  unit: r.unit,
                  sellingRate: r.sellingRate,
                  name: r.nameEn,
                  nameUr: r.nameUr ?? null,
                  qtyLabel: `${formatQty(creditQty)} ${r.unit}`,
                  rateLabel: `@ ${formatNum(r.sellingRate)}`,
                  amount: round2(r.udhaarAmount ?? 0),
                },
              ],
            });
          }
        }
      }

      if (!hasPurchForDate) {
        for (const r of regEntry.data.rows) {
          if (r.purchasedQty <= 0) continue;
          mergedEntries.push({
            id: `cache-purch-${d}-${r.productId}`,
            txnId: `PR-${d.replace(/[^0-9]/g, '')}-${r.productId.slice(-4).toUpperCase()}`,
            category: 'PURCHASE',
            subType: 'STOCK_PURCHASE',
            direction: 'OUT',
            title: r.nameEn,
            subtitle: `${formatQty(r.purchasedQty)} ${r.unit} purchased`,
            partyLabel: 'Stock Purchase',
            referenceNo: null,
            paymentMode: 'STOCK IN',
            entryDate: d,
            timestamp: new Date(`${d}T10:00:00Z`).toISOString(),
            totalAmount: round2(r.totalCost),
            note: null,
            items: [
              {
                name: r.nameEn,
                nameUr: r.nameUr ?? null,
                qtyLabel: `${formatQty(r.purchasedQty)} ${r.unit}`,
                rateLabel: `@ ${formatNum(r.purchaseRate)}`,
                amount: round2(r.totalCost),
              },
            ],
          });
        }
      }

      if (!hasExpForDate) {
        for (const ex of regEntry.data.todayDetails.expenses) {
          mergedEntries.push({
            id: `cache-exp-${ex.id}`,
            txnId: `EX-${d.replace(/[^0-9]/g, '')}-${ex.id.slice(-4).toUpperCase()}`,
            category: 'EXPENSE',
            subType: 'EXPENSE',
            direction: 'OUT',
            title: ex.title,
            subtitle: 'Shop Expense',
            partyLabel: 'Daily Expense',
            referenceNo: null,
            paymentMode: 'CASH EXPENSE',
            entryDate: d,
            timestamp: new Date(`${d}T11:00:00Z`).toISOString(),
            totalAmount: round2(ex.amount),
            note: null,
            items: [{ name: ex.title, qtyLabel: '1', rateLabel: 'Expense', amount: round2(ex.amount) }],
          });
        }
      }
    }

    const filtered = mergedEntries
      .filter((e) => {
        if (fromParam && e.entryDate < fromParam) return false;
        if (toParam && e.entryDate > toParam) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
        return b.timestamp.localeCompare(a.timestamp);
      });

    return jsonResponse({
      tenantId: expectedTenantId,
      from: fromParam,
      to: toParam,
      offline: true,
      summary: recomputeHistorySummary(filtered),
      entries: filtered,
    });
  }

  if (method === 'POST' || method === 'PATCH' || method === 'DELETE') {
    const offlineResp = await handleOfflineMutation(
      expectedTenantId,
      method,
      pathname,
      url,
      parsedBody,
      `${url.pathname}${url.search}`
    );
    if (offlineResp) return offlineResp;
  }

  return jsonResponse(
    { error: 'Offline mode: internet connection required for this action.' },
    503
  );
}
