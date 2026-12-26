'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  Printer,
  Search,
  ShoppingBag,
  ShoppingCart,
  Wallet,
  BookText,
  Handshake,
  ReceiptText,
  X,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { OFFLINE_DATA_CHANGED_EVENT } from '@/lib/offline-sync';
import { formatNum } from '@/lib/format';
import type { Lang } from './lang';
import type { ShopInfo } from './types';
import { ShopSubHeader } from './ShopSubHeader';
import { ShopBottomNav } from './ShopBottomNav';
import {
  ThermalTransactionReceipt,
  applyThermalWidthAttr,
  triggerThermalPrint,
  type HistoryReceiptData,
} from './ThermalReceipt';

type LedgerCategory = 'SALE' | 'PURCHASE' | 'EXPENSE' | 'KHATA' | 'VENDOR';
type FilterType = 'ALL' | LedgerCategory;

interface HistoryItemLine {
  name: string;
  nameUr?: string | null;
  qtyLabel: string;
  rateLabel?: string;
  amount: number;
}

interface HistoryEntry {
  id: string;
  txnId: string;
  category: LedgerCategory;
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
  items: HistoryItemLine[];
}

interface HistorySummary {
  totalCount: number;
  salesCount: number;
  salesTotal: number;
  purchasesTotal: number;
  expensesTotal: number;
  khataReceivedTotal: number;
  vendorPaidTotal: number;
}

function shiftDate(iso: string, deltaDays: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function HistoryClient({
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
  const [useAllDates, setUseAllDates] = useState(false);
  const [typeFilter, setTypeFilter] = useState<FilterType>('ALL');
  const [searchQ, setSearchQ] = useState('');
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [summary, setSummary] = useState<HistorySummary>({
    totalCount: 0,
    salesCount: 0,
    salesTotal: 0,
    purchasesTotal: 0,
    expensesTotal: 0,
    khataReceivedTotal: 0,
    vendorPaidTotal: 0,
  });
  const [isOfflineData, setIsOfflineData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<HistoryReceiptData | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 7;

  const isUr = lang === 'ur';
  const currency = shop.currencySymbol || 'Rs.';
  const tenantId = shop.id;
  const tq = `?tenantId=${encodeURIComponent(tenantId)}`;

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') setLang(saved);
    applyThermalWidthAttr(shop.printFormat);
  }, [shop.printFormat]);

  useEffect(() => {
    const onAfterPrint = () => setActiveReceipt(null);
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  function toggleLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ tenantId });
      if (!useAllDates) {
        if (from) params.set('from', from);
        if (to) params.set('to', to);
      }
      const res = await shopFetch(
        tenantId,
        `/api/shop/history?${params.toString()}`
      );
      if (res.ok) {
        const json = await res.json();
        setIsOfflineData(Boolean(json.offline));
        setEntries(Array.isArray(json.entries) ? json.entries : []);
        if (json.summary) setSummary(json.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [tenantId, from, to, useAllDates]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const onChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ shopId?: string }>).detail;
      if (!detail || detail.shopId !== tenantId) return;
      loadHistory();
    };
    window.addEventListener(OFFLINE_DATA_CHANGED_EVENT, onChanged);
    window.addEventListener('online', loadHistory);
    window.addEventListener('offline', loadHistory);
    return () => {
      window.removeEventListener(OFFLINE_DATA_CHANGED_EVENT, onChanged);
      window.removeEventListener('online', loadHistory);
      window.removeEventListener('offline', loadHistory);
    };
  }, [tenantId, loadHistory]);

  function applyPreset(days: number | 'ALL') {
    if (days === 'ALL') {
      setUseAllDates(true);
      return;
    }
    setUseAllDates(false);
    setFrom(shiftDate(todayIso, -(days - 1)));
    setTo(todayIso);
  }

  function badgeMeta(entry: HistoryEntry) {
    switch (entry.subType) {
      case 'CASH_SALE':
        return {
          label: isUr ? 'نقد فروخت' : 'CASH SALE',
          cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          amountCls: 'text-emerald-700',
          prefix: '+',
          icon: ShoppingBag,
        };
      case 'KHATA_SALE':
        return {
          label: isUr ? 'ادھار فروخت' : 'KHATA SALE',
          cls: 'bg-amber-100 text-amber-800 border-amber-200',
          amountCls: 'text-amber-700',
          prefix: '',
          icon: BookText,
        };
      case 'STOCK_PURCHASE':
        return {
          label: isUr ? 'مال خریداری' : 'STOCK BUY',
          cls: 'bg-sky-100 text-sky-800 border-sky-200',
          amountCls: 'text-sky-800',
          prefix: '−',
          icon: ShoppingCart,
        };
      case 'EXPENSE':
        return {
          label: isUr ? 'خرچہ' : 'EXPENSE',
          cls: 'bg-rose-100 text-rose-800 border-rose-200',
          amountCls: 'text-rose-700',
          prefix: '−',
          icon: Wallet,
        };
      case 'KHATA_PAYMENT':
        return {
          label: isUr ? 'کھاتہ وصولی' : 'KHATA RECEIVED',
          cls: 'bg-blue-100 text-blue-800 border-blue-200',
          amountCls: 'text-[#0d4bb5]',
          prefix: '+',
          icon: BookText,
        };
      case 'KHATA_CREDIT':
        return {
          label: isUr ? 'ادھار دیا' : 'UDHAAR GIVEN',
          cls: 'bg-amber-100 text-amber-900 border-amber-200',
          amountCls: 'text-amber-800',
          prefix: '',
          icon: BookText,
        };
      case 'VENDOR_PAYMENT':
        return {
          label: isUr ? 'وینڈر ادائیگی' : 'VENDOR PAID',
          cls: 'bg-indigo-100 text-indigo-800 border-indigo-200',
          amountCls: 'text-indigo-700',
          prefix: '−',
          icon: Handshake,
        };
      case 'VENDOR_PURCHASE':
      default:
        return {
          label: isUr ? 'وینڈر بل' : 'VENDOR BILL',
          cls: 'bg-purple-100 text-purple-800 border-purple-200',
          amountCls: 'text-purple-800',
          prefix: '',
          icon: Handshake,
        };
    }
  }

  function handleCopyTxnId(txnId: string) {
    navigator.clipboard?.writeText(txnId).catch(() => {});
    setCopiedId(txnId);
    setTimeout(() => setCopiedId((prev) => (prev === txnId ? null : prev)), 1400);
  }

  function handlePrintEntry(entry: HistoryEntry) {
    const meta = badgeMeta(entry);
    const receipt: HistoryReceiptData = {
      txnId: entry.txnId,
      shopName: shop.name,
      shopSubtitle: shop.subtitle,
      currency,
      typeLabel: meta.label,
      dateTimeLabel: formatDateTime(entry.timestamp),
      partyLabel: entry.partyLabel,
      referenceNo: entry.referenceNo,
      note: entry.note,
      paymentMode: entry.paymentMode,
      items: entry.items.map((it) => ({
        name: isUr && it.nameUr ? `${it.name} (${it.nameUr})` : it.name,
        qtyLabel: it.qtyLabel,
        rateLabel: it.rateLabel,
        amount: it.amount,
      })),
      totalAmount: entry.totalAmount,
    };
    setActiveReceipt(receipt);
    setTimeout(() => triggerThermalPrint(shop.printFormat), 100);
  }

  const filteredEntries = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return entries.filter((e) => {
      if (typeFilter !== 'ALL' && e.category !== typeFilter) return false;
      if (!q) return true;
      const hay = [
        e.txnId,
        e.title,
        e.subtitle || '',
        e.partyLabel || '',
        e.referenceNo || '',
        e.note || '',
        e.paymentMode,
        String(e.totalAmount),
        ...e.items.map((it) => `${it.name} ${it.nameUr || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [entries, typeFilter, searchQ]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pagedEntries = useMemo(
    () => filteredEntries.slice(startIdx, startIdx + PAGE_SIZE),
    [filteredEntries, startIdx]
  );

  // Reset to page 1 whenever filters, search, or date range changes
  useEffect(() => {
    setPage(1);
  }, [typeFilter, searchQ, from, to, useAllDates]);

  const filterButtons: Array<{ key: FilterType; label: string }> = [
    { key: 'ALL', label: isUr ? 'سب' : 'All' },
    { key: 'SALE', label: isUr ? 'سیلز' : 'Sales' },
    { key: 'PURCHASE', label: isUr ? 'خریداری' : 'Purchases' },
    { key: 'EXPENSE', label: isUr ? 'اخراجات' : 'Expenses' },
    { key: 'KHATA', label: isUr ? 'کھاتہ' : 'Khata' },
    { key: 'VENDOR', label: isUr ? 'وینڈر' : 'Vendor' },
  ];

  void tq;

  return (
    <div className="min-h-screen w-full p-0 relative has-thermal-receipt">
      {activeReceipt && <ThermalTransactionReceipt receipt={activeReceipt} />}

      <div className="screen-only-print-hide">
        <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl no-print" />
        <div className="pointer-events-none fixed -bottom-28 right-1/4 w-96 h-96 rounded-full bg-emerald-400/18 blur-3xl no-print" />

        <div className="relative z-10 w-full min-h-screen glass-shell rounded-none border-x-0 border-t-0 overflow-x-clip print-clean">
          <ShopSubHeader
            shopId={tenantId}
            shopName={shop.name}
            pageTitle={
              isUr
                ? `ٹرانزیکشن ہسٹری / لیجر${isOfflineData ? ' (آف لائن)' : ''}`
                : `Transaction History${isOfflineData ? ' (Offline)' : ''}`
            }
            pageSubtitle={
              isUr
                ? 'ہر بل، ٹرانزیکشن ID اور مکمل لین دین کا ریکارڈ'
                : 'Auto-generated ledger, Transaction IDs & reprintable receipts'
            }
            supportShopId={supportShopId}
            isSuperAdminSupport={isSuperAdminSupport}
            lang={lang}
            onToggleLang={toggleLang}
            onSynced={loadHistory}
          />

          <div dir={isUr ? 'rtl' : 'ltr'} className="p-3.5 sm:p-5 space-y-4">
            {/* Compact KPI Strip */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
              <div className="glass-card rounded-2xl p-3">
                <div className="text-[11px] font-bold text-slate-500">
                  {isUr ? 'کل ٹرانزیکشنز' : 'Transactions'}
                </div>
                <div className="text-xl font-extrabold text-slate-900 mt-0.5">
                  {summary.totalCount}
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3">
                <div className="text-[11px] font-bold text-emerald-800">
                  {isUr ? 'نقد فروخت + وصولی' : 'Cash In'}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-emerald-800 mt-0.5 truncate">
                  {currency} {formatNum(summary.salesTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3">
                <div className="text-[11px] font-bold text-sky-800">
                  {isUr ? 'مال خریداری' : 'Purchases'}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-sky-800 mt-0.5 truncate">
                  {currency} {formatNum(summary.purchasesTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3">
                <div className="text-[11px] font-bold text-rose-800">
                  {isUr ? 'اخراجات' : 'Expenses'}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-rose-700 mt-0.5 truncate">
                  {currency} {formatNum(summary.expensesTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3">
                <div className="text-[11px] font-bold text-blue-800">
                  {isUr ? 'کھاتہ وصولی' : 'Khata Received'}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-[#0d4bb5] mt-0.5 truncate">
                  {currency} {formatNum(summary.khataReceivedTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-3">
                <div className="text-[11px] font-bold text-indigo-800">
                  {isUr ? 'وینڈر ادائیگی' : 'Vendor Paid'}
                </div>
                <div className="text-base sm:text-lg font-extrabold text-indigo-700 mt-0.5 truncate">
                  {currency} {formatNum(summary.vendorPaidTotal)}
                </div>
              </div>
            </div>

            {/* Search by Transaction ID + Date Filters + Type Tabs */}
            <div className="glass-card rounded-2xl p-3.5 space-y-3 no-print">
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder={
                      isUr
                        ? 'ٹرانزیکشن ID (TXN-...)، پروڈکٹ، کسٹمر یا نوٹ تلاش کریں...'
                        : 'Search by Transaction ID (TXN-...), item, customer, vendor or note...'
                    }
                    className={`w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0f62fe]/30 ${
                      isUr ? 'font-urdu' : ''
                    }`}
                  />
                  {searchQ && (
                    <button
                      type="button"
                      onClick={() => setSearchQ('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Calendar className="w-4 h-4 text-[#0f6b47]" />
                  <input
                    type="date"
                    disabled={useAllDates}
                    value={from}
                    onChange={(e) => {
                      setUseAllDates(false);
                      setFrom(e.target.value);
                    }}
                    className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
                  />
                  <span className="font-bold text-slate-500">→</span>
                  <input
                    type="date"
                    disabled={useAllDates}
                    value={to}
                    onChange={(e) => {
                      setUseAllDates(false);
                      setTo(e.target.value);
                    }}
                    className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
                  />
                  <div className="flex items-center gap-1">
                    {([
                      { label: isUr ? 'آج' : 'Today', val: 1 },
                      { label: isUr ? '7 دن' : '7D', val: 7 },
                      { label: isUr ? '30 دن' : '30D', val: 30 },
                      { label: isUr ? 'سب' : 'All', val: 'ALL' },
                    ] as const).map((p) => (
                      <button
                        key={String(p.val)}
                        type="button"
                        onClick={() => applyPreset(p.val)}
                        className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition ${
                          (p.val === 'ALL' && useAllDates) ||
                          (!useAllDates &&
                            typeof p.val === 'number' &&
                            to === todayIso &&
                            from === shiftDate(todayIso, -(p.val - 1)))
                            ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {filterButtons.map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => setTypeFilter(btn.key)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition ${
                        typeFilter === btn.key
                          ? 'bg-[#0f6b47] text-white border-[#0f6b47] shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-slate-500">
                  {isUr
                    ? `${filteredEntries.length} ریکارڈز ملے`
                    : `Showing ${filteredEntries.length} transaction${
                        filteredEntries.length === 1 ? '' : 's'
                      }`}
                </span>
              </div>
            </div>

            {/* Transaction Ledger List */}
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="glass-panel-head text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <ReceiptText className="w-4 h-4 text-[#FFD166]" />
                  <span className={isUr ? 'font-urdu text-sm' : ''}>
                    {isUr ? 'تمام لین دین (لیجر لاگز)' : 'Complete Transaction Ledger'}
                  </span>
                </span>
                <span className="font-mono text-[10.5px] text-sky-100">
                  {isUr ? 'پرنٹ پر Transaction ID اور Made by 03155063557' : 'Every receipt includes Transaction ID'}
                </span>
              </div>

              {loading ? (
                <div className="p-12 text-center text-sm font-semibold text-slate-500">
                  {isUr ? 'لیجر لوڈ ہو رہا ہے...' : 'Loading transaction history...'}
                </div>
              ) : filteredEntries.length === 0 ? (
                <div className="p-12 text-center space-y-2 text-slate-500">
                  <History className="w-10 h-10 mx-auto text-slate-300" />
                  <p className="text-sm font-bold">
                    {isUr
                      ? 'اس فلٹر میں کوئی ٹرانزیکشن نہیں ملی۔'
                      : 'No transactions matched your search or date range.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200/80 bg-white">
                  {pagedEntries.map((entry) => {
                    const meta = badgeMeta(entry);
                    const Icon = meta.icon;
                    const isOpen = expandedId === entry.id;
                    const isMulti = entry.items.length > 1;

                    return (
                      <div key={entry.id} className="transition hover:bg-slate-50/70">
                        <div className="px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
                          {/* Left: Icon + Title + TXN ID */}
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.cls}`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>

                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${meta.cls}`}
                                >
                                  {meta.label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyTxnId(entry.txnId)}
                                  title="Click to copy Transaction ID"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 font-mono text-[11px] font-bold cursor-pointer transition"
                                >
                                  <span>{entry.txnId}</span>
                                  {copiedId === entry.txnId ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  )}
                                </button>
                                <span className="text-[11px] text-slate-500 font-medium">
                                  {formatDateTime(entry.timestamp)}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="text-sm font-extrabold text-slate-900">
                                  {entry.title}
                                </span>
                                {isMulti && (
                                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
                                    {entry.items.length} {isUr ? 'آئٹمز اکٹھے' : 'items bundled'}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                                {entry.partyLabel && (
                                  <span className="font-semibold text-slate-600">
                                    {entry.partyLabel}
                                  </span>
                                )}
                                {entry.referenceNo && (
                                  <span className="font-mono">Ref: {entry.referenceNo}</span>
                                )}
                                {entry.note && (
                                  <span className="italic truncate max-w-md">
                                    “{entry.note}”
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right: Amount + Expand + Print */}
                          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-12 sm:pl-0">
                            <div className="text-right">
                              <div className={`text-base font-extrabold whitespace-nowrap ${meta.amountCls}`}>
                                {meta.prefix}
                                {meta.prefix ? ' ' : ''}
                                {currency} {formatNum(entry.totalAmount)}
                              </div>
                              <div className="text-[10px] font-bold text-slate-400">
                                {entry.paymentMode}
                              </div>
                            </div>

                            <div className="inline-flex items-center gap-1.5 no-print">
                              {entry.items.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedId((prev) => (prev === entry.id ? null : entry.id))
                                  }
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                                  title={isUr ? 'تفصیل دیکھیں' : 'View items'}
                                >
                                  {isOpen ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                  <span className="hidden md:inline">
                                    {isUr ? 'تفصیل' : 'Items'}
                                  </span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handlePrintEntry(entry)}
                                className="px-3 py-1.5 rounded-xl bg-[#0F4C81] hover:bg-[#0b3a63] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                                title={isUr ? 'تھرمل رسید پرنٹ' : 'Print thermal receipt'}
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>{isUr ? 'پرنٹ' : 'Print'}</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Expandable Item Breakdown */}
                        {isOpen && (
                          <div className="px-4 sm:pl-16 pb-3 pt-0.5">
                            <div className="rounded-xl border border-slate-200 bg-slate-50/90 overflow-hidden">
                              <table className="w-full text-xs">
                                <thead className="bg-slate-100 text-slate-600 text-[10.5px] font-bold uppercase">
                                  <tr>
                                    <th className="px-3 py-1.5 text-left">
                                      {isUr ? 'تفصیل' : 'Item / Detail'}
                                    </th>
                                    <th className="px-3 py-1.5 text-center">
                                      {isUr ? 'مقدار' : 'Qty'}
                                    </th>
                                    <th className="px-3 py-1.5 text-center">
                                      {isUr ? 'ریٹ' : 'Rate'}
                                    </th>
                                    <th className="px-3 py-1.5 text-right">
                                      {isUr ? 'رقم' : 'Amount'}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200/70 bg-white">
                                  {entry.items.map((it, idx) => (
                                    <tr key={`${entry.id}-it-${idx}`}>
                                      <td className="px-3 py-1.5 font-bold text-slate-800">
                                        {it.name}
                                        {it.nameUr && (
                                          <span className="ml-1.5 font-urdu text-slate-500 font-normal">
                                            ({it.nameUr})
                                          </span>
                                        )}
                                      </td>
                                      <td className="px-3 py-1.5 text-center font-semibold text-slate-700">
                                        {it.qtyLabel}
                                      </td>
                                      <td className="px-3 py-1.5 text-center text-slate-600">
                                        {it.rateLabel || '—'}
                                      </td>
                                      <td className="px-3 py-1.5 text-right font-extrabold text-slate-900">
                                        {currency} {formatNum(it.amount)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination Controls (7 rows per page) */}
              {!loading && filteredEntries.length > PAGE_SIZE && (
                <div className="border-t border-slate-200 bg-slate-50/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
                  <div className="text-xs font-bold text-slate-600">
                    {isUr
                      ? `${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, filteredEntries.length)} از ${filteredEntries.length} ٹرانزیکشنز (صفحہ ${safePage} / ${totalPages})`
                      : `Showing ${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, filteredEntries.length)} of ${filteredEntries.length} • Page ${safePage} of ${totalPages}`}
                  </div>

                  <div className="inline-flex items-center gap-1.5" dir="ltr">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      {isUr ? 'پچھلا' : 'Prev'}
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(
                        (num) =>
                          num === 1 ||
                          num === totalPages ||
                          Math.abs(num - safePage) <= 1
                      )
                      .reduce<Array<number | 'ellipsis'>>((acc, num, idx, arr) => {
                        if (idx > 0 && num - arr[idx - 1] > 1) {
                          acc.push('ellipsis');
                        }
                        acc.push(num);
                        return acc;
                      }, [])
                      .map((item, idx) =>
                        item === 'ellipsis' ? (
                          <span
                            key={`el-${idx}`}
                            className="px-1.5 text-xs font-bold text-slate-400"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setPage(item)}
                            className={`w-8 h-8 rounded-xl text-xs font-extrabold cursor-pointer transition border ${
                              item === safePage
                                ? 'bg-[#0F4C81] text-white border-[#0F4C81] shadow-xs'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-sky-50'
                            }`}
                          >
                            {item}
                          </button>
                        )
                      )}

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      {isUr ? 'اگلا' : 'Next'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <ShopBottomNav active="history" supportShopId={supportShopId} lang={lang} />
        </div>
      </div>
    </div>
  );
}
