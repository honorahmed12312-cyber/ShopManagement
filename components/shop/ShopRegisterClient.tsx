'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Store,
  Calendar,
  Printer,
  Settings,
  Home,
  ShoppingCart,
  BarChart2,
  Coins,
  Package,
  Tag,
  BarChart3,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  ClipboardList,
  LogOut,
  Globe,
  MessageCircle,
  Wallet,
  Receipt,
  Menu,
  X,
} from 'lucide-react';
import type { ProductItem, RegisterResponse } from './types';
import { shopFetch } from '@/lib/shop-client-fetch';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { formatNum, formatQty, round2 } from '@/lib/format';
import { pickName, useShopText, type Lang } from './lang';
import { TableRowsSkeleton } from './ShopSkeleton';
import { ShopBottomNav } from './ShopBottomNav';
import { ShopThemeSelect } from './ShopThemeSelect';
import { ShopPwaControls } from './ShopPwaControls';
import {
  ThermalRegisterReceipt,
  ThermalCustomerSaleReceipt,
  triggerThermalPrint,
  applyThermalWidthAttr,
  type CustomerReceiptData,
} from './ThermalReceipt';
import {
  ProductSearchSelect,
  CustomerCartBox,
  type PosCartItem,
  type SafeSearchProduct,
} from './PosSearchCart';
import {
  DEFAULT_VISIBLE_COLUMNS,
  loadShowKhataTab,
  loadShowProfits,
  loadShowTodayProfit,
  loadShowTotalStockValue,
  loadVisibleColumns,
  type VisibleColumns,
} from './column-visibility';
import {
  OFFLINE_DATA_CHANGED_EVENT,
  safeSeedRegisterCacheFromSSR,
  warmOfflineCaches,
} from '@/lib/offline-sync';
import { getRegisterCache } from '@/lib/offline-db';
import { SalesOverviewChart } from './SalesOverviewChart';
import {
  AddItemModal,
  ConfirmDeleteModal,
  EditProductModal,
  ExpensesModal,
  ProductsInventoryModal,
  QuickSaleModal,
  ReportsModal,
  SettingsPinModal,
  ShopSettingsModal,
} from './ShopModals';
import { GalaModal } from './GalaModal';

function formatCompactK(val: number): string {
  if (Math.abs(val) >= 1000) {
    return `${(val / 1000).toFixed(2)}K`;
  }
  return formatNum(val);
}

function formatDisplayDate(iso: string): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  return dt.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatShortDate(iso: string): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });
}

function formatTableDate(iso: string): string {
  if (!iso || !iso.includes('-')) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
}

export function ShopRegisterClient({
  initialData,
  todayIso,
  supportShopId,
  isSuperAdminSupport,
  ownerLabel,
}: {
  initialData: RegisterResponse;
  todayIso: string;
  supportShopId: string | null;
  isSuperAdminSupport: boolean;
  ownerLabel?: string;
}) {
  const [data, setData] = useState<RegisterResponse>(initialData);
  const [selectedDate, setSelectedDate] = useState(initialData.date || todayIso);
  const [lang, setLang] = useState<Lang>('en');
  const dateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') {
      setLang(saved);
    }
  }, []);

  function toggleLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  const t = useShopText(lang);

  useEffect(() => {
    setData(initialData);
    setSelectedDate(initialData.date || todayIso);
  }, [initialData, todayIso]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals
  const [showAddItem, setShowAddItem] = useState(false);
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [salePreSelectedId, setSalePreSelectedId] = useState<string | null>(null);
  const [showProductsModal, setShowProductsModal] = useState(false);
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [showGalaModal, setShowGalaModal] = useState(false);
  const [showExpensesModal, setShowExpensesModal] = useState(false);
  const [showSettingsPin, setShowSettingsPin] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    productId: string;
    name: string;
    hasTodayEntries: boolean;
    hasPastHistory: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState<string | null>(null);
  const [visibleCols, setVisibleCols] = useState<VisibleColumns>(DEFAULT_VISIBLE_COLUMNS);
  const [showKhataTab, setShowKhataTab] = useState(true);
  const [showProfits, setShowProfits] = useState(true);
  const [showTodayProfit, setShowTodayProfit] = useState(true);
  const [showTotalStockValue, setShowTotalStockValue] = useState(true);
  const [cartItems, setCartItems] = useState<PosCartItem[]>([]);
  const [customerReceipt, setCustomerReceipt] = useState<CustomerReceiptData | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const cartCheckoutRef = useRef<(() => void) | null>(null);

  const tenantId = data.shop.id;
  const tenantQuery = `?tenantId=${encodeURIComponent(tenantId)}`;

  // Global ESC shortcut: clears search field & closes/empties Customer Cart (when no modal is open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const anyModalOpen =
        showAddItem ||
        showSaleModal ||
        showProductsModal ||
        showReportsModal ||
        showGalaModal ||
        showExpensesModal ||
        showSettingsPin ||
        showSettingsModal ||
        Boolean(editingProduct) ||
        Boolean(deleteTarget);
      if (anyModalOpen) return;

      if (search !== '' || cartItems.length > 0) {
        e.preventDefault();
        setSearch('');
        setCartItems([]);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    search,
    cartItems.length,
    showAddItem,
    showSaleModal,
    showProductsModal,
    showReportsModal,
    showGalaModal,
    showExpensesModal,
    showSettingsPin,
    showSettingsModal,
    editingProduct,
    deleteTarget,
  ]);

  // Load saved table column visibility, Khata tab & profit visibility settings per shop (works 100% offline)
  useEffect(() => {
    setVisibleCols(loadVisibleColumns(initialData.shop.id));
    setShowKhataTab(loadShowKhataTab(initialData.shop.id));
    setShowProfits(loadShowProfits(initialData.shop.id));
    setShowTodayProfit(loadShowTodayProfit(initialData.shop.id));
    setShowTotalStockValue(loadShowTotalStockValue(initialData.shop.id));
  }, [initialData.shop.id]);

  // Clear temporary customer sale receipt after print dialog closes
  useEffect(() => {
    const onAfterPrint = () => setCustomerReceipt(null);
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  // Safe IndexedDB cache seed: NEVER overwrite newer offline data with stale SW-cached HTML SSR props!
  useEffect(() => {
    applyThermalWidthAttr(initialData.shop.printFormat);
    let cancelled = false;
    safeSeedRegisterCacheFromSSR(initialData.shop.id, initialData.date, initialData).then(
      async (status) => {
        if (cancelled) return;
        if (status === 'use-offline') {
          const res = await shopFetch(
            initialData.shop.id,
            `/api/shop/register?tenantId=${encodeURIComponent(initialData.shop.id)}&date=${encodeURIComponent(initialData.date)}`
          ).catch(() => null);
          if (res && res.ok && !cancelled) {
            const offlineJson: RegisterResponse = await res.json();
            setData(offlineJson);
          }
        } else {
          warmOfflineCaches(initialData.shop.id, todayIso, supportShopId);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [initialData, todayIso, supportShopId]);

  const fetchRegister = useCallback(
    async (dateStr: string) => {
      // Stale-While-Revalidate: show cached IndexedDB snapshot instantly (0ms)
      // while fresh Neon data loads silently in the background!
      let showedCache = false;
      try {
        const cached = await getRegisterCache(tenantId, dateStr);
        if (cached) {
          setData(cached);
          showedCache = true;
        }
      } catch {
        // ignore cache read error
      }
      if (!showedCache) setLoading(true);
      try {
        const res = await shopFetch(
          tenantId,
          `/api/shop/register${tenantQuery}&date=${encodeURIComponent(dateStr)}`
        );
        if (res.ok) {
          const json: RegisterResponse = await res.json();
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [tenantQuery, tenantId]
  );

  // Also refresh live view whenever offline mutations emit updates or user goes offline
  useEffect(() => {
    const onOfflineChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ shopId?: string; date?: string }>).detail;
      if (!detail || detail.shopId !== tenantId) return;
      if (!detail.date || detail.date === selectedDate) {
        fetchRegister(selectedDate);
      }
    };
    window.addEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
    return () => window.removeEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
  }, [tenantId, selectedDate, fetchRegister]);

  function handleDateChange(newDate: string) {
    if (!newDate) return;
    setSelectedDate(newDate);
    fetchRegister(newDate);
  }

  const [notify, setNotify] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  function showNotify(msg: string, type: 'success' | 'error' = 'success') {
    setNotify({ msg, type });
    setTimeout(() => setNotify(null), 3000);
  }

  const isViewingToday = selectedDate === todayIso;

  function handleDeleteRow(
    productId: string,
    nameEn: string,
    hasTodayEntries: boolean,
    hasPastHistory: boolean
  ) {
    if (!isViewingToday) {
      showNotify(
        lang === 'ur'
          ? 'پرانی تاریخ کا ڈیٹا حذف نہیں ہو سکتا۔ صرف آج کا ڈیٹا حذف کیا جا سکتا ہے۔'
          : 'Past date records cannot be deleted. Only today\'s data can be deleted.',
        'error'
      );
      return;
    }
    if (hasPastHistory && !hasTodayEntries) {
      showNotify(
        lang === 'ur'
          ? 'اس سامان کا پرانا ریکارڈ موجود ہے، اس لیے حذف نہیں ہو سکتا۔'
          : 'This product has past records and cannot be deleted.',
        'error'
      );
      return;
    }
    setDeleteTarget({ productId, name: nameEn, hasTodayEntries, hasPastHistory });
  }

  async function confirmDeleteRow(scope: 'day' | 'product') {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const qs =
        scope === 'product'
          ? `${tenantQuery}&scope=product`
          : `${tenantQuery}&scope=day&date=${selectedDate}`;
      const res = await shopFetch(
        tenantId,
        `/api/shop/items/${deleteTarget.productId}${qs}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        const result = await res.json().catch(() => ({}));
        showNotify(
          result.deletedScope === 'product'
            ? `"${deleteTarget.name}" removed from table & inventory.`
            : `"${deleteTarget.name}" entry for ${formatTableDate(selectedDate)} removed.`
        );
        setDeleteTarget(null);
        fetchRegister(selectedDate);
      } else {
        const err = await res.json().catch(() => ({}));
        showNotify(err.error || 'Failed to delete.', 'error');
      }
    } finally {
      setDeleting(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.assign('/login');
  }

  const currency = data.shop.currencySymbol || 'Rs.';
  const purchasedCountForDate = data.rows.filter((r) => r.purchasedQty > 0).length;
  const soldCountForDate = data.rows.filter(
    (r) => r.soldQty > 0 || (r.udhaarQty ?? 0) > 0
  ).length;
  const filteredRows = data.rows.filter((r) => {
    const matchesSearch =
      r.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      (r.nameUr && r.nameUr.includes(search));
    if (!matchesSearch) return false;
    if (!isViewingToday) {
      return r.purchasedQty > 0 || r.soldQty > 0 || (r.udhaarQty ?? 0) > 0;
    }
    return true;
  });

  const tableTotals = filteredRows.reduce(
    (acc, r) => {
      const stockCost = Math.max(0, r.currentStock) * r.purchaseRate;
      const stockProf = Math.max(0, r.currentStock) * (r.sellingRate - r.purchaseRate);
      const purchCost = Math.max(0, r.purchasedQty) * r.purchaseRate;
      const purchProf = Math.max(0, r.purchasedQty) * (r.sellingRate - r.purchaseRate);
      return {
        totalCost: acc.totalCost + r.totalCost,
        totalSelling: acc.totalSelling + r.totalSelling,
        profit: acc.profit + r.profit,
        stockProfit: acc.stockProfit + stockProf,
        stockCost: acc.stockCost + stockCost,
        purchaseCost: acc.purchaseCost + purchCost,
        purchaseProfit: acc.purchaseProfit + purchProf,
      };
    },
    {
      totalCost: 0,
      totalSelling: 0,
      profit: 0,
      stockProfit: 0,
      stockCost: 0,
      purchaseCost: 0,
      purchaseProfit: 0,
    }
  );
  const tableTotalMargin =
    tableTotals.totalSelling > 0
      ? (tableTotals.profit / tableTotals.totalSelling) * 100
      : tableTotals.purchaseCost > 0
        ? (tableTotals.purchaseProfit / tableTotals.purchaseCost) * 100
        : tableTotals.stockCost > 0
          ? (tableTotals.stockProfit / tableTotals.stockCost) * 100
          : 0;
  const tableMarginSource =
    tableTotals.totalSelling > 0
      ? t.isUr
        ? 'سیل مارجن'
        : 'Sales margin'
      : tableTotals.purchaseCost > 0
        ? t.isUr
          ? 'خریداری مارجن'
          : 'Purchase margin'
        : tableTotals.stockCost > 0
          ? t.isUr
            ? 'اسٹاک مارجن'
            : 'Stock margin'
          : '';

  // Donut Chart Calculations (no fake static ratio when stock is 0)
  const purchaseVal = Math.max(0, data.kpis.totalStockPurchaseValue);
  const currentVal = Math.max(0, data.kpis.totalStockValue);
  const donutSum = purchaseVal + currentVal;
  const purchaseRatio = donutSum > 0 ? purchaseVal / donutSum : 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const purchaseDash = purchaseRatio * circumference;
  const currentDash = donutSum > 0 ? circumference - purchaseDash : 0;

  const visibleColCount =
    3 + // #, Date, Current Stock
    Object.values(visibleCols).filter(Boolean).length;
  const footerLeadingColSpan =
    2 + // #, Date
    (visibleCols.product ? 1 : 0) +
    (visibleCols.qty ? 1 : 0) +
    (visibleCols.purchaseRate ? 1 : 0) +
    (visibleCols.sellingRate ? 1 : 0);
  const showPosCart = cartItems.length > 0;

  function handleSelectSearchProduct(p: SafeSearchProduct) {
    if (p.currentStock <= 0) {
      showNotify(
        lang === 'ur' ? `"${p.nameEn}" کا اسٹاک ختم ہے۔` : `"${p.nameEn}" is out of stock.`,
        'error'
      );
      return;
    }
    setCartItems((prev) => {
      const existing = prev.find((c) => c.productId === p.id);
      if (existing) {
        if (existing.quantity + 1 > p.currentStock) {
          showNotify(
            lang === 'ur'
              ? `مزید اسٹاک موجود نہیں (${formatQty(p.currentStock)} ${p.unit})`
              : `Max available stock: ${formatQty(p.currentStock)} ${p.unit}.`,
            'error'
          );
          return prev;
        }
        return prev.map((c) =>
          c.productId === p.id ? { ...c, quantity: round2(c.quantity + 1) } : c
        );
      }
      return [
        ...prev,
        {
          productId: p.id,
          nameEn: p.nameEn,
          nameUr: p.nameUr,
          unit: p.unit,
          sellingRate: p.sellingRate,
          maxStock: p.currentStock,
          quantity: p.currentStock >= 1 ? 1 : round2(p.currentStock),
        },
      ];
    });
  }

  // Weekly Sales & Profit points for SalesOverviewChart
  const salesOverviewWeek = data.weeklySummary.map((d) => ({
    key: d.date,
    label: d.label,
    sales: d.sale,
    profit: d.profit ?? 0,
  }));

  return (
    <div className="min-h-screen w-full p-0 relative has-thermal-receipt">
      {/* Dedicated Thermal Receipt (80mm / 58mm): Customer Sale Receipt OR Daily Closing Receipt */}
      {customerReceipt ? (
        <ThermalCustomerSaleReceipt receipt={customerReceipt} />
      ) : (
        <ThermalRegisterReceipt data={data} dateLabel={formatDisplayDate(selectedDate)} />
      )}

      <div className="screen-only-print-hide">
      {/* Ambient floating light orbs for true glassmorphism depth */}
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-sky-400/25 blur-3xl no-print" />
      <div className="pointer-events-none fixed top-12 -right-24 w-96 h-96 rounded-full bg-indigo-400/22 blur-3xl no-print" />
      <div className="pointer-events-none fixed -bottom-28 left-1/3 w-96 h-96 rounded-full bg-emerald-400/18 blur-3xl no-print" />

      <div className="relative z-10 w-full min-h-screen glass-shell rounded-none border-x-0 border-t-0 overflow-x-clip print-clean">
        {/* Toast Notification */}
        {notify && (
          <div className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-2xl border border-white/30 backdrop-blur-xl text-sm font-semibold flex items-center gap-2 transition-all ${notify.type === 'error'
              ? 'bg-rose-600/92 text-white'
              : 'bg-emerald-600/92 text-white'
            }`}>
            {notify.type === 'error'
              ? <AlertTriangle className="w-4 h-4 shrink-0" />
              : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {notify.msg}
          </div>
        )}

        {/* Support Mode Banner for Super Admin */}
        {isSuperAdminSupport && (
          <div className="bg-amber-100/85 backdrop-blur border-b border-amber-300/70 text-amber-900 px-4 py-1.5 text-xs font-semibold flex items-center justify-between no-print">
            <span>
              Support Mode Active • Tenant ID: {data.shop.id} ({data.shop.name})
            </span>
            <a href="/admin" className="underline font-bold">
              Back to Super Admin
            </a>
          </div>
        )}

        {/* Auto Plan Expiry Warning Banner (shows when plan expires within 3 days) */}
        {(() => {
          const expRaw = data.shop.planExpiresAt;
          if (!expRaw || isSuperAdminSupport) return null;
          const expMs = new Date(expRaw).getTime();
          if (!Number.isFinite(expMs)) return null;
          const diffMs = expMs - new Date(`${todayIso}T00:00:00Z`).getTime();
          const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
          if (daysLeft > 3) return null;
          const isExpired = daysLeft <= 0;
          return (
            <div
              className={`border-b px-4 sm:px-5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 no-print ${
                isExpired
                  ? 'bg-rose-600 text-white border-rose-700'
                  : 'bg-amber-400 text-[#1a1400] border-amber-500/70'
              }`}
              dir={lang === 'ur' ? 'rtl' : 'ltr'}
            >
              <div className={`inline-flex items-center gap-2 font-bold ${lang === 'ur' ? 'font-urdu' : ''}`}>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {isExpired
                    ? lang === 'ur'
                      ? 'آپ کا ماہانہ پلان ختم ہو چکا ہے! اکاؤنٹ جاری رکھنے کے لیے فوری تجدید کروائیں۔'
                      : 'Your monthly plan has expired! Please renew now to avoid interruption.'
                    : lang === 'ur'
                      ? `یاددہانی: آپ کا پلان ${daysLeft} دن میں ختم ہونے والا ہے (${formatTableDate(expRaw.slice(0, 10))})۔`
                      : `Reminder: Your plan expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'} (${formatTableDate(expRaw.slice(0, 10))}).`}
                </span>
              </div>
              <a
                href="https://wa.me/923155063557"
                target="_blank"
                rel="noreferrer"
                dir="ltr"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 transition ${
                  isExpired
                    ? 'bg-white text-rose-700 hover:bg-rose-50'
                    : 'bg-[#1a1400] text-amber-300 hover:bg-slate-900'
                }`}
              >
                Renew • 03155063557
              </a>
            </div>
          );
        })()}

        {/* Dynamic Broadcast Announcement from DB */}
        {data.announcement && data.announcement.id !== dismissedAnnouncementId && (
          <div className="bg-sky-50/80 backdrop-blur border-b border-sky-200/70 text-sky-950 px-5 py-1.5 text-xs flex items-center justify-between gap-3 no-print">
            <div>
              <span className="font-bold">{data.announcement.title}: </span>
              <span>{data.announcement.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setDismissedAnnouncementId(data.announcement!.id)}
              className="text-sky-700 hover:underline font-bold shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 1. FIXED STICKY TOP NAVBAR */}
        <header className="sticky top-0 z-40 glass-header text-white px-2.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 shadow-[0_6px_22px_-10px_rgba(10,48,85,0.5)]">
          {/* Brand */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 sm:flex-initial">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl glass-pill-btn flex items-center justify-center shrink-0">
              <Store className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#FFD166] drop-shadow" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[14.5px] sm:text-lg lg:text-xl font-extrabold text-[#FFD166] tracking-tight leading-none truncate drop-shadow-sm">
                {data.shop.name}
              </h1>
              <p className="hidden sm:block text-[11px] text-sky-100/90 mt-0.5 font-medium truncate">
                {data.shop.subtitle}
                {ownerLabel ? ` • ${ownerLabel}` : ''}
              </p>
            </div>
          </div>

          {/* Center Date Picker (Always visible on mobile & desktop) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-sky-100/95">
              <Calendar className="w-3.5 h-3.5 text-amber-300" />
              <span className={t.isUr ? 'font-urdu' : ''}>{t.date}</span>
            </span>
            <button
              type="button"
              onClick={() => dateInputRef.current?.showPicker()}
              className="relative inline-flex items-center gap-1 sm:gap-1.5 bg-white/95 backdrop-blur text-slate-800 px-2 sm:px-3 py-1 rounded-xl text-[11px] sm:text-[13px] font-bold shadow-[0_6px_18px_-6px_rgba(0,0,0,0.35)] border border-white cursor-pointer hover:bg-white transition whitespace-nowrap"
            >
              <span className="sm:hidden">{formatShortDate(selectedDate)}</span>
              <span className="hidden sm:inline">{formatDisplayDate(selectedDate)}</span>
              <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#134D85] shrink-0" />
            </button>
            <input
              ref={dateInputRef}
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="absolute opacity-0 pointer-events-none w-0 h-0"
            />
          </div>

          {/* Right Action Area */}
          <div className="flex items-center gap-1.5 shrink-0 no-print">
            {/* Offline Status / Auto-Sync / Install App (mounted ONCE for mobile & desktop) */}
            <ShopPwaControls
              shopId={tenantId}
              lang={lang}
              onSynced={() => fetchRegister(selectedDate)}
            />

            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              aria-label={t.isUr ? 'مینیو کھولیں' : 'Open menu'}
              onClick={() => setShowMobileMenu(true)}
              className="sm:hidden inline-flex items-center justify-center glass-pill-btn w-8 h-8 rounded-xl cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4 text-[#FFD166]" />
            </button>

            {/* Desktop Controls (exact original layout, hidden on mobile) */}
            <div className="hidden sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
              {/* Theme Switcher Dropdown */}
              <ShopThemeSelect lang={lang} />

              {/* Language Toggle (Separated EN | اردو) */}
              <div
                className="inline-flex items-center rounded-xl glass-pill-btn p-0.5 gap-0.5 shrink-0"
                title="Switch Language"
              >
                <Globe className="w-3.5 h-3.5 text-amber-300 mx-1" />
                <button
                  type="button"
                  onClick={() => toggleLang('en')}
                  className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold cursor-pointer transition ${
                    lang === 'en'
                      ? 'bg-white text-[#0A3055] shadow-sm'
                      : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => toggleLang('ur')}
                  className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold font-urdu cursor-pointer transition ${
                    lang === 'ur'
                      ? 'bg-white text-[#0A3055] shadow-sm'
                      : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  اردو
                </button>
              </div>

              <button
                type="button"
                onClick={() => triggerThermalPrint(data.shop.printFormat)}
                title={t.isUr ? 'تھرمل رسید پرنٹ (80mm / 58mm)' : 'Thermal Receipt Print (80mm / 58mm)'}
                className="inline-flex items-center justify-center gap-1 glass-pill-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className={t.isUr ? 'font-urdu' : ''}>
                  {t.isUr ? 'تھرمل پرنٹ' : 'Receipt'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsPin(true)}
                title={t.settings}
                className="inline-flex items-center justify-center gap-1 glass-pill-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className={t.isUr ? 'font-urdu' : ''}>{t.settings}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedDate(todayIso);
                  fetchRegister(todayIso);
                }}
                title={t.home}
                className="inline-flex items-center justify-center gap-1 glass-pill-btn px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
              >
                <Home className="w-3.5 h-3.5" />
                <span className={`hidden md:inline ${t.isUr ? 'font-urdu' : ''}`}>{t.home}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="inline-flex items-center justify-center gap-1 bg-rose-500/90 hover:bg-rose-600 border border-white/25 px-2.5 py-1.5 rounded-xl text-xs font-semibold shadow-md cursor-pointer transition shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Slide-Over Menu Drawer */}
        {showMobileMenu && (
          <div className="sm:hidden fixed inset-0 z-[70] no-print flex justify-end">
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
              onClick={() => setShowMobileMenu(false)}
            />
            <aside
              dir={t.isUr ? 'rtl' : 'ltr'}
              className="relative z-10 w-[82vw] max-w-[310px] h-full bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="glass-header text-white px-4 py-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#FFD166] truncate">
                    {data.shop.name}
                  </div>
                  <div className="text-[10.5px] text-sky-100/85 truncate">
                    {ownerLabel || data.shop.subtitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMobileMenu(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 rounded-xl glass-pill-btn flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                {/* Quick Views Section */}
                <div>
                  <div className={`text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1 ${t.isUr ? 'font-urdu text-[11px]' : ''}`}>
                    {t.isUr ? 'فوری مینو' : 'Quick Tools'}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileMenu(false);
                        setShowProductsModal(true);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 text-xs font-bold cursor-pointer ${t.isUr ? 'font-urdu' : ''}`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Package className="w-4 h-4 text-[#0F4C81]" />
                        <span>{t.productsBtn}</span>
                      </span>
                      <span className="text-[10.5px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#0F4C81]/10 text-[#0F4C81]">
                        {data.allProducts.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileMenu(false);
                        setShowSaleModal(true);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 text-xs font-bold cursor-pointer ${t.isUr ? 'font-urdu' : ''}`}
                    >
                      <Tag className="w-4 h-4 text-emerald-600" />
                      <span>{t.salesBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileMenu(false);
                        setShowReportsModal(true);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 text-xs font-bold cursor-pointer ${t.isUr ? 'font-urdu' : ''}`}
                    >
                      <BarChart3 className="w-4 h-4 text-amber-600" />
                      <span>{t.reportsBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Preferences Section */}
                <div>
                  <div className={`text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1 ${t.isUr ? 'font-urdu text-[11px]' : ''}`}>
                    {t.isUr ? 'زبان اور سیٹنگز' : 'Preferences'}
                  </div>
                  <div className="space-y-2">
                    {/* Language */}
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                      <span className={`inline-flex items-center gap-2 text-xs font-bold text-slate-700 ${t.isUr ? 'font-urdu' : ''}`}>
                        <Globe className="w-4 h-4 text-amber-600" />
                        <span>{t.isUr ? 'زبان' : 'Language'}</span>
                      </span>
                      <div className="inline-flex items-center rounded-lg bg-slate-200/80 p-0.5 gap-0.5">
                        <button
                          type="button"
                          onClick={() => toggleLang('en')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                            lang === 'en'
                              ? 'bg-[#0A3055] text-white shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          EN
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleLang('ur')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold font-urdu cursor-pointer transition ${
                            lang === 'ur'
                              ? 'bg-[#0A3055] text-white shadow-xs'
                              : 'text-slate-600'
                          }`}
                        >
                          اردو
                        </button>
                      </div>
                    </div>

                    {/* Theme */}
                    <ShopThemeSelect lang={lang} variant="drawer" />
                  </div>
                </div>

                {/* Actions Section */}
                <div>
                  <div className={`text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1 ${t.isUr ? 'font-urdu text-[11px]' : ''}`}>
                    {t.isUr ? 'مزید آپشنز' : 'Controls'}
                  </div>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileMenu(false);
                        triggerThermalPrint(data.shop.printFormat);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 text-xs font-bold cursor-pointer ${t.isUr ? 'font-urdu' : ''}`}
                    >
                      <Printer className="w-4 h-4 text-slate-600" />
                      <span>{t.isUr ? 'تھرمل رسید پرنٹ' : 'Thermal Receipt Print'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileMenu(false);
                        setSearch('');
                        setSelectedDate(todayIso);
                        fetchRegister(todayIso);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 text-xs font-bold cursor-pointer ${t.isUr ? 'font-urdu' : ''}`}
                    >
                      <Home className="w-4 h-4 text-slate-600" />
                      <span>{t.isUr ? 'آج کی تاریخ پر جائیں' : 'Home / Go to Today'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileMenu(false);
                        setShowSettingsPin(true);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 text-xs font-bold cursor-pointer ${t.isUr ? 'font-urdu' : ''}`}
                    >
                      <Settings className="w-4 h-4 text-[#0F4C81]" />
                      <span>{t.settings}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Drawer Footer: Logout */}
              <div className="p-3.5 border-t border-slate-200 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    handleLogout();
                  }}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm cursor-pointer transition ${t.isUr ? 'font-urdu' : ''}`}
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.isUr ? 'لاگ آؤٹ' : 'Logout'}</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        <div className="px-2 sm:px-3 py-2.5 space-y-2.5 w-full">
          {/* 2. ULTRA-COMPACT RESPONSIVE KPI BOXES */}
          <div
            className={`grid grid-cols-2 ${
              2 + (showTodayProfit ? 1 : 0) + (showTotalStockValue ? 1 : 0) === 4
                ? 'lg:grid-cols-4'
                : 2 + (showTodayProfit ? 1 : 0) + (showTotalStockValue ? 1 : 0) === 3
                  ? 'lg:grid-cols-3'
                  : 'lg:grid-cols-2'
            } gap-1.5 sm:gap-2`}
          >
            {/* Today Purchase */}
            <div className="shop-kpi-box rounded-lg px-2.5 py-1.5 flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1d4ed8]/10 text-[#1d4ed8] border border-[#1d4ed8]/20 flex items-center justify-center shrink-0">
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className={`flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-600 leading-none ${t.isUr ? 'font-urdu flex-row-reverse' : ''}`}>
                  <span className="truncate">
                    {isViewingToday
                      ? t.todayPurchase
                      : t.isUr
                        ? `خریداری (${formatTableDate(selectedDate)})`
                        : `Purchase (${formatTableDate(selectedDate)})`}
                  </span>
                  <span
                    className="text-[9px] font-bold text-[#1d4ed8] bg-[#1d4ed8]/10 rounded px-1 shrink-0"
                    title={
                      isViewingToday
                        ? t.isUr
                          ? 'آج خریدے گئے پروڈکٹس'
                          : 'Products purchased today'
                        : t.isUr
                          ? `${formatTableDate(selectedDate)} کو خریدے گئے پروڈکٹس`
                          : `Products purchased on ${formatTableDate(selectedDate)}`
                    }
                  >
                    {purchasedCountForDate}
                  </span>
                </div>
                <div className="text-sm sm:text-[15px] xl:text-base font-extrabold text-slate-900 leading-tight mt-0.5 truncate">
                  {currency} {formatNum(data.kpis.todayPurchase)}
                </div>
              </div>
            </div>

            {/* Today Sale */}
            <div className="shop-kpi-box rounded-lg px-2.5 py-1.5 flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-600/10 text-emerald-700 border border-emerald-600/20 flex items-center justify-center shrink-0">
                <BarChart2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className={`flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-600 leading-none ${t.isUr ? 'font-urdu flex-row-reverse' : ''}`}>
                  <span className="truncate">
                    {isViewingToday
                      ? t.todaySale
                      : t.isUr
                        ? `فروخت (${formatTableDate(selectedDate)})`
                        : `Sale (${formatTableDate(selectedDate)})`}
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <span
                      className="text-[9px] font-bold text-emerald-700 bg-emerald-600/10 rounded px-1"
                      title={
                        isViewingToday
                          ? t.isUr
                            ? 'آج فروخت شدہ پروڈکٹس'
                            : 'Products sold today'
                          : t.isUr
                            ? `${formatTableDate(selectedDate)} کو فروخت شدہ پروڈکٹس`
                            : `Products sold on ${formatTableDate(selectedDate)}`
                      }
                    >
                      {soldCountForDate}
                    </span>
                    {data.kpis.todayKhataPayments > 0 ? (
                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1 truncate">
                        +{formatNum(data.kpis.todayKhataPayments)}
                      </span>
                    ) : data.kpis.todayUdhaarSales > 0 ? (
                      <span className="text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1 truncate">
                        {t.isUr ? 'ادھار' : 'Cr'}: {formatNum(data.kpis.todayUdhaarSales)}
                      </span>
                    ) : null}
                  </span>
                </div>
                <div className="text-sm sm:text-[15px] xl:text-base font-extrabold text-emerald-800 leading-tight mt-0.5 truncate">
                  {currency} {formatNum(data.kpis.todaySale)}
                </div>
              </div>
            </div>

            {/* Today Profit */}
            {showTodayProfit && (
              <div className="shop-kpi-box rounded-lg px-2.5 py-1.5 flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-500/12 text-amber-700 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className={`flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-600 leading-none ${t.isUr ? 'font-urdu flex-row-reverse' : ''}`}>
                    <span className="truncate">
                      {isViewingToday
                        ? t.todayProfit
                        : t.isUr
                          ? `منافع (${formatTableDate(selectedDate)})`
                          : `Profit (${formatTableDate(selectedDate)})`}
                    </span>
                    <span className="text-[9px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1 shrink-0">
                      {data.kpis.todayMarginPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-sm sm:text-[15px] xl:text-base font-extrabold text-amber-900 leading-tight mt-0.5 truncate">
                    {currency} {formatNum(data.kpis.todayProfit)}
                  </div>
                </div>
              </div>
            )}

            {/* Total Stock Value & Stock Profit */}
            {showTotalStockValue && (
              <div className="shop-kpi-box rounded-lg px-2.5 py-1.5 flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-700/10 text-slate-700 border border-slate-300 flex items-center justify-center shrink-0">
                  <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className={`flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-600 leading-none ${t.isUr ? 'font-urdu flex-row-reverse' : ''}`}>
                    <span className="truncate">
                      <span className="sm:hidden">{t.isUr ? 'کل اسٹاک' : 'Stock Value'}</span>
                      <span className="hidden sm:inline">{t.totalStockValue}</span>
                    </span>
                    {showProfits && (
                      <span className="text-[8.5px] sm:text-[9px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-1 shrink-0 whitespace-nowrap">
                        +{formatNum(Math.round(data.kpis.potentialStockProfit))}
                      </span>
                    )}
                  </div>
                  <div className="text-sm sm:text-[15px] xl:text-base font-extrabold text-slate-900 leading-tight mt-0.5 truncate">
                    {currency} {formatNum(data.kpis.totalStockValue)}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. SEARCH (SELECT DROPDOWN) & ACTION TOOLBAR */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 no-print">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
              <ProductSearchSelect
                shopId={tenantId}
                currency={currency}
                lang={lang}
                value={search}
                localProducts={data.allProducts}
                inputRef={searchInputRef}
                onChange={setSearch}
                onSelectProduct={handleSelectSearchProduct}
                onEscapeClear={() => {
                  setSearch('');
                  setCartItems([]);
                }}
                onVoiceCompleteSale={() => {
                  if (cartCheckoutRef.current) {
                    cartCheckoutRef.current();
                    return true;
                  }
                  return false;
                }}
              />
              <div
                className={`inline-flex items-center justify-between sm:justify-start gap-1.5 rounded-xl bg-white/95 border border-slate-300/90 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11.5px] sm:text-xs font-bold text-slate-700 shadow-xs shrink-0 whitespace-nowrap ${t.isUr ? 'font-urdu' : ''}`}
                title={t.isUr ? 'کل پروڈکٹس' : 'Total Products'}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#0F4C81] shrink-0" />
                  <span>{t.isUr ? 'کل پروڈکٹس:' : 'Total Products:'}</span>
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#0F4C81]/10 text-[#0F4C81] font-extrabold">
                  {data.allProducts.length}
                </span>
              </div>
            </div>

            {/* Mobile: ONLY 1 sleek row (3 daily hero actions: Add Item, Expense, Gala); Products/Sales/Reports live in Menu Drawer. Desktop: exact full bar. */}
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setShowProductsModal(true)}
                className={`hidden sm:inline-flex sm:order-1 shop-btn-tool items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${t.isUr ? 'font-urdu' : ''}`}
              >
                <Package className="w-3.5 h-3.5 text-white/85 shrink-0" />
                <span>{t.productsBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSaleModal(true)}
                className={`hidden sm:inline-flex sm:order-2 shop-btn-tool items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${t.isUr ? 'font-urdu' : ''}`}
              >
                <Tag className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>{t.salesBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowReportsModal(true)}
                className={`hidden sm:inline-flex sm:order-3 shop-btn-tool items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition whitespace-nowrap ${t.isUr ? 'font-urdu' : ''}`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{t.reportsBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowExpensesModal(true)}
                className={`order-2 sm:order-4 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer transition whitespace-nowrap ${t.isUr ? 'font-urdu' : ''}`}
                title={t.isUr ? 'آج کے دیگر اخراجات شامل کریں' : 'Add / Edit Other Expenses'}
              >
                <Receipt className="w-3.5 h-3.5 text-rose-100 shrink-0" />
                <span className="truncate sm:hidden">{t.isUr ? 'خرچہ' : 'Expense'}</span>
                <span className="hidden sm:inline">{t.isUr ? 'دیگر اخراجات' : 'Other Expense'}</span>
                {data.todayDetails.otherExpenses > 0 && (
                  <span className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-black">
                    {formatNum(data.todayDetails.otherExpenses)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowGalaModal(true)}
                className={`order-3 sm:order-5 inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer transition whitespace-nowrap ${t.isUr ? 'font-urdu' : ''}`}
                title={t.isUr ? 'گلہ / کیش حساب چیک کریں' : 'Check daily Cash / Gala drawer'}
              >
                <Wallet className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span className="truncate sm:hidden">{t.isUr ? 'گلہ' : 'Gala'}</span>
                <span className="hidden sm:inline">{t.isUr ? 'گلہ حساب' : 'Cash / Gala'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddItem(true)}
                className={`order-1 sm:order-6 shop-btn-add inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold cursor-pointer transition whitespace-nowrap ${t.isUr ? 'font-urdu' : ''}`}
              >
                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">{t.addItemBtn}</span>
              </button>
            </div>
          </div>

          {/* 4. MAIN REGISTER TABLE (always full width; cart slides over right edge on top) */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="overflow-auto max-h-[420px]">
            <table dir={t.dir} className="w-full text-xs sm:text-[13px] border-collapse min-w-[680px]">
              <thead>
                <tr className={`glass-panel-head text-white sticky top-0 z-10 ${t.isUr ? 'font-urdu' : ''}`}>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">#</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thDate}</th>
                  {visibleCols.product && (
                    <th className={`py-2.5 px-3 border-r border-white/15 ${t.isUr ? 'text-right' : 'text-left'}`}>{t.thProduct}</th>
                  )}
                  {visibleCols.qty && (
                    <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thQty}</th>
                  )}
                  {visibleCols.purchaseRate && (
                    <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thPurchaseRate}</th>
                  )}
                  {visibleCols.sellingRate && (
                    <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thSellingRate}</th>
                  )}
                  {visibleCols.totalCost && (
                    <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thTotalCost}</th>
                  )}
                  {visibleCols.totalSelling && (
                    <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thTotalSelling}</th>
                  )}
                  {visibleCols.profit && (
                    <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thProfit}</th>
                  )}
                  {visibleCols.marginPct && (
                    <th className="py-2.5 px-2.5 text-center bg-[#197B48] border-r border-white/15">{t.thMargin}</th>
                  )}
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thCurrentStock}</th>
                  {visibleCols.stockProfit && (
                    <th className="py-2.5 px-2.5 text-center bg-[#0f6b47] border-r border-white/15">
                      {t.isUr ? 'اسٹاک منافع' : 'Stock Profit'}
                    </th>
                  )}
                  {visibleCols.action && (
                    <th className="py-2.5 px-2.5 text-center no-print">{t.thAction}</th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <TableRowsSkeleton rows={6} />
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={visibleColCount} className="py-8 text-center text-slate-500">
                      No entries on {formatTableDate(selectedDate)}. Click{' '}
                      <span className="font-bold text-[#0F4C81]">&ldquo;+ Add Item&rdquo;</span> or{' '}
                      <span className="font-bold text-[#0F4C81]">&ldquo;Sales&rdquo;</span> to add entries.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => {
                    const matchedProduct = data.allProducts.find(
                      (p) => p.id === row.productId
                    );
                    const threshold = row.lowStockAlert ?? data.shop.lowStockThreshold;
                    const isLowStock = row.currentStock <= threshold;
                    const qtyDisplay =
                      row.purchasedQty > 0
                        ? `${formatQty(row.purchasedQty)} ${row.unit}`
                        : `${formatQty(row.soldQty)} ${row.unit}`;
                    return (
                      <tr
                        key={row.productId}
                        onClick={() =>
                          handleSelectSearchProduct({
                            id: row.productId,
                            nameEn: row.nameEn,
                            nameUr: row.nameUr,
                            unit: row.unit,
                            sellingRate: row.sellingRate,
                            currentStock: row.currentStock,
                          })
                        }
                        title={
                          t.isUr
                            ? 'کارٹ میں شامل کرنے کے لیے کلک کریں'
                            : 'Click to add to Cart'
                        }
                        className={`cursor-pointer ${idx % 2 === 0 ? 'bg-white hover:bg-sky-50/60' : 'bg-[#F7FAFE] hover:bg-sky-50/60'}`}
                      >
                        <td className="py-1.5 px-2.5 text-center font-semibold text-slate-600 border-r border-slate-200">
                          {idx + 1}
                        </td>
                        <td
                          className={`py-1.5 px-2.5 text-center border-r border-slate-200 whitespace-nowrap ${
                            row.purchasedQty === 0 && row.soldQty === 0
                              ? 'text-slate-400'
                              : 'text-slate-700 font-medium'
                          }`}
                          title={
                            row.purchasedQty === 0 && row.soldQty === 0 && row.date
                              ? t.isUr
                                ? `آخری خریداری کی تاریخ: ${formatTableDate(row.date)}`
                                : `Last purchase date: ${formatTableDate(row.date)}`
                              : undefined
                          }
                        >
                          {formatTableDate(row.date)}
                        </td>
                        {visibleCols.product && (
                          <td
                            dir={t.isUr ? 'rtl' : 'ltr'}
                            className={`py-1.5 px-3 font-semibold text-slate-900 border-r border-slate-200 ${t.isUr ? 'font-urdu text-right' : 'text-left'}`}
                          >
                            {pickName(lang, row.nameEn, row.nameUr)}
                          </td>
                        )}
                        {visibleCols.qty && (
                          <td className="py-1.5 px-2.5 text-center font-medium text-slate-800 border-r border-slate-200">
                            <div>{qtyDisplay}</div>
                            {row.purchasedQty > 0 && row.soldQty > 0 && (
                              <div className="text-[10.5px] font-semibold text-emerald-700">
                                {t.soldLabel}: {formatQty(row.soldQty)} {row.unit}
                              </div>
                            )}
                            {(row.udhaarQty ?? 0) > 0 && (
                              <div className="text-[10px] font-bold text-amber-700">
                                {t.isUr ? 'ادھار:' : 'Udhaar:'} {formatQty(row.udhaarQty ?? 0)} {row.unit}
                              </div>
                            )}
                          </td>
                        )}
                        {visibleCols.purchaseRate && (
                          <td className="py-1.5 px-2.5 text-center text-slate-800 border-r border-slate-200">
                            {currency} {formatNum(row.purchaseRate)}
                            {row.unit === 'kg' ? '/kg' : ''}
                          </td>
                        )}
                        {visibleCols.sellingRate && (
                          <td className="py-1.5 px-2.5 text-center text-slate-800 border-r border-slate-200">
                            {currency} {formatNum(row.sellingRate)}
                            {row.unit === 'kg' ? '/kg' : ''}
                          </td>
                        )}
                        {visibleCols.totalCost && (
                          <td className="py-1.5 px-2.5 text-center font-semibold text-slate-900 border-r border-slate-200">
                            {currency} {formatNum(row.totalCost)}
                          </td>
                        )}
                        {visibleCols.totalSelling && (
                          <td className="py-1.5 px-2.5 text-center font-semibold text-slate-900 border-r border-slate-200">
                            {currency} {formatNum(row.totalSelling)}
                          </td>
                        )}
                        {visibleCols.profit && (
                          <td className="py-1.5 px-2.5 text-center font-bold text-[#117C3E] border-r border-slate-200">
                            {currency} {formatNum(row.profit)}
                          </td>
                        )}
                        {visibleCols.marginPct && (
                          <td className="py-1.5 px-2.5 text-center font-bold text-[#117C3E] bg-[#E3F6EA] border-r border-slate-200">
                            {row.marginPct.toFixed(2)}%
                          </td>
                        )}
                        <td className={`py-1.5 px-2.5 text-center font-bold border-r border-slate-200 ${isLowStock ? 'text-rose-600 bg-rose-50' : 'text-slate-800'}`}>
                          {formatQty(row.currentStock)} {row.unit}
                        </td>
                        {visibleCols.stockProfit && (
                          <td className="py-1.5 px-2.5 text-center font-bold text-[#0f6b47] bg-emerald-50/70 border-r border-slate-200 whitespace-nowrap">
                            {currency}{' '}
                            {formatNum(
                              Math.max(0, row.currentStock) * (row.sellingRate - row.purchaseRate)
                            )}
                          </td>
                        )}
                        {visibleCols.action && (
                          <td className="py-1.5 px-2.5 text-center no-print" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => matchedProduct && setEditingProduct(matchedProduct)}
                                title="Edit Product"
                                className="text-[#1967B2] hover:bg-sky-100 p-1 rounded cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteRow(
                                    row.productId,
                                    row.nameEn,
                                    row.purchasedQty > 0 || row.soldQty > 0,
                                    Boolean(row.hasPastHistory)
                                  )
                                }
                                disabled={
                                  !isViewingToday ||
                                  (Boolean(row.hasPastHistory) &&
                                    !(row.purchasedQty > 0 || row.soldQty > 0))
                                }
                                title={
                                  !isViewingToday
                                    ? 'Past date data cannot be deleted'
                                    : row.hasPastHistory &&
                                        !(row.purchasedQty > 0 || row.soldQty > 0)
                                      ? 'Past records exist — protected from delete'
                                      : row.hasPastHistory
                                        ? "Delete Today's Entry Only"
                                        : 'Delete Product & Today\'s Data'
                                }
                                className={`p-1 rounded ${
                                  !isViewingToday ||
                                  (Boolean(row.hasPastHistory) &&
                                    !(row.purchasedQty > 0 || row.soldQty > 0))
                                    ? 'text-slate-300 cursor-not-allowed'
                                    : 'text-rose-600 hover:bg-rose-100 cursor-pointer'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>

              <tfoot className="sticky bottom-0 z-10">
                <tr className="bg-[#E6EEF8] border-t-2 border-[#0F4C81] font-bold text-slate-900">
                  <td colSpan={footerLeadingColSpan} className={`py-2 px-4 text-center text-sm ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.totalRow}
                  </td>
                  {visibleCols.totalCost && (
                    <td className="py-2 px-2.5 text-center">
                      {currency} {formatNum(tableTotals.totalCost)}
                    </td>
                  )}
                  {visibleCols.totalSelling && (
                    <td className="py-2 px-2.5 text-center">
                      {currency} {formatNum(tableTotals.totalSelling)}
                    </td>
                  )}
                  {visibleCols.profit && (
                    <td className="py-2 px-2.5 text-center text-[#117C3E]">
                      {currency} {formatNum(tableTotals.profit)}
                    </td>
                  )}
                  {visibleCols.marginPct && (
                    <td
                      className="py-2 px-2.5 text-center bg-[#CEEFDB] text-[#0E6A34]"
                      title={tableMarginSource || undefined}
                    >
                      {tableTotalMargin.toFixed(2)}%
                    </td>
                  )}
                  <td />
                  {visibleCols.stockProfit && (
                    <td className="py-2 px-2.5 text-center bg-[#DFF4E6] text-[#0f6b47] whitespace-nowrap">
                      {currency} {formatNum(tableTotals.stockProfit)}
                    </td>
                  )}
                  {visibleCols.action && <td />}
                </tr>
              </tfoot>
            </table>
            </div>
          </div>

          {/* 5. BOTTOM 4 SUMMARY PANELS */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {/* Panel 1: Total Stock Summary (Donut Chart) */}
            <div className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between">
              <div className="glass-panel-head text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                <span className={`inline-flex items-center gap-1.5 ${t.isUr ? 'font-urdu' : ''}`}>
                  <Package className="w-4 h-4 text-sky-200" />
                  <span>{t.totalStockSummary}</span>
                </span>
              </div>

              <div className="p-3.5 flex items-center gap-3">
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                    <circle
                      cx="55"
                      cy="55"
                      r={radius}
                      fill="transparent"
                      stroke="#E2E8F0"
                      strokeWidth="14"
                    />
                    {donutSum > 0 && (
                      <>
                        <circle
                          cx="55"
                          cy="55"
                          r={radius}
                          fill="transparent"
                          stroke="#1F75FE"
                          strokeWidth="14"
                          strokeDasharray={`${purchaseDash} ${circumference}`}
                        />
                        <circle
                          cx="55"
                          cy="55"
                          r={radius}
                          fill="transparent"
                          stroke="#22A85A"
                          strokeWidth="14"
                          strokeDasharray={`${currentDash} ${circumference}`}
                          strokeDashoffset={-purchaseDash}
                        />
                      </>
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatCompactK(data.kpis.totalStockValue)}
                    </span>
                    <span className={`text-[9px] font-semibold text-slate-600 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.stockValueCenter1}
                    </span>
                    <span className={`text-[9px] font-semibold text-slate-600 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.stockValueCenter2}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs flex-1">
                  <div>
                    <div className={`flex items-center gap-1.5 text-slate-700 font-semibold ${t.isUr ? 'font-urdu' : ''}`}>
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1F75FE]" />
                      <span>{t.purchaseValue}</span>
                    </div>
                    <div className="font-bold text-slate-900 pl-4">
                      {currency} {formatNum(data.kpis.totalStockPurchaseValue)}
                    </div>
                  </div>
                  <div>
                    <div className={`flex items-center gap-1.5 text-slate-700 font-semibold ${t.isUr ? 'font-urdu' : ''}`}>
                      <span className="w-2.5 h-2.5 rounded-full bg-[#22A85A]" />
                      <span>{t.currentStockValue}</span>
                    </div>
                    <div className="font-bold text-slate-900 pl-4">
                      {currency} {formatNum(data.kpis.totalStockValue)}
                    </div>
                  </div>
                  {showProfits && (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <TrendingUp className="w-4 h-4 text-[#117C3E]" />
                      <div>
                        <div className={`text-[11px] text-slate-600 font-semibold ${t.isUr ? 'font-urdu' : ''}`}>{t.totalProfit}</div>
                        <div className="font-bold text-[#117C3E]">
                          {currency} {formatNum(data.kpis.potentialStockProfit)}
                        </div>
                      </div>
                    </div>
                  )}
                  {showProfits && (
                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200/80">
                      <Coins className="w-4 h-4 text-[#B46909]" />
                      <div>
                        <div className={`text-[11px] text-slate-600 font-semibold ${t.isUr ? 'font-urdu' : ''}`}>
                          {t.isUr ? 'آج کا خالص منافع' : "Today's Profit (Net)"}
                        </div>
                        <div className="font-extrabold text-[#B46909]">
                          {currency} {formatNum(data.todayDetails.netProfit)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className={`mx-3 mb-3 bg-[#DFF4E6]/90 border border-[#96D9AC] rounded-xl px-3 py-1.5 flex items-center justify-center gap-2 text-xs font-bold text-[#10532C] ${t.isUr ? 'font-urdu' : ''}`}>
                <CheckCircle2 className="w-4 h-4 text-[#117C3E]" />
                <span>{t.profitMargin(data.kpis.potentialStockMargin.toFixed(2))}</span>
              </div>
            </div>

            {/* Panel 2: Sales Overview (Dual-Line Area Chart replacing Weekly Summary) */}
            <SalesOverviewChart
              tenantId={tenantId}
              selectedDate={selectedDate}
              initialWeekPoints={salesOverviewWeek}
              currency={currency}
              lang={lang}
            />

            {/* Panel 3: Today's Details */}
            <div className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between">
              <div className="glass-panel-head text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                <span className={`inline-flex items-center gap-1.5 ${t.isUr ? 'font-urdu' : ''}`}>
                  <ClipboardList className="w-4 h-4 text-sky-200" />
                  <span>
                    {isViewingToday
                      ? t.todaysDetails
                      : t.isUr
                        ? `تفصیلات (${formatTableDate(selectedDate)})`
                        : `Details (${formatTableDate(selectedDate)})`}
                  </span>
                </span>
              </div>

              <div className="divide-y divide-slate-200/80 text-xs flex-1">
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <div className={`font-bold text-slate-800 ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.totalPurchaseCost}
                  </div>
                  <div className="font-extrabold text-sm text-slate-900">
                    {currency} {formatNum(data.todayDetails.totalPurchaseCost)}
                  </div>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <div className={`font-bold text-slate-800 ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.totalSalesAmount}
                  </div>
                  <div className="font-extrabold text-sm text-slate-900">
                    {currency} {formatNum(data.todayDetails.totalSalesAmount)}
                  </div>
                </div>

                {data.todayDetails.khataPaymentsToday > 0 && (
                  <div className="px-3.5 py-2 flex items-center justify-between bg-sky-50/90">
                    <div className={`font-bold text-[#0d4bb5] ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr ? 'کھاتہ وصولی (آج شامل)' : 'Khata Payments (Incl.)'}
                    </div>
                    <div className="font-extrabold text-xs text-[#0d4bb5]">
                      + {currency} {formatNum(data.todayDetails.khataPaymentsToday)}
                    </div>
                  </div>
                )}

                {showProfits && (
                  <div className="px-3.5 py-2.5 flex items-center justify-between bg-[#E3F6EA]/90">
                    <div className={`font-bold text-[#117C3E] ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.grossProfit}
                    </div>
                    <div className="font-extrabold text-sm text-[#117C3E]">
                      {currency} {formatNum(data.todayDetails.grossProfit)}
                    </div>
                  </div>
                )}

                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <div className={`font-bold text-slate-800 ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.otherExpenses}
                  </div>
                  <div className="font-extrabold text-sm text-slate-900">
                    {currency} {formatNum(data.todayDetails.otherExpenses)}
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-[#167e36] to-[#1f9d47] text-white px-3.5 py-2.5 flex items-center justify-between">
                <div className={`flex items-center gap-2 text-xs font-bold ${t.isUr ? 'font-urdu' : ''}`}>
                  <Coins className="w-4 h-4 text-amber-300" />
                  <span>{t.netProfit}</span>
                </div>
                <span className="text-sm font-extrabold">
                  {currency}{' '}
                  {formatNum(
                    showProfits
                      ? data.todayDetails.netProfit
                      : round2(
                          data.todayDetails.totalSalesAmount - data.todayDetails.otherExpenses
                        )
                  )}
                </span>
              </div>
            </div>

            {/* Panel 4: Low Stock Alert + Stock After Today's Sale */}
            <div className="flex flex-col gap-3">
              {/* Low Stock Alert — only show when there are alerts */}
              {data.lowStockAlerts.length > 0 && (
                <div className="glass-card rounded-2xl overflow-hidden flex-1">
                  <div className="glass-panel-head text-white px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-bold">
                    <span className={`inline-flex items-center gap-1.5 min-w-0 ${t.isUr ? 'font-urdu' : ''}`}>
                      <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                      <span className="truncate">{t.lowStockAlert}</span>
                    </span>
                    <a
                      href={buildWhatsAppUrl(
                        [
                          `*${data.shop.name} — ${t.isUr ? 'اسٹاک آرڈر لسٹ' : 'Stock Reorder List'}*`,
                          `Date: ${formatTableDate(selectedDate)}`,
                          '----------------',
                          ...data.lowStockAlerts.map(
                            (it, i) =>
                              `${i + 1}. ${it.nameEn} (${t.isUr ? 'باقی:' : 'Left:'} ${formatQty(it.currentStock)} ${it.unit})`
                          ),
                          '----------------',
                          t.isUr ? 'براہِ کرم یہ مال بھیج دیں۔ شکریہ!' : 'Please arrange this stock. Thank you!',
                          'Powered by onlinekhataapp',
                        ].join('\n')
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-extrabold shrink-0 transition no-print"
                      title={t.isUr ? 'کم اسٹاک کی لسٹ واٹس ایپ پر وینڈر کو بھیجیں' : 'Send low-stock order list to vendor on WhatsApp (Free)'}
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>{t.isUr ? 'آرڈر بھیجیں' : 'Order'}</span>
                    </a>
                  </div>
                  <div className="divide-y divide-slate-200/80 text-xs max-h-32 overflow-y-auto">
                    {data.lowStockAlerts.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="px-3.5 py-2 flex items-center justify-between"
                      >
                        <span className={`font-bold text-slate-800 ${t.isUr ? 'font-urdu' : ''}`}>
                          {pickName(lang, item.nameEn, item.nameUr)}
                        </span>
                        <span className="font-extrabold text-rose-600">
                          {formatQty(item.currentStock)} {item.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stock After Today's Sale (Green Glass Highlight Box) */}
              <div className="bg-gradient-to-br from-emerald-100/85 via-green-50/85 to-emerald-100/75 backdrop-blur-lg rounded-2xl border border-emerald-400/60 shadow-[0_12px_28px_-14px_rgba(24,128,56,0.35)] overflow-hidden">
                <div className="px-3.5 py-2 border-b border-[#96D9AC] flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6 text-[#188038] shrink-0" />
                  <div className="leading-tight">
                    <div className={`text-xs font-extrabold text-[#10532C] ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.stockAfterSale}
                    </div>
                  </div>
                </div>

                <div className={`divide-y divide-[#BEE8CC] text-xs px-3.5 py-1 ${t.isUr ? 'font-urdu' : ''}`}>
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">{t.totalStockBeforeSale}</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCompactK(data.stockAfterSale.totalStockBeforeSale)}
                    </span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">{t.soldToday}</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCompactK(data.stockAfterSale.soldToday)}
                    </span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">{t.remainingStock}</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCompactK(data.stockAfterSale.remainingStock)}
                    </span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">{t.remainingStockValue}</span>
                    <span className="font-extrabold text-[#117C3E]">
                      {currency} {formatNum(data.stockAfterSale.remainingStock)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6. BOTTOM MODULE NAVBAR (Vendor, Khata, Profit & Reports, Bills & Returns, Safe & Secure) */}
        <ShopBottomNav
          active="register"
          supportShopId={supportShopId}
          lang={lang}
          onReportsOfflineFallback={() => setShowReportsModal(true)}
        />
      </div>

      {/* Right-Edge Slide-Over POS Cart Drawer (hidden when empty; slides right → left above everything!) */}
      {showPosCart && (
        <div className="fixed top-0 sm:top-[60px] right-0 bottom-0 z-[60] w-[96vw] sm:w-[680px] lg:w-[720px] no-print cart-drawer-in">
          <CustomerCartBox
            shopId={tenantId}
            shopName={data.shop.name}
            shopSubtitle={data.shop.subtitle}
            date={selectedDate}
            todayIso={todayIso}
            currency={currency}
            lang={lang}
            cart={cartItems}
            showKhataTab={showKhataTab}
            onCartChange={setCartItems}
            onCloseCart={() => {
              setCartItems([]);
              setSearch('');
            }}
            onFocusSearch={() => {
              searchInputRef.current?.focus();
            }}
            checkoutTriggerRef={cartCheckoutRef}
            onSalePrinted={(receipt, count, isCredit, shouldPrint, soldDate) => {
              setSearch('');
              if (shouldPrint) {
                setCustomerReceipt(receipt);
              }
              const isPastSale = soldDate && soldDate !== todayIso;
              const dateTag = isPastSale ? ` (${formatTableDate(soldDate)})` : '';
              showNotify(
                isCredit
                  ? shouldPrint
                    ? lang === 'ur'
                      ? `${count} آئٹمز کھاتے میں محفوظ${dateTag} اور پرنٹ تیار!`
                      : `${count} item(s) saved to Khata${dateTag} — printing receipt!`
                    : lang === 'ur'
                      ? `${count} آئٹمز کھاتے میں محفوظ${dateTag} (بغیر پرنٹ کے)!`
                      : `${count} item(s) saved to Khata${dateTag} (no print).`
                  : shouldPrint
                    ? lang === 'ur'
                      ? `${count} آئٹمز فروخت ہو گئے${dateTag} — تھرمل رسید پرنٹ ہو رہی ہے!`
                      : `${count} item(s) sold${dateTag} — printing thermal receipt!`
                    : lang === 'ur'
                      ? `${count} آئٹمز فروخت ہو گئے${dateTag} (بغیر پرنٹ کے محفوظ)!`
                      : `${count} item(s) sold${dateTag} (saved without print).`
              );
              fetchRegister(selectedDate);
              if (shouldPrint) {
                setTimeout(() => {
                  triggerThermalPrint(data.shop.printFormat);
                }, 120);
              }
            }}
          />
        </div>
      )}

      {/* Modals */}
      {showAddItem && (
        <AddItemModal
          shopId={tenantId}
          shopCategory={data.shop.category}
          shopName={data.shop.name}
          date={selectedDate}
          currency={currency}
          supportQuery={tenantQuery}
          existingProducts={data.allProducts}
          lang={lang}
          onClose={() => setShowAddItem(false)}
          onSaved={(savedDate) => {
            if (savedDate && savedDate !== selectedDate) {
              showNotify(
                lang === 'ur'
                  ? `آئٹم ${formatTableDate(savedDate)} پر محفوظ ہو گیا (آج کی خریداری میں شامل نہیں ہوا)۔`
                  : `Item saved for ${formatTableDate(savedDate)} (not added to ${formatTableDate(selectedDate)}'s purchase).`
              );
            } else {
              showNotify('Item saved successfully.');
            }
            fetchRegister(selectedDate);
          }}
        />
      )}

      {editingProduct && (
        <EditProductModal
          shopId={tenantId}
          date={selectedDate}
          product={editingProduct}
          currency={currency}
          supportQuery={tenantQuery}
          lang={lang}
          onClose={() => setEditingProduct(null)}
          onSaved={(savedDate) => {
            if (savedDate && savedDate !== selectedDate) {
              showNotify(
                lang === 'ur'
                  ? `پروڈکٹ کی خریداری ${formatTableDate(savedDate)} پر منتقل ہو گئی۔`
                  : `Product updated & purchase moved to ${formatTableDate(savedDate)}.`
              );
            } else {
              showNotify('Product & stock updated.');
            }
            fetchRegister(selectedDate);
          }}
        />
      )}

      {showSaleModal && (
        <QuickSaleModal
          shopId={tenantId}
          shopName={data.shop.name}
          shopSubtitle={data.shop.subtitle}
          products={data.allProducts}
          todayProductIds={data.rows.map((r) => r.productId)}
          date={selectedDate}
          currency={currency}
          supportQuery={tenantQuery}
          preSelectedId={salePreSelectedId}
          lang={lang}
          showKhataTab={showKhataTab}
          onClose={() => { setShowSaleModal(false); setSalePreSelectedId(null); }}
          onSaved={(meta) => {
            setSalePreSelectedId(null);
            if (meta?.receipt) {
              setCustomerReceipt(meta.receipt);
            }
            if (meta?.isCredit) {
              showNotify(
                lang === 'ur'
                  ? 'ادھار فروخت کھاتے (Customers Directory) میں محفوظ اور تھرمل سلپ پرنٹ تیار!'
                  : 'Udhaar sale saved to Khata — printing thermal slip!'
              );
            } else {
              showNotify(
                lang === 'ur'
                  ? 'فروخت محفوظ ہو گئی — تھرمل رسید پرنٹ ہو رہی ہے!'
                  : 'Sale recorded — printing thermal receipt!'
              );
            }
            fetchRegister(selectedDate);
            if (meta?.receipt) {
              setTimeout(() => {
                triggerThermalPrint(data.shop.printFormat);
              }, 120);
            }
          }}
        />
      )}

      {showProductsModal && (
        <ProductsInventoryModal
          shopId={tenantId}
          products={data.allProducts}
          date={selectedDate}
          currency={currency}
          supportQuery={tenantQuery}
          lang={lang}
          onClose={() => setShowProductsModal(false)}
          onRefresh={() => fetchRegister(selectedDate)}
          onEditProduct={(p) => setEditingProduct(p)}
        />
      )}

      {showExpensesModal && (
        <ExpensesModal
          shopId={tenantId}
          shopCategory={data.shop.category}
          shopName={data.shop.name}
          date={selectedDate}
          todayIso={todayIso}
          currency={currency}
          expenses={data.todayDetails.expenses}
          supportQuery={tenantQuery}
          lang={lang}
          onClose={() => setShowExpensesModal(false)}
          onSaved={(savedDate, meta) => {
            if (savedDate && savedDate !== selectedDate && meta) {
              showNotify(
                lang === 'ur'
                  ? `خرچہ (${currency} ${formatNum(meta.amount)}) ${formatTableDate(savedDate)} پر محفوظ ہو گیا (اسی دن کے منافع سے کٹے گا)۔`
                  : `Expense (${currency} ${formatNum(meta.amount)}) saved on ${formatTableDate(savedDate)} (deducted from that day's profit).`
              );
            }
            fetchRegister(selectedDate);
          }}
        />
      )}

      {showReportsModal && (
        <ReportsModal
          shopId={tenantId}
          defaultDate={selectedDate}
          currency={currency}
          supportQuery={tenantQuery}
          lang={lang}
          onClose={() => setShowReportsModal(false)}
        />
      )}

      {showGalaModal && (
        <GalaModal
          shopId={tenantId}
          shopName={data.shop.name}
          date={selectedDate}
          dateLabel={formatTableDate(selectedDate)}
          currency={currency}
          productSale={data.todayDetails.productSalesAmount}
          khataPayments={data.todayDetails.khataPaymentsToday}
          totalPayment={data.todayDetails.totalSalesAmount}
          expenses={data.todayDetails.otherExpenses}
          vendorPaid={data.todayDetails.vendorPaidToday ?? 0}
          udhaarSales={data.todayDetails.udhaarSalesToday}
          lang={lang}
          onClose={() => setShowGalaModal(false)}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          itemName={deleteTarget.name}
          dateLabel={formatTableDate(selectedDate)}
          hasTodayEntries={deleteTarget.hasTodayEntries}
          hasPastHistory={deleteTarget.hasPastHistory}
          lang={lang}
          loading={deleting}
          onCancel={() => !deleting && setDeleteTarget(null)}
          onConfirm={confirmDeleteRow}
        />
      )}

      {showSettingsPin && (
        <SettingsPinModal
          lang={lang}
          onClose={() => setShowSettingsPin(false)}
          onUnlock={() => {
            setShowSettingsPin(false);
            setShowSettingsModal(true);
          }}
        />
      )}

      {showSettingsModal && (
        <ShopSettingsModal
          shop={data.shop}
          supportQuery={tenantQuery}
          lang={lang}
          visibleCols={visibleCols}
          onColumnsChange={setVisibleCols}
          showKhataTab={showKhataTab}
          onShowKhataTabChange={setShowKhataTab}
          showProfits={showProfits}
          onShowProfitsChange={setShowProfits}
          showTodayProfit={showTodayProfit}
          onShowTodayProfitChange={setShowTodayProfit}
          showTotalStockValue={showTotalStockValue}
          onShowTotalStockValueChange={setShowTotalStockValue}
          onClose={() => setShowSettingsModal(false)}
          onSaved={() => { showNotify('Settings saved.'); fetchRegister(selectedDate); }}
        />
      )}
      </div>
    </div>
  );
}
