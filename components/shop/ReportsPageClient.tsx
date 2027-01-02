'use client';

import { Fragment, useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  Calendar,
  ChevronDown,
  ChevronUp,
  Printer,
  TrendingUp,
  Package,
  Coins,
  ShoppingCart,
  BarChart2,
  Handshake,
  BookText,
  Wallet,
  Download,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { downloadCsv } from '@/lib/csv-export';
import { OFFLINE_DATA_CHANGED_EVENT } from '@/lib/offline-sync';
import { formatNum } from '@/lib/format';
import type { Lang } from './lang';
import type { ShopInfo } from './types';
import { ShopSubHeader } from './ShopSubHeader';
import { ShopBottomNav } from './ShopBottomNav';
import {
  ThermalReportReceipt,
  applyThermalWidthAttr,
  triggerThermalPrint,
} from './ThermalReceipt';

interface ReturnLogItem {
  txnId: string | null;
  productName: string;
  qty: number;
  unit: string;
  amount: number;
  isCredit: boolean;
  mode: 'ITEM' | 'FULL_TXN';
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
  returns?: ReturnLogItem[];
}

interface DailyReportRow {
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

interface InsightPerfRow {
  productId: string;
  nameEn: string;
  nameUr: string | null;
  unit: string;
  qty: number;
  revenue: number;
  profit: number;
  marginPct: number;
}

interface DeadStockRow {
  productId: string;
  nameEn: string;
  nameUr: string | null;
  unit: string;
  currentStock: number;
  stockCostValue: number;
}

interface ReportData {
  from: string;
  to: string;
  offline?: boolean;
  totals: {
    purchase: number;
    sale: number;
    grossProfit: number;
    expenses: number;
    vendorPaid?: number;
    returnsTotal?: number;
    netProfit: number;
  };
  dailyRows: DailyReportRow[];
  insights?: {
    topSelling: InsightPerfRow[];
    topProfit: InsightPerfRow[];
    deadStock: DeadStockRow[];
    deadStockCount: number;
    deadStockTotalValue: number;
  };
  snapshot: {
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

function shiftDate(iso: string, deltaDays: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export function ReportsPageClient({
  shop,
  todayIso,
  supportShopId,
  isSuperAdminSupport,
}: {
  shop: ShopInfo;
  todayIso: string;
  supportShopId: string | null;
  isSuperAdminSupport: boolean;
}) {
  const [lang, setLang] = useState<Lang>('en');
  const [from, setFrom] = useState(shiftDate(todayIso, -29));
  const [to, setTo] = useState(todayIso);
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});

  function toggleDateRow(dateIso: string) {
    setExpandedDates((prev) => ({ ...prev, [dateIso]: !prev[dateIso] }));
  }

  function setAllExpanded(expand: boolean) {
    if (!report) return;
    if (!expand) {
      setExpandedDates({});
      return;
    }
    const next: Record<string, boolean> = {};
    for (const r of report.dailyRows) next[r.date] = true;
    setExpandedDates(next);
  }

  const isUr = lang === 'ur';
  const currency = shop.currencySymbol || 'Rs.';
  const tenantId = shop.id;
  const tq = `?tenantId=${encodeURIComponent(tenantId)}`;

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') setLang(saved);
    applyThermalWidthAttr(shop.printFormat);
  }, [shop.printFormat]);

  function toggleLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  const loadReport = useCallback(
    async (f: string, t: string) => {
      setLoading(true);
      try {
        const res = await shopFetch(
          tenantId,
          `/api/shop/reports${tq}&from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}`
        );
        if (res.ok) {
          const json: ReportData = await res.json();
          setReport(json);
          // Auto-expand the newest day so the shopkeeper immediately sees itemized details
          if (json.dailyRows?.length > 0) {
            setExpandedDates((prev) =>
              Object.keys(prev).length > 0 ? prev : { [json.dailyRows[0].date]: true }
            );
          }
        }
      } finally {
        setLoading(false);
      }
    },
    [tenantId, tq]
  );

  useEffect(() => {
    loadReport(from, to);
  }, [from, to, loadReport]);

  useEffect(() => {
    const reload = () => loadReport(from, to);
    const onOfflineChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ shopId?: string }>).detail;
      if (!detail || detail.shopId !== tenantId) return;
      reload();
    };
    window.addEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
    window.addEventListener('online', reload);
    window.addEventListener('offline', reload);
    return () => {
      window.removeEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
      window.removeEventListener('online', reload);
      window.removeEventListener('offline', reload);
    };
  }, [tenantId, from, to, loadReport]);

  function applyPreset(days: number) {
    setFrom(shiftDate(todayIso, -(days - 1)));
    setTo(todayIso);
  }

  const snap = report?.snapshot;
  const totals = report?.totals;

  return (
    <div className="min-h-screen w-full p-0 relative has-thermal-receipt">
      {report && totals && (
        <ThermalReportReceipt
          shopName={shop.name}
          currency={currency}
          from={from}
          to={to}
          totals={totals}
          snapshot={snap}
          dailyRows={report.dailyRows}
        />
      )}
      <div className="screen-only-print-hide">
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl no-print" />
      <div className="pointer-events-none fixed -bottom-28 right-1/4 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl no-print" />

      <div className="relative z-10 w-full min-h-screen glass-shell rounded-none border-x-0 border-t-0 overflow-x-clip print-clean">
        <ShopSubHeader
          shopId={tenantId}
          shopName={shop.name}
          pageTitle={isUr ? 'منافع اور رپورٹس' : 'Profit & Reports'}
          pageSubtitle={
            isUr
              ? 'سیل، خرچہ، منافع اور اسٹاک کا خلاصہ'
              : 'Daily sale, expense, profit & stock summary'
          }
          supportShopId={supportShopId}
          isSuperAdminSupport={isSuperAdminSupport}
          lang={lang}
          onToggleLang={toggleLang}
          onSynced={() => loadReport(from, to)}
          rightSlot={
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={!report || report.dailyRows.length === 0}
                onClick={() => {
                  if (!report) return;
                  downloadCsv(
                    `profit-report-${from}-to-${to}.csv`,
                    [
                      'Date',
                      'Purchase',
                      'Sale',
                      'Gross Profit',
                      'Expenses',
                      'Vendor Paid',
                      'Returns',
                      'Net Profit',
                    ],
                    [
                      ...report.dailyRows.map((r) => [
                        r.date,
                        r.purchase,
                        r.sale,
                        r.grossProfit,
                        r.expenses,
                        r.vendorPaid ?? 0,
                        r.returnsTotal ?? 0,
                        r.netProfit,
                      ]),
                      [
                        'TOTAL',
                        report.totals.purchase,
                        report.totals.sale,
                        report.totals.grossProfit,
                        report.totals.expenses,
                        report.totals.vendorPaid ?? 0,
                        report.totals.returnsTotal ?? 0,
                        report.totals.netProfit,
                      ],
                    ]
                  );
                }}
                className="inline-flex items-center gap-1.5 bg-emerald-500/90 hover:bg-emerald-600 text-white border border-white/25 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{isUr ? 'ایکسل' : 'Excel / CSV'}</span>
              </button>
              <button
                type="button"
                onClick={() => triggerThermalPrint(shop.printFormat)}
                className="inline-flex items-center gap-1.5 glass-pill-btn px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">{isUr ? 'تھرمل پرنٹ' : 'Thermal Print'}</span>
              </button>
            </div>
          }
        />

        <div dir={isUr ? 'rtl' : 'ltr'} className="p-2.5 sm:p-5 space-y-3 sm:space-y-4">
          {/* Date Range Filter */}
          <div className="glass-card rounded-2xl p-2.5 sm:p-3.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 sm:gap-3 no-print">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 text-xs w-full sm:w-auto">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#0f6b47]" />
                  <span>{isUr ? 'سے:' : 'From:'}</span>
                </span>
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="w-full sm:w-auto bg-white border border-slate-300 rounded-xl px-2 sm:px-2.5 py-1.5 text-xs font-bold"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-bold text-slate-700">{isUr ? 'تک:' : 'To:'}</span>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="w-full sm:w-auto bg-white border border-slate-300 rounded-xl px-2 sm:px-2.5 py-1.5 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
              {[
                { label: isUr ? 'آج' : 'Today', days: 1 },
                { label: isUr ? '7 دن' : '7 Days', days: 7 },
                { label: isUr ? '30 دن' : '30 Days', days: 30 },
              ].map((p) => (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => applyPreset(p.days)}
                  className="px-2 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-[11px] sm:text-xs font-bold text-slate-800 cursor-pointer transition whitespace-nowrap"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Stock & Khata Snapshot Banner */}
          {snap && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
              <div className="rounded-2xl bg-gradient-to-br from-[#0f6960] to-[#0a4b44] text-white p-3 sm:p-4 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold text-emerald-200 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'موجودہ تمام اسٹاک میں کل منافع' : 'Total Profit in All Stock'}
                  </span>
                  <TrendingUp className="w-5 h-5 text-[#ffce44] shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#ffce44] mt-1">
                  {currency} {formatNum(snap.potentialStockProfit)}
                </div>
                <div className="text-[11px] text-white/80 mt-0.5">
                  {isUr ? 'منافع تناسب:' : 'Margin:'} {snap.potentialStockMarginPct.toFixed(1)}% • {snap.productCount}{' '}
                  {isUr ? 'اشیاء' : 'items'}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold text-slate-600 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'اسٹاک لاگت / فروخت قیمت' : 'Stock Cost / Sale Value'}
                  </span>
                  <Package className="w-5 h-5 text-violet-600 shrink-0" />
                </div>
                <div className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
                  {currency} {formatNum(snap.stockCostValue)}
                </div>
                <div className="text-xs font-bold text-emerald-700">
                  {isUr ? 'فروخت قیمت:' : 'Sale Value:'} {currency} {formatNum(snap.stockSellingValue)}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold text-slate-600 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'کسٹمر کھاتہ (لینے ہیں)' : 'Khata Receivable'}
                  </span>
                  <BookText className="w-5 h-5 text-[#0d4bb5] shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0d4bb5] mt-1">
                  {currency} {formatNum(snap.totalCustomerReceivable)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {snap.customerCount} {isUr ? 'کسٹمرز' : 'customers'}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold text-slate-600 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'سپلائرز کو باقی (دینے ہیں)' : 'Vendor Payable'}
                  </span>
                  <Handshake className="w-5 h-5 text-rose-600 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-rose-600 mt-1">
                  {currency} {formatNum(snap.totalVendorPayable)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {snap.vendorCount} {isUr ? 'سپلائرز' : 'suppliers'}
                </div>
              </div>
            </div>
          )}

          {/* Selected Period Totals */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3">
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-2.5 sm:p-3.5 min-w-0">
              <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold text-sky-900">
                <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isUr ? 'کل خریداری' : 'Purchase'}</span>
              </div>
              <div className="text-base sm:text-lg font-extrabold text-sky-800 mt-1 truncate">
                {currency} {formatNum(totals?.purchase ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-2.5 sm:p-3.5 min-w-0">
              <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold text-emerald-900">
                <BarChart2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isUr ? 'کل فروخت' : 'Total Sale'}</span>
              </div>
              <div className="text-base sm:text-lg font-extrabold text-emerald-800 mt-1 truncate">
                {currency} {formatNum(totals?.sale ?? 0)}
              </div>
              {(totals?.returnsTotal ?? 0) > 0 && (
                <div className="text-[10px] sm:text-[10.5px] font-bold text-orange-700 mt-0.5 truncate">
                  {isUr ? 'واپسی:' : 'Returned:'} {currency} {formatNum(totals?.returnsTotal ?? 0)}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-2.5 sm:p-3.5 min-w-0">
              <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold text-amber-900">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isUr ? 'مجموعی منافع' : 'Gross Profit'}</span>
              </div>
              <div className="text-base sm:text-lg font-extrabold text-amber-800 mt-1 truncate">
                {currency} {formatNum(totals?.grossProfit ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-2.5 sm:p-3.5 min-w-0">
              <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold text-rose-900">
                <Wallet className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isUr ? 'اخراجات' : 'Expenses'}</span>
              </div>
              <div className="text-base sm:text-lg font-extrabold text-rose-700 mt-1 truncate">
                {currency} {formatNum(totals?.expenses ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-[#117C3E] text-white p-2.5 sm:p-3.5 col-span-2 lg:col-span-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold text-emerald-100">
                <Calculator className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isUr ? 'خالص منافع' : 'Net Profit'}</span>
              </div>
              <div className="text-base sm:text-lg font-extrabold text-[#FFD166] mt-1 truncate">
                {currency} {formatNum(totals?.netProfit ?? 0)}
              </div>
            </div>
          </div>

          {/* Daily Breakdown Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="glass-panel-head text-white px-4 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={isUr ? 'font-urdu text-sm' : ''}>
                  {isUr ? 'روزانہ سیل، خرچہ اور منافع' : 'Daily Profit & Expense Report'}
                </span>
                {report?.offline && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#1a1400] text-[10px] font-extrabold">
                    OFFLINE
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {report && report.dailyRows.length > 0 && (
                  <div className="inline-flex items-center gap-1 no-print">
                    <button
                      type="button"
                      onClick={() => setAllExpanded(true)}
                      className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[10.5px] font-semibold cursor-pointer"
                    >
                      {isUr ? 'سب کھولیں' : 'Expand All'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllExpanded(false)}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold cursor-pointer"
                    >
                      {isUr ? 'سب بند' : 'Collapse'}
                    </button>
                  </div>
                )}
                <span className="font-mono text-[11px]">
                  {from} → {to}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-[13px] min-w-[860px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-[11px] font-bold uppercase border-b border-slate-200">
                    <th className="px-3 py-3 text-left w-10">{isUr ? 'تفصیل' : ''}</th>
                    <th className="px-3 py-3 text-left">{isUr ? 'تاریخ' : 'Date'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'خریداری' : 'Purchase'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'فروخت' : 'Sale'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'مجموعی منافع' : 'Gross Profit'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'اخراجات' : 'Expenses'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'واپسی' : 'Returned'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'وینڈر ادائیگی' : 'Vendor Paid'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'خالص منافع' : 'Net Profit'}</th>
                    <th className="px-3 py-3 text-right">{isUr ? 'منافع %' : 'Margin %'}</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-slate-500">
                        {isUr ? 'رپورٹ لوڈ ہو رہی ہے...' : 'Loading report...'}
                      </td>
                    </tr>
                  ) : !report || report.dailyRows.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-slate-500">
                        {isUr
                          ? 'منتخب تاریخوں میں کوئی ریکارڈ موجود نہیں۔'
                          : 'No entries found in this date range.'}
                      </td>
                    </tr>
                  ) : (
                    report.dailyRows.map((row, rowIdx) => {
                      const margin = row.sale > 0 ? (row.netProfit / row.sale) * 100 : 0;
                      const isOpen = Boolean(expandedDates[row.date]);
                      const d = row.details;
                      const returnCount = d?.returns?.length ?? 0;
                      const hasDetails = Boolean(
                        d &&
                          (d.sales.length > 0 ||
                            d.purchases.length > 0 ||
                            d.expenses.length > 0 ||
                            d.khataPayments.length > 0 ||
                            d.vendorTxns.length > 0 ||
                            returnCount > 0)
                      );
                      return (
                        <Fragment key={row.date}>
                          <tr
                            onClick={() => toggleDateRow(row.date)}
                            className={`cursor-pointer transition border-t-2 border-slate-400 ${
                              isOpen
                                ? 'bg-sky-100/95'
                                : rowIdx % 2 === 0
                                  ? 'bg-white hover:bg-sky-50'
                                  : 'bg-slate-100/90 hover:bg-sky-50'
                            }`}
                          >
                            <td className="px-3 py-2.5 text-center">
                              <button
                                type="button"
                                aria-label="Toggle day details"
                                className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-100 hover:bg-sky-100 text-[#0F4C81]"
                              >
                                {isOpen ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 font-mono font-bold text-slate-800 whitespace-nowrap">
                              {row.date}
                              {hasDetails && (
                                <span className="ml-2 text-[10px] font-sans font-semibold text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded">
                                  {(d?.sales.length ?? 0) +
                                    (d?.purchases.length ?? 0) +
                                    (d?.expenses.length ?? 0) +
                                    (d?.khataPayments.length ?? 0) +
                                    (d?.vendorTxns.length ?? 0) +
                                    returnCount}{' '}
                                  {isUr ? 'انٹریز' : 'items'}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right text-sky-800 font-semibold whitespace-nowrap">
                              {currency} {formatNum(row.purchase)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-900 font-bold whitespace-nowrap">
                              {currency} {formatNum(row.sale)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-emerald-700 font-bold whitespace-nowrap">
                              {currency} {formatNum(row.grossProfit)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-rose-600 font-semibold whitespace-nowrap">
                              {currency} {formatNum(row.expenses)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-orange-700 font-semibold whitespace-nowrap">
                              {(row.returnsTotal ?? 0) > 0
                                ? `${currency} ${formatNum(row.returnsTotal ?? 0)}`
                                : '—'}
                            </td>
                            <td className="px-3 py-2.5 text-right text-indigo-700 font-semibold whitespace-nowrap">
                              {(row.vendorPaid ?? 0) > 0
                                ? `${currency} ${formatNum(row.vendorPaid ?? 0)}`
                                : '—'}
                            </td>
                            <td
                              className={`px-3 py-2.5 text-right font-extrabold whitespace-nowrap ${
                                row.netProfit >= 0 ? 'text-[#117C3E]' : 'text-rose-700'
                              }`}
                            >
                              {currency} {formatNum(row.netProfit)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-700">
                              {margin.toFixed(1)}%
                            </td>
                          </tr>

                          {isOpen && (
                            <tr className="bg-slate-200/80">
                              <td colSpan={10} className="px-4 py-3.5 border-t border-slate-400 border-b-2 border-b-slate-500">
                                {!hasDetails ? (
                                  <div className="text-xs text-slate-600 font-medium italic">
                                    {isUr
                                      ? 'اس دن کی آئٹم تفصیل دستیاب نہیں (ایک دفعہ آن لائن کھول کر تازہ کریں)۔'
                                      : 'No itemized details cached for this date.'}
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">
                                    {/* Sales Breakdown */}
                                    {d && d.sales.length > 0 && (
                                      <div className="rounded-xl bg-white border-2 border-emerald-600 shadow-xs overflow-hidden">
                                        <div className="bg-emerald-700 text-white px-3 py-1.5 font-extrabold flex items-center justify-between">
                                          <span>{isUr ? 'کیا فروخت ہوا (Sales)' : 'Items Sold'}</span>
                                          <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{d.sales.length}</span>
                                        </div>
                                        <div className="divide-y divide-slate-300 max-h-48 overflow-y-auto">
                                          {d.sales.map((s, idx) => (
                                            <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2">
                                              <div className="min-w-0">
                                                <div className="font-bold text-slate-800 truncate">
                                                  {isUr && s.nameUr ? s.nameUr : s.nameEn}
                                                  {s.isCredit && (
                                                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-extrabold">
                                                      {isUr ? 'ادھار' : 'Khata'}
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="text-[10.5px] text-slate-500">
                                                  {s.qty} {s.unit}
                                                  {!s.isCredit && (
                                                    <span className="text-emerald-700 font-semibold">
                                                      {' '}• Profit: {currency} {formatNum(s.profit)}
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                              <div className="font-extrabold text-slate-900 whitespace-nowrap">
                                                {currency} {formatNum(s.amount)}
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Purchases Breakdown */}
                                    {d && d.purchases.length > 0 && (
                                      <div className="rounded-xl bg-white border-2 border-sky-600 shadow-xs overflow-hidden">
                                        <div className="bg-sky-700 text-white px-3 py-1.5 font-extrabold flex items-center justify-between">
                                          <span>{isUr ? 'کیا مال خریدا (Purchases)' : 'Stock Purchased'}</span>
                                          <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{d.purchases.length}</span>
                                        </div>
                                        <div className="divide-y divide-slate-300 max-h-48 overflow-y-auto">
                                          {d.purchases.map((p, idx) => (
                                            <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2">
                                              <div className="min-w-0">
                                                <div className="font-bold text-slate-800 truncate">
                                                  {isUr && p.nameUr ? p.nameUr : p.nameEn}
                                                </div>
                                                <div className="text-[10.5px] text-slate-500">
                                                  {p.qty} {p.unit}
                                                </div>
                                              </div>
                                              <div className="font-extrabold text-sky-800 whitespace-nowrap">
                                                {currency} {formatNum(p.amount)}
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Expenses Breakdown */}
                                    {d && d.expenses.length > 0 && (
                                      <div className="rounded-xl bg-white border-2 border-rose-600 shadow-xs overflow-hidden">
                                        <div className="bg-rose-700 text-white px-3 py-1.5 font-extrabold flex items-center justify-between">
                                          <span>{isUr ? 'اخراجات کہاں ہوئے' : 'Expenses (Where Money Went)'}</span>
                                          <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{d.expenses.length}</span>
                                        </div>
                                        <div className="divide-y divide-slate-300 max-h-48 overflow-y-auto">
                                          {d.expenses.map((ex, idx) => (
                                            <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2">
                                              <span className="font-bold text-slate-800 truncate">{ex.title}</span>
                                              <span className="font-extrabold text-rose-600 whitespace-nowrap">
                                                − {currency} {formatNum(ex.amount)}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Khata Payments Received */}
                                    {d && d.khataPayments.length > 0 && (
                                      <div className="rounded-xl bg-white border-2 border-blue-600 shadow-xs overflow-hidden">
                                        <div className="bg-blue-700 text-white px-3 py-1.5 font-extrabold flex items-center justify-between">
                                          <span>{isUr ? 'کسٹمر کھاتہ وصولی' : 'Khata Payments Received'}</span>
                                          <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{d.khataPayments.length}</span>
                                        </div>
                                        <div className="divide-y divide-slate-300 max-h-48 overflow-y-auto">
                                          {d.khataPayments.map((kp, idx) => (
                                            <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2">
                                              <div className="min-w-0">
                                                <div className="font-bold text-slate-800 truncate">{kp.customerName}</div>
                                                {kp.notes && (
                                                  <div className="text-[10.5px] text-slate-500 truncate">{kp.notes}</div>
                                                )}
                                              </div>
                                              <span className="font-extrabold text-[#0d4bb5] whitespace-nowrap">
                                                + {currency} {formatNum(kp.amount)}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Vendor Payments & Purchases */}
                                    {d && d.vendorTxns.length > 0 && (
                                      <div className="rounded-xl bg-white border-2 border-indigo-600 shadow-xs overflow-hidden">
                                        <div className="bg-indigo-700 text-white px-3 py-1.5 font-extrabold flex items-center justify-between">
                                          <span>{isUr ? 'وینڈر / سپلائر حساب' : 'Vendor Payments & Credit'}</span>
                                          <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{d.vendorTxns.length}</span>
                                        </div>
                                        <div className="divide-y divide-slate-300 max-h-48 overflow-y-auto">
                                          {d.vendorTxns.map((vt, idx) => (
                                            <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2">
                                              <div className="min-w-0">
                                                <div className="font-bold text-slate-800 truncate">
                                                  {vt.vendorName}{' '}
                                                  <span
                                                    className={`ml-1 px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${
                                                      vt.type === 'PAYMENT'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-amber-100 text-amber-800'
                                                    }`}
                                                  >
                                                    {vt.type === 'PAYMENT'
                                                      ? isUr ? 'ادائیگی' : 'Paid'
                                                      : isUr ? 'ادھار مال' : 'Credit Buy'}
                                                  </span>
                                                </div>
                                                {vt.notes && (
                                                  <div className="text-[10.5px] text-slate-500 truncate">{vt.notes}</div>
                                                )}
                                              </div>
                                              <span
                                                className={`font-extrabold whitespace-nowrap ${
                                                  vt.type === 'PAYMENT' ? 'text-indigo-700' : 'text-amber-700'
                                                }`}
                                              >
                                                {currency} {formatNum(vt.amount)}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    {/* Returned Items Breakdown */}
                                    {d && d.returns && d.returns.length > 0 && (
                                      <div className="rounded-xl bg-white border-2 border-orange-600 shadow-xs overflow-hidden">
                                        <div className="bg-orange-600 text-white px-3 py-1.5 font-extrabold flex items-center justify-between">
                                          <span>{isUr ? 'واپس شدہ سامان (Returns)' : 'Items Returned'}</span>
                                          <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px]">{d.returns.length}</span>
                                        </div>
                                        <div className="divide-y divide-slate-300 max-h-48 overflow-y-auto">
                                          {d.returns.map((rt, idx) => (
                                            <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2">
                                              <div className="min-w-0">
                                                <div className="font-bold text-slate-800 truncate">
                                                  {rt.productName}
                                                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 text-[9.5px] font-extrabold">
                                                    {rt.mode === 'FULL_TXN'
                                                      ? isUr ? 'پورا بل' : 'Full Bill'
                                                      : `${rt.qty} ${rt.unit}`}
                                                  </span>
                                                </div>
                                                <div className="text-[10.5px] text-slate-500">
                                                  {rt.txnId ? `${rt.txnId} • ` : ''}
                                                  {rt.isCredit ? (isUr ? 'کھاتہ' : 'Khata') : (isUr ? 'نقد' : 'Cash')}
                                                </div>
                                              </div>
                                              <span className="font-extrabold text-orange-700 whitespace-nowrap">
                                                ↩ {currency} {formatNum(rt.amount)}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })
                  )}
                </tbody>
                {totals && (
                  <tfoot>
                    <tr className="bg-[#E6EEF8] border-t-2 border-[#0F4C81] font-extrabold text-slate-900">
                      <td className="px-3 py-2.5" />
                      <td className="px-3 py-2.5">{isUr ? 'کل خلاصہ' : 'Total'}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">{currency} {formatNum(totals.purchase)}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">{currency} {formatNum(totals.sale)}</td>
                      <td className="px-3 py-2.5 text-right text-emerald-800 whitespace-nowrap">{currency} {formatNum(totals.grossProfit)}</td>
                      <td className="px-3 py-2.5 text-right text-rose-700 whitespace-nowrap">{currency} {formatNum(totals.expenses)}</td>
                      <td className="px-3 py-2.5 text-right text-orange-700 whitespace-nowrap">{currency} {formatNum(totals.returnsTotal ?? 0)}</td>
                      <td className="px-3 py-2.5 text-right text-indigo-800 whitespace-nowrap">{currency} {formatNum(totals.vendorPaid ?? 0)}</td>
                      <td className="px-3 py-2.5 text-right text-[#0f6b47] whitespace-nowrap">{currency} {formatNum(totals.netProfit)}</td>
                      <td className="px-3 py-2.5 text-right font-mono">
                        {totals.sale > 0 ? ((totals.netProfit / totals.sale) * 100).toFixed(1) : '0.0'}%
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
          {/* Smart Product Insights: Top Selling, Top Profit & Dead Stock (30+ Days) */}
          {report?.insights && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 no-print">
              {/* Top Selling */}
              <div className="glass-card rounded-2xl overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-[#0d4bb5] to-[#1d64dc] text-white px-4 py-2.5 flex items-center justify-between text-xs font-extrabold">
                  <span className={isUr ? 'font-urdu' : ''}>
                    {isUr ? 'سب سے زیادہ بکنے والے (Top Selling)' : 'Top Selling Items'}
                  </span>
                  <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px]">
                    {report.insights.topSelling.length}
                  </span>
                </div>
                <div className="divide-y divide-slate-200/75 text-xs max-h-64 overflow-y-auto flex-1">
                  {report.insights.topSelling.length === 0 ? (
                    <div className="px-4 py-8 text-center text-slate-500">
                      {isUr ? 'اس دوران کوئی فروخت نہیں ہوئی۔' : 'No sales in this date range.'}
                    </div>
                  ) : (
                    report.insights.topSelling.map((item, idx) => (
                      <div key={item.productId} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-md bg-sky-100 text-[#0d4bb5] font-extrabold text-[10px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {isUr && item.nameUr ? item.nameUr : item.nameEn}
                            </div>
                            <div className="text-[10.5px] text-slate-500">
                              {currency} {formatNum(item.revenue)} {isUr ? 'سیل' : 'sales'}
                            </div>
                          </div>
                        </div>
                        <span className="font-extrabold text-[#0d4bb5] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-lg whitespace-nowrap">
                          {item.qty} {item.unit}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Top Profit */}
              <div className="glass-card rounded-2xl overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-[#0f6960] to-[#158478] text-white px-4 py-2.5 flex items-center justify-between text-xs font-extrabold">
                  <span className={isUr ? 'font-urdu' : ''}>
                    {isUr ? 'سب سے زیادہ منافع والے (Top Profit)' : 'Top Profit Items'}
                  </span>
                  <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px]">
                    {report.insights.topProfit.length}
                  </span>
                </div>
                <div className="divide-y divide-slate-200/75 text-xs max-h-64 overflow-y-auto flex-1">
                  {report.insights.topProfit.length === 0 ? (
                    <div className="px-4 py-8 text-center text-slate-500">
                      {isUr ? 'اس دوران کوئی منافع ریکارڈ نہیں ہوا۔' : 'No profit recorded in this range.'}
                    </div>
                  ) : (
                    report.insights.topProfit.map((item, idx) => (
                      <div key={item.productId} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 font-extrabold text-[10px] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {isUr && item.nameUr ? item.nameUr : item.nameEn}
                            </div>
                            <div className="text-[10.5px] text-slate-500">
                              {item.qty} {item.unit} • {item.marginPct.toFixed(1)}% {isUr ? 'مارجن' : 'margin'}
                            </div>
                          </div>
                        </div>
                        <span className="font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg whitespace-nowrap">
                          {currency} {formatNum(item.profit)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Dead Stock (30+ Days Unsold) */}
              <div className="glass-card rounded-2xl overflow-hidden flex flex-col">
                <div className="bg-gradient-to-r from-amber-600 to-orange-600 text-white px-4 py-2.5 flex items-center justify-between text-xs font-extrabold gap-2">
                  <span className={`truncate ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'رکا ہوا مال (30+ دن سے نہیں بکا)' : 'Dead Stock (30+ Days Unsold)'}
                  </span>
                  <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap shrink-0">
                    {currency} {formatNum(report.insights.deadStockTotalValue)}
                  </span>
                </div>
                <div className="divide-y divide-slate-200/75 text-xs max-h-64 overflow-y-auto flex-1">
                  {report.insights.deadStock.length === 0 ? (
                    <div className="px-4 py-8 text-center text-emerald-700 font-bold">
                      {isUr ? 'شاباش! سب اسٹاک چل رہا ہے۔' : 'Great! No dead stock found.'}
                    </div>
                  ) : (
                    report.insights.deadStock.map((item) => (
                      <div key={item.productId} className="px-4 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">
                            {isUr && item.nameUr ? item.nameUr : item.nameEn}
                          </div>
                          <div className="text-[10.5px] text-amber-800 font-semibold">
                            {item.currentStock} {item.unit} {isUr ? 'پڑا ہوا ہے' : 'sitting unsold'}
                          </div>
                        </div>
                        <span className="font-extrabold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg whitespace-nowrap">
                          {currency} {formatNum(item.stockCostValue)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

        <ShopBottomNav active="reports" supportShopId={supportShopId} lang={lang} />
      </div>
      </div>
    </div>
  );
}
