'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Calculator,
  Calendar,
  Printer,
  TrendingUp,
  Package,
  Coins,
  ShoppingCart,
  BarChart2,
  Handshake,
  BookText,
  Wallet,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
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

interface DailyReportRow {
  date: string;
  purchase: number;
  sale: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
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
    netProfit: number;
  };
  dailyRows: DailyReportRow[];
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
          const json = await res.json();
          setReport(json);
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
          pageTitle={isUr ? 'ڈیلی رپورٹس' : 'Daily Reports'}
          pageSubtitle={isUr ? 'سیل، منافع اور اسٹاک کا مکمل خلاصہ' : 'Sales, Profit, Stock & Khata summary'}
          supportShopId={supportShopId}
          isSuperAdminSupport={isSuperAdminSupport}
          lang={lang}
          onToggleLang={toggleLang}
          onSynced={() => loadReport(from, to)}
          rightSlot={
            <button
              type="button"
              onClick={() => triggerThermalPrint(shop.printFormat)}
              className="inline-flex items-center gap-1.5 glass-pill-btn px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">{isUr ? 'تھرمل پرنٹ' : 'Thermal Print'}</span>
            </button>
          }
        />

        <div dir={isUr ? 'rtl' : 'ltr'} className="p-3.5 sm:p-5 space-y-4">
          {/* Date Range Filter */}
          <div className="glass-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Calendar className="w-4 h-4 text-[#0f6b47]" />
              <span className="font-bold text-slate-700">{isUr ? 'سے:' : 'From:'}</span>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold"
              />
              <span className="font-bold text-slate-700">{isUr ? 'تک:' : 'To:'}</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: isUr ? 'آج' : 'Today', days: 1 },
                { label: isUr ? '7 دن' : '7 Days', days: 7 },
                { label: isUr ? '30 دن' : '30 Days', days: 30 },
              ].map((p) => (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => applyPreset(p.days)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer transition"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Stock & Khata Snapshot Banner */}
          {snap && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-gradient-to-br from-[#0f6960] to-[#0a4b44] text-white p-4 shadow-md">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold text-emerald-200 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'موجودہ تمام اسٹاک میں کل منافع' : 'Total Profit in All Stock'}
                  </span>
                  <TrendingUp className="w-5 h-5 text-[#ffce44]" />
                </div>
                <div className="text-2xl font-extrabold text-[#ffce44] mt-1">
                  {currency} {formatNum(snap.potentialStockProfit)}
                </div>
                <div className="text-[11px] text-white/80 mt-0.5">
                  {isUr ? 'منافع تناسب:' : 'Margin:'} {snap.potentialStockMarginPct.toFixed(1)}% • {snap.productCount}{' '}
                  {isUr ? 'اشیاء' : 'items'}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold text-slate-600 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'اسٹاک لاگت / فروخت قیمت' : 'Stock Cost / Sale Value'}
                  </span>
                  <Package className="w-5 h-5 text-violet-600" />
                </div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {currency} {formatNum(snap.stockCostValue)}
                </div>
                <div className="text-xs font-bold text-emerald-700">
                  {isUr ? 'فروخت قیمت:' : 'Sale Value:'} {currency} {formatNum(snap.stockSellingValue)}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold text-slate-600 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'کسٹمر کھاتہ (لینے ہیں)' : 'Khata Receivable'}
                  </span>
                  <BookText className="w-5 h-5 text-[#0d4bb5]" />
                </div>
                <div className="text-2xl font-extrabold text-[#0d4bb5] mt-1">
                  {currency} {formatNum(snap.totalCustomerReceivable)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {snap.customerCount} {isUr ? 'کسٹمرز' : 'customers'}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold text-slate-600 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? 'سپلائرز کو باقی (دینے ہیں)' : 'Vendor Payable'}
                  </span>
                  <Handshake className="w-5 h-5 text-rose-600" />
                </div>
                <div className="text-2xl font-extrabold text-rose-600 mt-1">
                  {currency} {formatNum(snap.totalVendorPayable)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {snap.vendorCount} {isUr ? 'سپلائرز' : 'suppliers'}
                </div>
              </div>
            </div>
          )}

          {/* Selected Period Totals */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-900">
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>{isUr ? 'کل خریداری' : 'Purchase'}</span>
              </div>
              <div className="text-lg font-extrabold text-sky-800 mt-1">
                {currency} {formatNum(totals?.purchase ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                <BarChart2 className="w-3.5 h-3.5" />
                <span>{isUr ? 'کل فروخت' : 'Total Sale'}</span>
              </div>
              <div className="text-lg font-extrabold text-emerald-800 mt-1">
                {currency} {formatNum(totals?.sale ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                <Coins className="w-3.5 h-3.5" />
                <span>{isUr ? 'مجموعی منافع' : 'Gross Profit'}</span>
              </div>
              <div className="text-lg font-extrabold text-amber-800 mt-1">
                {currency} {formatNum(totals?.grossProfit ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-900">
                <Wallet className="w-3.5 h-3.5" />
                <span>{isUr ? 'اخراجات' : 'Expenses'}</span>
              </div>
              <div className="text-lg font-extrabold text-rose-700 mt-1">
                {currency} {formatNum(totals?.expenses ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl bg-[#117C3E] text-white p-3.5 col-span-2 lg:col-span-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-100">
                <Calculator className="w-3.5 h-3.5" />
                <span>{isUr ? 'خالص منافع' : 'Net Profit'}</span>
              </div>
              <div className="text-lg font-extrabold text-[#FFD166] mt-1">
                {currency} {formatNum(totals?.netProfit ?? 0)}
              </div>
            </div>
          </div>

          {/* Daily Breakdown Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="glass-panel-head text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={isUr ? 'font-urdu text-sm' : ''}>
                  {isUr ? 'تاریخ وار حساب کی تفصیل' : 'Day-by-Day Sales & Profit Report'}
                </span>
                {report?.offline && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#1a1400] text-[10px] font-extrabold">
                    OFFLINE
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px]">
                {from} → {to}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-[13px] min-w-[680px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-[11px] font-bold uppercase border-b border-slate-200">
                    <th className="px-4 py-3 text-left">{isUr ? 'تاریخ' : 'Date'}</th>
                    <th className="px-4 py-3 text-right">{isUr ? 'خریداری' : 'Purchase'}</th>
                    <th className="px-4 py-3 text-right">{isUr ? 'فروخت' : 'Sale'}</th>
                    <th className="px-4 py-3 text-right">{isUr ? 'مجموعی منافع' : 'Gross Profit'}</th>
                    <th className="px-4 py-3 text-right">{isUr ? 'اخراجات' : 'Expenses'}</th>
                    <th className="px-4 py-3 text-right">{isUr ? 'خالص منافع' : 'Net Profit'}</th>
                    <th className="px-4 py-3 text-right">{isUr ? 'منافع %' : 'Margin %'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        {isUr ? 'رپورٹ لوڈ ہو رہی ہے...' : 'Loading report...'}
                      </td>
                    </tr>
                  ) : !report || report.dailyRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        {isUr
                          ? 'منتخب تاریخوں میں کوئی ریکارڈ موجود نہیں۔'
                          : 'No entries found in this date range.'}
                      </td>
                    </tr>
                  ) : (
                    report.dailyRows.map((row) => {
                      const margin = row.sale > 0 ? (row.netProfit / row.sale) * 100 : 0;
                      return (
                        <tr key={row.date} className="hover:bg-sky-50/50">
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-800">{row.date}</td>
                          <td className="px-4 py-2.5 text-right text-sky-800 font-semibold">
                            {currency} {formatNum(row.purchase)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-slate-900 font-bold">
                            {currency} {formatNum(row.sale)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-emerald-700 font-bold">
                            {currency} {formatNum(row.grossProfit)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-rose-600 font-semibold">
                            {currency} {formatNum(row.expenses)}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right font-extrabold ${
                              row.netProfit >= 0 ? 'text-[#117C3E]' : 'text-rose-700'
                            }`}
                          >
                            {currency} {formatNum(row.netProfit)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-700">
                            {margin.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {totals && (
                  <tfoot>
                    <tr className="bg-[#E6EEF8] border-t-2 border-[#0F4C81] font-extrabold text-slate-900">
                      <td className="px-4 py-2.5">{isUr ? 'کل خلاصہ' : 'Total'}</td>
                      <td className="px-4 py-2.5 text-right">{currency} {formatNum(totals.purchase)}</td>
                      <td className="px-4 py-2.5 text-right">{currency} {formatNum(totals.sale)}</td>
                      <td className="px-4 py-2.5 text-right text-emerald-800">{currency} {formatNum(totals.grossProfit)}</td>
                      <td className="px-4 py-2.5 text-right text-rose-700">{currency} {formatNum(totals.expenses)}</td>
                      <td className="px-4 py-2.5 text-right text-[#0f6b47]">{currency} {formatNum(totals.netProfit)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {totals.sale > 0 ? ((totals.netProfit / totals.sale) * 100).toFixed(1) : '0.0'}%
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>

        <ShopBottomNav active="reports" supportShopId={supportShopId} lang={lang} />
      </div>
      </div>
    </div>
  );
}
