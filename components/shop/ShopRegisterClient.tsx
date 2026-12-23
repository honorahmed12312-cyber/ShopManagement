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
  Search,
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
  X,
  Globe,
} from 'lucide-react';
import type { ProductItem, RegisterResponse } from './types';
import { shopFetch } from '@/lib/shop-client-fetch';
import { formatNum, formatQty } from '@/lib/format';
import { pickName, useShopText, type Lang } from './lang';
import { TableRowsSkeleton } from './ShopSkeleton';
import { ShopBottomNav } from './ShopBottomNav';
import { SalesOverviewChart } from './SalesOverviewChart';
import {
  AddItemModal,
  ConfirmDeleteModal,
  EditProductModal,
  ExpensesModal,
  ProductsInventoryModal,
  QuickSaleModal,
  ReportsModal,
  ShopSettingsModal,
} from './ShopModals';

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

function formatTableDate(iso: string): string {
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
  const [showExpensesModal, setShowExpensesModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    productId: string;
    name: string;
    hasTodayEntries: boolean;
    hasPastHistory: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState<string | null>(null);

  const tenantId = data.shop.id;
  const tenantQuery = `?tenantId=${encodeURIComponent(tenantId)}`;

  const fetchRegister = useCallback(
    async (dateStr: string) => {
      setLoading(true);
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
  const filteredRows = data.rows.filter(
    (r) =>
      r.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      (r.nameUr && r.nameUr.includes(search))
  );

  const tableTotals = filteredRows.reduce(
    (acc, r) => ({
      totalCost: acc.totalCost + r.totalCost,
      totalSelling: acc.totalSelling + r.totalSelling,
      profit: acc.profit + r.profit,
      stockProfit:
        acc.stockProfit + Math.max(0, r.currentStock) * (r.sellingRate - r.purchaseRate),
    }),
    { totalCost: 0, totalSelling: 0, profit: 0, stockProfit: 0 }
  );
  const tableTotalMargin =
    tableTotals.totalSelling > 0
      ? (tableTotals.profit / tableTotals.totalSelling) * 100
      : 0;

  // Donut Chart Calculations (no fake static ratio when stock is 0)
  const purchaseVal = Math.max(0, data.kpis.totalStockPurchaseValue);
  const currentVal = Math.max(0, data.kpis.totalStockValue);
  const donutSum = purchaseVal + currentVal;
  const purchaseRatio = donutSum > 0 ? purchaseVal / donutSum : 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const purchaseDash = purchaseRatio * circumference;
  const currentDash = donutSum > 0 ? circumference - purchaseDash : 0;

  // Weekly Sales & Profit points for SalesOverviewChart
  const salesOverviewWeek = data.weeklySummary.map((d) => ({
    key: d.date,
    label: d.label,
    sales: d.sale,
    profit: d.profit ?? 0,
  }));

  return (
    <div className="min-h-screen py-3 px-2.5 sm:px-5 relative overflow-x-hidden">
      {/* Ambient floating light orbs for true glassmorphism depth */}
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-sky-400/25 blur-3xl no-print" />
      <div className="pointer-events-none fixed top-12 -right-24 w-96 h-96 rounded-full bg-indigo-400/22 blur-3xl no-print" />
      <div className="pointer-events-none fixed -bottom-28 left-1/3 w-96 h-96 rounded-full bg-emerald-400/18 blur-3xl no-print" />

      <div className="relative z-10 max-w-[1460px] mx-auto glass-shell rounded-[26px] overflow-hidden print-clean">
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

        {/* 1. TOP NAVY GLASS HEADER */}
        <header className="glass-header text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl glass-pill-btn flex items-center justify-center">
              <Store className="w-6 h-6 text-[#FFD166] drop-shadow" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#FFD166] tracking-tight leading-none drop-shadow-sm">
                {data.shop.name}
              </h1>
              <p className="text-[11.5px] text-sky-100/90 mt-1 font-medium">
                {data.shop.subtitle}
                {ownerLabel ? ` • ${ownerLabel}` : ''}
              </p>
            </div>
          </div>

          {/* Center Date Picker */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-100/95">
              <Calendar className="w-4 h-4 text-amber-300" />
              <span className={t.isUr ? 'font-urdu' : ''}>{t.date}</span>
            </span>
            <button
              type="button"
              onClick={() => dateInputRef.current?.showPicker()}
              className="relative inline-flex items-center gap-2 bg-white/95 backdrop-blur text-slate-800 px-4 py-1.5 rounded-xl text-sm font-bold shadow-[0_6px_18px_-6px_rgba(0,0,0,0.35)] border border-white cursor-pointer hover:bg-white hover:-translate-y-0.5 transition"
            >
              <span>{formatDisplayDate(selectedDate)}</span>
              <Calendar className="w-4 h-4 text-[#134D85]" />
            </button>
            <input
              ref={dateInputRef}
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="absolute opacity-0 pointer-events-none w-0 h-0"
            />
          </div>

          {/* Right Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            {/* Language Toggle (Separated EN | اردو) */}
            <div className="inline-flex items-center rounded-xl glass-pill-btn p-0.5 gap-0.5" title="Switch Language">
              <Globe className="w-3.5 h-3.5 text-amber-300 mx-1.5" />
              <button
                type="button"
                onClick={() => toggleLang('en')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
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
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-urdu cursor-pointer transition ${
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
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 glass-pill-btn px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className={t.isUr ? 'font-urdu' : ''}>{t.print}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="inline-flex items-center gap-1.5 glass-pill-btn px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span className={t.isUr ? 'font-urdu' : ''}>{t.settings}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedDate(todayIso);
                fetchRegister(todayIso);
              }}
              className="inline-flex items-center gap-1.5 glass-pill-btn px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span className={t.isUr ? 'font-urdu' : ''}>{t.home}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="inline-flex items-center gap-1 bg-rose-500/90 hover:bg-rose-600 border border-white/25 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-md cursor-pointer transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="p-3.5 sm:p-5 space-y-4">
          {/* 2. TOP 4 BILINGUAL GLASS KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Today Purchase */}
            <div className="rounded-2xl bg-gradient-to-br from-sky-100/80 via-white/75 to-blue-100/70 backdrop-blur-lg border border-white/90 px-4 py-3 flex items-center gap-3.5 shadow-[0_12px_28px_-14px_rgba(14,83,168,0.35)] hover:-translate-y-0.5 transition">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1d74d8] to-[#0a4c9a] flex items-center justify-center text-white shrink-0 shadow-md">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <div className="flex-1 text-center">
                <div className={`text-xs font-bold text-[#0F3C6E] ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.todayPurchase}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0A53A8] leading-tight mt-0.5 tracking-tight">
                  {currency} {formatNum(data.kpis.todayPurchase)}
                </div>
                <div className={`text-[11px] font-semibold text-slate-600 ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.productsCount(data.kpis.todayPurchaseCount)}
                </div>
              </div>
            </div>

            {/* Today Sale */}
            <div className="rounded-2xl bg-gradient-to-br from-emerald-100/80 via-white/75 to-green-100/70 backdrop-blur-lg border border-white/90 px-4 py-3 flex items-center gap-3.5 shadow-[0_12px_28px_-14px_rgba(17,124,62,0.35)] hover:-translate-y-0.5 transition">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#20a757] to-[#0f7438] flex items-center justify-center text-white shrink-0 shadow-md">
                <BarChart2 className="w-6 h-6" />
              </div>
              <div className="flex-1 text-center">
                <div className={`text-xs font-bold text-[#10532C] ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.todaySale}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#117C3E] leading-tight mt-0.5 tracking-tight">
                  {currency} {formatNum(data.kpis.todaySale)}
                </div>
                {data.kpis.todayKhataPayments > 0 && (
                  <div className={`text-[10.5px] font-bold text-[#0d4bb5] mt-0.5 ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr
                      ? `(کھاتہ وصولی شامل: ${currency} ${formatNum(data.kpis.todayKhataPayments)})`
                      : `Incl. Khata: ${currency} ${formatNum(data.kpis.todayKhataPayments)}`}
                  </div>
                )}
                {data.kpis.todayUdhaarSales > 0 && (
                  <div className={`text-[10.5px] font-bold text-amber-700 mt-0.5 ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr
                      ? `ادھار پر گیا (الگ): ${currency} ${formatNum(data.kpis.todayUdhaarSales)}`
                      : `Udhaar (in Khata): ${currency} ${formatNum(data.kpis.todayUdhaarSales)}`}
                  </div>
                )}
              </div>
            </div>

            {/* Today Profit */}
            <div className="rounded-2xl bg-gradient-to-br from-amber-100/85 via-white/75 to-yellow-100/70 backdrop-blur-lg border border-white/90 px-4 py-3 flex items-center gap-3.5 shadow-[0_12px_28px_-14px_rgba(196,126,10,0.35)] hover:-translate-y-0.5 transition">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#f59e0b] to-[#b46909] flex items-center justify-center text-white shrink-0 shadow-md">
                <Coins className="w-6 h-6" />
              </div>
              <div className="flex-1 text-center">
                <div className={`text-xs font-bold text-[#6E4704] ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.todayProfit}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#B46909] leading-tight mt-0.5 tracking-tight">
                  {currency} {formatNum(data.kpis.todayProfit)}
                </div>
                <div className={`text-[11px] font-semibold text-slate-600 ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.marginLabel(data.kpis.todayMarginPct.toFixed(2))}
                </div>
              </div>
            </div>

            {/* Total Stock Value & Stock Profit */}
            <div className="rounded-2xl bg-gradient-to-br from-violet-100/85 via-white/80 to-emerald-50/75 backdrop-blur-lg border border-white/90 px-4 py-3 flex items-center gap-3.5 shadow-[0_12px_28px_-14px_rgba(109,40,217,0.32)] hover:-translate-y-0.5 transition">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7c3aed] to-[#5b21b6] flex items-center justify-center text-white shrink-0 shadow-md">
                <Package className="w-6 h-6" />
              </div>
              <div className="flex-1 text-center min-w-0">
                <div className={`text-xs font-bold text-[#3E1D70] ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.totalStockValue}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#6D28D9] leading-tight mt-0.5 tracking-tight truncate">
                  {currency} {formatNum(data.kpis.totalStockValue)}
                </div>
                <div
                  className={`mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-300/80 px-2 py-0.5 text-[10.5px] font-extrabold text-[#0E6A34] ${t.isUr ? 'font-urdu' : ''}`}
                >
                  <TrendingUp className="w-3 h-3 shrink-0" />
                  <span>
                    {t.isUr ? 'اسٹاک منافع:' : 'Stock Profit:'} {currency} {formatNum(data.kpis.potentialStockProfit)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. SEARCH & ACTION TOOLBAR */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 no-print">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#0F4C81] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                dir={t.dir}
                className={`w-full bg-white pl-10 pr-8 py-2.5 rounded-2xl border-2 border-[#0F4C81]/30 shadow-[0_6px_18px_-6px_rgba(15,76,129,0.28)] text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-[#0F4C81] focus:ring-4 focus:ring-[#0F4C81]/15 transition ${t.isUr ? 'font-urdu' : ''}`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowProductsModal(true)}
                className={`inline-flex items-center gap-2 bg-gradient-to-b from-[#1a5da0] to-[#0f4075] hover:from-[#1f6ab5] hover:to-[#124b88] text-white px-4 py-2.5 rounded-2xl text-xs font-bold shadow-[0_8px_20px_-8px_rgba(15,64,117,0.65)] border border-white/20 cursor-pointer hover:-translate-y-0.5 transition ${t.isUr ? 'font-urdu' : ''}`}
              >
                <Package className="w-4 h-4 text-sky-200" />
                <span>{t.productsBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSaleModal(true)}
                className={`inline-flex items-center gap-2 bg-gradient-to-b from-[#1a5da0] to-[#0f4075] hover:from-[#1f6ab5] hover:to-[#124b88] text-white px-4 py-2.5 rounded-2xl text-xs font-bold shadow-[0_8px_20px_-8px_rgba(15,64,117,0.65)] border border-white/20 cursor-pointer hover:-translate-y-0.5 transition ${t.isUr ? 'font-urdu' : ''}`}
              >
                <Tag className="w-4 h-4 text-emerald-300" />
                <span>{t.salesBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowReportsModal(true)}
                className={`inline-flex items-center gap-2 bg-gradient-to-b from-[#1a5da0] to-[#0f4075] hover:from-[#1f6ab5] hover:to-[#124b88] text-white px-4 py-2.5 rounded-2xl text-xs font-bold shadow-[0_8px_20px_-8px_rgba(15,64,117,0.65)] border border-white/20 cursor-pointer hover:-translate-y-0.5 transition ${t.isUr ? 'font-urdu' : ''}`}
              >
                <BarChart3 className="w-4 h-4 text-amber-300" />
                <span>{t.reportsBtn}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddItem(true)}
              className={`inline-flex items-center gap-2 bg-gradient-to-r from-[#1d74d8] to-[#0ea5e9] hover:from-[#1764be] hover:to-[#0284c7] text-white px-5 py-2.5 rounded-2xl text-xs font-bold shadow-[0_10px_24px_-8px_rgba(14,116,216,0.65)] border border-white/25 cursor-pointer hover:-translate-y-0.5 transition ${t.isUr ? 'font-urdu' : ''}`}
            >
              <Plus className="w-5 h-5" />
              <span>{t.addItemBtn}</span>
            </button>
          </div>

          {/* 4. MAIN BILINGUAL GLASS TABLE */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto overflow-y-auto max-h-[420px]">
            <table dir={t.dir} className="w-full text-xs sm:text-[13px] border-collapse min-w-[1020px]">
              <thead>
                <tr className={`glass-panel-head text-white sticky top-0 z-10 ${t.isUr ? 'font-urdu' : ''}`}>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">#</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thDate}</th>
                  <th className={`py-2.5 px-3 border-r border-white/15 ${t.isUr ? 'text-right' : 'text-left'}`}>{t.thProduct}</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thQty}</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thPurchaseRate}</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thSellingRate}</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thTotalCost}</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thTotalSelling}</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thProfit}</th>
                  <th className="py-2.5 px-2.5 text-center bg-[#197B48] border-r border-white/15">{t.thMargin}</th>
                  <th className="py-2.5 px-2.5 text-center border-r border-white/15">{t.thCurrentStock}</th>
                  <th className="py-2.5 px-2.5 text-center bg-[#0f6b47] border-r border-white/15">
                    {t.isUr ? 'اسٹاک منافع' : 'Stock Profit'}
                  </th>
                  <th className="py-2.5 px-2.5 text-center no-print">{t.thAction}</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <TableRowsSkeleton rows={6} />
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-slate-500">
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
                        onClick={() => { setSalePreSelectedId(row.productId); setShowSaleModal(true); }}
                        className={`cursor-pointer ${idx % 2 === 0 ? 'bg-white hover:bg-sky-50/60' : 'bg-[#F7FAFE] hover:bg-sky-50/60'}`}
                      >
                        <td className="py-1.5 px-2.5 text-center font-semibold text-slate-600 border-r border-slate-200">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-2.5 text-center text-slate-700 border-r border-slate-200 whitespace-nowrap">
                          {formatTableDate(row.date)}
                        </td>
                        <td
                          dir={t.isUr ? 'rtl' : 'ltr'}
                          className={`py-1.5 px-3 font-semibold text-slate-900 border-r border-slate-200 ${t.isUr ? 'font-urdu text-right' : 'text-left'}`}
                        >
                          {pickName(lang, row.nameEn, row.nameUr)}
                        </td>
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
                        <td className="py-1.5 px-2.5 text-center text-slate-800 border-r border-slate-200">
                          {currency} {formatNum(row.purchaseRate)}
                          {row.unit === 'kg' ? '/kg' : ''}
                        </td>
                        <td className="py-1.5 px-2.5 text-center text-slate-800 border-r border-slate-200">
                          {currency} {formatNum(row.sellingRate)}
                          {row.unit === 'kg' ? '/kg' : ''}
                        </td>
                        <td className="py-1.5 px-2.5 text-center font-semibold text-slate-900 border-r border-slate-200">
                          {currency} {formatNum(row.totalCost)}
                        </td>
                        <td className="py-1.5 px-2.5 text-center font-semibold text-slate-900 border-r border-slate-200">
                          {currency} {formatNum(row.totalSelling)}
                        </td>
                        <td className="py-1.5 px-2.5 text-center font-bold text-[#117C3E] border-r border-slate-200">
                          {currency} {formatNum(row.profit)}
                        </td>
                        <td className="py-1.5 px-2.5 text-center font-bold text-[#117C3E] bg-[#E3F6EA] border-r border-slate-200">
                          {row.marginPct.toFixed(2)}%
                        </td>
                        <td className={`py-1.5 px-2.5 text-center font-bold border-r border-slate-200 ${isLowStock ? 'text-rose-600 bg-rose-50' : 'text-slate-800'}`}>
                          {formatQty(row.currentStock)} {row.unit}
                        </td>
                        <td className="py-1.5 px-2.5 text-center font-bold text-[#0f6b47] bg-emerald-50/70 border-r border-slate-200 whitespace-nowrap">
                          {currency}{' '}
                          {formatNum(
                            Math.max(0, row.currentStock) * (row.sellingRate - row.purchaseRate)
                          )}
                        </td>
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
                      </tr>
                    );
                  })
                )}
              </tbody>

              <tfoot>
                <tr className="bg-[#E6EEF8]/85 border-t-2 border-[#0F4C81] font-bold text-slate-900">
                  <td colSpan={6} className={`py-2 px-4 text-center text-sm ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.totalRow}
                  </td>
                  <td className="py-2 px-2.5 text-center">
                    {currency} {formatNum(tableTotals.totalCost)}
                  </td>
                  <td className="py-2 px-2.5 text-center">
                    {currency} {formatNum(tableTotals.totalSelling)}
                  </td>
                  <td className="py-2 px-2.5 text-center text-[#117C3E]">
                    {currency} {formatNum(tableTotals.profit)}
                  </td>
                  <td className="py-2 px-2.5 text-center bg-[#CEEFDB] text-[#0E6A34]">
                    {tableTotalMargin.toFixed(2)}%
                  </td>
                  <td />
                  <td className="py-2 px-2.5 text-center bg-[#DFF4E6] text-[#0f6b47] whitespace-nowrap">
                    {currency} {formatNum(tableTotals.stockProfit)}
                  </td>
                  <td />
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
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <TrendingUp className="w-4 h-4 text-[#117C3E]" />
                    <div>
                      <div className={`text-[11px] text-slate-600 font-semibold ${t.isUr ? 'font-urdu' : ''}`}>{t.totalProfit}</div>
                      <div className="font-bold text-[#117C3E]">
                        {currency} {formatNum(data.kpis.potentialStockProfit)}
                      </div>
                    </div>
                  </div>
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
                  <span>{t.todaysDetails}</span>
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

                <div className="px-3.5 py-2.5 flex items-center justify-between bg-[#E3F6EA]/90">
                  <div className={`font-bold text-[#117C3E] ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.grossProfit}
                  </div>
                  <div className="font-extrabold text-sm text-[#117C3E]">
                    {currency} {formatNum(data.todayDetails.grossProfit)}
                  </div>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <div className={`font-bold text-slate-800 ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.otherExpenses}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900">
                      {currency} {formatNum(data.todayDetails.otherExpenses)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowExpensesModal(true)}
                      className={`px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-[#0F4C81] cursor-pointer no-print ${t.isUr ? 'font-urdu' : ''}`}
                    >
                      {t.editBtn}
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-r from-[#167e36] to-[#1f9d47] text-white px-3.5 py-2.5 flex items-center justify-between">
                <div className={`flex items-center gap-2 text-xs font-bold ${t.isUr ? 'font-urdu' : ''}`}>
                  <Coins className="w-4 h-4 text-amber-300" />
                  <span>{t.netProfit}</span>
                </div>
                <span className="text-sm font-extrabold">
                  {currency} {formatNum(data.todayDetails.netProfit)}
                </span>
              </div>
            </div>

            {/* Panel 4: Low Stock Alert + Stock After Today's Sale */}
            <div className="flex flex-col gap-3">
              {/* Low Stock Alert — only show when there are alerts */}
              {data.lowStockAlerts.length > 0 && (
                <div className="glass-card rounded-2xl overflow-hidden flex-1">
                  <div className="glass-panel-head text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                    <span className={`inline-flex items-center gap-1.5 ${t.isUr ? 'font-urdu' : ''}`}>
                      <AlertTriangle className="w-4 h-4 text-amber-300" />
                      <span>{t.lowStockAlert}</span>
                    </span>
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

        {/* 6. BOTTOM MODULE NAVBAR (Vendor, Khata, Daily Reports, Safe & Secure, Status) */}
        <ShopBottomNav
          active="register"
          supportShopId={supportShopId}
          lang={lang}
        />
      </div>

      {/* Modals */}
      {showAddItem && (
        <AddItemModal
          shopId={tenantId}
          date={selectedDate}
          currency={currency}
          supportQuery={tenantQuery}
          lang={lang}
          onClose={() => setShowAddItem(false)}
          onSaved={() => { showNotify('Item saved successfully.'); fetchRegister(selectedDate); }}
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
          onSaved={() => { showNotify('Product & stock updated.'); fetchRegister(selectedDate); }}
        />
      )}

      {showSaleModal && (
        <QuickSaleModal
          shopId={tenantId}
          products={data.allProducts}
          todayProductIds={data.rows.map((r) => r.productId)}
          date={selectedDate}
          currency={currency}
          supportQuery={tenantQuery}
          preSelectedId={salePreSelectedId}
          lang={lang}
          onClose={() => { setShowSaleModal(false); setSalePreSelectedId(null); }}
          onSaved={(meta) => {
            setSalePreSelectedId(null);
            if (meta?.isCredit) {
              showNotify(
                lang === 'ur'
                  ? 'ادھار فروخت کھاتے (Customers Directory) میں محفوظ ہو گئی — نام بعد میں شامل کر سکتے ہیں۔'
                  : 'Udhaar sale saved to Khata (Customers Directory) — edit name anytime.'
              );
            } else {
              showNotify(lang === 'ur' ? 'فروخت محفوظ ہو گئی۔' : 'Sale recorded.');
            }
            fetchRegister(selectedDate);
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
          date={selectedDate}
          currency={currency}
          expenses={data.todayDetails.expenses}
          supportQuery={tenantQuery}
          lang={lang}
          onClose={() => setShowExpensesModal(false)}
          onSaved={() => fetchRegister(selectedDate)}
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

      {showSettingsModal && (
        <ShopSettingsModal
          shop={data.shop}
          supportQuery={tenantQuery}
          lang={lang}
          onClose={() => setShowSettingsModal(false)}
          onSaved={() => { showNotify('Settings saved.'); fetchRegister(selectedDate); }}
        />
      )}
    </div>
  );
}
