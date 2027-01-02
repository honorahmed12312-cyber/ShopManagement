'use client';

import type { RegisterResponse } from '@/components/shop/types';

const DB_NAME = 'hisab_shop_offline_v1';
const DB_VERSION = 1;

export interface RegisterCacheEntry {
  key: string; // `${shopId}:${date}`
  shopId: string;
  date: string;
  data: RegisterResponse;
  onlineBaseline?: {
    purchase: number;
    sale: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
  } | null;
  updatedAt: number;
}

export interface GenericCacheEntry<T = unknown> {
  key: string;
  shopId: string;
  data: T;
  updatedAt: number;
}

export interface SyncQueueItem {
  id?: number;
  shopId: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body?: Record<string, unknown> | null;
  tempId?: string | null;
  tempKind?: 'product' | 'expense' | 'customer' | 'customerTx' | 'vendor' | 'vendorTx' | null;
  label: string;
  createdAt: number;
  retries: number;
  lastError?: string | null;
}

export interface IdMapEntry {
  tempId: string;
  realId: string;
  shopId: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

export function openOfflineDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      if (!db.objectStoreNames.contains('registerCache')) {
        const store = db.createObjectStore('registerCache', { keyPath: 'key' });
        store.createIndex('by_shop', 'shopId', { unique: false });
      }

      if (!db.objectStoreNames.contains('overviewCache')) {
        const store = db.createObjectStore('overviewCache', { keyPath: 'key' });
        store.createIndex('by_shop', 'shopId', { unique: false });
      }

      if (!db.objectStoreNames.contains('reportsCache')) {
        const store = db.createObjectStore('reportsCache', { keyPath: 'key' });
        store.createIndex('by_shop', 'shopId', { unique: false });
      }

      if (!db.objectStoreNames.contains('syncQueue')) {
        const store = db.createObjectStore('syncQueue', {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('by_shop', 'shopId', { unique: false });
      }

      if (!db.objectStoreNames.contains('idMap')) {
        db.createObjectStore('idMap', { keyPath: 'tempId' });
      }
    };

    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open IndexedDB'));
    };
  });

  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function putRegisterCache(
  shopId: string,
  date: string,
  data: RegisterResponse,
  options?: { isOnlineSnapshot?: boolean }
): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openOfflineDb();
  const key = `${shopId}:${date}`;
  const isOnline = options?.isOnlineSnapshot ?? false;

  // Preserve existing onlineBaseline during offline mutations so overview/reports deltas stay exact
  let onlineBaseline: RegisterCacheEntry['onlineBaseline'] = isOnline
    ? {
        purchase: data.kpis.todayPurchase,
        sale: data.kpis.todaySale,
        grossProfit: data.kpis.todayProfit,
        expenses: data.todayDetails.otherExpenses,
        netProfit: data.todayDetails.netProfit,
      }
    : undefined;

  if (!isOnline) {
    try {
      const rtx = db.transaction('registerCache', 'readonly');
      const prev = (await reqToPromise(
        rtx.objectStore('registerCache').get(key)
      )) as RegisterCacheEntry | undefined;
      onlineBaseline = prev?.onlineBaseline ?? {
        purchase: 0,
        sale: 0,
        grossProfit: 0,
        expenses: 0,
        netProfit: 0,
      };
    } catch {
      onlineBaseline = {
        purchase: 0,
        sale: 0,
        grossProfit: 0,
        expenses: 0,
        netProfit: 0,
      };
    }
  }

  const tx = db.transaction('registerCache', 'readwrite');
  const entry: RegisterCacheEntry = {
    key,
    shopId,
    date,
    data,
    onlineBaseline,
    updatedAt: Date.now(),
  };
  tx.objectStore('registerCache').put(entry);
  await txDone(tx);
}

export async function getRegisterCache(
  shopId: string,
  date: string
): Promise<RegisterResponse | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await openOfflineDb();
  const tx = db.transaction('registerCache', 'readonly');
  const entry = (await reqToPromise(
    tx.objectStore('registerCache').get(`${shopId}:${date}`)
  )) as RegisterCacheEntry | undefined;
  return entry?.data ?? null;
}

export async function getAllRegisterCacheForShop(
  shopId: string
): Promise<RegisterCacheEntry[]> {
  if (!isIndexedDbAvailable()) return [];
  const db = await openOfflineDb();
  const tx = db.transaction('registerCache', 'readonly');
  const idx = tx.objectStore('registerCache').index('by_shop');
  return (await reqToPromise(idx.getAll(shopId))) as RegisterCacheEntry[];
}

export async function putGenericCache<T>(
  storeName: 'overviewCache' | 'reportsCache',
  shopId: string,
  key: string,
  data: T
): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openOfflineDb();
  const tx = db.transaction(storeName, 'readwrite');
  const entry: GenericCacheEntry<T> = {
    key,
    shopId,
    data,
    updatedAt: Date.now(),
  };
  tx.objectStore(storeName).put(entry);
  await txDone(tx);
}

export async function getGenericCache<T>(
  storeName: 'overviewCache' | 'reportsCache',
  key: string
): Promise<T | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await openOfflineDb();
  const tx = db.transaction(storeName, 'readonly');
  const entry = (await reqToPromise(tx.objectStore(storeName).get(key))) as
    | GenericCacheEntry<T>
    | undefined;
  return entry?.data ?? null;
}

export async function enqueueSyncItem(
  item: Omit<SyncQueueItem, 'id'>
): Promise<number> {
  const db = await openOfflineDb();
  const tx = db.transaction('syncQueue', 'readwrite');
  const id = (await reqToPromise(tx.objectStore('syncQueue').add(item))) as number;
  await txDone(tx);
  return id;
}

export async function getSyncQueueForShop(
  shopId: string
): Promise<SyncQueueItem[]> {
  if (!isIndexedDbAvailable()) return [];
  const db = await openOfflineDb();
  const tx = db.transaction('syncQueue', 'readonly');
  const idx = tx.objectStore('syncQueue').index('by_shop');
  const items = (await reqToPromise(idx.getAll(shopId))) as SyncQueueItem[];
  return items.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
}

export async function countSyncQueueForShop(shopId: string): Promise<number> {
  if (!isIndexedDbAvailable()) return 0;
  const db = await openOfflineDb();
  const tx = db.transaction('syncQueue', 'readonly');
  const idx = tx.objectStore('syncQueue').index('by_shop');
  return (await reqToPromise(idx.count(shopId))) as number;
}

export async function updateSyncQueueItem(item: SyncQueueItem): Promise<void> {
  const db = await openOfflineDb();
  const tx = db.transaction('syncQueue', 'readwrite');
  tx.objectStore('syncQueue').put(item);
  await txDone(tx);
}

export async function deleteSyncQueueItem(id: number): Promise<void> {
  const db = await openOfflineDb();
  const tx = db.transaction('syncQueue', 'readwrite');
  tx.objectStore('syncQueue').delete(id);
  await txDone(tx);
}

export async function putIdMapping(
  shopId: string,
  tempId: string,
  realId: string
): Promise<void> {
  const db = await openOfflineDb();
  const tx = db.transaction('idMap', 'readwrite');
  const entry: IdMapEntry = { tempId, realId, shopId };
  tx.objectStore('idMap').put(entry);
  await txDone(tx);
}

export async function getIdMapForShop(shopId: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (!isIndexedDbAvailable()) return map;
  const db = await openOfflineDb();
  const tx = db.transaction('idMap', 'readonly');
  const all = (await reqToPromise(tx.objectStore('idMap').getAll())) as IdMapEntry[];
  for (const e of all) {
    if (e.shopId === shopId) map.set(e.tempId, e.realId);
  }
  return map;
}

/**
 * Wipes cached view data (register, overview, reports) when a user is logged out
 * or temporarily suspended so they cannot access the app offline, while safely
 * PRESERVING `syncQueue` and `idMap` so no unsynced offline entries are ever lost.
 * When the user logs back in / is re-activated, their queued entries auto-sync!
 */
export async function clearShopOfflineViewCache(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openOfflineDb();
    const storeNames = ['registerCache', 'overviewCache', 'reportsCache'];
    const tx = db.transaction(storeNames, 'readwrite');
    for (const name of storeNames) {
      if (db.objectStoreNames.contains(name)) {
        tx.objectStore(name).clear();
      }
    }
    await txDone(tx);
  } catch {
    // ignore — never destroy syncQueue on partial failure
  }
}

/**
 * Completely wipes offline IndexedDB cache + queued mutations + temp ID maps.
 */
export async function clearShopOfflineData(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  try {
    const db = await openOfflineDb();
    const storeNames = ['registerCache', 'overviewCache', 'reportsCache', 'syncQueue', 'idMap'];
    const tx = db.transaction(storeNames, 'readwrite');
    for (const name of storeNames) {
      if (db.objectStoreNames.contains(name)) {
        tx.objectStore(name).clear();
      }
    }
    await txDone(tx);
  } catch {
    // Fallback: delete whole offline database if open transaction fails
    try {
      dbPromise = null;
      window.indexedDB.deleteDatabase(DB_NAME);
    } catch {
      // ignore
    }
  }
}
