'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Handshake,
  Plus,
  Search,
  Phone,
  MapPin,
  Building2,
  Pencil,
  Trash2,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Printer,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { OFFLINE_DATA_CHANGED_EVENT } from '@/lib/offline-sync';
import { formatNum } from '@/lib/format';
import type { Lang } from './lang';
import type { ShopInfo } from './types';
import { ShopSubHeader } from './ShopSubHeader';
import { ShopBottomNav } from './ShopBottomNav';
import { triggerThermalPrint } from './ThermalReceipt';
import { PhonePopupModal } from './PhonePopupModal';
import { getShopCategoryPreset } from '@/lib/shop-category-presets';

interface VendorTx {
  id: string;
  type: 'PURCHASE' | 'PAYMENT';
  amount: number;
  entryDate: string;
  referenceNo: string | null;
  notes: string | null;
  createdAt: string;
}

interface VendorRow {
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
  transactions: VendorTx[];
}

interface VendorSummary {
  vendorCount: number;
  totalPurchases: number;
  totalPayments: number;
  totalPayable: number;
  pendingVendors: number;
}

export function VendorsClient({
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
  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [summary, setSummary] = useState<VendorSummary>({
    vendorCount: 0,
    totalPurchases: 0,
    totalPayments: 0,
    totalPayable: 0,
    pendingVendors: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isOfflineData, setIsOfflineData] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'DUE' | 'CLEARED'>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState<VendorRow | null>(null);
  const [txModal, setTxModal] = useState<{
    vendor: VendorRow;
    type: 'PURCHASE' | 'PAYMENT';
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

  const loadVendors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await shopFetch(tenantId, `/api/shop/vendors${tq}`);
      if (res.ok) {
        const json = await res.json();
        setIsOfflineData(Boolean(json.offline));
        setVendors(json.vendors || []);
        setSummary(
          json.summary || {
            vendorCount: 0,
            totalPurchases: 0,
            totalPayments: 0,
            totalPayable: 0,
            pendingVendors: 0,
          }
        );
        setSelectedId((prev) => {
          if (prev && (json.vendors || []).some((v: VendorRow) => v.id === prev)) {
            return prev;
          }
          return json.vendors?.[0]?.id ?? null;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [tenantId, tq]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  useEffect(() => {
    const onOfflineChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ shopId?: string }>).detail;
      if (!detail || detail.shopId !== tenantId) return;
      loadVendors();
    };
    window.addEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
    window.addEventListener('online', loadVendors);
    window.addEventListener('offline', loadVendors);
    return () => {
      window.removeEventListener(OFFLINE_DATA_CHANGED_EVENT, onOfflineChanged);
      window.removeEventListener('online', loadVendors);
      window.removeEventListener('offline', loadVendors);
    };
  }, [tenantId, loadVendors]);

  async function handleDeleteVendor(v: VendorRow) {
    if (!confirm(`Delete supplier "${v.name}" and all its ledger records?`)) return;
    const res = await shopFetch(tenantId, `/api/shop/vendors/${v.id}${tq}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast(isUr ? 'سپلائر حذف ہو گیا۔' : 'Supplier deleted.');
      loadVendors();
    } else {
      const err = await res.json().catch(() => ({}));
      toast(err.error || 'Delete failed', 'err');
    }
  }

  async function handleDeleteTx(vendorId: string, txId: string) {
    if (!confirm('Delete this ledger entry?')) return;
    const res = await shopFetch(
      tenantId,
      `/api/shop/vendors/${vendorId}/transactions${tq}&txId=${encodeURIComponent(txId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      toast(isUr ? 'انٹری حذف ہو گئی۔' : 'Entry deleted.');
      loadVendors();
    }
  }

  const filtered = vendors.filter((v) => {
    const q = search.toLowerCase();
    const matchSearch =
      v.name.toLowerCase().includes(q) ||
      (v.companyName?.toLowerCase().includes(q) ?? false) ||
      (v.phone?.toLowerCase().includes(q) ?? false) ||
      (v.city?.toLowerCase().includes(q) ?? false) ||
      (v.category?.toLowerCase().includes(q) ?? false);
    const matchFilter =
      filter === 'ALL'
        ? true
        : filter === 'DUE'
        ? v.balanceDue > 0
        : v.balanceDue <= 0;
    return matchSearch && matchFilter;
  });

  const selectedVendor = vendors.find((v) => v.id === selectedId) ?? null;

  return (
    <div className="min-h-screen w-full p-0 relative">
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl no-print" />
      <div className="pointer-events-none fixed -bottom-28 right-1/4 w-96 h-96 rounded-full bg-blue-400/20 blur-3xl no-print" />

      <div className="relative z-10 w-full min-h-screen glass-shell rounded-none border-x-0 border-t-0 overflow-x-clip print-clean">
        {notify && (
          <div
            className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-xl text-sm font-bold flex items-center gap-2 ${
              notify.type === 'err'
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            {notify.type === 'err' ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{notify.msg}</span>
          </div>
        )}

        <ShopSubHeader
          shopId={tenantId}
          shopName={shop.name}
          pageTitle={
            isUr
              ? `وینڈرز / سپلائرز${isOfflineData ? ' (آف لائن)' : ''}`
              : `Vendor (Supplier)${isOfflineData ? ' (Offline)' : ''}`
          }
          pageSubtitle={isUr ? 'سپلائرز اور خریداری کا کھاتہ' : 'Manage your suppliers & payables'}
          supportShopId={supportShopId}
          isSuperAdminSupport={isSuperAdminSupport}
          lang={lang}
          onToggleLang={toggleLang}
          onSynced={loadVendors}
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

        <div dir={isUr ? 'rtl' : 'ltr'} className="p-2.5 sm:p-5 space-y-3 sm:space-y-4">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5">
            <div className="rounded-2xl bg-gradient-to-br from-blue-100/85 via-white/80 to-sky-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#1251b5] text-white flex items-center justify-center shrink-0">
                <Handshake className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-[#0F3C6E] truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'کل سپلائرز' : 'Total Vendors'}
                </div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#0b2a5b]">{summary.vendorCount}</div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-indigo-100/80 via-white/80 to-slate-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-indigo-900 truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'کل خریداری بل' : 'Total Purchases'}
                </div>
                <div className="text-sm sm:text-xl font-extrabold text-indigo-800 truncate">
                  {currency} {formatNum(summary.totalPurchases)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-100/80 via-white/80 to-green-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-emerald-900 truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'کل ادا شدہ رقم' : 'Total Paid'}
                </div>
                <div className="text-sm sm:text-xl font-extrabold text-emerald-700 truncate">
                  {currency} {formatNum(summary.totalPayments)}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-rose-100/85 via-white/80 to-amber-100/75 border border-white px-2.5 py-2.5 sm:px-4 sm:py-3.5 shadow-sm flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className={`text-[10px] sm:text-[11px] font-bold text-rose-900 truncate ${isUr ? 'font-urdu text-[11px] sm:text-xs' : ''}`}>
                  {isUr ? 'باقی ادائیگی (دینی ہے)' : 'Payable Balance'}
                </div>
                <div className="text-sm sm:text-xl font-extrabold text-rose-700 truncate">
                  {currency} {formatNum(summary.totalPayable)}
                </div>
              </div>
            </div>
          </div>

          {/* Search & Actions Bar */}
          <div className="glass-card rounded-2xl p-2.5 sm:p-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 sm:gap-2.5 no-print">
            <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
              <Search className="w-4 h-4 text-[#0F4C81] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isUr ? 'سپلائر، کمپنی، فون یا شہر تلاش...' : 'Search supplier, company, phone, city...'}
                className="w-full bg-white pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#1251b5]"
              />
            </div>

            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
              {(
                [
                  ['ALL', isUr ? 'سب' : `All (${vendors.length})`],
                  ['DUE', isUr ? 'باقی ادائیگی' : `Due (${summary.pendingVendors})`],
                  ['CLEARED', isUr ? 'کلیئر' : 'Cleared'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold cursor-pointer transition whitespace-nowrap ${
                    filter === k
                      ? 'bg-[#1251b5] text-white shadow-sm'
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
                setEditingVendor(null);
                setShowVendorModal(true);
              }}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#1251b5] to-[#1d74d8] hover:opacity-95 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-md cursor-pointer ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{isUr ? 'نیا سپلائر شامل کریں' : 'Add Vendor'}</span>
            </button>
          </div>

          {/* Main Split Layout: Vendor List + Selected Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            {/* Vendor List */}
            <div className="lg:col-span-5 glass-card rounded-2xl overflow-hidden">
              <div className="glass-panel-head text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between">
                <span className={isUr ? 'font-urdu text-sm' : ''}>
                  {isUr ? 'سپلائرز کی فہرست' : 'Suppliers Directory'}
                </span>
                <span className="bg-white/20 px-2 py-0.5 rounded-full">{filtered.length}</span>
              </div>

              <div className="divide-y divide-slate-200/80 max-h-[300px] lg:max-h-[520px] overflow-y-auto">
                {loading ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    {isUr ? 'لوڈ ہو رہا ہے...' : 'Loading suppliers...'}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <Handshake className="w-10 h-10 mx-auto text-slate-300" />
                    <div className="text-sm font-bold text-slate-600">
                      {isUr ? 'کوئی سپلائر نہیں ملا' : 'No suppliers found'}
                    </div>
                    <p className="text-xs text-slate-500">
                      {isUr
                        ? 'اپنا پہلا سپلائر شامل کر کے خریداری اور ادائیگی کا ریکارڈ رکھیں۔'
                        : 'Click "+ Add Vendor" to start tracking supplier bills and payments.'}
                    </p>
                  </div>
                ) : (
                  filtered.map((v) => {
                    const active = v.id === selectedId;
                    return (
                      <div
                        key={v.id}
                        onClick={() => setSelectedId(v.id)}
                        className={`p-3.5 cursor-pointer transition flex items-start justify-between gap-2 ${
                          active
                            ? 'bg-blue-50/90 border-l-4 border-[#1251b5]'
                            : 'bg-white/75 hover:bg-sky-50/60'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-extrabold text-sm text-slate-900 truncate">
                            {v.name}
                          </div>
                          {v.companyName && (
                            <div className="text-[11.5px] font-semibold text-[#1251b5] flex items-center gap-1 truncate">
                              <Building2 className="w-3 h-3 shrink-0" />
                              <span className="truncate">{v.companyName}</span>
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-600">
                            {v.phone && (
                              <span className="inline-flex items-center gap-1 font-mono">
                                <Phone className="w-3 h-3" />
                                {v.phone}
                              </span>
                            )}
                            {v.city && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {v.city}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-[10px] font-bold uppercase text-slate-500">
                            {v.balanceDue > 0
                              ? isUr
                                ? 'باقی'
                                : 'Payable'
                              : isUr
                              ? 'کلیئر'
                              : 'Settled'}
                          </div>
                          <div
                            className={`text-sm font-extrabold ${
                              v.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                          >
                            {currency} {formatNum(v.balanceDue)}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {v.txCount} {isUr ? 'انٹریاں' : 'entries'}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Selected Vendor Ledger */}
            <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden">
              {selectedVendor ? (
                <>
                  <div className="bg-gradient-to-r from-[#0b3564] to-[#1251b5] text-white p-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h2 className="text-lg font-extrabold truncate">
                        {selectedVendor.name}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sky-100/90">
                        {selectedVendor.companyName && <span>{selectedVendor.companyName}</span>}
                        {selectedVendor.category && (
                          <span className="px-2 py-0.5 rounded-full bg-white/15 font-semibold">
                            {selectedVendor.category}
                          </span>
                        )}
                        {selectedVendor.phone && (
                          <button
                            type="button"
                            onClick={() =>
                              setPhonePopup({
                                name: selectedVendor.name,
                                phone: selectedVendor.phone!,
                              })
                            }
                            className="inline-flex items-center gap-1 underline decoration-sky-200/70 hover:text-white font-mono cursor-pointer"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{selectedVendor.phone}</span>
                          </button>
                        )}
                        {selectedVendor.city && <span>{selectedVendor.city}</span>}
                      </div>
                      {selectedVendor.address && (
                        <p className="text-[11px] text-sky-100/80">{selectedVendor.address}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 no-print">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVendor(selectedVendor);
                          setShowVendorModal(true);
                        }}
                        className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                        title="Edit Vendor"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVendor(selectedVendor)}
                        className="p-2 rounded-xl bg-rose-500/80 hover:bg-rose-600 cursor-pointer"
                        title="Delete Vendor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Vendor Balance Strip + Action Buttons */}
                  <div className="p-3 sm:p-4 bg-white/70 border-b border-slate-200 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 text-xs w-full sm:w-auto">
                      <div>
                        <span className="text-slate-500 font-semibold block">
                          {isUr ? 'ابتدائی بیلنس' : 'Opening'}
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {currency} {formatNum(selectedVendor.openingBalance)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block">
                          {isUr ? 'خریداری بل' : 'Purchased'}
                        </span>
                        <span className="font-extrabold text-indigo-700">
                          {currency} {formatNum(selectedVendor.totalPurchased)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 font-semibold block">
                          {isUr ? 'ادا کیا' : 'Paid'}
                        </span>
                        <span className="font-extrabold text-emerald-700">
                          {currency} {formatNum(selectedVendor.totalPaid)}
                        </span>
                      </div>
                      <div className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200">
                        <span className="text-[10px] font-bold text-rose-700 block uppercase">
                          {isUr ? 'باقی دینی ہے' : 'Balance Due'}
                        </span>
                        <span className="font-extrabold text-sm text-rose-700">
                          {currency} {formatNum(selectedVendor.balanceDue)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto no-print">
                      <button
                        type="button"
                        onClick={() =>
                          setTxModal({ vendor: selectedVendor, type: 'PURCHASE' })
                        }
                        className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11.5px] sm:text-xs font-bold cursor-pointer shadow-sm whitespace-nowrap ${
                          isUr ? 'font-urdu' : ''
                        }`}
                      >
                        <ArrowDownLeft className="w-4 h-4 shrink-0" />
                        <span>{isUr ? '+ مال لیا (بل)' : '+ Purchase Bill'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTxModal({ vendor: selectedVendor, type: 'PAYMENT' })
                        }
                        className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11.5px] sm:text-xs font-bold cursor-pointer shadow-sm whitespace-nowrap ${
                          isUr ? 'font-urdu' : ''
                        }`}
                      >
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                        <span>{isUr ? '+ رقم دی (ادائیگی)' : '+ Pay Vendor'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Ledger History Table */}
                  <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                    <table className="w-full text-xs sm:text-[13px] min-w-[520px]">
                      <thead className="bg-slate-100 text-slate-600 text-[11px] font-bold uppercase sticky top-0">
                        <tr>
                          <th className="px-4 py-2.5 text-left">{isUr ? 'تاریخ' : 'Date'}</th>
                          <th className="px-3 py-2.5 text-left">{isUr ? 'قسم' : 'Type'}</th>
                          <th className="px-3 py-2.5 text-left">{isUr ? 'بل / حوالہ' : 'Ref # / Notes'}</th>
                          <th className="px-4 py-2.5 text-right">{isUr ? 'رقم' : 'Amount'}</th>
                          <th className="px-3 py-2.5 text-center no-print">Del</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {selectedVendor.transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 font-mono text-xs text-slate-700 whitespace-nowrap">
                              {tx.entryDate}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                                  tx.type === 'PURCHASE'
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {tx.type === 'PURCHASE'
                                  ? isUr
                                    ? 'خریداری'
                                    : 'Purchase'
                                  : isUr
                                  ? 'ادائیگی'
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
                                tx.type === 'PURCHASE'
                                  ? 'text-indigo-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {tx.type === 'PURCHASE' ? '+' : '−'} {currency}{' '}
                              {formatNum(tx.amount)}
                            </td>
                            <td className="px-3 py-2.5 text-center no-print">
                              <button
                                type="button"
                                onClick={() => handleDeleteTx(selectedVendor.id, tx.id)}
                                className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {selectedVendor.transactions.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-4 py-10 text-center text-slate-500 text-xs">
                              {isUr
                                ? 'ابھی تک کوئی لین دین درج نہیں ہے۔'
                                : 'No bills or payments recorded yet.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="p-12 text-center text-slate-500 space-y-2">
                  <Handshake className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="text-sm font-bold">
                    {isUr
                      ? 'کسی سپلائر کو منتخب کریں یا نیا شامل کریں'
                      : 'Select a supplier to view its ledger'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <ShopBottomNav active="vendors" supportShopId={supportShopId} lang={lang} />
      </div>

      {/* Add / Edit Vendor Modal */}
      {showVendorModal && (
        <VendorFormModal
          tenantId={tenantId}
          tq={tq}
          vendor={editingVendor}
          shopCategory={shop.category}
          shopName={shop.name}
          lang={lang}
          onClose={() => setShowVendorModal(false)}
          onSaved={() => {
            setShowVendorModal(false);
            toast(editingVendor ? 'Vendor updated.' : 'Vendor added.');
            loadVendors();
          }}
        />
      )}

      {/* Add Vendor Transaction Modal */}
      {txModal && (
        <VendorTxModal
          tenantId={tenantId}
          tq={tq}
          vendor={txModal.vendor}
          type={txModal.type}
          defaultDate={todayIso}
          currency={currency}
          shopCategory={shop.category}
          shopName={shop.name}
          lang={lang}
          onClose={() => setTxModal(null)}
          onSaved={() => {
            setTxModal(null);
            toast(txModal.type === 'PURCHASE' ? 'Purchase bill saved.' : 'Payment recorded.');
            loadVendors();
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

function VendorFormModal({
  tenantId,
  tq,
  vendor,
  shopCategory,
  shopName,
  lang,
  onClose,
  onSaved,
}: {
  tenantId: string;
  tq: string;
  vendor: VendorRow | null;
  shopCategory?: string;
  shopName?: string;
  lang: Lang;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isUr = lang === 'ur';
  const preset = getShopCategoryPreset(shopCategory, shopName);
  const [name, setName] = useState(vendor?.name ?? '');
  const [companyName, setCompanyName] = useState(vendor?.companyName ?? '');
  const [phone, setPhone] = useState(vendor?.phone ?? '');
  const [city, setCity] = useState(vendor?.city ?? '');
  const [category, setCategory] = useState(vendor?.category ?? '');
  const [address, setAddress] = useState(vendor?.address ?? '');
  const [openingBalance, setOpeningBalance] = useState(
    vendor ? String(vendor.openingBalance) : '0'
  );
  const [notes, setNotes] = useState(vendor?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = vendor
        ? `/api/shop/vendors/${vendor.id}${tq}`
        : `/api/shop/vendors${tq}`;
      const res = await shopFetch(tenantId, url, {
        method: vendor ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          name,
          companyName,
          phone,
          city,
          category,
          address,
          openingBalance: Number(openingBalance || 0),
          notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to save vendor.');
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
            {vendor
              ? isUr
                ? 'سپلائر میں ترمیم'
                : 'Edit Vendor'
              : isUr
              ? 'نیا سپلائر شامل کریں'
              : 'Add New Vendor'}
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
                {isUr ? 'سپلائر کا نام *' : 'Vendor Name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={preset.vendorNamePlaceholder}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'کمپنی / ڈسٹری بیوشن' : 'Company / Agency'}
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={preset.vendorCompanyPlaceholder}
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
                {isUr ? 'قسم / آئٹمز' : 'Category'}
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={preset.vendorCategoryPlaceholder}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isUr ? 'پچھلا باقی بیلنس' : 'Opening Payable (Rs.)'}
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
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isUr ? 'پتہ' : 'Address'}
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Market / Street address"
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
              placeholder="Delivery day, bank details, etc."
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
              className="px-5 py-2 rounded-xl bg-[#1251b5] hover:bg-[#0d4092] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? (isUr ? 'محفوظ ہو رہا ہے...' : 'Saving...') : isUr ? 'محفوظ کریں' : 'Save Vendor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function VendorTxModal({
  tenantId,
  tq,
  vendor,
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
  vendor: VendorRow;
  type: 'PURCHASE' | 'PAYMENT';
  defaultDate: string;
  currency: string;
  shopCategory?: string;
  shopName?: string;
  lang: Lang;
  onClose: () => void;
  onSaved: () => void;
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
        `/api/shop/vendors/${vendor.id}/transactions${tq}`,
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
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div
          className={`text-white px-5 py-3.5 flex items-center justify-between ${
            type === 'PURCHASE' ? 'bg-indigo-700' : 'bg-emerald-700'
          }`}
        >
          <div>
            <h3 className="font-extrabold text-base">
              {type === 'PURCHASE'
                ? isUr
                  ? 'خریداری بل (مال لیا)'
                  : 'Add Purchase Bill'
                : isUr
                ? 'سپلائر کو ادائیگی'
                : 'Record Payment to Vendor'}
            </h3>
            <p className="text-xs text-white/85">{vendor.name}</p>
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
                placeholder="e.g. 5000"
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
              {isUr ? 'بل نمبر / حوالہ' : 'Invoice / Ref No. (Optional)'}
            </label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. INV-102 / Cash"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isUr ? 'تفصیل / نوٹ' : 'Notes (Optional)'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={preset.vendorTxNotePlaceholder}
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
                type === 'PURCHASE' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'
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
