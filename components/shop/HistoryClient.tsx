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
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  X,
  MessageCircle,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import {
  OFFLINE_DATA_CHANGED_EVENT,
  emitOfflineDataChanged,
} from '@/lib/offline-sync';
import { formatNum, formatQty, round2 } from '@/lib/format';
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

/**
 * Formats the accounting date (`entryDate`, e.g. 2026-12-02) so backdated
 * sales/expenses ALWAYS show their real date on both the list and printed receipt!
 * Only appends time when `timestamp` falls on the same PKT calendar day.
 */
function formatEntryDateTime(entryDate: string, timestamp: string): string {
  if (!entryDate || !/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) {
    return formatDateTime(timestamp);
  }
  try {
    const dt = new Date(`${entryDate}T00:00:00Z`);
    const dateLabel = dt.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).replace(/ /g, '-');

    const ts = new Date(timestamp);
    if (!Number.isNaN(ts.getTime())) {
      const pkt = new Date(ts.getTime() + 5 * 60 * 60 * 1000);
      const tsIso = `${pkt.getUTCFullYear()}-${String(pkt.getUTCMonth() + 1).padStart(2, '0')}-${String(pkt.getUTCDate()).padStart(2, '0')}`;
      if (tsIso === entryDate) {
        const timeLabel = ts.toLocaleTimeString('en-PK', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Karachi',
        });
        return `${dateLabel}, ${timeLabel}`;
      }
    }
    return dateLabel;
  } catch {
    return entryDate;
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
  const [from, setFrom] = useState(todayIso);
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
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<HistoryReceiptData | null>(null);
  const [returnTarget, setReturnTarget] = useState<
    | { mode: 'FULL_TXN'; entry: HistoryEntry }
    | { mode: 'ITEM'; entry: HistoryEntry; item: HistoryItemLine }
    | null
  >(null);
  const [returnQtyInput, setReturnQtyInput] = useState('');
  const [returning, setReturning] = useState(false);
  const [returnError, setReturnError] = useState('');
  const [dateTarget, setDateTarget] = useState<HistoryEntry | null>(null);
  const [newBillDate, setNewBillDate] = useState(todayIso);
  const [savingDate, setSavingDate] = useState(false);
  const [dateError, setDateError] = useState('');
  const [notify, setNotify] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 7;

  function showToast(msg: string, type: 'ok' | 'err' = 'ok') {
    setNotify({ msg, type });
    setTimeout(() => setNotify(null), 3500);
  }

  function openFullReturnModal(entry: HistoryEntry) {
    setReturnError('');
    setReturnQtyInput('');
    setReturnTarget({ mode: 'FULL_TXN', entry });
  }

  function openItemReturnModal(entry: HistoryEntry, item: HistoryItemLine) {
    setReturnError('');
    setReturnQtyInput(String(item.rawQty ?? 1));
    setReturnTarget({ mode: 'ITEM', entry, item });
  }

  function openChangeDateModal(entry: HistoryEntry) {
    setDateError('');
    setNewBillDate(entry.entryDate <= todayIso ? entry.entryDate : todayIso);
    setDateTarget(entry);
  }

  async function confirmChangeDate() {
    if (!dateTarget || savingDate) return;
    if (!newBillDate || newBillDate > todayIso) {
      setDateError(
        isUr
          ? 'مستقبل کی تاریخ منتخب نہیں ہو سکتی۔ صرف آج یا پرانی تاریخ چنیں۔'
          : 'Future date is not allowed. Select today or a past date.'
      );
      return;
    }
    if (newBillDate === dateTarget.entryDate) {
      setDateTarget(null);
      return;
    }

    setDateError('');
    setSavingDate(true);
    try {
      const res = await shopFetch(
        tenantId,
        `/api/shop/history/date?tenantId=${encodeURIComponent(tenantId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            txnId: dateTarget.txnId,
            oldDate: dateTarget.entryDate,
            newDate: newBillDate,
            saleIds: dateTarget.items.map((it) => it.saleId).filter(Boolean),
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDateError(json.error || (isUr ? 'تاریخ تبدیل نہیں ہو سکی۔' : 'Failed to change date.'));
        return;
      }

      const oldDate = dateTarget.entryDate;
      const movedTxn = dateTarget.txnId;
      setDateTarget(null);
      emitOfflineDataChanged(tenantId, oldDate);
      emitOfflineDataChanged(tenantId, newBillDate);
      showToast(
        isUr
          ? `بل ${movedTxn} کی تاریخ ${oldDate} سے ${newBillDate} پر منتقل ہو گئی۔`
          : `Bill ${movedTxn} moved from ${oldDate} to ${newBillDate}.`
      );
      await loadHistory();
    } catch {
      setDateError(isUr ? 'نیٹ ورک خرابی۔ دوبارہ کوشش کریں۔' : 'Network error. Please try again.');
    } finally {
      setSavingDate(false);
    }
  }

  async function confirmReturn() {
    if (!returnTarget || returning) return;
    setReturnError('');
    setReturning(true);

    try {
      const { entry } = returnTarget;
      const body =
        returnTarget.mode === 'ITEM'
          ? {
              tenantId,
              mode: 'ITEM',
              txnId: entry.txnId,
              entryDate: entry.entryDate,
              saleId: returnTarget.item.saleId,
              productId: returnTarget.item.productId,
              returnQty: Number(returnQtyInput),
            }
          : {
              tenantId,
              mode: 'FULL_TXN',
              txnId: entry.txnId,
              entryDate: entry.entryDate,
              saleIds: entry.items.map((it) => it.saleId).filter(Boolean),
            };

      if (returnTarget.mode === 'ITEM') {
        const qty = Number(returnQtyInput);
        const maxQty = returnTarget.item.rawQty ?? 0;
        if (!Number.isFinite(qty) || qty <= 0) {
          setReturnError(isUr ? 'درست مقدار درج کریں۔' : 'Enter a valid return quantity.');
          return;
        }
        if (qty > maxQty + 0.0001) {
          setReturnError(
            isUr
              ? `زیادہ سے زیادہ ${formatQty(maxQty)} ${returnTarget.item.unit || ''} واپس ہو سکتا ہے۔`
              : `Cannot return more than ${formatQty(maxQty)} ${returnTarget.item.unit || ''}.`
          );
          return;
        }
      }

      const res = await shopFetch(
        tenantId,
        `/api/shop/history/return?tenantId=${encodeURIComponent(tenantId)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReturnError(data.error || 'Failed to process return.');
        return;
      }

      setReturnTarget(null);
      emitOfflineDataChanged(tenantId, entry.entryDate);
      if (returnTarget.mode === 'ITEM') {
        showToast(
          isUr
            ? `${returnTarget.item.name} (${formatQty(Number(data.returnedQty ?? returnQtyInput))} ${data.returnedUnit || ''}) واپس ہو گیا — اسٹاک اور بل اپ ڈیٹ ہو گئے!`
            : `Returned ${formatQty(Number(data.returnedQty ?? returnQtyInput))} ${data.returnedUnit || ''} of ${returnTarget.item.name} — stock & bill updated!`
        );
      } else {
        showToast(
          isUr
            ? `پورا بل ${entry.txnId} واپس ہو گیا (${currency} ${formatNum(Number(data.returnedAmount ?? entry.totalAmount))}) — اسٹاک بحال اور رقم مائنس!`
            : `Reversed ${entry.txnId} (${currency} ${formatNum(Number(data.returnedAmount ?? entry.totalAmount))}) — stock restored & totals updated!`
        );
      }
      await loadHistory();
    } catch {
      setReturnError(
        isUr
          ? 'انٹرنیٹ کنکشن درکار ہے واپسی مکمل کرنے کے لیے۔'
          : 'Network error while processing return. Please connect to internet.'
      );
    } finally {
      setReturning(false);
    }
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
    setLoadError('');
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
      } else {
        const err = await res.json().catch(() => ({}));
        setLoadError(err.error || `Failed to load bills (${res.status}).`);
      }
    } catch {
      setLoadError(
        isUr
          ? 'بل لوڈ نہیں ہو سکے۔ براہ کرم انٹرنیٹ چیک کریں۔'
          : 'Could not load bills. Please check your connection.'
      );
    } finally {
      setLoading(false);
    }
  }, [tenantId, from, to, useAllDates, isUr]);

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
      dateTimeLabel: formatEntryDateTime(entry.entryDate, entry.timestamp),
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
        {notify && (
          <div
            className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-2xl border border-white/30 backdrop-blur-xl text-sm font-bold flex items-center gap-2 ${
              notify.type === 'err' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {notify.type === 'err' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{notify.msg}</span>
          </div>
        )}
        <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl no-print" />
        <div className="pointer-events-none fixed -bottom-28 right-1/4 w-96 h-96 rounded-full bg-emerald-400/18 blur-3xl no-print" />

        <div className="relative z-10 w-full min-h-screen glass-shell rounded-none border-x-0 border-t-0 overflow-x-clip print-clean">
          <ShopSubHeader
            shopId={tenantId}
            shopName={shop.name}
            pageTitle={
              isUr
                ? `بل اور واپسی${isOfflineData ? ' (آف لائن)' : ''}`
                : `Bills & Returns${isOfflineData ? ' (Offline)' : ''}`
            }
            pageSubtitle={
              isUr
                ? 'بل تلاش، رسید پرنٹ اور آئٹم واپسی'
                : 'Find, reprint & return any bill by Transaction ID'
            }
            supportShopId={supportShopId}
            isSuperAdminSupport={isSuperAdminSupport}
            lang={lang}
            onToggleLang={toggleLang}
            onSynced={loadHistory}
          />

          <div dir={isUr ? 'rtl' : 'ltr'} className="p-2.5 sm:p-5 space-y-3 sm:space-y-4">
            {/* Compact KPI Strip */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-2.5">
              <div className="glass-card rounded-2xl p-2.5 sm:p-3 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-slate-500 truncate">
                  {isUr ? 'کل ٹرانزیکشنز' : 'Transactions'}
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                  {summary.totalCount}
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-2.5 sm:p-3 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-emerald-800 truncate">
                  {isUr ? 'نقد فروخت + وصولی' : 'Cash In'}
                </div>
                <div className="text-sm sm:text-lg font-extrabold text-emerald-800 mt-0.5 truncate">
                  {currency} {formatNum(summary.salesTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-sky-50 border border-sky-200 p-2.5 sm:p-3 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-sky-800 truncate">
                  {isUr ? 'مال خریداری' : 'Purchases'}
                </div>
                <div className="text-sm sm:text-lg font-extrabold text-sky-800 mt-0.5 truncate">
                  {currency} {formatNum(summary.purchasesTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-2.5 sm:p-3 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-rose-800 truncate">
                  {isUr ? 'اخراجات' : 'Expenses'}
                </div>
                <div className="text-sm sm:text-lg font-extrabold text-rose-700 mt-0.5 truncate">
                  {currency} {formatNum(summary.expensesTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-2.5 sm:p-3 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-blue-800 truncate">
                  {isUr ? 'کھاتہ وصولی' : 'Khata Received'}
                </div>
                <div className="text-sm sm:text-lg font-extrabold text-[#0d4bb5] mt-0.5 truncate">
                  {currency} {formatNum(summary.khataReceivedTotal)}
                </div>
              </div>
              <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-2.5 sm:p-3 min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-bold text-indigo-800 truncate">
                  {isUr ? 'وینڈر ادائیگی' : 'Vendor Paid'}
                </div>
                <div className="text-sm sm:text-lg font-extrabold text-indigo-700 mt-0.5 truncate">
                  {currency} {formatNum(summary.vendorPaidTotal)}
                </div>
              </div>
            </div>

            {/* Search by Transaction ID + Date Filters + Type Tabs */}
            <div className="glass-card rounded-2xl p-2.5 sm:p-3.5 space-y-2.5 sm:space-y-3 no-print">
              <div className="flex flex-col lg:flex-row lg:items-center gap-2 sm:gap-2.5">
                <div className="relative flex-1 min-w-0 sm:min-w-[240px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder={
                      isUr
                        ? 'بل نمبر (BILL-4821)، پروڈکٹ، کسٹمر یا نوٹ تلاش کریں...'
                        : 'Search Bill ID, item, customer, vendor...'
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

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 text-xs w-full lg:w-auto">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                    <input
                      type="date"
                      disabled={useAllDates}
                      value={from}
                      onChange={(e) => {
                        setUseAllDates(false);
                        setFrom(e.target.value);
                      }}
                      className="w-full sm:w-auto min-w-0 bg-white border border-slate-300 rounded-xl px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-bold disabled:opacity-50"
                    />
                    <span className="font-bold text-slate-500 text-center">→</span>
                    <input
                      type="date"
                      disabled={useAllDates}
                      value={to}
                      onChange={(e) => {
                        setUseAllDates(false);
                        setTo(e.target.value);
                      }}
                      className="w-full sm:w-auto min-w-0 bg-white border border-slate-300 rounded-xl px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-bold disabled:opacity-50"
                    />
                  </div>
                  <div className="grid grid-cols-4 sm:flex items-center gap-1 w-full sm:w-auto">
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
                        className={`px-2 sm:px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition whitespace-nowrap ${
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

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2">
                <div className="flex overflow-x-auto flex-nowrap sm:flex-wrap items-center gap-1.5 pb-0.5 sm:pb-0">
                  {filterButtons.map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => setTypeFilter(btn.key)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition whitespace-nowrap shrink-0 ${
                        typeFilter === btn.key
                          ? 'bg-[#0f6b47] text-white border-[#0f6b47] shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-slate-500">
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
              <div className="glass-panel-head text-white px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <ReceiptText className="w-4 h-4 text-[#FFD166]" />
                  <span className={isUr ? 'font-urdu text-sm' : ''}>
                    {isUr ? 'تمام بل اور واپسی' : 'All Bills & Returns'}
                  </span>
                </span>
                <span className="hidden sm:inline font-mono text-[10.5px] text-sky-100">
                  {isUr ? 'پرنٹ پر Transaction ID اور Made by 03155063557' : 'Every receipt includes Transaction ID'}
                </span>
              </div>

              {loading ? (
                <div className="p-12 text-center text-sm font-semibold text-slate-500">
                  {isUr ? 'لیجر لوڈ ہو رہا ہے...' : 'Loading transaction history...'}
                </div>
              ) : loadError ? (
                <div className="p-10 text-center space-y-2 text-rose-600">
                  <AlertTriangle className="w-9 h-9 mx-auto text-rose-400" />
                  <p className="text-sm font-bold">{loadError}</p>
                  <button
                    type="button"
                    onClick={loadHistory}
                    className="px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isUr ? 'دوبارہ کوشش کریں' : 'Retry'}
                  </button>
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
                                  {formatEntryDateTime(entry.entryDate, entry.timestamp)}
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
                          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-2.5 shrink-0 pt-1 sm:pt-0 border-t border-slate-100 sm:border-t-0">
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

                              {entry.category === 'SALE' && (
                                <button
                                  type="button"
                                  onClick={() => openChangeDateModal(entry)}
                                  className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[#0F4C81] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                                  title={
                                    isUr
                                      ? 'بل کی تاریخ تبدیل کریں (آج یا پرانی تاریخ)'
                                      : 'Change bill date (today or past date)'
                                  }
                                >
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span className="hidden lg:inline">
                                    {isUr ? 'تاریخ' : 'Date'}
                                  </span>
                                </button>
                              )}

                              {entry.category === 'SALE' && (
                                <button
                                  type="button"
                                  onClick={() => openFullReturnModal(entry)}
                                  className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                                  title={
                                    isUr
                                      ? 'پورا بل واپس کریں (اسٹاک اور رقم ریورس)'
                                      : 'Return full bill (reverse stock & payment)'
                                  }
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span className="hidden md:inline">
                                    {isUr ? 'واپسی' : 'Return'}
                                  </span>
                                </button>
                              )}

                              <a
                                href={buildWhatsAppUrl(
                                  [
                                    `*${shop.name.toUpperCase()}*`,
                                    `${entry.txnId} • ${entry.entryDate}`,
                                    entry.partyLabel ? `Account: ${entry.partyLabel}` : '',
                                    '----------------',
                                    ...(entry.items.length > 0
                                      ? entry.items.map(
                                          (it) =>
                                            `• ${it.name} (${it.qtyLabel}) — ${currency} ${formatNum(it.amount)}`
                                        )
                                      : [`• ${entry.title} — ${currency} ${formatNum(entry.totalAmount)}`]),
                                    '----------------',
                                    `*TOTAL: ${currency} ${formatNum(entry.totalAmount)}*`,
                                    `Mode: ${entry.paymentMode}`,
                                    'Thank you! • Powered by onlinekhataapp',
                                    'Made by 03155063557',
                                  ]
                                    .filter(Boolean)
                                    .join('\n')
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white inline-flex items-center justify-center transition shadow-xs"
                                title={isUr ? 'واٹس ایپ پر بل بھیجیں (مفت)' : 'Share digital bill on WhatsApp (Free)'}
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>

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
                                    {entry.category === 'SALE' && (
                                      <th className="px-3 py-1.5 text-center w-24 no-print">
                                        {isUr ? 'واپسی' : 'Action'}
                                      </th>
                                    )}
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
                                      {entry.category === 'SALE' && (
                                        <td className="px-3 py-1.5 text-center no-print">
                                          {it.saleId || it.productId ? (
                                            <button
                                              type="button"
                                              onClick={() => openItemReturnModal(entry, it)}
                                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[10.5px] font-bold cursor-pointer transition"
                                            >
                                              <RotateCcw className="w-3 h-3" />
                                              <span>{isUr ? 'واپس' : 'Return'}</span>
                                            </button>
                                          ) : (
                                            <span className="text-slate-300">—</span>
                                          )}
                                        </td>
                                      )}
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

      {/* Sale Return / Reverse Modal (Full Bill OR Single Item with Partial Qty) */}
      {returnTarget && (
        <div className="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-3 no-print">
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-rose-600 to-red-600 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5" />
                <div>
                  <h3 className={`text-base font-extrabold leading-tight ${isUr ? 'font-urdu' : ''}`}>
                    {returnTarget.mode === 'FULL_TXN'
                      ? isUr
                        ? 'پورا بل واپس / ریورس کریں؟'
                        : 'Return Full Bill?'
                      : isUr
                        ? 'ایک آئٹم واپس کریں'
                        : 'Return Single Item'}
                  </h3>
                  <p className="text-[11px] font-mono text-rose-100">
                    {returnTarget.entry.txnId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={returning}
                onClick={() => setReturnTarget(null)}
                className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              {returnError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">
                  {returnError}
                </div>
              )}

              {returnTarget.mode === 'FULL_TXN' ? (
                <>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 divide-y divide-slate-200 max-h-44 overflow-y-auto text-xs">
                    {returnTarget.entry.items.map((it, idx) => (
                      <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 truncate">
                          {it.name} <span className="text-slate-500 font-semibold">({it.qtyLabel})</span>
                        </span>
                        <span className="font-extrabold text-slate-900 whitespace-nowrap">
                          {currency} {formatNum(it.amount)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-950 font-semibold leading-relaxed">
                    {returnTarget.entry.subType === 'KHATA_SALE'
                      ? isUr
                        ? 'تمام آئٹمز کا اسٹاک واپس جمع ہو جائے گا اور کسٹمر کے کھاتے سے ادھار بھی ختم/مائنس ہو جائے گا۔'
                        : 'Stock for all items will be restored and the linked Khata credit entry will be removed/adjusted.'
                      : isUr
                        ? `تمام آئٹمز کا اسٹاک واپس جمع ہو جائے گا اور ${currency} ${formatNum(returnTarget.entry.totalAmount)} Today's Sale اور Profit سے مائنس ہو جائے گا۔`
                        : `Stock for all items will be restored and ${currency} ${formatNum(returnTarget.entry.totalAmount)} will be deducted from Today's Sale & Profit.`}
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between">
                    <div>
                      <div className="font-extrabold text-slate-900">
                        {returnTarget.item.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {isUr ? 'بیچی گئی مقدار:' : 'Sold:'} {returnTarget.item.qtyLabel} • {returnTarget.item.rateLabel}
                      </div>
                    </div>
                    <div className="text-right font-extrabold text-slate-900">
                      {currency} {formatNum(returnTarget.item.amount)}
                    </div>
                  </div>

                  <div>
                    <label className={`block text-xs font-bold text-slate-700 mb-1 ${isUr ? 'font-urdu' : ''}`}>
                      {isUr
                        ? `کتنی مقدار واپس کرنی ہے؟ (زیادہ سے زیادہ ${formatQty(returnTarget.item.rawQty ?? 1)} ${returnTarget.item.unit || ''})`
                        : `Return Quantity (max ${formatQty(returnTarget.item.rawQty ?? 1)} ${returnTarget.item.unit || ''})`}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      max={returnTarget.item.rawQty ?? 1}
                      value={returnQtyInput}
                      onChange={(e) => setReturnQtyInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-rose-300 text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-400/35"
                    />
                  </div>

                  {(() => {
                    const qty = Number(returnQtyInput || 0);
                    const rate = returnTarget.item.sellingRate ?? 0;
                    const maxQty = returnTarget.item.rawQty ?? 1;
                    const estRefund =
                      qty >= maxQty - 0.0001
                        ? returnTarget.item.amount
                        : round2(Math.max(0, qty) * rate);
                    return (
                      <div className="grid grid-cols-2 gap-2 text-center text-xs">
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-2 px-2">
                          <div className="text-[10px] font-bold text-emerald-800 uppercase">
                            {isUr ? 'اسٹاک واپس' : 'Stock Restored'}
                          </div>
                          <div className="text-sm font-extrabold text-emerald-700 mt-0.5">
                            +{formatQty(Math.max(0, qty))} {returnTarget.item.unit || ''}
                          </div>
                        </div>
                        <div className="rounded-xl bg-rose-50 border border-rose-200 py-2 px-2">
                          <div className="text-[10px] font-bold text-rose-800 uppercase">
                            {isUr ? 'واپسی رقم' : 'Refund / Minus'}
                          </div>
                          <div className="text-sm font-extrabold text-rose-700 mt-0.5">
                            {currency} {formatNum(estRefund)}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={returning}
                  onClick={() => setReturnTarget(null)}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                >
                  {isUr ? 'منسوخ' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={returning}
                  onClick={confirmReturn}
                  className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white text-sm font-extrabold shadow-md cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>
                    {returning
                      ? isUr
                        ? 'واپسی ہو رہی ہے...'
                        : 'Returning...'
                      : returnTarget.mode === 'FULL_TXN'
                        ? isUr
                          ? 'پورا بل ریورس کریں'
                          : 'Reverse Full Bill'
                        : isUr
                          ? 'آئٹم واپس کریں'
                          : 'Confirm Return'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Bill Date Modal */}
      {dateTarget && (
        <div className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-[#0F4C81] text-white px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Calendar className="w-4 h-4 text-amber-300 shrink-0" />
                <span className={`font-extrabold text-sm truncate ${isUr ? 'font-urdu text-base' : ''}`}>
                  {isUr ? 'بل کی تاریخ تبدیل کریں' : 'Change Bill Date'}
                </span>
              </div>
              <button
                type="button"
                disabled={savingDate}
                onClick={() => setDateTarget(null)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {dateError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-xl font-semibold">
                  {dateError}
                </div>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">{isUr ? 'بل نمبر:' : 'Bill ID:'}</span>
                  <span className="font-mono font-bold text-slate-900">{dateTarget.txnId}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">{isUr ? 'موجودہ تاریخ:' : 'Current Date:'}</span>
                  <span className="font-bold text-slate-800">{dateTarget.entryDate}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">{isUr ? 'کل رقم:' : 'Total Amount:'}</span>
                  <span className="font-bold text-emerald-700">
                    {currency} {formatNum(dateTarget.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={`block text-xs font-bold text-slate-700 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? 'نئی تاریخ منتخب کریں (صرف آج یا پرانی)' : 'Select New Date (today or past only)'}
                </label>
                <input
                  type="date"
                  value={newBillDate}
                  max={todayIso}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    setNewBillDate(val > todayIso ? todayIso : val);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#0F4C81]/35 text-sm font-bold text-slate-900 focus:outline-none focus:border-[#0F4C81]"
                />
                <p className={`text-[11px] text-slate-500 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr
                    ? 'اسٹاک پر کوئی اثر نہیں ہوگا — صرف سیل، منافع اور رپورٹ نئی تاریخ میں منتقل ہو جائے گی۔'
                    : 'Stock stays unchanged — sale, profit & report move to the new date.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={savingDate}
                  onClick={() => setDateTarget(null)}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                >
                  {isUr ? 'منسوخ' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={savingDate || !newBillDate}
                  onClick={confirmChangeDate}
                  className="py-2.5 px-4 rounded-xl bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-sm font-extrabold cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                >
                  <Calendar className="w-4 h-4" />
                  <span>
                    {savingDate
                      ? isUr
                        ? 'محفوظ ہو رہا ہے...'
                        : 'Saving...'
                      : isUr
                        ? 'تاریخ محفوظ کریں'
                        : 'Update Date'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
