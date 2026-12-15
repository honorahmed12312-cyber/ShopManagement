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
} from 'lucide-react';
import type { ProductItem, RegisterResponse } from './types';
import { shopFetch } from '@/lib/shop-client-fetch';
import {
  AddItemModal,
  EditProductModal,
  ExpensesModal,
  ProductsInventoryModal,
  QuickSaleModal,
  ReportsModal,
  ShopSettingsModal,
} from './ShopModals';

function formatNum(val: number): string {
  return Math.round(val).toLocaleString('en-PK');
}

function formatCompactK(val: number): string {
  if (Math.abs(val) >= 1000) {
    return `${(val / 1000).toFixed(2)}K`;
  }
  return `${Math.round(val)}`;
}

function formatBarK(val: number): string {
  if (val >= 1000) {
    return `${Math.round(val / 1000)}k`;
  }
  return `${Math.round(val)}`;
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
  const dateInputRef = useRef<HTMLInputElement>(null);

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
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState<string | null>(null);

  const supportQuery = supportShopId
    ? `?supportShopId=${encodeURIComponent(supportShopId)}`
    : '';

  const fetchRegister = useCallback(
    async (dateStr: string) => {
      setLoading(true);
      try {
        const sep = supportQuery ? '&' : '?';
        const res = await shopFetch(
          data.shop.id,
          `/api/shop/register${supportQuery}${sep}date=${encodeURIComponent(dateStr)}&tenantId=${encodeURIComponent(data.shop.id)}`
        );
        if (res.ok) {
          const json: RegisterResponse = await res.json();
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [supportQuery, data.shop.id]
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

  async function handleDeleteRow(productId: string, nameEn: string) {
    if (!window.confirm(`Remove "${nameEn}" entries for ${formatTableDate(selectedDate)}?\nStock will be adjusted automatically.`)) return;
    const sep = supportQuery ? '&' : '?';
    const res = await shopFetch(
      data.shop.id,
      `/api/shop/items/${productId}${supportQuery}${sep}scope=day&date=${selectedDate}&tenantId=${encodeURIComponent(data.shop.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      showNotify(`"${nameEn}" entry removed successfully.`);
      fetchRegister(selectedDate);
    } else {
      showNotify('Failed to delete entry.', 'error');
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
    }),
    { totalCost: 0, totalSelling: 0, profit: 0 }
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

  // Weekly Bar Chart scale
  const maxWeeklyVal = Math.max(
    1000,
    ...data.weeklySummary.flatMap((d) => [d.purchase, d.sale])
  );

  return (
    <div className="min-h-screen bg-[#DCE8F5] py-2.5 px-2 sm:px-4">
      <div className="max-w-[1440px] mx-auto bg-[#F4F8FC] rounded-2xl shadow-xl border border-[#B8CEE4] overflow-hidden print-clean">
        {/* Toast Notification */}
        {notify && (
          <div className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 transition-all ${notify.type === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-emerald-600 text-white'
            }`}>
            {notify.type === 'error'
              ? <AlertTriangle className="w-4 h-4 shrink-0" />
              : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {notify.msg}
          </div>
        )}

        {/* Support Mode Banner for Super Admin */}
        {isSuperAdminSupport && (
          <div className="bg-amber-100 border-b border-amber-300 text-amber-900 px-4 py-1.5 text-xs font-semibold flex items-center justify-between no-print">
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
          <div className="bg-sky-50 border-b border-sky-200 text-sky-950 px-4 py-1.5 text-xs flex items-center justify-between gap-3 no-print">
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

        {/* 1. TOP NAVY HEADER */}
        <header className="bg-gradient-to-r from-[#0A3055] via-[#134D85] to-[#0A3055] text-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shadow-inner">
              <Store className="w-6 h-6 text-[#FFD166]" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#FFD166] tracking-tight leading-none">
                {data.shop.name}
              </h1>
              <p className="text-[11.5px] text-sky-100 mt-1 font-medium">
                {data.shop.subtitle}
                {ownerLabel ? ` • ${ownerLabel}` : ''}
              </p>
            </div>
          </div>

          {/* Center Date Picker */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-100">
              <Calendar className="w-4 h-4" />
              <span>Date:</span>
            </span>
            <button
              type="button"
              onClick={() => dateInputRef.current?.showPicker()}
              className="relative inline-flex items-center gap-2 bg-white text-slate-800 px-3.5 py-1.5 rounded-lg text-sm font-bold shadow cursor-pointer hover:bg-sky-50 transition"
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
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#1B64A8] hover:bg-[#2374BF] border border-white/20 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold shadow-sm cursor-pointer transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="inline-flex items-center gap-1.5 bg-[#1B64A8] hover:bg-[#2374BF] border border-white/20 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold shadow-sm cursor-pointer transition"
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedDate(todayIso);
                fetchRegister(todayIso);
              }}
              className="inline-flex items-center gap-1.5 bg-[#1B64A8] hover:bg-[#2374BF] border border-white/20 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold shadow-sm cursor-pointer transition"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="inline-flex items-center gap-1 bg-rose-600/90 hover:bg-rose-600 border border-white/20 px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-sm cursor-pointer transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="p-3 sm:p-4 space-y-3">
          {/* 2. TOP 4 BILINGUAL KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Today Purchase */}
            <div className="rounded-xl bg-[#E1F0FF] border border-[#9EC8F5] px-4 py-2.5 flex items-center gap-3 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#CFE5FC] flex items-center justify-center text-[#1262B4] shrink-0">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <div className="flex-1 text-center">
                <div className="text-xs font-bold text-[#0F3C6E]">
                  Today Purchase <span className="font-urdu mr-1">آج کی خریداری</span>
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0A53A8] leading-tight mt-0.5">
                  {currency} {formatNum(data.kpis.todayPurchase)}
                </div>
                <div className="text-[11px] font-semibold text-slate-700">
                  ({data.kpis.todayPurchaseCount} Products)
                </div>
              </div>
            </div>

            {/* Today Sale */}
            <div className="rounded-xl bg-[#DFF4E6] border border-[#96D9AC] px-4 py-2.5 flex items-center gap-3 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#C6ECD2] flex items-center justify-center text-[#137A3D] shrink-0">
                <BarChart2 className="w-7 h-7" />
              </div>
              <div className="flex-1 text-center">
                <div className="text-xs font-bold text-[#10532C]">
                  Today Sale <span className="font-urdu mr-1">آج کی فروخت</span>
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#117C3E] leading-tight mt-0.5">
                  {currency} {formatNum(data.kpis.todaySale)}
                </div>
              </div>
            </div>

            {/* Today Profit */}
            <div className="rounded-xl bg-[#FDF1D4] border border-[#F2CF83] px-4 py-2.5 flex items-center gap-3 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#F9E3B0] flex items-center justify-center text-[#C47E0A] shrink-0">
                <Coins className="w-7 h-7" />
              </div>
              <div className="flex-1 text-center">
                <div className="text-xs font-bold text-[#6E4704]">
                  Today Profit <span className="font-urdu mr-1">آج کا منافع</span>
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#C47E0A] leading-tight mt-0.5">
                  {currency} {formatNum(data.kpis.todayProfit)}
                </div>
                <div className="text-[11px] font-semibold text-slate-700">
                  (Margin: {data.kpis.todayMarginPct.toFixed(2)}%)
                </div>
              </div>
            </div>

            {/* Total Stock Value */}
            <div className="rounded-xl bg-[#EFE8FF] border border-[#C6B4F7] px-4 py-2.5 flex items-center gap-3 shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#E1D4FC] flex items-center justify-center text-[#6B38B3] shrink-0">
                <Package className="w-7 h-7" />
              </div>
              <div className="flex-1 text-center">
                <div className="text-xs font-bold text-[#3E1D70]">
                  Total Stock Value <span className="font-urdu mr-1">موجودہ اسٹاک کی قیمت</span>
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#6D28D9] leading-tight mt-0.5">
                  {currency} {formatNum(data.kpis.totalStockValue)}
                </div>
              </div>
            </div>
          </div>

          {/* 3. SEARCH & ACTION TOOLBAR */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 no-print">
            <div className="relative flex-1 min-w-[210px] max-w-sm">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Product..."
                className="w-full bg-white pl-9 pr-8 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#134D85]"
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
                className="inline-flex items-center gap-2 bg-[#16528E] hover:bg-[#0F3F6E] text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-sm cursor-pointer transition"
              >
                <Package className="w-4 h-4" />
                <div className="text-left leading-tight">
                  <div>Products</div>
                  <div className="font-urdu text-[10px] text-sky-100">سامان</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowSaleModal(true)}
                className="inline-flex items-center gap-2 bg-[#16528E] hover:bg-[#0F3F6E] text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-sm cursor-pointer transition"
              >
                <Tag className="w-4 h-4" />
                <div className="text-left leading-tight">
                  <div>Sales</div>
                  <div className="font-urdu text-[10px] text-sky-100">فروخت</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowReportsModal(true)}
                className="inline-flex items-center gap-2 bg-[#16528E] hover:bg-[#0F3F6E] text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-sm cursor-pointer transition"
              >
                <BarChart3 className="w-4 h-4" />
                <div className="text-left leading-tight">
                  <div>Reports</div>
                  <div className="font-urdu text-[10px] text-sky-100">رپورٹس</div>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddItem(true)}
              className="inline-flex items-center gap-2 bg-[#1E6CC7] hover:bg-[#1656A3] text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow cursor-pointer transition"
            >
              <Plus className="w-5 h-5" />
              <div className="text-left leading-tight">
                <div>Add Item</div>
                <div className="font-urdu text-[10px] text-sky-100">نیا سامان شامل کریں</div>
              </div>
            </button>
          </div>

          {/* 4. MAIN BILINGUAL TABLE */}
          <div className="bg-white rounded-xl border border-[#B8CEE4] shadow-sm overflow-hidden">
            <div className="overflow-x-auto overflow-y-auto max-h-[420px]">
            <table className="w-full text-xs sm:text-[13px] border-collapse min-w-[1020px]">
              <thead>
                <tr className="bg-[#0F4C81] text-white sticky top-0 z-10">
                  <th className="py-2 px-2.5 text-center border-r border-white/15">#</th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Date</div>
                    <div className="font-urdu text-[11px] font-normal">تاریخ</div>
                  </th>
                  <th className="py-2 px-3 text-left border-r border-white/15">
                    <div>Product Name</div>
                    <div className="font-urdu text-[11px] font-normal">سامان کا نام</div>
                  </th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Quantity</div>
                    <div className="font-urdu text-[11px] font-normal">مقدار</div>
                  </th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Purchase Rate</div>
                    <div className="font-urdu text-[11px] font-normal">خریداری ریٹ</div>
                  </th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Selling Rate</div>
                    <div className="font-urdu text-[11px] font-normal">سیلنگ ریٹ</div>
                  </th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Total Cost</div>
                    <div className="font-urdu text-[11px] font-normal">کل قیمت</div>
                  </th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Total Selling</div>
                    <div className="font-urdu text-[11px] font-normal">کل فروخت قیمت</div>
                  </th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Profit</div>
                    <div className="font-urdu text-[11px] font-normal">منافع</div>
                  </th>
                  <th className="py-2 px-2.5 text-center bg-[#197B48] border-r border-white/15">
                    <div>Margin %</div>
                    <div className="font-urdu text-[11px] font-normal">منافع کا تناسب</div>
                  </th>
                  <th className="py-2 px-2.5 text-center border-r border-white/15">
                    <div>Current Stock</div>
                    <div className="font-urdu text-[11px] font-normal">موجودہ اسٹاک</div>
                  </th>
                  <th className="py-2 px-2.5 text-center no-print">
                    <div>Action</div>
                    <div className="font-urdu text-[11px] font-normal">کارروائی</div>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-500">
                      Loading register entries...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="py-8 text-center text-slate-500">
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
                        ? `${row.purchasedQty} ${row.unit}`
                        : `${row.soldQty} ${row.unit}`;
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
                        <td className="py-1.5 px-3 font-semibold text-slate-900 border-r border-slate-200">
                          {row.nameEn}{' '}
                          {row.nameUr && (
                            <span className="font-urdu font-normal text-slate-700">
                              ({row.nameUr})
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 px-2.5 text-center font-medium text-slate-800 border-r border-slate-200">
                          <div>{qtyDisplay}</div>
                          {row.purchasedQty > 0 && row.soldQty > 0 && (
                            <div className="text-[10.5px] font-semibold text-emerald-700">
                              Sold: {row.soldQty} {row.unit}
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
                          {row.currentStock} {row.unit}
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
                              onClick={() => handleDeleteRow(row.productId, row.nameEn)}
                              title="Delete Today's Entry"
                              className="text-rose-600 hover:bg-rose-100 p-1 rounded cursor-pointer"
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
                <tr className="bg-[#E6EEF8] border-t-2 border-[#0F4C81] font-bold text-slate-900">
                  <td colSpan={6} className="py-2 px-4 text-center text-sm">
                    Total:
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
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
            </div>
          </div>

          {/* 5. BOTTOM 4 SUMMARY PANELS */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {/* Panel 1: Total Stock Summary (Donut Chart) */}
            <div className="bg-white rounded-xl border border-[#B8CEE4] shadow-sm overflow-hidden flex flex-col justify-between">
              <div className="bg-[#0F4C81] text-white px-3.5 py-2 flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-sky-200" />
                  <span>Total Stock Summary</span>
                </span>
                <span className="font-urdu font-normal">کل اسٹاک کا خلاصہ</span>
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
                    <span className="text-[9px] font-semibold text-slate-600">
                      Total Stock
                    </span>
                    <span className="text-[9px] font-semibold text-slate-600">Value</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs flex-1">
                  <div>
                    <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1F75FE]" />
                      <span>Purchase Value</span>
                    </div>
                    <div className="font-bold text-slate-900 pl-4">
                      {currency} {formatNum(data.kpis.totalStockPurchaseValue)}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-slate-700 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#22A85A]" />
                      <span>Current Stock Value</span>
                    </div>
                    <div className="font-bold text-slate-900 pl-4">
                      {currency} {formatNum(data.kpis.totalStockValue)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <TrendingUp className="w-4 h-4 text-[#117C3E]" />
                    <div>
                      <div className="text-[11px] text-slate-600 font-semibold">Total Profit</div>
                      <div className="font-bold text-[#117C3E]">
                        {currency} {formatNum(data.kpis.potentialStockProfit)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mx-3 mb-3 bg-[#DFF4E6] border border-[#96D9AC] rounded-lg px-3 py-1.5 flex items-center justify-center gap-2 text-xs font-bold text-[#10532C]">
                <CheckCircle2 className="w-4 h-4 text-[#117C3E]" />
                <span>Profit Margin: {data.kpis.potentialStockMargin.toFixed(2)}%</span>
              </div>
            </div>

            {/* Panel 2: Weekly Summary (Grouped Bar Chart) */}
            <div className="bg-white rounded-xl border border-[#B8CEE4] shadow-sm overflow-hidden flex flex-col justify-between">
              <div className="bg-[#0F4C81] text-white px-3.5 py-2 flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-sky-200" />
                  <span>Weekly Summary</span>
                </span>
                <span className="font-urdu font-normal">ہفتہ وار خلاصہ</span>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-center gap-5 text-xs font-semibold mb-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1F75FE]" />
                    <span>Purchase</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22A85A]" />
                    <span>Sale</span>
                  </span>
                </div>

                <div className="flex items-end justify-around h-36 border-b border-slate-200 px-2 pt-5 gap-2">
                  {data.weeklySummary.map((day) => {
                    const pHeight = Math.max(
                      day.purchase > 0 ? 12 : 3,
                      Math.round((day.purchase / maxWeeklyVal) * 95)
                    );
                    const sHeight = Math.max(
                      day.sale > 0 ? 12 : 3,
                      Math.round((day.sale / maxWeeklyVal) * 95)
                    );
                    return (
                      <div key={day.date} className="flex flex-col items-center gap-1 flex-1">
                        <div className="flex items-end gap-1 h-28">
                          <div className="flex flex-col items-center justify-end h-full">
                            <span className="text-[9px] font-bold text-slate-700 mb-0.5">
                              {formatBarK(day.purchase)}
                            </span>
                            <div
                              style={{ height: `${pHeight}%` }}
                              className="w-3.5 sm:w-4 bg-[#1F75FE] rounded-t"
                              title={`Purchase: ${currency} ${formatNum(day.purchase)}`}
                            />
                          </div>
                          <div className="flex flex-col items-center justify-end h-full">
                            <span className="text-[9px] font-bold text-slate-700 mb-0.5">
                              {formatBarK(day.sale)}
                            </span>
                            <div
                              style={{ height: `${sHeight}%` }}
                              className="w-3.5 sm:w-4 bg-[#22A85A] rounded-t"
                              title={`Sale: ${currency} ${formatNum(day.sale)}`}
                            />
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-slate-700">{day.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Panel 3: Today's Details */}
            <div className="bg-white rounded-xl border border-[#B8CEE4] shadow-sm overflow-hidden flex flex-col justify-between">
              <div className="bg-[#0F4C81] text-white px-3.5 py-2 flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-sky-200" />
                  <span>Today&apos;s Details</span>
                </span>
                <span className="font-urdu font-normal">آج کی تفصیلات</span>
              </div>

              <div className="divide-y divide-slate-200 text-xs flex-1">
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800">Total Purchase Cost</div>
                    <div className="font-urdu text-[11px] text-slate-500">کل خریداری قیمت</div>
                  </div>
                  <div className="font-extrabold text-sm text-slate-900">
                    {currency} {formatNum(data.todayDetails.totalPurchaseCost)}
                  </div>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800">Total Sales Amount</div>
                    <div className="font-urdu text-[11px] text-slate-500">کل فروخت کی رقم</div>
                  </div>
                  <div className="font-extrabold text-sm text-slate-900">
                    {currency} {formatNum(data.todayDetails.totalSalesAmount)}
                  </div>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between bg-[#E3F6EA]">
                  <div className="font-bold text-[#117C3E]">
                    Gross Profit <span className="font-urdu font-normal">منافع</span>
                  </div>
                  <div className="font-extrabold text-sm text-[#117C3E]">
                    {currency} {formatNum(data.todayDetails.grossProfit)}
                  </div>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-800">Other Expenses</div>
                    <div className="font-urdu text-[11px] text-slate-500">دیگر اخراجات</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900">
                      {currency} {formatNum(data.todayDetails.otherExpenses)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowExpensesModal(true)}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-[#0F4C81] cursor-pointer no-print"
                    >
                      + Edit
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-[#1C873B] text-white px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <Coins className="w-4 h-4 text-amber-300" />
                  <span>
                    Net Profit <span className="font-urdu font-normal">(آج کا خالص منافع)</span>
                  </span>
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
                <div className="bg-white rounded-xl border border-[#B8CEE4] shadow-sm overflow-hidden flex-1">
                  <div className="bg-[#0F4C81] text-white px-3.5 py-2 flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-300" />
                      <span>Low Stock Alert</span>
                    </span>
                    <span className="font-urdu font-normal">کم اسٹاک کی اطلاع</span>
                  </div>
                  <div className="divide-y divide-slate-200 text-xs max-h-32 overflow-y-auto">
                    {data.lowStockAlerts.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="px-3.5 py-2 flex items-center justify-between"
                      >
                        <span className="font-bold text-slate-800">
                          {item.nameEn}{' '}
                          {item.nameUr && (
                            <span className="font-urdu font-normal text-slate-600">
                              ({item.nameUr})
                            </span>
                          )}
                        </span>
                        <span className="font-extrabold text-rose-600">
                          {item.currentStock} {item.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stock After Today's Sale (Green Highlight Box) */}
              <div className="bg-[#DFF4E6] rounded-xl border-2 border-[#34A853] shadow-sm overflow-hidden">
                <div className="px-3.5 py-2 border-b border-[#96D9AC] flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6 text-[#188038] shrink-0" />
                  <div className="leading-tight">
                    <div className="text-xs font-extrabold text-slate-900">
                      Stock After Today&apos;s Sale
                    </div>
                    <div className="font-urdu text-[11px] font-bold text-[#10532C]">
                      آج کی فروخت کے بعد اسٹاک
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[#BEE8CC] text-xs px-3.5 py-1">
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Total Stock Before Sale</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCompactK(data.stockAfterSale.totalStockBeforeSale)}
                    </span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Sold Today</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCompactK(data.stockAfterSale.soldToday)}
                    </span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Remaining Stock</span>
                    <span className="font-extrabold text-slate-900">
                      {formatCompactK(data.stockAfterSale.remainingStock)}
                    </span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Remaining Stock Value</span>
                    <span className="font-extrabold text-[#117C3E]">
                      {currency} {formatNum(data.stockAfterSale.remainingStock)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAddItem && (
        <AddItemModal
          shopId={data.shop.id}
          date={selectedDate}
          currency={currency}
          supportQuery={supportQuery}
          onClose={() => setShowAddItem(false)}
          onSaved={() => fetchRegister(selectedDate)}
        />
      )}

      {editingProduct && (
        <EditProductModal
          shopId={data.shop.id}
          product={editingProduct}
          currency={currency}
          supportQuery={supportQuery}
          onClose={() => setEditingProduct(null)}
          onSaved={() => fetchRegister(selectedDate)}
        />
      )}

      {showSaleModal && (
        <QuickSaleModal
          shopId={data.shop.id}
          products={data.allProducts}
          todayProductIds={data.rows.map((r) => r.productId)}
          date={selectedDate}
          currency={currency}
          supportQuery={supportQuery}
          preSelectedId={salePreSelectedId}
          onClose={() => { setShowSaleModal(false); setSalePreSelectedId(null); }}
          onSaved={() => fetchRegister(selectedDate)}
        />
      )}

      {showProductsModal && (
        <ProductsInventoryModal
          shopId={data.shop.id}
          products={data.allProducts}
          date={selectedDate}
          currency={currency}
          supportQuery={supportQuery}
          onClose={() => setShowProductsModal(false)}
          onRefresh={() => fetchRegister(selectedDate)}
          onEditProduct={(p) => setEditingProduct(p)}
        />
      )}

      {showExpensesModal && (
        <ExpensesModal
          shopId={data.shop.id}
          date={selectedDate}
          currency={currency}
          expenses={data.todayDetails.expenses}
          supportQuery={supportQuery}
          onClose={() => setShowExpensesModal(false)}
          onSaved={() => fetchRegister(selectedDate)}
        />
      )}

      {showReportsModal && (
        <ReportsModal
          shopId={data.shop.id}
          defaultDate={selectedDate}
          currency={currency}
          supportQuery={supportQuery}
          onClose={() => setShowReportsModal(false)}
        />
      )}

      {showSettingsModal && (
        <ShopSettingsModal
          shop={data.shop}
          supportQuery={supportQuery}
          onClose={() => setShowSettingsModal(false)}
          onSaved={() => fetchRegister(selectedDate)}
        />
      )}
    </div>
  );
}
