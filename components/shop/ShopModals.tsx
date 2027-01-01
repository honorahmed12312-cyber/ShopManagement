'use client';

import { useEffect, useRef, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Pencil,
  Download,
  PackagePlus,
  ShoppingBag,
  Receipt,
  Settings as SettingsIcon,
  BarChart3,
  Search,
  Package,
  Banknote,
  BookText,
  Lock,
} from 'lucide-react';
import type { ProductItem, RegisterResponse, ReportResponse } from './types';
import { shopFetch } from '@/lib/shop-client-fetch';
import { formatNum, formatQty, formatSubUnit, round2 } from '@/lib/format';
import { generateTxnId } from '@/lib/txn-id';
import { downloadCsv } from '@/lib/csv-export';
import { useShopText, type Lang } from './lang';
import {
  DEFAULT_VISIBLE_COLUMNS,
  TABLE_COLUMN_DEFINITIONS,
  saveShowKhataTab,
  saveShowProfits,
  saveShowTodayProfit,
  saveShowTotalStockValue,
  saveVisibleColumns,
  type VisibleColumns,
} from './column-visibility';
import type { CustomerReceiptData } from './ThermalReceipt';
import { getShopCategoryPreset } from '@/lib/shop-category-presets';

function ModalShell({
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-lg',
  compact = false,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  maxWidth?: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 no-print">
      <div
        className={`w-full ${maxWidth} bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-[0_28px_70px_-15px_rgba(8,37,72,0.45)] border border-white/90 overflow-hidden ${compact ? 'max-h-[96vh]' : 'max-h-[90vh]'} flex flex-col`}
      >
        <div className={`glass-header text-white flex items-center justify-between ${compact ? 'px-4 py-2.5' : 'px-5 py-4'}`}>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className={`font-bold leading-tight tracking-tight ${compact ? 'text-base' : 'text-base sm:text-lg'}`}>{title}</h3>
            {subtitle && (
              typeof subtitle === 'string' ? (
                <p className="text-[11px] sm:text-xs text-sky-100/90">{subtitle}</p>
              ) : (
                subtitle
              )
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl glass-pill-btn flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className={compact ? 'p-3 sm:p-3.5 overflow-y-auto' : 'p-5 overflow-y-auto'}>{children}</div>
      </div>
    </div>
  );
}

export function AddItemModal({
  shopId,
  shopCategory,
  shopName,
  date,
  currency,
  supportQuery,
  existingProducts = [],
  lang = 'en',
  onClose,
  onSaved,
}: {
  shopId: string;
  shopCategory?: string;
  shopName?: string;
  date: string;
  currency: string;
  supportQuery: string;
  /** In-memory product list from register (0 extra API calls / 0 Neon CU!) */
  existingProducts?: ProductItem[];
  lang?: Lang;
  onClose: () => void;
  onSaved: (savedDate?: string) => void;
}) {
  const t = useShopText(lang);
  const preset = getShopCategoryPreset(shopCategory, shopName);
  const [entryDate, setEntryDate] = useState(date);
  const [nameEn, setNameEn] = useState('');
  const [nameUr, setNameUr] = useState('');
  const [unit, setUnit] = useState(preset.defaultUnit);
  const [purchaseRate, setPurchaseRate] = useState('');
  const [sellingRate, setSellingRate] = useState('');
  const [purchaseQty, setPurchaseQty] = useState('');
  const [lowStockAlert, setLowStockAlert] = useState('');
  const [nameDropOpen, setNameDropOpen] = useState(false);
  const [pickedProduct, setPickedProduct] = useState<ProductItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const submittingRef = useRef(false);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const qtyInputRef = useRef<HTMLInputElement | null>(null);
  const clientRequestIdRef = useRef(
    `REQ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
  );

  // Instant zero-API in-memory filter over existing stock products
  const matchedExisting = existingProducts.filter((p) => {
    const q = nameEn.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameEn.toLowerCase().includes(q) ||
      (p.nameUr?.toLowerCase().includes(q) ?? false) ||
      p.id.toLowerCase().includes(q)
    );
  });

  function applyExistingProduct(p: ProductItem) {
    setPickedProduct(p);
    setNameEn(p.nameEn);
    setNameUr(p.nameUr || '');
    setUnit(p.unit || preset.defaultUnit);
    setPurchaseRate(String(p.purchaseRate));
    setSellingRate(String(p.sellingRate));
    setLowStockAlert(
      p.lowStockAlert !== null && p.lowStockAlert !== undefined
        ? String(p.lowStockAlert)
        : '4'
    );
    setPurchaseQty('');
    setNameDropOpen(false);
    setError('');
    setTimeout(() => qtyInputRef.current?.focus(), 0);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || locked) return;

    const normalizedName = nameEn.trim();
    const pRateNum = Number(purchaseRate);
    const sRateNum = Number(sellingRate);
    const qtyNum = Number(purchaseQty);
    const lowStockAlertNum = Number(lowStockAlert);

    if (
      !normalizedName ||
      !Number.isFinite(pRateNum) ||
      pRateNum <= 0 ||
      !Number.isFinite(sRateNum) ||
      sRateNum <= 0 ||
      !Number.isFinite(qtyNum) ||
      qtyNum <= 0 ||
      lowStockAlert === '' ||
      !Number.isFinite(lowStockAlertNum) ||
      lowStockAlertNum < 0
    ) {
      setError(
        lang === 'ur'
          ? 'تمام لازمی معلومات درج کریں: نام، خریداری ریٹ، فروخت ریٹ، خریدی گئی مقدار اور کم اسٹاک الرٹ کی حد۔'
          : 'Please complete all required fields: product name, purchase rate, selling rate, purchased quantity, and low stock alert limit.'
      );
      return;
    }

    submittingRef.current = true;
    // Immediately disable native DOM button before React even finishes re-rendering
    if (submitBtnRef.current) {
      submitBtnRef.current.disabled = true;
    }
    setError('');
    setSaving(true);
    setLocked(true);
    let succeeded = false;
    try {
      const res = await shopFetch(shopId, `/api/shop/items${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: shopId,
          clientRequestId: clientRequestIdRef.current,
          nameEn: normalizedName,
          nameUr: nameUr || null,
          unit,
          purchaseRate: Number(purchaseRate || 0),
          sellingRate: Number(sellingRate || 0),
          purchaseQty: Number(purchaseQty || 0),
          soldQty: 0,
          openingStock: 0,
          lowStockAlert: Number(lowStockAlert),
          date: entryDate || date,
          createNewProduct: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save item');
        return;
      }
      succeeded = true;
      onSaved(entryDate || date);
      onClose();
    } catch {
      setError('Network error while saving item.');
    } finally {
      if (!succeeded) {
        submittingRef.current = false;
        setLocked(false);
        if (submitBtnRef.current) {
          submitBtnRef.current.disabled = false;
        }
      }
      setSaving(false);
    }
  }

  const pRateNum = Number(purchaseRate || 0);
  const sRateNum = Number(sellingRate || 0);
  const qtyNum = Number(purchaseQty || 0);
  const totalPurchaseCost = pRateNum * qtyNum;
  const unitProfit = sRateNum - pRateNum;
  const marginPct = pRateNum > 0 ? (unitProfit / pRateNum) * 100 : 0;

  return (
    <ModalShell
      title={t.addItemTitle}
      subtitle={
        <label className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-sky-100/95 bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg px-2 py-0.5 transition-colors cursor-pointer">
          <span className={t.isUr ? 'font-urdu' : ''}>{t.date}</span>
          <input
            type="date"
            value={entryDate}
            onChange={(e) => {
              if (e.target.value) setEntryDate(e.target.value);
            }}
            aria-label={t.isUr ? 'تاریخ تبدیل کریں' : 'Change item date'}
            className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer [color-scheme:dark]"
          />
        </label>
      }
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} dir="ltr" className="space-y-4">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-2.5 rounded-xl font-medium">
            {error}
          </div>
        )}

        {/* Live Calculation Strip */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100/70 border border-sky-200/80 px-3 py-2.5 text-center">
            <div className={`text-[11px] font-bold text-sky-800 ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
              {t.thTotalCost}
            </div>
            <div className="text-lg font-extrabold text-[#0A53A8] mt-0.5">
              {currency} {formatNum(totalPurchaseCost)}
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-green-100/70 border border-emerald-200/80 px-3 py-2.5 text-center">
            <div className={`text-[11px] font-bold text-emerald-800 ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
              {t.isUr ? 'فی یونٹ منافع' : 'Profit / Unit'}
            </div>
            <div className={`text-lg font-extrabold mt-0.5 ${unitProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              {currency} {formatNum(unitProfit)}
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-100/70 border border-amber-200/80 px-3 py-2.5 text-center">
            <div className={`text-[11px] font-bold text-amber-800 ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
              {t.thMargin}
            </div>
            <div className="text-lg font-extrabold text-amber-700 mt-0.5">
              {marginPct.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Section 1: Product Info */}
        <div className="rounded-2xl bg-white/80 border border-slate-200/90 p-4 space-y-3 shadow-xs">
          <div className={`text-xs font-bold text-[#0F4C81] ${t.isUr ? 'font-urdu' : 'uppercase tracking-wider'}`}>
            {t.isUr ? '1. سامان کی معلومات' : '1. Product Information'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div className="sm:col-span-2 relative">
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'انگریزی نام * (پرانے اسٹاک سے چنیں)' : 'Product Name (EN) *'}
              </label>
              <input
                type="text"
                required
                aria-required="true"
                autoComplete="off"
                value={nameEn}
                onFocus={() => {
                  if (existingProducts.length > 0) setNameDropOpen(true);
                }}
                onBlur={() => setTimeout(() => setNameDropOpen(false), 160)}
                onChange={(e) => {
                  const val = e.target.value;
                  setNameEn(val);
                  if (pickedProduct && val.trim().toLowerCase() !== pickedProduct.nameEn.toLowerCase()) {
                    setPickedProduct(null);
                  }
                  if (existingProducts.length > 0) setNameDropOpen(true);
                }}
                placeholder={preset.productEnPlaceholder}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              />
              {nameDropOpen && matchedExisting.length > 0 && (
                <div className="absolute left-0 right-0 sm:w-[340px] mt-1 z-30 rounded-xl bg-white border border-slate-200 shadow-2xl max-h-52 overflow-y-auto">
                  <div className="sticky top-0 bg-slate-50 border-b border-slate-200 px-3 py-1.5 text-[10.5px] font-bold text-slate-600 flex items-center justify-between">
                    <span>
                      {t.isUr
                        ? `موجودہ اسٹاک (${matchedExisting.length})`
                        : `Pick from existing stock (${matchedExisting.length})`}
                    </span>
                    <span className="text-[9.5px] text-emerald-700 font-extrabold">0 API</span>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {matchedExisting.slice(0, 30).map((p) => (
                      <li
                        key={p.id}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applyExistingProduct(p);
                        }}
                        className="px-3 py-2 cursor-pointer hover:bg-sky-50 flex items-center justify-between gap-2 transition"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {p.nameEn}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                            {p.nameUr && <span className="font-urdu">{p.nameUr}</span>}
                            <span>
                              {currency} {formatNum(p.purchaseRate)} → {formatNum(p.sellingRate)}
                            </span>
                          </div>
                        </div>
                        <span className="px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#0F4C81] text-[10px] font-extrabold shrink-0">
                          {formatQty(p.currentStock)} {p.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'اردو نام' : 'Urdu Name'}
              </label>
              <input
                type="text"
                value={nameUr}
                onChange={(e) => setNameUr(e.target.value)}
                placeholder={preset.productUrPlaceholder}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-urdu focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'اکائی' : 'Unit'}
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              >
                <option value="Pcs">{t.isUr ? 'عدد (Pcs)' : 'Pcs'}</option>
                <option value="Dozen">{t.isUr ? 'درجن (Dozen)' : 'Dozen'}</option>
                <option value="Half Dozen">{t.isUr ? 'آدھا درجن (Half Dozen)' : 'Half Dozen'}</option>
                <option value="Pack">{t.isUr ? 'پیک (Pack)' : 'Pack'}</option>
                <option value="Carton">{t.isUr ? 'کارٹن (Carton)' : 'Carton'}</option>
                <option value="Tray">{t.isUr ? 'ٹرے (Tray)' : 'Tray'}</option>
                <option value="Crate">{t.isUr ? 'کریٹ (Crate)' : 'Crate'}</option>
                <option value="Box">{t.isUr ? 'ڈبہ (Box)' : 'Box'}</option>
                <option value="kg">{t.isUr ? 'کلو (kg)' : 'kg'}</option>
                <option value="Gram">{t.isUr ? 'گرام (Gram)' : 'Gram'}</option>
                <option value="Bag">{t.isUr ? 'تھیلا / بوری (Bag)' : 'Bag'}</option>
                <option value="Litre">{t.isUr ? 'لیٹر (Litre)' : 'Litre'}</option>
                <option value="ML">{t.isUr ? 'ملی لیٹر (ML)' : 'ML'}</option>
                <option value="Bottle">{t.isUr ? 'بوتل (Bottle)' : 'Bottle'}</option>
                <option value="Can">{t.isUr ? 'کین (Can)' : 'Can'}</option>
                <option value="Jar">{t.isUr ? 'جار (Jar)' : 'Jar'}</option>
                <option value="Sachet">{t.isUr ? 'ساشے (Sachet)' : 'Sachet'}</option>
                <option value="Strip">{t.isUr ? 'پتا (Strip)' : 'Strip'}</option>
                <option value="Roll">{t.isUr ? 'رول (Roll)' : 'Roll'}</option>
                <option value="Bundle">{t.isUr ? 'بنڈل (Bundle)' : 'Bundle'}</option>
                <option value="Cup">{t.isUr ? 'کپ (Cup)' : 'Cup'}</option>
                <option value="Set">{t.isUr ? 'سیٹ (Set)' : 'Set'}</option>
                <option value="Pair">{t.isUr ? 'جوڑا (Pair)' : 'Pair'}</option>
                <option value="Suit">{t.isUr ? 'سوٹ (Suit)' : 'Suit'}</option>
                <option value="Meter">{t.isUr ? 'میٹر (Meter)' : 'Meter'}</option>
                <option value="Length">{t.isUr ? 'لینتھ (Length)' : 'Length'}</option>
              </select>
            </div>
          </div>

          {pickedProduct && (
            <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="text-emerald-950 font-semibold">
                {t.isUr ? (
                  <>
                    پرانا اسٹاک: <strong>{formatQty(pickedProduct.currentStock)} {pickedProduct.unit}</strong>
                    {Number(purchaseQty || 0) > 0 && (
                      <>
                        {' '}
                        + نیا: <strong>{formatQty(Number(purchaseQty))} {pickedProduct.unit}</strong> = کل:{' '}
                        <strong className="text-emerald-800">
                          {formatQty(pickedProduct.currentStock + Number(purchaseQty))} {pickedProduct.unit}
                        </strong>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    Old Stock: <strong>{formatQty(pickedProduct.currentStock)} {pickedProduct.unit}</strong>
                    {Number(purchaseQty || 0) > 0 && (
                      <>
                        {' '}
                        + New: <strong>{formatQty(Number(purchaseQty))} {pickedProduct.unit}</strong> = Total:{' '}
                        <strong className="text-emerald-800">
                          {formatQty(pickedProduct.currentStock + Number(purchaseQty))} {pickedProduct.unit}
                        </strong>
                      </>
                    )}
                  </>
                )}
              </div>
              <span className={`px-2 py-0.5 rounded-md bg-white border border-emerald-300 text-emerald-800 text-[10.5px] font-bold ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr
                  ? `خریداری ${entryDate} میں الگ درج ہوگی`
                  : `Saved on ${entryDate} • Old dates stay safe`}
              </span>
            </div>
          )}
        </div>

        {/* Section 2: Pricing & Quantity */}
        <div className="rounded-2xl bg-white/80 border border-slate-200/90 p-4 space-y-3 shadow-xs">
          <div className={`text-xs font-bold text-[#0F4C81] ${t.isUr ? 'font-urdu' : 'uppercase tracking-wider'}`}>
            {t.isUr ? '2. ریٹ اور مقدار' : '2. Rates & Quantity'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.thPurchaseRate} ({currency}) *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                aria-required="true"
                value={purchaseRate}
                onChange={(e) => setPurchaseRate(e.target.value)}
                placeholder={preset.purchaseRatePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.thSellingRate} ({currency}) *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                aria-required="true"
                value={sellingRate}
                onChange={(e) => setSellingRate(e.target.value)}
                placeholder={preset.sellingRatePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'خریدی گئی مقدار *' : 'Purchased Qty *'}
              </label>
              <input
                ref={qtyInputRef}
                type="number"
                min="0.01"
                step="any"
                required
                aria-required="true"
                value={purchaseQty}
                onChange={(e) => setPurchaseQty(e.target.value)}
                placeholder={preset.qtyPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sky-300 bg-sky-50/70 text-sm font-extrabold text-[#0A53A8] focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          </div>

          <div className="pt-1">
            <label className={`block text-xs font-semibold text-slate-500 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
              {t.isUr ? 'کم اسٹاک الرٹ کی حد *' : 'Low Stock Alert Limit *'}
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              aria-required="true"
              value={lowStockAlert}
              onChange={(e) => setLowStockAlert(e.target.value)}
              placeholder={
                t.isUr
                  ? `مثال: ${preset.lowStockPlaceholder}`
                  : `e.g. ${preset.lowStockPlaceholder}`
              }
              className="w-full sm:w-56 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200/80">
          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer transition ${t.isUr ? 'font-urdu' : ''}`}
          >
            {t.cancel}
          </button>
          <button
            ref={submitBtnRef}
            type="submit"
            disabled={saving || locked}
            className={`px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0F4C81] to-[#1D74D8] hover:from-[#0B3A63] hover:to-[#1764BE] text-white text-sm font-bold shadow-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition ${t.isUr ? 'font-urdu' : ''}`}
          >
            <Plus className="w-4 h-4" />
            <span>{saving || locked ? t.saving : t.saveItem}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function EditProductModal({
  shopId,
  date,
  product,
  currency,
  supportQuery,
  lang = 'en',
  onClose,
  onSaved,
}: {
  shopId: string;
  date: string;
  product: {
    id: string;
    nameEn: string;
    nameUr: string | null;
    unit: string;
    purchaseRate: number;
    sellingRate: number;
    currentStock: number;
    lowStockAlert: number | null;
  };
  currency: string;
  supportQuery: string;
  lang?: Lang;
  onClose: () => void;
  onSaved: (savedDate?: string) => Promise<void> | void;
}) {
  const t = useShopText(lang);
  const [entryDate, setEntryDate] = useState(date);
  const [nameEn, setNameEn] = useState(product.nameEn);
  const [nameUr, setNameUr] = useState(product.nameUr || '');
  const [unit, setUnit] = useState(product.unit);
  const [purchaseRate, setPurchaseRate] = useState(String(product.purchaseRate));
  const [sellingRate, setSellingRate] = useState(String(product.sellingRate));
  const [currentStock, setCurrentStock] = useState(String(product.currentStock));
  const [stockAction, setStockAction] = useState<'add' | 'minus'>('add');
  const [stockChangeQty, setStockChangeQty] = useState('');
  const [lowStockAlert, setLowStockAlert] = useState(
    product.lowStockAlert !== null ? String(product.lowStockAlert) : ''
  );
  const [showAlertField, setShowAlertField] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const baseStockNum = Number(currentStock || 0);
  const changeQtyNum = Number(stockChangeQty || 0);
  const pRateNum = Number(purchaseRate || 0);
  const sRateNum = Number(sellingRate || 0);
  const unitProfit = sRateNum - pRateNum;
  const unitMarginPct = pRateNum > 0 ? (unitProfit / pRateNum) * 100 : 0;
  const previewFinalStock =
    stockAction === 'add' ? baseStockNum + changeQtyNum : baseStockNum - changeQtyNum;
  const addedPurchaseCost =
    stockAction === 'add' && changeQtyNum > 0 ? changeQtyNum * pRateNum : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (changeQtyNum < 0) {
      setError('Stock adjustment quantity cannot be negative.');
      return;
    }
    if (previewFinalStock < 0) {
      setError(`Minus quantity (${changeQtyNum}) cannot exceed current stock (${baseStockNum}).`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      const res = await shopFetch(shopId, `/api/shop/items/${product.id}${supportQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: shopId,
          date: entryDate || date,
          sourceDate: date,
          nameEn,
          nameUr: nameUr || null,
          unit,
          purchaseRate: pRateNum,
          sellingRate: sRateNum,
          currentStock: baseStockNum,
          stockAction: changeQtyNum > 0 ? stockAction : null,
          stockChangeQty: changeQtyNum > 0 ? changeQtyNum : 0,
          lowStockAlert: lowStockAlert === '' ? null : Number(lowStockAlert),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update product');
        return;
      }
      await onSaved(entryDate || date);
      onClose();
    } catch {
      setError('Network error while updating.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title={t.editProductTitle}
      subtitle={
        <label className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-sky-100/95 bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg px-2 py-0.5 transition-colors cursor-pointer">
          <span className={t.isUr ? 'font-urdu' : ''}>{t.date}</span>
          <input
            type="date"
            value={entryDate}
            onChange={(e) => {
              if (e.target.value) setEntryDate(e.target.value);
            }}
            aria-label={t.isUr ? 'تاریخ تبدیل کریں' : 'Change product date'}
            className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer [color-scheme:dark]"
          />
        </label>
      }
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} dir="ltr" className="space-y-5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-2.5 rounded-xl font-medium">
            {error}
          </div>
        )}

        {/* Live Overview Summary Strip */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100/70 border border-sky-200/80 px-4 py-3 text-center">
            <div className={`text-[11px] font-bold text-sky-800 ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
              {t.thCurrentStock}
            </div>
            <div className="text-xl font-extrabold text-[#0A53A8] mt-0.5">
              {formatQty(baseStockNum)} <span className="text-xs font-bold">{unit}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-green-100/70 border border-emerald-200/80 px-4 py-3 text-center">
            <div className={`text-[11px] font-bold text-emerald-800 ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
              {t.isUr ? 'فی یونٹ منافع' : 'Profit / Unit'}
            </div>
            <div className={`text-xl font-extrabold mt-0.5 ${unitProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              {currency} {formatNum(unitProfit)}
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-100/70 border border-amber-200/80 px-4 py-3 text-center">
            <div className={`text-[11px] font-bold text-amber-800 ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
              {t.thMargin}
            </div>
            <div className="text-xl font-extrabold text-amber-700 mt-0.5">
              {unitMarginPct.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Section 1: Product Info */}
        <div className="rounded-2xl bg-white/80 border border-slate-200/90 p-4 space-y-3 shadow-xs">
          <div className={`text-xs font-bold text-[#0F4C81] ${t.isUr ? 'font-urdu' : 'uppercase tracking-wider'}`}>
            {t.isUr ? 'سامان کی معلومات' : '1. Product Information'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div className="sm:col-span-2">
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'انگریزی نام' : 'Product Name (EN)'}
              </label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              />
            </div>
            <div className="sm:col-span-2">
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'اردو نام' : 'Urdu Name'}
              </label>
              <input
                type="text"
                value={nameUr}
                onChange={(e) => setNameUr(e.target.value)}
                dir="rtl"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-urdu focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'اکائی' : 'Unit'}
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              >
                {!['Pcs','Dozen','Half Dozen','Pack','Carton','Tray','Crate','Box','kg','Gram','Bag','Litre','ML','Bottle','Can','Jar','Sachet','Strip','Roll','Bundle','Cup','Set','Pair'].includes(unit) && (
                  <option value={unit}>{unit}</option>
                )}
                <option value="Pcs">{t.isUr ? 'عدد (Pcs)' : 'Pcs'}</option>
                <option value="Dozen">{t.isUr ? 'درجن (Dozen)' : 'Dozen'}</option>
                <option value="Half Dozen">{t.isUr ? 'آدھا درجن (Half Dozen)' : 'Half Dozen'}</option>
                <option value="Pack">{t.isUr ? 'پیک (Pack)' : 'Pack'}</option>
                <option value="Carton">{t.isUr ? 'کارٹن (Carton)' : 'Carton'}</option>
                <option value="Tray">{t.isUr ? 'ٹرے (Tray)' : 'Tray'}</option>
                <option value="Crate">{t.isUr ? 'کریٹ (Crate)' : 'Crate'}</option>
                <option value="Box">{t.isUr ? 'ڈبہ (Box)' : 'Box'}</option>
                <option value="kg">{t.isUr ? 'کلو (kg)' : 'kg'}</option>
                <option value="Gram">{t.isUr ? 'گرام (Gram)' : 'Gram'}</option>
                <option value="Bag">{t.isUr ? 'تھیلا / بوری (Bag)' : 'Bag'}</option>
                <option value="Litre">{t.isUr ? 'لیٹر (Litre)' : 'Litre'}</option>
                <option value="ML">{t.isUr ? 'ملی لیٹر (ML)' : 'ML'}</option>
                <option value="Bottle">{t.isUr ? 'بوتل (Bottle)' : 'Bottle'}</option>
                <option value="Can">{t.isUr ? 'کین (Can)' : 'Can'}</option>
                <option value="Jar">{t.isUr ? 'جار (Jar)' : 'Jar'}</option>
                <option value="Sachet">{t.isUr ? 'ساشے (Sachet)' : 'Sachet'}</option>
                <option value="Strip">{t.isUr ? 'پتا (Strip)' : 'Strip'}</option>
                <option value="Roll">{t.isUr ? 'رول (Roll)' : 'Roll'}</option>
                <option value="Bundle">{t.isUr ? 'بنڈل (Bundle)' : 'Bundle'}</option>
                <option value="Cup">{t.isUr ? 'کپ (Cup)' : 'Cup'}</option>
                <option value="Set">{t.isUr ? 'سیٹ (Set)' : 'Set'}</option>
                <option value="Pair">{t.isUr ? 'جوڑا (Pair)' : 'Pair'}</option>
                <option value="Suit">{t.isUr ? 'سوٹ (Suit)' : 'Suit'}</option>
                <option value="Meter">{t.isUr ? 'میٹر (Meter)' : 'Meter'}</option>
                <option value="Length">{t.isUr ? 'لینتھ (Length)' : 'Length'}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Pricing & Current Stock */}
        <div className="rounded-2xl bg-white/80 border border-slate-200/90 p-4 space-y-3 shadow-xs">
          <div className={`text-xs font-bold text-[#0F4C81] ${t.isUr ? 'font-urdu' : 'uppercase tracking-wider'}`}>
            {t.isUr ? 'ریٹ اور موجودہ اسٹاک' : '2. Rates & Direct Stock'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.thPurchaseRate} ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={purchaseRate}
                onChange={(e) => setPurchaseRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#134D85]/40"
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.thSellingRate} ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={sellingRate}
                onChange={(e) => setSellingRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.thCurrentStock} ({unit})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={currentStock}
                onChange={(e) => setCurrentStock(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sky-300 bg-sky-50/70 text-sm font-extrabold text-[#0A53A8] focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Add / Minus Stock — Crystal Clear */}
        <div
          className={`rounded-2xl border-2 p-4 space-y-3 transition-colors ${
            stockAction === 'add'
              ? 'bg-emerald-50/75 border-emerald-300'
              : 'bg-rose-50/75 border-rose-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className={`text-xs font-extrabold ${stockAction === 'add' ? 'text-emerald-900' : 'text-rose-900'} ${t.isUr ? 'font-urdu' : 'uppercase tracking-wider'}`}>
              {t.isUr ? '3. اسٹاک جمع یا کم کریں' : '3. Quick Stock Adjustment'}
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 overflow-hidden bg-white shadow-xs p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => setStockAction('add')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  stockAction === 'add'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.isUr ? '+ نیا اسٹاک جمع کریں' : '+ Add Purchase'}
              </button>
              <button
                type="button"
                onClick={() => setStockAction('minus')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  stockAction === 'minus'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.isUr ? '- اسٹاک کم کریں' : '- Remove Stock'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <input
              type="number"
              min="0"
              step="any"
              value={stockChangeQty}
              onChange={(e) => setStockChangeQty(e.target.value)}
              placeholder={
                stockAction === 'add'
                  ? t.isUr
                    ? `کتنا نیا مال خریدا؟ (${unit})`
                    : `Enter quantity to add (${unit})`
                  : t.isUr
                    ? `کتنا اسٹاک کم کرنا ہے؟ (${unit})`
                    : `Enter quantity to remove (${unit})`
              }
              className="w-full px-4 py-2.5 rounded-xl border border-white bg-white shadow-xs text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />

            <div className="rounded-xl bg-white/90 border border-slate-200 px-4 py-2 flex items-center justify-center gap-2 text-sm font-bold shadow-xs">
              <span className="text-slate-500">{formatQty(baseStockNum)}</span>
              <span className={stockAction === 'add' ? 'text-emerald-600' : 'text-rose-600'}>
                {stockAction === 'add' ? '+' : '−'} {formatQty(changeQtyNum)}
              </span>
              <span className="text-slate-400">=</span>
              <span
                className={`text-base font-extrabold ${
                  previewFinalStock < 0 ? 'text-rose-600' : 'text-[#0A53A8]'
                }`}
              >
                {formatQty(previewFinalStock)} {unit}
              </span>
            </div>
          </div>

          {addedPurchaseCost > 0 && (
            <div className="text-xs font-semibold text-emerald-800 bg-white/70 border border-emerald-200 rounded-xl px-3 py-2">
              {t.isUr
                ? `نوٹ: ${formatQty(changeQtyNum)} ${unit} × ${currency} ${formatNum(pRateNum)} = ${currency} ${formatNum(addedPurchaseCost)} آج کی خریداری میں شامل ہو جائے گا۔`
                : `Note: ${formatQty(changeQtyNum)} ${unit} × ${currency} ${formatNum(pRateNum)} = ${currency} ${formatNum(addedPurchaseCost)} will also be recorded in today's purchases.`}
            </div>
          )}
        </div>

        {/* Optional Low Stock Alert */}
        <div>
          <button
            type="button"
            onClick={() => setShowAlertField((v) => !v)}
            className={`text-xs font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer ${t.isUr ? 'font-urdu' : ''}`}
          >
            {showAlertField
              ? t.isUr
                ? 'کم اسٹاک الرٹ چھپائیں'
                : 'Hide Low Stock Alert Limit'
              : t.isUr
                ? `کم اسٹاک الرٹ کی حد (اختیاری • موجودہ: ${lowStockAlert || 'ڈیفالٹ'})`
                : `Low Stock Alert Limit (Optional • Current: ${lowStockAlert || 'Default'})`}
          </button>
          {showAlertField && (
            <div className="mt-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
              <label className={`block text-xs font-bold text-amber-900 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr
                  ? 'کم اسٹاک الرٹ کی حد (یہ اسٹاک مقدار نہیں ہے)'
                  : 'Alert threshold (triggers warning when stock drops to this number)'}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={lowStockAlert}
                onChange={(e) => setLowStockAlert(e.target.value)}
                placeholder="e.g. 5"
                className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm"
              />
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200/80">
          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer transition ${t.isUr ? 'font-urdu' : ''}`}
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0F4C81] to-[#1D74D8] hover:from-[#0B3A63] hover:to-[#1764BE] text-white text-sm font-bold shadow-lg cursor-pointer disabled:opacity-60 transition ${t.isUr ? 'font-urdu' : ''}`}
          >
            {saving ? t.updating : t.updateProduct}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function QuickSaleModal({
  shopId,
  shopName = '',
  shopSubtitle = '',
  products,
  todayProductIds,
  date,
  currency,
  supportQuery,
  preSelectedId,
  lang = 'en',
  showKhataTab = true,
  onClose,
  onSaved,
}: {
  shopId: string;
  shopName?: string;
  shopSubtitle?: string;
  products: ProductItem[];
  todayProductIds: string[];
  date: string;
  currency: string;
  supportQuery: string;
  preSelectedId?: string | null;
  lang?: Lang;
  showKhataTab?: boolean;
  onClose: () => void;
  onSaved: (meta?: { isCredit?: boolean; receipt?: CustomerReceiptData }) => Promise<void> | void;
}) {
  const t = useShopText(lang);
  const availableProducts = products.filter((p) => p.currentStock > 0);
  const todaySet = new Set(todayProductIds);
  const orderedProducts = [
    ...availableProducts.filter((p) => todaySet.has(p.id)),
    ...availableProducts.filter((p) => !todaySet.has(p.id)),
  ];

  const preSelected = preSelectedId ? products.find((p) => p.id === preSelectedId) : null;

  const [productId, setProductId] = useState(preSelected?.id ?? '');
  const selected = availableProducts.find((p) => p.id === productId);
  const [saleMode, setSaleMode] = useState<'qty' | 'amount' | 'udhaar'>('qty');
  const [udhaarSubMode, setUdhaarSubMode] = useState<'qty' | 'amount'>('qty');
  const [udhaarNote, setUdhaarNote] = useState('');
  const [quantity, setQuantity] = useState(
    preSelected && preSelected.currentStock >= 1 ? '1' : ''
  );
  const [amount, setAmount] = useState('');
  const [sellingRate, setSellingRate] = useState(preSelected ? String(preSelected.sellingRate) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [searchQ, setSearchQ] = useState(
    preSelected ? preSelected.nameEn + (preSelected.nameUr ? ` (${preSelected.nameUr})` : '') : ''
  );
  const [dropOpen, setDropOpen] = useState(false);
  const qtyRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const isAmountCalc =
    saleMode === 'amount' || (showKhataTab && saleMode === 'udhaar' && udhaarSubMode === 'amount');
  const isUdhaarMode = showKhataTab && saleMode === 'udhaar';

  useEffect(() => {
    if (!showKhataTab && saleMode === 'udhaar') {
      setSaleMode('qty');
    }
  }, [showKhataTab, saleMode]);

  useEffect(() => {
    if (preSelectedId) {
      if (isAmountCalc) {
        amountRef.current?.focus();
      } else {
        qtyRef.current?.focus();
        qtyRef.current?.select();
      }
    }
  }, [preSelectedId, isAmountCalc]);

  const filteredForDrop = orderedProducts.filter(
    (p) =>
      p.nameEn.toLowerCase().includes(searchQ.toLowerCase()) ||
      (p.nameUr && p.nameUr.includes(searchQ))
  );

  function selectProduct(p: ProductItem) {
    setProductId(p.id);
    setSearchQ(p.nameEn + (p.nameUr ? ` (${p.nameUr})` : ''));
    setDropOpen(false);
    setError('');
    if (saleMode === 'qty' && !quantity && p.currentStock >= 1) {
      setQuantity('1');
    }
  }

  useEffect(() => {
    if (selected) {
      setSellingRate(String(selected.sellingRate));
    } else {
      setSellingRate('');
    }
  }, [productId, selected]);

  const rateNum = Number(sellingRate || 0);
  const amountNum = Number(amount || 0);
  const rawQtyNum = isAmountCalc
    ? rateNum > 0
      ? amountNum / rateNum
      : 0
    : Number(quantity || 0);
  const qtyNum = Math.round((rawQtyNum + Number.EPSILON) * 1000) / 1000;
  const totalSale = isAmountCalc ? round2(amountNum) : round2(rawQtyNum * rateNum);
  const estProfit = selected
    ? round2(totalSale - rawQtyNum * selected.purchaseRate)
    : 0;
  const remainingAfterSale = selected ? selected.currentStock - qtyNum : 0;
  const qtySubUnit = selected ? formatSubUnit(qtyNum, selected.unit) : '';
  const maxSaleAmount = selected ? round2(selected.currentStock * rateNum) : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) {
      setError('Please select a product first.');
      return;
    }
    if (isAmountCalc) {
      if (rateNum <= 0) {
        setError('Selling rate must be greater than 0 to sell by amount.');
        return;
      }
      if (amountNum <= 0 || qtyNum <= 0) {
        setError('Enter a valid amount greater than 0.');
        return;
      }
      if (qtyNum > selected.currentStock) {
        setError(
          `Not enough stock! Max amount for ${formatQty(selected.currentStock)} ${selected.unit} is ${currency} ${formatNum(maxSaleAmount)}.`
        );
        return;
      }
    } else if (qtyNum <= 0 || qtyNum > selected.currentStock) {
      setError(`Quantity must be between 0.001 and ${formatQty(selected.currentStock)} ${selected.unit}.`);
      return;
    }
    setError('');
    setSaving(true);
    const txnId = generateTxnId(date);
    try {
      const payload = isAmountCalc
        ? {
            tenantId: shopId,
            productId,
            amount: round2(amountNum),
            sellingRate: rateNum,
            date,
            isCredit: isUdhaarMode,
            transactionId: txnId,
            notes: isUdhaarMode ? udhaarNote.trim() : undefined,
          }
        : {
            tenantId: shopId,
            productId,
            quantity: qtyNum,
            sellingRate: rateNum,
            date,
            isCredit: isUdhaarMode,
            transactionId: txnId,
            notes: isUdhaarMode ? udhaarNote.trim() : undefined,
          };
      const res = await shopFetch(shopId, `/api/shop/sales${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to record sale');
        return;
      }
      const now = new Date();
      const dateTimeLabel = now.toLocaleString('en-PK', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const receiptNo = data?.transactionId || txnId;

      const receipt: CustomerReceiptData = {
        receiptNo,
        shopName: shopName || 'onlinekhataapp',
        shopSubtitle,
        currency,
        dateTimeLabel,
        isCredit: isUdhaarMode,
        note: isUdhaarMode ? udhaarNote.trim() || undefined : undefined,
        items: [
          {
            nameEn: selected.nameEn,
            nameUr: selected.nameUr,
            unit: selected.unit,
            quantity: qtyNum,
            sellingRate: rateNum,
            lineTotal: totalSale,
          },
        ],
        grandTotal: totalSale,
      };

      await onSaved({ isCredit: isUdhaarMode, receipt });
      onClose();
    } catch {
      setError('Network error while saving sale.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title={t.recordSaleTitle}
      subtitle={`${t.date} ${date}`}
      onClose={onClose}
      maxWidth="max-w-2xl"
      compact
    >
      {availableProducts.length === 0 ? (
        <p className={`text-sm text-slate-600 text-center py-6 ${t.isUr ? 'font-urdu' : ''}`}>
          {t.isUr
            ? 'کوئی اسٹاک دستیاب نہیں ہے۔ پہلے نیا سامان شامل کریں۔'
            : 'No stock available. Add an item with stock first.'}
        </p>
      ) : (
        <form onSubmit={handleSubmit} dir="ltr" className="space-y-2.5">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm px-3.5 py-2 rounded-xl font-semibold">
              {error}
            </div>
          )}

          {/* Section 1: Product Selection */}
          <div className="rounded-xl bg-white/90 border border-slate-200/90 p-2.5 sm:p-3 space-y-1.5 shadow-xs relative">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <label className={`block text-[11px] font-bold text-[#0F4C81] ${t.isUr ? 'font-urdu' : 'uppercase tracking-wider'}`}>
                {t.isUr ? '1. سامان منتخب کریں *' : '1. Select Product *'}
              </label>
              {selected && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#0F4C81]">
                    {t.isUr ? 'اسٹاک:' : 'Stock:'} {formatQty(selected.currentStock)} {selected.unit}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700">
                    {currency} {formatNum(selected.sellingRate)}/{selected.unit}
                  </span>
                </div>
              )}
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => { setSearchQ(e.target.value); setProductId(''); setDropOpen(true); }}
                onFocus={() => setDropOpen(true)}
                onBlur={() => setTimeout(() => setDropOpen(false), 150)}
                placeholder={t.searchPlaceholder}
                className={`w-full py-2 pl-9 pr-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#134D85]/35 ${t.isUr ? 'font-urdu' : ''}`}
                autoComplete="off"
              />
            </div>
            {dropOpen && filteredForDrop.length > 0 && (
              <ul className="absolute z-20 left-3 right-3 mt-1 bg-white/98 backdrop-blur-xl border border-slate-200 rounded-xl shadow-2xl max-h-44 overflow-y-auto divide-y divide-slate-100">
                {filteredForDrop.map((p) => (
                  <li
                    key={p.id}
                    onMouseDown={() => selectProduct(p)}
                    className="px-3 py-2 text-sm cursor-pointer hover:bg-sky-50 flex items-center justify-between gap-2"
                  >
                    <span className={`font-semibold text-slate-900 truncate ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr && p.nameUr ? p.nameUr : p.nameEn}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold text-emerald-700">
                        {currency} {formatNum(p.sellingRate)}
                      </span>
                      <span className="text-xs font-bold text-[#0F4C81] bg-sky-50 border border-sky-100 px-2 py-0.5 rounded-md">
                        {formatQty(p.currentStock)} {p.unit}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {dropOpen && searchQ && filteredForDrop.length === 0 && (
              <div className="absolute z-20 left-3 right-3 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg px-3 py-2.5 text-sm text-slate-500 text-center">
                {t.isUr ? 'کوئی سامان نہیں ملا۔' : 'No product found.'}
              </div>
            )}
          </div>

          {/* Section 2: Big Clear Mode Tabs + Inputs */}
          <div className="rounded-xl bg-white/90 border border-slate-200/90 p-2.5 sm:p-3 space-y-2.5 shadow-xs">
            <div className={`grid gap-1.5 sm:gap-2 ${showKhataTab ? 'grid-cols-3' : 'grid-cols-2'}`}>
              <button
                type="button"
                onClick={() => {
                  setSaleMode('qty');
                  setError('');
                  if (selected && selected.currentStock >= 1 && !quantity) {
                    setQuantity('1');
                  }
                }}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 rounded-xl border-2 cursor-pointer transition-all ${
                  saleMode === 'qty'
                    ? 'bg-gradient-to-r from-[#0F4C81] to-[#1D74D8] border-[#0F4C81] text-white shadow-md'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-300 hover:bg-sky-50/60'
                }`}
              >
                <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center shrink-0 ${saleMode === 'qty' ? 'bg-white/20 text-white' : 'bg-white text-[#0F4C81] border border-slate-200'}`}>
                  <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div className="text-left leading-tight min-w-0">
                  <div className={`text-[11px] sm:text-xs font-extrabold truncate ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr ? 'مقدار سے' : 'By Quantity'}
                  </div>
                  <div className={`hidden sm:block text-[10px] font-medium ${saleMode === 'qty' ? 'text-sky-100' : 'text-slate-500'} ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr ? 'عدد / کلو / لیٹر' : 'Pcs, kg, Litre'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSaleMode('amount');
                  setAmount('');
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 rounded-xl border-2 cursor-pointer transition-all ${
                  saleMode === 'amount'
                    ? 'bg-gradient-to-r from-emerald-600 to-green-600 border-emerald-600 text-white shadow-md'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60'
                }`}
              >
                <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center shrink-0 ${saleMode === 'amount' ? 'bg-white/20 text-white' : 'bg-white text-emerald-600 border border-slate-200'}`}>
                  <Banknote className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div className="text-left leading-tight min-w-0">
                  <div className={`text-[11px] sm:text-xs font-extrabold truncate ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr ? 'رقم سے' : 'By Amount'}
                  </div>
                  <div className={`hidden sm:block text-[10px] font-medium ${saleMode === 'amount' ? 'text-emerald-100' : 'text-slate-500'} ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr ? 'کیش رقم درج' : `e.g. ${currency} 200`}
                  </div>
                </div>
              </button>

              {showKhataTab && (
                <button
                  type="button"
                  onClick={() => {
                    setSaleMode('udhaar');
                    setError('');
                    if (selected && selected.currentStock >= 1 && !quantity) {
                      setQuantity('1');
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-2 rounded-xl border-2 cursor-pointer transition-all ${
                    saleMode === 'udhaar'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 border-amber-600 text-white shadow-md'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-amber-300 hover:bg-amber-50/60'
                  }`}
                >
                  <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center shrink-0 ${saleMode === 'udhaar' ? 'bg-white/20 text-white' : 'bg-white text-amber-600 border border-slate-200'}`}>
                    <BookText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                  <div className="text-left leading-tight min-w-0">
                    <div className={`text-[11px] sm:text-xs font-extrabold truncate ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr ? 'کھاتہ / ادھار' : 'Khata / Udhaar'}
                    </div>
                    <div className={`hidden sm:block text-[10px] font-medium ${saleMode === 'udhaar' ? 'text-amber-100' : 'text-slate-500'} ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr ? 'ادھار میں جائے گا' : 'Goes to Khata'}
                    </div>
                  </div>
                </button>
              )}
            </div>

            {isUdhaarMode && (
              <div className="rounded-xl bg-amber-50 border border-amber-300/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950">
                <span className={`font-semibold leading-snug ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.isUr
                    ? 'یہ رقم آج کی فروخت میں شامل نہیں ہوگی — Customers Directory میں نیا کھاتہ بن جائے گا (نام بعد میں لکھ سکتے ہیں)۔'
                    : "Won't go into Today's Sale — creates a new unnamed entry in Customers Directory (edit name later)."}
                </span>
                <div className="inline-flex rounded-lg bg-white border border-amber-200 p-0.5 gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setUdhaarSubMode('qty')}
                    className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                      udhaarSubMode === 'qty' ? 'bg-amber-600 text-white' : 'text-amber-900'
                    }`}
                  >
                    {t.isUr ? 'مقدار' : 'Qty'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUdhaarSubMode('amount')}
                    className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                      udhaarSubMode === 'amount' ? 'bg-amber-600 text-white' : 'text-amber-900'
                    }`}
                  >
                    {t.isUr ? 'رقم' : 'Amount'}
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {isAmountCalc ? (
                <div>
                  <label className={`block text-[11px] font-bold text-slate-700 mb-1 truncate ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr ? `گاہک کی رقم (${currency}) *` : `Amount (${currency}) *`}
                  </label>
                  <div className="relative">
                    <input
                      ref={amountRef}
                      type="number"
                      min="0.01"
                      step="any"
                      required
                      disabled={!selected}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSubmit(e as unknown as React.FormEvent); } }}
                      placeholder="e.g. 200"
                      className="w-full px-3 py-2 pr-12 rounded-xl border-2 border-emerald-400 bg-emerald-50/40 text-base font-extrabold text-slate-900 placeholder:text-slate-400 placeholder:font-medium disabled:bg-slate-100 disabled:border-slate-200 focus:outline-none focus:ring-3 focus:ring-emerald-500/15"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-extrabold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded pointer-events-none">
                      {currency}
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <label className={`block text-[11px] font-bold text-slate-700 mb-1 truncate ${t.isUr ? 'font-urdu' : ''}`}>
                    {t.isUr ? `مقدار (${selected?.unit || 'اکائی'}) *` : `Quantity (${selected?.unit || 'Unit'}) *`}
                  </label>
                  <div className="relative">
                    <input
                      ref={qtyRef}
                      type="number"
                      min="0.001"
                      max={selected ? selected.currentStock : undefined}
                      step="any"
                      required
                      disabled={!selected}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSubmit(e as unknown as React.FormEvent); } }}
                      placeholder={selected?.unit === 'kg' ? 'e.g. 0.2' : '1'}
                      className="w-full px-3 py-2 pr-14 rounded-xl border-2 border-sky-400 bg-sky-50/40 text-base font-extrabold text-slate-900 placeholder:text-slate-400 placeholder:font-medium disabled:bg-slate-100 disabled:border-slate-200 focus:outline-none focus:ring-3 focus:ring-sky-500/15"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-extrabold text-[#0F4C81] bg-sky-100 px-1.5 py-0.5 rounded pointer-events-none">
                      {selected?.unit || 'Unit'}
                    </span>
                  </div>
                </div>
              )}
              <div>
                <label className={`block text-[11px] font-bold text-slate-700 mb-1 truncate ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.thSellingRate} ({currency}{selected?.unit === 'kg' ? '/kg' : selected?.unit === 'Litre' ? '/L' : ''})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    disabled={!selected}
                    value={sellingRate}
                    onChange={(e) => setSellingRate(e.target.value)}
                    className="w-full px-3 py-2 pr-12 rounded-xl border-2 border-slate-200 bg-white text-base font-extrabold text-emerald-700 disabled:bg-slate-100 focus:outline-none focus:border-emerald-400 focus:ring-3 focus:ring-emerald-500/15"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10.5px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded pointer-events-none">
                    {currency}
                  </span>
                </div>
              </div>
            </div>

            {isAmountCalc && selected && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-[11px] font-bold text-slate-500 ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.isUr ? 'فوری:' : 'Quick:'}
                </span>
                {[50, 100, 200, 500, 1000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => { setAmount(String(preset)); setError(''); }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer transition ${
                      Number(amount) === preset
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:bg-emerald-50'
                    }`}
                  >
                    {currency} {preset}
                  </button>
                ))}
              </div>
            )}

            {isUdhaarMode && (
              <div>
                <label className={`block text-[11px] font-bold text-amber-900 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.isUr ? 'نشانی / نوٹ (اختیاری)' : 'Note / Hint (Optional — name can be added later in Khata)'}
                </label>
                <input
                  type="text"
                  value={udhaarNote}
                  onChange={(e) => setUdhaarNote(e.target.value)}
                  placeholder={t.isUr ? 'مثلاً گلی نمبر 4 / ہمسایہ' : 'e.g. Street #4 / regular customer'}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/40 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/35"
                />
              </div>
            )}
          </div>

          {selected && (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-gradient-to-br from-sky-50 to-blue-100/80 border border-sky-200 px-2.5 py-2 text-center">
                <div className={`text-[10px] font-bold text-sky-800 ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
                  {isAmountCalc
                    ? t.isUr
                      ? 'کل مقدار'
                      : 'Qty'
                    : t.isUr
                      ? 'کل بل'
                      : 'Total Bill'}
                </div>
                <div className="text-sm sm:text-base font-extrabold text-[#0A53A8] leading-tight mt-0.5 truncate">
                  {isAmountCalc
                    ? `${formatQty(qtyNum)} ${selected.unit}`
                    : `${currency} ${formatNum(totalSale)}`}
                  {qtySubUnit && (
                    <span className="text-[10.5px] font-bold text-sky-700 ml-1">
                      ({qtySubUnit})
                    </span>
                  )}
                </div>
              </div>
              <div className={`rounded-xl border px-2.5 py-2 text-center ${isUdhaarMode ? 'bg-amber-50 border-amber-200' : 'bg-gradient-to-br from-emerald-50 to-green-100/80 border-emerald-200'}`}>
                <div className={`text-[10px] font-bold ${isUdhaarMode ? 'text-amber-800' : 'text-emerald-800'} ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
                  {isUdhaarMode ? (t.isUr ? 'ادھار رقم' : 'To Khata') : t.thProfit}
                </div>
                <div className={`text-sm sm:text-base font-extrabold leading-tight mt-0.5 truncate ${isUdhaarMode ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {currency} {formatNum(isUdhaarMode ? totalSale : estProfit)}
                </div>
              </div>
              <div className={`rounded-xl border px-2.5 py-2 text-center ${remainingAfterSale < 0 ? 'bg-rose-50 border-rose-300' : 'bg-gradient-to-br from-amber-50 to-yellow-100/80 border-amber-200'}`}>
                <div className={`text-[10px] font-bold ${remainingAfterSale < 0 ? 'text-rose-800' : 'text-amber-800'} ${t.isUr ? 'font-urdu' : 'uppercase tracking-wide'}`}>
                  {t.isUr ? 'باقی اسٹاک' : 'Remaining'}
                </div>
                <div className={`text-sm sm:text-base font-extrabold leading-tight mt-0.5 truncate ${remainingAfterSale < 0 ? 'text-rose-600' : 'text-amber-800'}`}>
                  {formatQty(remainingAfterSale)} {selected.unit}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200/80">
            <button
              type="button"
              onClick={onClose}
              className={`px-5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-slate-700 cursor-pointer transition ${t.isUr ? 'font-urdu' : ''}`}
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || !selected}
              className={`px-6 py-2 rounded-xl text-white text-sm font-bold shadow-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition ${
                isUdhaarMode
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700'
                  : 'bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700'
              } ${t.isUr ? 'font-urdu' : ''}`}
            >
              {isUdhaarMode ? <BookText className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              <span>
                {saving
                  ? t.saving
                  : isUdhaarMode
                  ? t.isUr
                    ? 'ادھار اور پرنٹ سلپ'
                    : 'Khata & Print Slip'
                  : t.isUr
                  ? 'سیل اور پرنٹ رسید'
                  : 'Sale & Print Receipt'}
              </span>
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

export function ProductsInventoryModal({
  shopId,
  products,
  date,
  currency,
  supportQuery,
  lang = 'en',
  onClose,
  onRefresh,
  onEditProduct,
}: {
  shopId: string;
  products: ProductItem[];
  date: string;
  currency: string;
  supportQuery: string;
  lang?: Lang;
  onClose: () => void;
  onRefresh: () => void;
  onEditProduct: (p: ProductItem) => void;
}) {
  const t = useShopText(lang);
  const [search, setSearch] = useState('');
  const [restockId, setRestockId] = useState<string | null>(null);
  const [restockQty, setRestockQty] = useState('10');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const filtered = products.filter(
    (p) =>
      p.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      (p.nameUr && p.nameUr.includes(search))
  );

  async function handleRestock(p: ProductItem) {
    const qty = Number(restockQty || 0);
    if (qty <= 0) {
      setError('Enter a valid restock quantity greater than 0.');
      return;
    }
    setError('');
    setBusyId(p.id);
    try {
      const res = await shopFetch(shopId, `/api/shop/purchases${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: shopId,
          productId: p.id,
          quantity: qty,
          purchaseRate: p.purchaseRate,
          sellingRate: p.sellingRate,
          date,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to restock product.');
        return;
      }
      setRestockId(null);
      setRestockQty('10');
      onRefresh();
    } catch {
      setError('Network error while restocking.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteProduct(p: ProductItem) {
    setError('');
    setBusyId(p.id);
    try {
      const sep = supportQuery ? '&' : '?';
      const res = await shopFetch(
        shopId,
        `/api/shop/items/${p.id}${supportQuery}${sep}scope=product&force=true`,
        { method: 'DELETE' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to delete product.');
        return;
      }
      setConfirmDeleteId(null);
      onRefresh();
    } catch {
      setError('Network error while deleting product.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ModalShell
      title={t.allProductsTitle}
      subtitle={
        t.isUr
          ? `کل ${products.length} اشیاء • نیا اسٹاک شامل یا ترمیم کریں`
          : `${products.length} products • Restock, edit or export inventory`
      }
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-3">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2 rounded-xl font-semibold">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product..."
            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              const today = new Date().toISOString().slice(0, 10);
              downloadCsv(
                `products-backup-${today}.csv`,
                [
                  'Product Name (EN)',
                  'Urdu Name',
                  'Unit',
                  'Purchase Rate',
                  'Selling Rate',
                  'Current Stock',
                  'Stock Cost Value',
                  'Stock Sale Value',
                  'Stock Profit',
                  'Low Stock Alert',
                ],
                products.map((p) => {
                  const costVal = round2(Math.max(0, p.currentStock) * p.purchaseRate);
                  const saleVal = round2(Math.max(0, p.currentStock) * p.sellingRate);
                  return [
                    p.nameEn,
                    p.nameUr || '',
                    p.unit,
                    p.purchaseRate,
                    p.sellingRate,
                    p.currentStock,
                    costVal,
                    saleVal,
                    round2(saleVal - costVal),
                    p.lowStockAlert ?? '',
                  ];
                })
              );
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.isUr ? 'ایکسل بیک اپ' : 'Export Excel/CSV'}</span>
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-[#0F4C81] text-white text-xs">
              <tr>
                <th className="px-3 py-2 text-left">Product</th>
                <th className="px-3 py-2 text-right">Purchase</th>
                <th className="px-3 py-2 text-right">Selling</th>
                <th className="px-3 py-2 text-right">Stock</th>
                <th className="px-3 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {p.nameEn}{' '}
                    {p.nameUr && <span className="text-slate-600 font-urdu">({p.nameUr})</span>}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {currency} {formatNum(p.purchaseRate)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {currency} {formatNum(p.sellingRate)}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {formatQty(p.currentStock)} {p.unit}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-center gap-1.5">
                      {restockId === p.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            value={restockQty}
                            onChange={(e) => setRestockQty(e.target.value)}
                            className="w-16 px-2 py-1 border border-slate-300 rounded text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleRestock(p)}
                            className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-semibold cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRestockId(p.id)}
                          title="Restock Purchase"
                          className="px-2 py-1 bg-sky-100 hover:bg-sky-200 text-sky-800 rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          <span>Stock</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onEditProduct(p);
                        }}
                        className="p-1.5 text-sky-600 hover:bg-sky-50 rounded cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteId === p.id ? (
                        <div className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-300 px-1.5 py-0.5">
                          <span className="text-[10px] font-bold text-rose-700">
                            {t.isUr ? 'حذف؟' : 'Sure?'}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleDeleteProduct(p)}
                            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-extrabold cursor-pointer disabled:opacity-60"
                          >
                            {busyId === p.id ? '...' : t.isUr ? 'ہاں' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700 text-[10px] font-bold cursor-pointer hover:bg-slate-100"
                          >
                            {t.isUr ? 'نہیں' : 'No'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => {
                            setRestockId(null);
                            setConfirmDeleteId(p.id);
                          }}
                          className="p-1.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 cursor-pointer transition disabled:opacity-50"
                          title={
                            t.isUr
                              ? 'پروڈکٹ مستقل حذف کریں (پرانا ریکارڈ سمیت)'
                              : 'Delete product permanently (including its stock & history)'
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ModalShell>
  );
}

export function ExpensesModal({
  shopId,
  shopCategory,
  shopName,
  date,
  todayIso,
  currency,
  expenses,
  supportQuery,
  lang = 'en',
  onClose,
  onSaved,
}: {
  shopId: string;
  shopCategory?: string;
  shopName?: string;
  date: string;
  todayIso?: string;
  currency: string;
  expenses: RegisterResponse['todayDetails']['expenses'];
  supportQuery: string;
  lang?: Lang;
  onClose: () => void;
  onSaved: (savedDate?: string, meta?: { title: string; amount: number }) => void;
}) {
  const t = useShopText(lang);
  const preset = getShopCategoryPreset(shopCategory, shopName);
  const maxDateIso = todayIso || date;
  const initialDate = date <= maxDateIso ? date : maxDateIso;
  const [entryDate, setEntryDate] = useState(initialDate);
  const [dateExpenses, setDateExpenses] = useState(expenses);
  const [loadingDate, setLoadingDate] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Keep synced with register prop when viewing the same date as the navbar
  useEffect(() => {
    if (entryDate === date) {
      setDateExpenses(expenses);
    }
  }, [expenses, entryDate, date]);

  async function loadExpensesForDate(targetDate: string) {
    if (targetDate === date) {
      setDateExpenses(expenses);
      return;
    }
    setLoadingDate(true);
    try {
      const sep = supportQuery ? '&' : '?';
      const hasTenant = supportQuery.includes('tenantId=');
      const res = await shopFetch(
        shopId,
        `/api/shop/register${supportQuery}${sep}date=${encodeURIComponent(targetDate)}${
          hasTenant ? '' : `&tenantId=${encodeURIComponent(shopId)}`
        }`
      );
      if (res.ok) {
        const json: RegisterResponse = await res.json();
        setDateExpenses(json.todayDetails?.expenses ?? []);
      }
    } finally {
      setLoadingDate(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const amtNum = Number(amount);
    if (!Number.isFinite(amtNum) || amtNum <= 0) {
      setError(
        t.isUr ? 'براہ کرم 0 سے زیادہ رقم درج کریں۔' : 'Please enter an amount greater than 0.'
      );
      return;
    }
    const cleanTitle = title.trim() || 'Daily Expense';
    const effectiveDate = entryDate && entryDate <= maxDateIso ? entryDate : maxDateIso;
    setError('');
    setSaving(true);
    try {
      const res = await shopFetch(shopId, `/api/shop/expenses${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: shopId,
          title: cleanTitle,
          amount: amtNum,
          date: effectiveDate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Failed to add expense.');
        return;
      }
      setTitle('');
      setAmount('');
      if (effectiveDate === date) {
        onSaved(effectiveDate, { title: cleanTitle, amount: amtNum });
      } else {
        await loadExpensesForDate(effectiveDate);
        onSaved(effectiveDate, { title: cleanTitle, amount: amtNum });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await shopFetch(shopId, `/api/shop/expenses/${id}${supportQuery}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      if (entryDate === date) {
        onSaved(entryDate);
      } else {
        setDateExpenses((prev) => prev.filter((ex) => ex.id !== id));
        onSaved(entryDate);
      }
    }
  }

  const totalForSelectedDate = dateExpenses.reduce((sum, ex) => sum + Number(ex.amount || 0), 0);

  return (
    <ModalShell
      title={t.expensesTitle}
      subtitle={
        <label
          className={`inline-flex items-center gap-1.5 text-[11px] sm:text-xs rounded-lg border px-2 py-0.5 transition-colors cursor-pointer ${
            entryDate !== date
              ? 'bg-amber-400/25 border-amber-300/70 text-amber-100'
              : 'text-sky-100/95 bg-white/15 hover:bg-white/25 border-white/25'
          }`}
          title={
            t.isUr
              ? 'خرچے کی تاریخ تبدیل کریں (صرف آج یا پرانی تاریخ)'
              : 'Change expense date (today or past date only)'
          }
        >
          <span className={t.isUr ? 'font-urdu' : ''}>{t.date}</span>
          <input
            type="date"
            value={entryDate}
            max={maxDateIso}
            onChange={(e) => {
              const val = e.target.value;
              if (!val || val > maxDateIso) {
                setEntryDate(maxDateIso);
                loadExpensesForDate(maxDateIso);
                return;
              }
              setEntryDate(val);
              loadExpensesForDate(val);
            }}
            aria-label={t.isUr ? 'خرچے کی تاریخ تبدیل کریں' : 'Change expense date'}
            className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer [color-scheme:dark]"
          />
        </label>
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2 rounded-xl font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={preset.expensePlaceholder}
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              step="any"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-3 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </form>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-50/80 border border-rose-200 px-3.5 py-2 text-xs">
          <span className={`font-bold text-rose-900 ${t.isUr ? 'font-urdu' : ''}`}>
            {t.isUr
              ? `${entryDate} کے کل اخراجات (اسی دن کے منافع سے کٹیں گے):`
              : `Total Expenses on ${entryDate} (deducted from that day):`}
          </span>
          <span className="font-black text-rose-700 whitespace-nowrap" dir="ltr">
            {currency} {formatNum(totalForSelectedDate)}
          </span>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl max-h-60 overflow-y-auto">
          {loadingDate ? (
            <div className="px-3 py-5 text-center text-sm text-slate-500">
              {t.isUr ? 'لوڈ ہو رہا ہے...' : 'Loading expenses...'}
            </div>
          ) : (
            <>
              {dateExpenses.map((ex) => (
                <div key={ex.id} className="px-3 py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <Receipt className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-medium text-slate-800 truncate">{ex.title}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-slate-900">
                      {currency} {formatNum(ex.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(ex.id)}
                      className="text-rose-600 hover:bg-rose-50 p-1 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {dateExpenses.length === 0 && (
                <div className="px-3 py-5 text-center text-sm text-slate-500">
                  {t.isUr
                    ? `${entryDate} کو کوئی خرچہ درج نہیں ہے۔`
                    : `No expenses recorded on ${entryDate}.`}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

export function ReportsModal({
  shopId,
  defaultDate,
  currency,
  supportQuery,
  lang = 'en',
  onClose,
}: {
  shopId: string;
  defaultDate: string;
  currency: string;
  supportQuery: string;
  lang?: Lang;
  onClose: () => void;
}) {
  const t = useShopText(lang);
  const [from, setFrom] = useState(() => {
    const d = new Date(`${defaultDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 29);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(defaultDate);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const sep = supportQuery ? '&' : '?';
      const hasTenantInQuery = supportQuery.includes('tenantId=');
      const res = await shopFetch(
        shopId,
        `/api/shop/reports${supportQuery}${sep}from=${from}&to=${to}${
          hasTenantInQuery ? '' : `&tenantId=${encodeURIComponent(shopId)}`
        }`
      );
      if (res.ok && !cancelled) {
        setReport(await res.json());
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [shopId, from, to, supportQuery]);

  function exportCsv() {
    if (!report) return;
    const header = 'Date,Purchase,Sale,Gross Profit,Expenses,Net Profit';
    const lines = report.dailyRows.map(
      (r) => `${r.date},${r.purchase},${r.sale},${r.grossProfit},${r.expenses},${r.netProfit}`
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shop-report-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <ModalShell
      title={t.reportsTitle}
      subtitle={
        t.isUr
          ? 'خریداری، فروخت اور خالص منافع کے لیے تاریخ منتخب کریں'
          : 'Select date range for purchase, sales, and net profit'
      }
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">From</label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">To</label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!report}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>

        {loading ? (
          <div className="space-y-4 animate-pulse py-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-xl bg-slate-100 border border-slate-200 p-3 space-y-2">
                  <div className="h-3 w-16 rounded bg-slate-200" />
                  <div className="h-5 w-20 rounded bg-slate-300" />
                </div>
              ))}
            </div>
            <div className="border border-slate-200 rounded-xl p-3 space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-7 w-full rounded-lg bg-slate-100" />
              ))}
            </div>
          </div>
        ) : (
          report && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-3">
                  <div className="text-xs text-sky-800 font-semibold">Total Purchase</div>
                  <div className="text-lg font-bold text-sky-950">
                    {currency} {formatNum(report.totals.purchase)}
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <div className="text-xs text-emerald-800 font-semibold">Total Sale</div>
                  <div className="text-lg font-bold text-emerald-950">
                    {currency} {formatNum(report.totals.sale)}
                  </div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <div className="text-xs text-amber-800 font-semibold">Expenses</div>
                  <div className="text-lg font-bold text-amber-950">
                    {currency} {formatNum(report.totals.expenses)}
                  </div>
                </div>
                <div className="bg-green-100 border border-green-300 rounded-xl p-3">
                  <div className="text-xs text-green-800 font-semibold">Net Profit</div>
                  <div className="text-lg font-bold text-green-950">
                    {currency} {formatNum(report.totals.netProfit)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-[#0F4C81] text-white text-xs">
                    <tr>
                      <th className="px-3 py-2 text-left">Date</th>
                      <th className="px-3 py-2 text-right">Purchase</th>
                      <th className="px-3 py-2 text-right">Sale</th>
                      <th className="px-3 py-2 text-right">Gross Profit</th>
                      <th className="px-3 py-2 text-right">Expenses</th>
                      <th className="px-3 py-2 text-right">Net Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.dailyRows.map((r) => (
                      <tr key={r.date}>
                        <td className="px-3 py-2 font-medium">{r.date}</td>
                        <td className="px-3 py-2 text-right">{currency} {formatNum(r.purchase)}</td>
                        <td className="px-3 py-2 text-right">{currency} {formatNum(r.sale)}</td>
                        <td className="px-3 py-2 text-right text-emerald-700 font-semibold">
                          {currency} {formatNum(r.grossProfit)}
                        </td>
                        <td className="px-3 py-2 text-right">{currency} {formatNum(r.expenses)}</td>
                        <td className="px-3 py-2 text-right font-bold text-green-800">
                          {currency} {formatNum(r.netProfit)}
                        </td>
                      </tr>
                    ))}
                    {report.dailyRows.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                          No entries found in this date range.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )
        )}
      </div>
    </ModalShell>
  );
}

export function ConfirmDeleteModal({
  itemName,
  dateLabel,
  hasTodayEntries = false,
  hasPastHistory = false,
  lang = 'en',
  loading = false,
  onCancel,
  onConfirm,
}: {
  itemName: string;
  dateLabel: string;
  hasTodayEntries?: boolean;
  hasPastHistory?: boolean;
  lang?: Lang;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (scope: 'day' | 'product') => void;
}) {
  const isUr = lang === 'ur';
  const showEntryOnlyMode = hasPastHistory && hasTodayEntries;
  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/50 backdrop-blur-md flex items-center justify-center p-4 no-print">
      <div
        dir="ltr"
        className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-3xl shadow-[0_28px_70px_-15px_rgba(127,29,29,0.45)] border border-white overflow-hidden"
      >
        <div className="p-6 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-rose-100 to-red-200 border border-rose-200 flex items-center justify-center shadow-inner">
            <Trash2 className="w-8 h-8 text-rose-600" />
          </div>

          <div className="space-y-1.5">
            <h3 className={`text-xl font-extrabold text-slate-900 ${isUr ? 'font-urdu' : ''}`}>
              {showEntryOnlyMode
                ? isUr ? 'آج کی انٹری حذف کریں؟' : "Delete Today's Entry?"
                : isUr ? 'سامان حذف کریں؟' : 'Delete Product?'}
            </h3>
            <p className={`text-sm text-slate-600 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
              {showEntryOnlyMode ? (
                isUr ? (
                  <>
                    <strong className="text-slate-900">&ldquo;{itemName}&rdquo;</strong> کی{' '}
                    <strong className="text-slate-900">{dateLabel}</strong> کی انٹری حذف کریں؟
                    <br />
                    <span className="text-xs text-slate-500">
                      پرانی تاریخ کا ریکارڈ محفوظ رہے گا اور اسٹاک خود بخود ایڈجسٹ ہو جائے گا۔
                    </span>
                  </>
                ) : (
                  <>
                    Remove <strong className="text-slate-900">&ldquo;{itemName}&rdquo;</strong> entries for{' '}
                    <strong className="text-slate-900">{dateLabel}</strong>?
                    <br />
                    <span className="text-xs text-slate-500">
                      Past records stay protected and stock will be adjusted automatically.
                    </span>
                  </>
                )
              ) : isUr ? (
                <>
                  کیا آپ <strong className="text-slate-900">&ldquo;{itemName}&rdquo;</strong> کو مکمل حذف کرنا چاہتے ہیں؟
                  <br />
                  <span className="text-xs text-slate-500">
                    اس کا اسٹاک، قیمت اور آج کی خریداری/فروخت سب مائنس ہو جائیں گے۔
                  </span>
                </>
              ) : (
                <>
                  Delete <strong className="text-slate-900">&ldquo;{itemName}&rdquo;</strong> completely?
                  <br />
                  <span className="text-xs text-slate-500">
                    Its stock, price, and today&apos;s purchase/sale will all be subtracted.
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onCancel}
              className={`py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-bold text-slate-700 cursor-pointer transition disabled:opacity-60 ${isUr ? 'font-urdu' : ''}`}
            >
              {isUr ? 'منسوخ کریں' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => onConfirm(showEntryOnlyMode ? 'day' : 'product')}
              className={`py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white text-sm font-bold shadow-lg cursor-pointer transition disabled:opacity-60 inline-flex items-center justify-center gap-1.5 ${isUr ? 'font-urdu' : ''}`}
            >
              <Trash2 className="w-4 h-4" />
              <span>
                {loading
                  ? isUr ? 'حذف ہو رہا ہے...' : 'Deleting...'
                  : showEntryOnlyMode
                    ? isUr ? 'آج کی انٹری ہٹائیں' : "Delete Today's Entry"
                    : isUr ? 'ہاں، حذف کریں' : 'Yes, Delete'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsPinModal({
  lang = 'en',
  onUnlock,
  onClose,
}: {
  lang?: Lang;
  onUnlock: () => void;
  onClose: () => void;
}) {
  const isUr = lang === 'ur';
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, []);

  function verify(value: string) {
    if (value === '0000') {
      setError('');
      onUnlock();
      return;
    }
    setError(
      isUr ? 'غلط پن کوڈ! دوبارہ کوشش کریں۔' : 'Wrong PIN! Please try again.'
    );
    setPin('');
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  return (
    <ModalShell
      title={isUr ? 'سیٹنگز لاک' : 'Settings Locked'}
      subtitle={
        isUr ? 'سیٹنگز کھولنے کے لیے 4 ہندسوں کا پن درج کریں' : 'Enter 4-digit PIN to open Settings'
      }
      onClose={onClose}
      maxWidth="max-w-xs"
      compact
    >
      <form
        dir={isUr ? 'rtl' : 'ltr'}
        onSubmit={(e) => {
          e.preventDefault();
          verify(pin);
        }}
        className="space-y-4 text-center"
      >
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0F4C81]/10 text-[#0F4C81] border border-[#0F4C81]/20 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>

        <div className="space-y-1.5">
          <input
            ref={inputRef}
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoComplete="off"
            value={pin}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
              setPin(digits);
              if (error) setError('');
              if (digits.length === 4) {
                verify(digits);
              }
            }}
            placeholder="••••"
            className="w-40 mx-auto block px-4 py-2.5 rounded-xl border-2 border-slate-300 bg-white text-center text-2xl font-black tracking-[0.55em] text-[#0b233a] focus:outline-none focus:border-[#0F4C81]"
          />
          {error && (
            <p className="text-xs font-bold text-rose-600">{error}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className={`py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer transition ${isUr ? 'font-urdu' : ''}`}
          >
            {isUr ? 'منسوخ' : 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={pin.length < 4}
            className={`py-2 px-3 rounded-xl bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition ${isUr ? 'font-urdu' : ''}`}
          >
            {isUr ? 'کھولیں' : 'Unlock'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ShopSettingsModal({
  shop,
  supportQuery,
  lang = 'en',
  visibleCols,
  onColumnsChange,
  showKhataTab = true,
  onShowKhataTabChange,
  showProfits = true,
  onShowProfitsChange,
  showTodayProfit = true,
  onShowTodayProfitChange,
  showTotalStockValue = true,
  onShowTotalStockValueChange,
  onClose,
  onSaved,
}: {
  shop: RegisterResponse['shop'];
  supportQuery: string;
  lang?: Lang;
  visibleCols?: VisibleColumns;
  onColumnsChange?: (next: VisibleColumns) => void;
  showKhataTab?: boolean;
  onShowKhataTabChange?: (next: boolean) => void;
  showProfits?: boolean;
  onShowProfitsChange?: (next: boolean) => void;
  showTodayProfit?: boolean;
  onShowTodayProfitChange?: (next: boolean) => void;
  showTotalStockValue?: boolean;
  onShowTotalStockValueChange?: (next: boolean) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useShopText(lang);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');

    if (!currentPassword || !newPassword) {
      setError(
        t.isUr
          ? 'براہ کرم موجودہ اور نیا دونوں پاس ورڈ درج کریں۔'
          : 'Please enter both current password and new password.'
      );
      return;
    }
    if (newPassword.length < 6) {
      setError(
        t.isUr
          ? 'نیا پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔'
          : 'New password must be at least 6 characters.'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await shopFetch(
        shop.id,
        `/api/shop/settings${supportQuery}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: shop.id,
            currentPassword,
            newPassword,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to update password.');
        return;
      }
      setMsg(t.isUr ? 'پاس ورڈ کامیابی سے تبدیل ہو گیا!' : 'Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title={t.settingsTitle}
      subtitle={
        t.isUr
          ? `${shop.name} • تمام ڈسپلے سیٹنگز فوری محفوظ ہو جاتی ہیں`
          : `${shop.name} • Display toggles save automatically`
      }
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div dir={t.dir} className="space-y-4">
        {/* SECTION 1: Table Columns (Show / Hide) */}
        {visibleCols && onColumnsChange && (
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div>
                <h3 className={`text-sm font-extrabold text-[#0b233a] ${t.isUr ? 'font-urdu text-base' : ''}`}>
                  {t.isUr ? '1. ٹیبل کالمز (دکھائیں / چھپائیں)' : '1. Register Table Columns'}
                </h3>
                <p className={`text-[11px] text-slate-500 ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.isUr
                    ? 'چنیں کہ مین ٹیبل میں کون سے کالم نظر آئیں'
                    : 'Choose which columns appear in the main register table'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const allOn = { ...DEFAULT_VISIBLE_COLUMNS };
                  saveVisibleColumns(shop.id, allOn);
                  onColumnsChange(allOn);
                }}
                className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[11px] font-bold text-[#0F4C81] cursor-pointer transition"
              >
                {t.isUr ? 'سب دکھائیں' : 'Show All'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TABLE_COLUMN_DEFINITIONS.map((col) => {
                const shown = visibleCols[col.key];
                return (
                  <div
                    key={col.key}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition ${
                      shown
                        ? 'border-emerald-200/80 bg-emerald-50/40'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <span className={`font-bold text-slate-800 truncate ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr ? col.labelUr : col.labelEn}
                    </span>
                    <div className="inline-flex items-center gap-3 shrink-0 text-[11px] font-semibold">
                      <label className="inline-flex items-center gap-1 cursor-pointer text-emerald-700">
                        <input
                          type="radio"
                          name={`col-vis-${col.key}`}
                          checked={shown}
                          onChange={() => {
                            const next = { ...visibleCols, [col.key]: true };
                            saveVisibleColumns(shop.id, next);
                            onColumnsChange(next);
                          }}
                          className="accent-emerald-600 cursor-pointer"
                        />
                        <span>{t.isUr ? 'ہاں' : 'Show'}</span>
                      </label>
                      <label className="inline-flex items-center gap-1 cursor-pointer text-rose-600">
                        <input
                          type="radio"
                          name={`col-vis-${col.key}`}
                          checked={!shown}
                          onChange={() => {
                            const next = { ...visibleCols, [col.key]: false };
                            saveVisibleColumns(shop.id, next);
                            onColumnsChange(next);
                          }}
                          className="accent-rose-600 cursor-pointer"
                        />
                        <span>{t.isUr ? 'نہیں' : 'Hide'}</span>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SECTION 2: Profit Display Options */}
        {(onShowProfitsChange || onShowTodayProfitChange || onShowTotalStockValueChange) && (
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs space-y-3">
            <div className="border-b border-slate-100 pb-2.5">
              <h3 className={`text-sm font-extrabold text-[#0b233a] ${t.isUr ? 'font-urdu text-base' : ''}`}>
                {t.isUr ? '2. منافع اور KPI ڈسپلے' : '2. Profit & KPI Visibility'}
              </h3>
              <p className={`text-[11px] text-slate-500 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr
                  ? 'اسٹاف یا کاؤنٹر اسکرین کے لیے منافع دکھائیں یا چھپائیں'
                  : 'Control which profit figures are visible on the dashboard'}
              </p>
            </div>

            <div className="space-y-2">
              {onShowProfitsChange && (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/55 text-xs">
                  <div className="min-w-0">
                    <div className={`font-bold text-slate-900 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr
                        ? 'مجموعی منافع (Gross) اور کل منافع (Total Profit)'
                        : 'Gross Profit & Total Stock Profit'}
                    </div>
                    <div className={`text-[11px] text-slate-600 mt-0.5 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr
                        ? 'چھپانے پر Net Profit = Total Sales − Other Expenses دکھے گا'
                        : 'When hidden, Net Profit = Total Sales Amount − Other Expenses'}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-3 shrink-0 text-[11px] font-semibold">
                    <label className="inline-flex items-center gap-1 cursor-pointer text-emerald-700">
                      <input
                        type="radio"
                        name="profits-vis"
                        checked={showProfits}
                        onChange={() => {
                          saveShowProfits(shop.id, true);
                          onShowProfitsChange(true);
                        }}
                        className="accent-emerald-600 cursor-pointer"
                      />
                      <span>{t.isUr ? 'ہاں' : 'Show'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer text-rose-600">
                      <input
                        type="radio"
                        name="profits-vis"
                        checked={!showProfits}
                        onChange={() => {
                          saveShowProfits(shop.id, false);
                          onShowProfitsChange(false);
                        }}
                        className="accent-rose-600 cursor-pointer"
                      />
                      <span>{t.isUr ? 'نہیں' : 'Hide'}</span>
                    </label>
                  </div>
                </div>
              )}

              {onShowTodayProfitChange && (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-sky-200 bg-sky-50/55 text-xs">
                  <div className="min-w-0">
                    <div className={`font-bold text-slate-900 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr ? 'آج کا منافع باکس (Today Profit)' : 'Today Profit KPI Card'}
                    </div>
                    <div className={`text-[11px] text-slate-600 mt-0.5 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr
                        ? 'اوپر KPI بار میں Today Profit کارڈ دکھائیں یا چھپائیں'
                        : 'Show or hide the Today Profit card at the top bar'}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-3 shrink-0 text-[11px] font-semibold">
                    <label className="inline-flex items-center gap-1 cursor-pointer text-emerald-700">
                      <input
                        type="radio"
                        name="today-profit-vis"
                        checked={showTodayProfit}
                        onChange={() => {
                          saveShowTodayProfit(shop.id, true);
                          onShowTodayProfitChange(true);
                        }}
                        className="accent-emerald-600 cursor-pointer"
                      />
                      <span>{t.isUr ? 'ہاں' : 'Show'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer text-rose-600">
                      <input
                        type="radio"
                        name="today-profit-vis"
                        checked={!showTodayProfit}
                        onChange={() => {
                          saveShowTodayProfit(shop.id, false);
                          onShowTodayProfitChange(false);
                        }}
                        className="accent-rose-600 cursor-pointer"
                      />
                      <span>{t.isUr ? 'نہیں' : 'Hide'}</span>
                    </label>
                  </div>
                </div>
              )}
              {onShowTotalStockValueChange && (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/55 text-xs">
                  <div className="min-w-0">
                    <div className={`font-bold text-slate-900 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr ? 'کل اسٹاک کی قیمت (Total Stock Value)' : 'Total Stock Value KPI Card'}
                    </div>
                    <div className={`text-[11px] text-slate-600 mt-0.5 ${t.isUr ? 'font-urdu' : ''}`}>
                      {t.isUr
                        ? 'اوپر KPI بار میں Total Stock Value کارڈ دکھائیں یا چھپائیں'
                        : 'Show or hide the Total Stock Value card at the top bar'}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-3 shrink-0 text-[11px] font-semibold">
                    <label className="inline-flex items-center gap-1 cursor-pointer text-emerald-700">
                      <input
                        type="radio"
                        name="total-stock-val-vis"
                        checked={showTotalStockValue}
                        onChange={() => {
                          saveShowTotalStockValue(shop.id, true);
                          onShowTotalStockValueChange(true);
                        }}
                        className="accent-emerald-600 cursor-pointer"
                      />
                      <span>{t.isUr ? 'ہاں' : 'Show'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer text-rose-600">
                      <input
                        type="radio"
                        name="total-stock-val-vis"
                        checked={!showTotalStockValue}
                        onChange={() => {
                          saveShowTotalStockValue(shop.id, false);
                          onShowTotalStockValueChange(false);
                        }}
                        className="accent-rose-600 cursor-pointer"
                      />
                      <span>{t.isUr ? 'نہیں' : 'Hide'}</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 3: Cart & Sale Options */}
        {onShowKhataTabChange && (
          <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs space-y-3">
            <div className="border-b border-slate-100 pb-2.5">
              <h3 className={`text-sm font-extrabold text-[#0b233a] ${t.isUr ? 'font-urdu text-base' : ''}`}>
                {t.isUr ? '3. کارٹ اور سیل آپشنز' : '3. Cart & Sale Options'}
              </h3>
              <p className={`text-[11px] text-slate-500 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr
                  ? 'بلنگ کارٹ اور ریکارڈ سیل میں ادھار آپشن کنٹرول کریں'
                  : 'Manage payment options available during checkout'}
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-amber-200 bg-amber-50/55 text-xs">
              <div className="min-w-0">
                <div className={`font-bold text-slate-900 ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.isUr ? 'کھاتہ / ادھار بٹن (Khata / Udhaar)' : 'Khata / Udhaar Tab'}
                </div>
                <div className={`text-[11px] text-slate-600 mt-0.5 ${t.isUr ? 'font-urdu' : ''}`}>
                  {t.isUr
                    ? 'کسٹمر کارٹ اور Record Sale ماڈل میں ادھار ٹیب دکھائیں یا چھپائیں'
                    : 'Show or hide the Udhaar option in Cart & Record Sale modal'}
                </div>
              </div>
              <div className="inline-flex items-center gap-3 shrink-0 text-[11px] font-semibold">
                <label className="inline-flex items-center gap-1 cursor-pointer text-emerald-700">
                  <input
                    type="radio"
                    name="khata-tab-vis"
                    checked={showKhataTab}
                    onChange={() => {
                      saveShowKhataTab(shop.id, true);
                      onShowKhataTabChange(true);
                    }}
                    className="accent-emerald-600 cursor-pointer"
                  />
                  <span>{t.isUr ? 'ہاں' : 'Show'}</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer text-rose-600">
                  <input
                    type="radio"
                    name="khata-tab-vis"
                    checked={!showKhataTab}
                    onChange={() => {
                      saveShowKhataTab(shop.id, false);
                      onShowKhataTabChange(false);
                    }}
                    className="accent-rose-600 cursor-pointer"
                  />
                  <span>{t.isUr ? 'نہیں' : 'Hide'}</span>
                </label>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4: Account Security (Change Password) */}
        <form
          onSubmit={handleSavePassword}
          className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs space-y-3"
        >
          <div className="border-b border-slate-100 pb-2.5">
            <h3 className={`text-sm font-extrabold text-[#0b233a] flex items-center gap-1.5 ${t.isUr ? 'font-urdu text-base' : ''}`}>
              <SettingsIcon className="w-4 h-4 text-[#0F4C81]" />
              <span>
                {t.isUr ? '4. اکاؤنٹ پاس ورڈ تبدیل کریں (اختیاری)' : '4. Account Security (Change Password)'}
              </span>
            </h3>
            <p className={`text-[11px] text-slate-500 ${t.isUr ? 'font-urdu' : ''}`}>
              {t.isUr
                ? 'صرف پاس ورڈ بدلنا ہو تو نیچے بھر کر محفوظ کریں'
                : 'Leave blank if you only changed display toggles above'}
            </p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-lg font-semibold">
              {error}
            </div>
          )}
          {msg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-2 rounded-lg font-semibold">
              {msg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className={`block text-[11px] font-bold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'موجودہ پاس ورڈ' : 'Current Password'}
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={t.isUr ? 'موجودہ پاس ورڈ لکھیں' : 'Enter current password'}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50/50 text-sm focus:outline-none focus:bg-white focus:border-[#0F4C81]"
              />
            </div>
            <div>
              <label className={`block text-[11px] font-bold text-slate-600 mb-1 ${t.isUr ? 'font-urdu' : ''}`}>
                {t.isUr ? 'نیا پاس ورڈ (کم از کم 6 حروف)' : 'New Password (min 6 chars)'}
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t.isUr ? 'نیا پاس ورڈ لکھیں' : 'Enter new password'}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50/50 text-sm focus:outline-none focus:bg-white focus:border-[#0F4C81]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer transition ${t.isUr ? 'font-urdu' : ''}`}
            >
              {t.isUr ? 'بند کریں' : 'Close'}
            </button>
            <button
              type="submit"
              disabled={saving || (!currentPassword && !newPassword)}
              className={`px-5 py-2 rounded-xl bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition ${t.isUr ? 'font-urdu' : ''}`}
            >
              {saving
                ? t.isUr
                  ? 'محفوظ ہو رہا ہے...'
                  : 'Updating...'
                : t.isUr
                  ? 'پاس ورڈ تبدیل کریں'
                  : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}
