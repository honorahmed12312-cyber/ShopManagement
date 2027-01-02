'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BookText,
  Plus,
  Search,
  Phone,
  MapPin,
  Pencil,
  Trash2,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Users,
  CreditCard,
  Download,
  MessageCircle,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { downloadCsv } from '@/lib/csv-export';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { OFFLINE_DATA_CHANGED_EVENT } from '@/lib/offline-sync';
import { formatNum } from '@/lib/format';
import type { Lang } from './lang';
import type { ShopInfo } from './types';
import { ShopSubHeader } from './ShopSubHeader';
import { ShopBottomNav } from './ShopBottomNav';
import { triggerThermalPrint } from './ThermalReceipt';
import { PhonePopupModal } from './PhonePopupModal';
import { getShopCategoryPreset } from '@/lib/shop-category-presets';

interface CustomerTx {
  id: string;
  type: 'CREDIT' | 'PAYMENT';
  amount: number;
  entryDate: string;
  referenceNo: string | null;
  notes: string | null;
  createdAt: string;
}

interface CustomerRow {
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
  transactions: CustomerTx[];
}

interface CustomerSummary {
  customerCount: number;
  totalCreditGiven: number;
  totalRecovered: number;
  totalReceivable: number;
  pendingCustomers: number;
  overLimitCount: number;
}

export function KhataClient({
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
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [summary, setSummary] = useState<CustomerSummary>({
    customerCount: 0,
    totalCreditGiven: 0,
    totalRecovered: 0,
    totalReceivable: 0,
    pendingCustomers: 0,
    overLimitCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isOfflineData, setIsOfflineData] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'DUE' | 'OVER' | 'CLEARED'>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRow | null>(null);
  const [txModal, setTxModal] = useState<{
    customer: CustomerRow;
    type: 'CREDIT' | 'PAYMENT';
  } | null>(null);
  const [phonePopup, setPhonePopup] = useState<{ name: string; phone: string } | null>(null);
  const [notify, setNotify] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const isUr = lang === 'ur';
  const currency = shop.currencySymbol || 'Rs.';
  const tenantId = shop.id;
  const tq = `?tenantId=${encodeURIComponent(tenantId)}`;

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') setLang(saved);
  }, []);

  function toggleLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  function toast(msg: string, type: 'ok' | 'err' = 'ok') {
    setNotify({ msg, type });
    setTimeout(() => setNotify(null), 3000);
  }

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await shopFetch(tenantId, `/api/shop/customers${tq}`);
      if (res.ok) {
        const json = await res.json();
        setIsOfflineData(Boolean(json.offline));
        setCustomers(json.customers || []);
        setSummary(
          json.summary || {
            customerCount: 0,
            totalCreditGiven: 0,
            totalRecovered: 0,
            totalReceivable: 0,
            pendingCustomers: 0,
            overLimitCount: 0,
          }
        );
        setSelectedId((prev) => {
          if (prev && (json.customers || []).some((c: CustomerRow) => c.id === prev)) {
            return prev;
          }
          return json.customers?.[0]?.id ?? null;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [tenantId, tq]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    const onOfflineChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ shopId?: string }>).detail;
      if (!detail || detail.shopId !== tenantId) return;
      loadCustomers();
    };
    window.addEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
    window.addEventListener('online', loadCustomers);
    window.addEventListener('offline', loadCustomers);
    return () => {
      window.removeEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
      window.removeEventListener('online', loadCustomers);
      window.removeEventListener('offline', loadCustomers);
    };
  }, [tenantId, loadCustomers]);

  async function handleDeleteCustomer(c: CustomerRow) {
    if (!confirm(`Delete customer "${c.name}" and all khata entries?`)) return;
    const res = await shopFetch(tenantId, `/api/shop/customers/${c.id}${tq}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast(isUr ? 'کسٹمر حذف ہو گیا۔' : 'Customer deleted.');
      loadCustomers();
    } else {
      const err = await res.json().catch(() => ({}));
      toast(err.error || 'Delete failed', 'err');
    }
  }

  async function handleDeleteTx(customerId: string, txId: string) {
    if (!confirm('Delete this khata entry?')) return;
    const res = await shopFetch(
      tenantId,
      `/api/shop/customers/${customerId}/transactions${tq}&txId=${encodeURIComponent(txId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      toast(isUr ? 'انٹری حذف ہو گئی۔' : 'Entry deleted.');
      loadCustomers();
    }
  }

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch =
      c.name.toLowerCase().includes(q) ||
      (c.phone?.toLowerCase().includes(q) ?? false) ||
      (c.cnic?.toLowerCase().includes(q) ?? false) ||
      (c.city?.toLowerCase().includes(q) ?? false) ||
      (c.address?.toLowerCase().includes(q) ?? false);
    const matchFilter =
      filter === 'ALL'
        ? true
        : filter === 'DUE'
        ? c.balanceDue > 0
        : filter === 'OVER'
        ? c.overLimit
        : c.balanceDue <= 0;
    return matchSearch && matchFilter;
  });

  const selectedCustomer = customers.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="min-h-screen w-full p-0 relative">
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl no-print" />
      <div className="pointer-events-none fixed -bottom-28 right-1/4 w-96 h-96 rounded-full bg-emerald-400/18 blur-3xl no-print" />

      <div className="relative z-10 w-full min-h-screen glass-shell rounded-none border-x-0 border-t-0 overflow-x-clip print-clean">
        {notify && (
          <div
            className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-xl text-sm font-bold flex items-center gap-2 ${
              notify.type === 'err' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {notify.type === 'err' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{notify.msg}</span>
          </div>
        )}

        <ShopSubHeader
          shopId={tenantId}
          shopName={shop.name}
          pageTitle={
            isUr
              ? `کھاتہ / کسٹمرز${isOfflineData ? ' (آف لائن)' : ''}`
              : `Khata / Customers${isOfflineData ? ' (Offline)' : ''}`
          }
          pageSubtitle={isUr ? 'ادھار اور وصولی کا مکمل کھاتہ' : 'Track customer credit & recovery'}
          supportShopId={supportShopId}
          isSuperAdminSupport={isSuperAdminSupport}
          lang={lang}
          onToggleLang={toggleLang}
          onSynced={loadCustomers}
          rightSlot={
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={customers.length === 0}
                onClick={() => {
                  const today = new Date().toISOString().slice(0, 10);
                  downloadCsv(
                    `khata-customers-${today}.csv`,
                    [
                      'Customer Name',
                      'Phone',
                      'CNIC',
                      'City',
                      'Address',
                      'Opening Udhaar',
                      'Total Credit Given',
                      'Total Recovered',
                      'Remaining Due',
                      'Credit Limit',
                      'Over Limit',
                      'Notes',
                    ],
                    customers.map((c) => [
                      c.name,
                      c.phone || '',
                      c.cnic || '',
                      c.city || '',
                      c.address || '',
                      c.openingBalance,
                      c.totalCredit,
                      c.totalPaid,
                      c.balanceDue,
                      c.creditLimit ?? '',
                      c.overLimit ? 'YES' : 'NO',
                      c.notes || '',
                    ])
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
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5">
            <div className="rounded-2xl bg-gradient-to-br from-sky-100/85 via-white/80 to-blue-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#0d4bb5] text-white flex items-center justify-center shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-[#0F3C6E] truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'کل کسٹمرز' : 'Total Customers'}
                </div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#0b2a5b]">{summary.customerCount}</div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-amber-100/85 via-white/80 to-yellow-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-amber-900 truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'کل دیا گیا ادھار' : 'Total Udhaar Given'}
                </div>
                <div className="text-sm sm:text-xl font-extrabold text-amber-800 truncate">
                  {currency} {formatNum(summary.totalCreditGiven)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-100/85 via-white/80 to-green-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-emerald-900 truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'کل وصولی' : 'Total Recovered'}
                </div>
                <div className="text-sm sm:text-xl font-extrabold text-emerald-700 truncate">
                  {currency} {formatNum(summary.totalRecovered)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-rose-100/85 via-white/80 to-pink-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-rose-900 truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'باقی لینے ہیں (وصولی)' : 'Total Receivable'}
                </div>
                <div className="text-sm sm:text-xl font-extrabold text-rose-700 truncate">
                  {currency} {formatNum(summary.totalReceivable)}
                </div>
              </div>
            </div>
          </div>

          {/* Search & Actions */}
          <div className="glass-card rounded-2xl p-2.5 sm:p-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 sm:gap-2.5 no-print">
            <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
              <Search className="w-4 h-4 text-[#0F4C81] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isUr ? 'نام، فون، شناختی کارڈ یا شہر...' : 'Search name, phone, CNIC, city...'}
                className="w-full bg-white pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0d4bb5]"
              />
            </div>

            <div className="flex overflow-x-auto flex-nowrap sm:flex-wrap items-center gap-1.5 w-full sm:w-auto pb-0.5 sm:pb-0">
              {(
                [
                  ['ALL', isUr ? 'سب' : `All (${customers.length})`],
                  ['DUE', isUr ? 'باقی ادھار' : `Due (${summary.pendingCustomers})`],
                  ['OVER', isUr ? 'حد سے زیادہ' : `Over Limit (${summary.overLimitCount})`],
                  ['CLEARED', isUr ? 'کلیئر' : 'Cleared'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer transition whitespace-nowrap shrink-0 ${
                    filter === k
                      ? 'bg-[#0d4bb5] text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  } ${isUr ? 'font-urdu' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingCustomer(null);
                setShowModal(true);
              }}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#0d4bb5] to-[#1d74d8] hover:opacity-95 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-md cursor-pointer ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{isUr ? 'نیا کسٹمر شامل کریں' : 'Add Customer'}</span>
            </button>
          </div>

          {/* Main Split: Customers List + Selected Khata Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            <div className="lg:col-span-5 glass-card rounded-2xl overflow-hidden">
              <div className="glass-panel-head text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between">
                <span className={isUr ? 'font-urdu text-sm' : ''}>
                  {isUr ? 'کسٹمر کھاتہ لسٹ' : 'Customers Directory'}
                </span>
                <span className="bg-white/20 px-2 py-0.5 rounded-full">{filtered.length}</span>
              </div>

              <div className="divide-y divide-slate-200/80 max-h-[300px] lg:max-h-[520px] overflow-y-auto">
                {loading ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    {isUr ? 'لوڈ ہو رہا ہے...' : 'Loading customers...'}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <BookText className="w-10 h-10 mx-auto text-slate-300" />
                    <div className="text-sm font-bold text-slate-600">
                      {isUr ? 'کوئی کسٹمر نہیں ملا' : 'No customers found'}
                    </div>
                    <p className="text-xs text-slate-500">
                      {isUr
                        ? 'ادھار اور وصولی ٹریک کرنے کے لیے پہلا کسٹمر شامل کریں۔'
                        : 'Click "+ Add Customer" to start tracking customer khata.'}
                    </p>
                  </div>
                ) : (
                  filtered.map((c) => {
                    const active = c.id === selectedId;
                    return (
                      <div
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className={`p-3.5 cursor-pointer transition flex items-start justify-between gap-2 ${
                          active
                            ? 'bg-sky-50/95 border-l-4 border-[#0d4bb5]'
                            : 'bg-white/75 hover:bg-sky-50/60'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-extrabold text-sm truncate ${
                                c.name.trim() ? 'text-slate-900' : 'text-amber-800 italic'
                              }`}
                            >
                              {c.name.trim() || (isUr ? 'بغیر نام کسٹمر' : 'Unnamed Customer')}
                            </span>
                            {!c.name.trim() && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-800 text-[9.5px] font-bold shrink-0">
                                {isUr ? 'نام لکھیں' : 'Add Name'}
                              </span>
                            )}
                            {c.overLimit && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9.5px] font-bold shrink-0">
                                LIMIT
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-600">
                            {c.phone && (
                              <span className="inline-flex items-center gap-1 font-mono">
                                <Phone className="w-3 h-3" />
                                {c.phone}
                              </span>
                            )}
                            {c.city && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {c.city}
                              </span>
                            )}
                          </div>
                          {c.creditLimit !== null && c.creditLimit > 0 && (
                            <div className="text-[10px] text-slate-500">
                              {isUr ? 'حد:' : 'Limit:'} {currency} {formatNum(c.creditLimit)}
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[10px] font-bold uppercase text-slate-500">
                            {c.balanceDue > 0
                              ? isUr
                                ? 'وصولی باقی'
                                : 'Udhaar Due'
                              : isUr
                              ? 'کلیئر'
                              : 'Settled'}
                          </div>
                          <div
                            className={`text-sm font-extrabold ${
                              c.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                          >
                            {currency} {formatNum(c.balanceDue)}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {c.txCount} {isUr ? 'انٹریاں' : 'entries'}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Selected Customer Khata Ledger */}
            <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden">
              {selectedCustomer ? (
                <>
                  <div className="bg-gradient-to-r from-[#0a3568] to-[#0d4bb5] text-white p-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-extrabold truncate">
                          {selectedCustomer.name.trim() || (isUr ? 'بغیر نام کسٹمر' : 'Unnamed Customer')}
                        </h2>
                        {!selectedCustomer.name.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCustomer(selectedCustomer);
                              setShowModal(true);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#142220] text-[10.5px] font-extrabold cursor-pointer transition no-print"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{isUr ? 'نام شامل کریں' : 'Add Name'}</span>
                          </button>
                        )}
                        {selectedCustomer.overLimit && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                            {isUr ? 'ادھار حد سے زیادہ' : 'Over Credit Limit'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sky-100/90">
                        {selectedCustomer.phone && (
                          <button
                            type="button"
                            onClick={() =>
                              setPhonePopup({
                                name: selectedCustomer.name.trim(),
                                phone: selectedCustomer.phone!,
                              })
                            }
                            className="inline-flex items-center gap-1 underline decoration-sky-200/70 hover:text-white font-mono cursor-pointer"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{selectedCustomer.phone}</span>
                          </button>
                        )}
                        {selectedCustomer.cnic && <span className="font-mono">CNIC: {selectedCustomer.cnic}</span>}
                        {selectedCustomer.city && <span>{selectedCustomer.city}</span>}
                      </div>
                      {selectedCustomer.address && (
                        <p className="text-[11px] text-sky-100/80">{selectedCustomer.address}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 no-print">
                      {selectedCustomer.balanceDue > 0 && (
                        <a
                          href={buildWhatsAppUrl(
                            isUr
                              ? `السلام علیکم ${selectedCustomer.name.trim() || 'محترم کسٹمر'}،\n${shop.name} کی طرف سے یاددہانی:\nآپ کے کھاتے میں باقی ادھار رقم: ${currency} ${formatNum(selectedCustomer.balanceDue)}\nبراہِ کرم جلد ادائیگی فرما دیں۔ شکریہ!\n\nPowered by onlinekhataapp`
                              : `Assalam-o-Alaikum ${selectedCustomer.name.trim() || 'Customer'},\nFriendly reminder from ${shop.name}:\nYour remaining Khata/Udhaar balance is ${currency} ${formatNum(selectedCustomer.balanceDue)}.\nPlease clear it at your earliest convenience. Thank you!\n\nPowered by onlinekhataapp`,
                            selectedCustomer.phone
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold transition"
                          title={isUr ? 'واٹس ایپ پر ادھار یاددہانی بھیجیں' : 'Send WhatsApp Udhaar reminder'}
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span className="hidden sm:inline">{isUr ? 'یاددہانی' : 'Remind'}</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomer(selectedCustomer);
                          setShowModal(true);
                        }}
                        className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                        title="Edit Customer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomer(selectedCustomer)}
                        className="p-2 rounded-xl bg-rose-500/80 hover:bg-rose-600 cursor-pointer"
                        title="Delete Customer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Balance & Action Bar */}
                  <div className="p-3 sm:p-4 bg-white/75 border-b border-slate-200 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 text-xs w-full sm:w-auto">
                      <div>
                        <span className="text-slate-500 font-semibold block">
                          {isUr ? 'ابتدائی' : 'Opening'}
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {currency} {formatNum(selectedCustomer.openingBalance)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block">
                          {isUr ? 'کل ادھار' : 'Total Credit'}
                        </span>
                        <span className="font-extrabold text-amber-700">
                          {currency} {formatNum(selectedCustomer.totalCredit)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block">
                          {isUr ? 'کل وصولی' : 'Received'}
                        </span>
                        <span className="font-extrabold text-emerald-700">
                          {currency} {formatNum(selectedCustomer.totalPaid)}
                        </span>
                      </div>
                      <div className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200">
                        <span className="text-[10px] font-bold text-rose-700 block uppercase">
                          {isUr ? 'باقی لینے ہیں' : 'Remaining Due'}
                        </span>
                        <span className="font-extrabold text-sm text-rose-700">
                          {currency} {formatNum(selectedCustomer.balanceDue)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto no-print">
                      <button
                        type="button"
                        onClick={() =>
                          setTxModal({ customer: selectedCustomer, type: 'CREDIT' })
                        }
                        className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11.5px] sm:text-xs font-bold cursor-pointer shadow-sm whitespace-nowrap ${
                          isUr ? 'font-urdu' : ''
                        }`}
                      >
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                        <span>{isUr ? '+ ادھار دیا' : '+ Give Udhaar'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTxModal({ customer: selectedCustomer, type: 'PAYMENT' })
                        }
                        className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] sm:text-xs font-bold cursor-pointer shadow-sm whitespace-nowrap ${
                          isUr ? 'font-urdu' : ''
                        }`}
                      >
                        <ArrowDownLeft className="w-4 h-4 shrink-0" />
                        <span>{isUr ? '+ رقم وصول کی' : '+ Receive Payment'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Khata Transactions Table */}
                  <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                    <table className="w-full text-xs sm:text-[13px] min-w-[520px]">
                      <thead className="bg-slate-100 text-slate-600 text-[11px] font-bold uppercase sticky top-0">
                        <tr>
                          <th className="px-4 py-2.5 text-left">{isUr ? 'تاریخ' : 'Date'}</th>
                          <th className="px-3 py-2.5 text-left">{isUr ? 'قسم' : 'Type'}</th>
                          <th className="px-3 py-2.5 text-left">{isUr ? 'تفصیل / پرچی' : 'Ref # / Notes'}</th>
                          <th className="px-4 py-2.5 text-right">{isUr ? 'رقم' : 'Amount'}</th>
                          <th className="px-3 py-2.5 text-center no-print">Del</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {selectedCustomer.transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-mono text-xs text-slate-700 whitespace-nowrap">
                              {tx.entryDate}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                                  tx.type === 'CREDIT'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {tx.type === 'CREDIT'
                                  ? isUr
                                    ? 'ادھار'
                                    : 'Udhaar'
                                  : isUr
                                  ? 'وصولی'
                                  : 'Payment'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-slate-700">
                              {tx.referenceNo && (
                                <span className="font-mono font-bold text-slate-900 mr-1.5">
                                  #{tx.referenceNo}
                                </span>
                              )}
                              <span>{tx.notes || '—'}</span>
                            </td>
                            <td
                              className={`px-4 py-2.5 text-right font-extrabold whitespace-nowrap ${
                                tx.type === 'CREDIT' ? 'text-amber-700' : 'text-emerald-700'
                              }`}
                            >
                              {tx.type === 'CREDIT' ? '+' : '−'} {currency}{' '}
                              {formatNum(tx.amount)}
                            </td>
                            <td className="px-3 py-2.5 text-center no-print">
                              <button
                                type="button"
                                onClick={() => handleDeleteTx(selectedCustomer.id, tx.id)}
                                className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {selectedCustomer.transactions.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-slate-500 text-xs">
                              {isUr
                                ? 'ابھی تک کوئی کھاتہ انٹری موجود نہیں۔'
                                : 'No udhaar or payment entries yet.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <BookText className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="text-sm font-bold">
                    {isUr
                      ? 'کسی کسٹمر کو منتخب کریں یا نیا شامل کریں'
                      : 'Select a customer to view their khata ledger'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <ShopBottomNav active="khata" supportShopId={supportShopId} lang={lang} />
      </div>

      {showModal && (
        <CustomerFormModal
          tenantId={tenantId}
          tq={tq}
          customer={editingCustomer}
          lang={lang}
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            toast(editingCustomer ? 'Customer updated.' : 'Customer added.');
            loadCustomers();
          }}
        />
      )}

      {txModal && (
        <CustomerTxModal
          tenantId={tenantId}
          tq={tq}
          customer={txModal.customer}
          type={txModal.type}
          defaultDate={todayIso}
          currency={currency}
          shopCategory={shop.category}
          shopName={shop.name}
          lang={lang}
          onClose={() => setTxModal(null)}
          onSaved={(res) => {
            setTxModal(null);
            if (txModal.type === 'CREDIT') {
              toast(isUr ? 'ادھار درج ہو گیا۔' : 'Udhaar added.');
            } else if (res.autoCleared) {
              toast(
                isUr
                  ? 'مکمل رقم وصول! کھاتہ خودکار ختم ہو گیا اور رقم آج کی فروخت میں شامل ہو گئی۔'
                  : "Full payment received! Khata auto-cleared & added to Today's Sale."
              );
            } else {
              toast(
                isUr
                  ? 'وصولی درج ہو گئی اور آج کی فروخت میں شامل ہو گئی۔'
                  : "Payment received & added to Today's Sale."
              );
            }
            loadCustomers();
          }}
        />
      )}
      {phonePopup && (
        <PhonePopupModal
          name={phonePopup.name}
          phone={phonePopup.phone}
          lang={lang}
          onClose={() => setPhonePopup(null)}
        />
      )}
    </div>
  );
}

function CustomerFormModal({
  tenantId,
  tq,
  customer,
  lang,
  onClose,
  onSaved,
}: {
  tenantId: string;
  tq: string;
  customer: CustomerRow | null;
  lang: Lang;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isUr = lang === 'ur';
  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [cnic, setCnic] = useState(customer?.cnic ?? '');
  const [city, setCity] = useState(customer?.city ?? '');
  const [address, setAddress] = useState(customer?.address ?? '');
  const [creditLimit, setCreditLimit] = useState(
    customer?.creditLimit !== null && customer?.creditLimit !== undefined
      ? String(customer.creditLimit)
      : ''
  );
  const [openingBalance, setOpeningBalance] = useState(
    customer ? String(customer.openingBalance) : '0'
  );
  const [notes, setNotes] = useState(customer?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = customer
        ? `/api/shop/customers/${customer.id}${tq}`
        : `/api/shop/customers${tq}`;
      const res = await shopFetch(tenantId, url, {
        method: customer ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          name,
          phone,
          cnic,
          city,
          address,
          creditLimit: creditLimit.trim() === '' ? null : Number(creditLimit),
          openingBalance: Number(openingBalance || 0),
          notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to save customer.');
        return;
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="glass-panel-head text-white px-5 py-3.5 flex items-center justify-between">
          <h3 className={`font-extrabold text-base ${isUr ? 'font-urdu' : ''}`}>
            {customer
              ? isUr
                ? 'کسٹمر میں ترمیم'
                : 'Edit Customer'
              : isUr
              ? 'نیا کسٹمر شامل کریں'
              : 'Add New Customer'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-white/15 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold px-3 py-2 rounded-xl">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'کسٹمر کا نام *' : 'Customer Name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Muhammad Ali"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'فون نمبر' : 'Phone Number'}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'شناختی کارڈ (اختیاری)' : 'CNIC (Optional)'}
              </label>
              <input
                type="text"
                value={cnic}
                onChange={(e) => setCnic(e.target.value)}
                placeholder="37405-xxxxxxx-x"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'شہر' : 'City'}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Rawalpindi"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'پچھلا ادھار (ابتدائی)' : 'Opening Udhaar (Rs.)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'ادھار کی حد (اختیاری)' : 'Credit Limit (Optional)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                placeholder="e.g. 10000"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isUr ? 'پتہ' : 'Address'}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Street / Mohalla"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isUr ? 'نوٹس' : 'Notes'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reference, guarantor, payment schedule..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">
              {isUr ? 'منسوخ' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#0d4bb5] hover:bg-[#093c92] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : isUr ? 'محفوظ کریں' : 'Save Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CustomerTxModal({
  tenantId,
  tq,
  customer,
  type,
  defaultDate,
  currency,
  shopCategory,
  shopName,
  lang,
  onClose,
  onSaved,
}: {
  tenantId: string;
  tq: string;
  customer: CustomerRow;
  type: 'CREDIT' | 'PAYMENT';
  defaultDate: string;
  currency: string;
  shopCategory?: string;
  shopName?: string;
  lang: Lang;
  onClose: () => void;
  onSaved: (res: { autoCleared?: boolean; balanceDue?: number }) => void;
}) {
  const isUr = lang === 'ur';
  const preset = getShopCategoryPreset(shopCategory, shopName);
  const [amount, setAmount] = useState('');
  const [entryDate, setEntryDate] = useState(defaultDate);
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await shopFetch(
        tenantId,
        `/api/shop/customers/${customer.id}/transactions${tq}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId,
            type,
            amount: Number(amount),
            entryDate,
            referenceNo,
            notes,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to save entry.');
        return;
      }
      onSaved({
        autoCleared: Boolean(data.autoCleared),
        balanceDue: Number(data.balanceDue ?? 0),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div
          className={`text-white px-5 py-3.5 flex items-center justify-between ${
            type === 'CREDIT' ? 'bg-amber-600' : 'bg-emerald-700'
          }`}
        >
          <div>
            <h3 className="font-extrabold text-base">
              {type === 'CREDIT'
                ? isUr
                  ? 'نیا ادھار درج کریں'
                  : 'Give Udhaar (Credit)'
                : isUr
                ? 'وصولی درج کریں'
                : 'Receive Payment (Vasooli)'}
            </h3>
            <p className="text-xs text-white/85">{customer.name}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-white/15 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold px-3 py-2 rounded-xl">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? `رقم (${currency}) *` : `Amount (${currency}) *`}
              </label>
              <input
                type="number"
                required
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 1500"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'تاریخ' : 'Date'}
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isUr ? 'پرچی / حوالہ نمبر' : 'Slip / Ref No. (Optional)'}
            </label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. Slip #14"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isUr ? 'تفصیل / سامان' : 'Notes / Items (Optional)'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={preset.customerTxNotePlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">
              {isUr ? 'منسوخ' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-5 py-2 rounded-xl text-white text-sm font-bold cursor-pointer disabled:opacity-60 ${
                type === 'CREDIT' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {saving ? 'Saving...' : isUr ? 'محفوظ کریں' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
