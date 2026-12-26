'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Minus,
  Plus,
  Printer,
  ShoppingBag,
  Trash2,
  X,
  BookText,
  Banknote,
  Search,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { formatNum, formatQty, round2 } from '@/lib/format';
import { generateTxnId } from '@/lib/txn-id';
import type { Lang } from './lang';
import type { CustomerReceiptData } from './ThermalReceipt';

export interface SafeSearchProduct {
  id: string;
  nameEn: string;
  nameUr: string | null;
  unit: string;
  sellingRate: number;
  currentStock: number;
}

export interface PosCartItem {
  productId: string;
  nameEn: string;
  nameUr: string | null;
  unit: string;
  sellingRate: number;
  maxStock: number;
  quantity: number;
}

/**
 * Search field with a select-style dropdown powered by /api/shop/products/search
 * (works online & offline via IndexedDB). Customer-safe: never exposes purchaseRate/profit.
 */
export function ProductSearchSelect({
  shopId,
  currency,
  lang,
  value,
  localProducts,
  inputRef,
  onChange,
  onSelectProduct,
  onEscapeClear,
}: {
  shopId: string;
  currency: string;
  lang: Lang;
  value: string;
  /** When passed (e.g. data.allProducts from Register), search runs instantaneously in memory with 0 Neon DB queries! */
  localProducts?: Array<{
    id: string;
    nameEn: string;
    nameUr: string | null;
    unit: string;
    sellingRate: number;
    currentStock: number;
  }>;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onChange: (next: string) => void;
  onSelectProduct: (product: SafeSearchProduct) => void;
  onEscapeClear?: () => void;
}) {
  const isUr = lang === 'ur';
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SafeSearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Instant in-memory search when localProducts is available (0 DB queries, 0ms latency!)
  // Falls back to /api/shop/products/search only if localProducts isn't supplied.
  useEffect(() => {
    if (!open && value.trim() === '') return;

    if (localProducts) {
      const q = value.trim().toLowerCase();
      const matched = q
        ? localProducts.filter(
            (p) =>
              p.id.toLowerCase().includes(q) ||
              p.nameEn.toLowerCase().includes(q) ||
              (p.nameUr?.toLowerCase().includes(q) ?? false)
          )
        : localProducts;
      // Strictly expose customer-safe fields ONLY (no purchaseRate / cost / profit)
      const safeList: SafeSearchProduct[] = matched.slice(0, 40).map((p) => ({
        id: p.id,
        nameEn: p.nameEn,
        nameUr: p.nameUr,
        unit: p.unit,
        sellingRate: p.sellingRate,
        currentStock: p.currentStock,
      }));
      setResults(safeList);
      setIsOffline(typeof navigator !== 'undefined' ? !navigator.onLine : false);
      setLoading(false);
      const firstInStock = safeList.findIndex((p) => p.currentStock > 0);
      setActiveIndex(firstInStock >= 0 ? firstInStock : 0);
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await shopFetch(
          shopId,
          `/api/shop/products/search?tenantId=${encodeURIComponent(shopId)}&q=${encodeURIComponent(value.trim())}`
        );
        if (res.ok && active) {
          const data = await res.json();
          const list = Array.isArray(data.products) ? (data.products as SafeSearchProduct[]) : [];
          setResults(list);
          setIsOffline(Boolean(data.offline));
          const firstInStock = list.findIndex((p) => p.currentStock > 0);
          setActiveIndex(firstInStock >= 0 ? firstInStock : 0);
        }
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [shopId, value, open, localProducts]);

  function selectOption(p: SafeSearchProduct) {
    if (p.currentStock <= 0) return;
    onSelectProduct(p);
    onChange('');
    setOpen(false);
    setActiveIndex(0);
    // Keep cursor ready in search box for fast consecutive item entry
    setTimeout(() => inputRef?.current?.focus(), 0);
  }

  return (
    <div ref={wrapRef} className="relative flex-1 min-w-[240px] max-w-md z-30">
      <div className="relative">
        <Search className="shop-search-icon w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setOpen(false);
              onChange('');
              onEscapeClear?.();
              return;
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (!open) {
                setOpen(true);
                return;
              }
              if (results.length > 0) {
                const next = (activeIndex + 1) % results.length;
                setActiveIndex(next);
                optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
              }
              return;
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (results.length > 0) {
                const next = (activeIndex - 1 + results.length) % results.length;
                setActiveIndex(next);
                optionRefs.current[next]?.scrollIntoView({ block: 'nearest' });
              }
              return;
            }
            if (e.key === 'Enter' && open && results.length > 0) {
              e.preventDefault();
              const chosen = results[activeIndex];
              if (chosen && chosen.currentStock > 0) {
                selectOption(chosen);
              } else {
                const fallback = results.find((p) => p.currentStock > 0);
                if (fallback) selectOption(fallback);
              }
            }
          }}
          placeholder={
            isUr
              ? 'پروڈکٹ نام یا ID سے سرچ / منتخب کریں...'
              : 'Search & select product by name or ID...'
          }
          dir={isUr ? 'rtl' : 'ltr'}
          className={`shop-search-input w-full pl-10 pr-14 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none transition ${
            isUr ? 'font-urdu' : ''
          }`}
        />
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1">
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(true);
              }}
              aria-label="Clear search"
              className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle product list"
            className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Select-Style Dropdown List from API */}
      {open && (
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white border border-slate-300 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.3)] max-h-72 overflow-y-auto z-50"
        >
          <div className="sticky top-0 bg-slate-50 border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2 text-[10.5px] font-bold text-slate-600">
            <span className={isUr ? 'font-urdu' : ''}>
              {isUr
                ? `پروڈکٹ منتخب کریں (${results.length})`
                : `Select product (${results.length})`}
            </span>
            <div className="inline-flex items-center gap-1.5">
              <span className="hidden sm:inline text-[9.5px] font-semibold text-slate-400">
                ↑↓ • Enter Add • Esc Clear
              </span>
              {isOffline && (
                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-extrabold">
                  OFFLINE
                </span>
              )}
            </div>
          </div>

          {!loading && results.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-slate-500 font-medium">
              {isUr ? 'کوئی پروڈکٹ نہیں ملی۔' : 'No matching product found.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {results.map((p, idx) => {
                const out = p.currentStock <= 0;
                const isHighlighted = idx === activeIndex && !out;
                return (
                  <button
                    key={p.id}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    disabled={out}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectOption(p)}
                    className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition ${
                      out
                        ? 'opacity-50 cursor-not-allowed bg-slate-50'
                        : isHighlighted
                          ? 'bg-emerald-100/90 cursor-pointer ring-1 ring-inset ring-emerald-400/60'
                          : 'hover:bg-emerald-50/90 cursor-pointer'
                    } ${isUr ? 'text-right' : ''}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-[13px] font-bold text-slate-900 truncate">
                          {p.nameEn}
                        </span>
                        {p.nameUr && (
                          <span className="font-urdu text-[11px] text-slate-500 truncate">
                            ({p.nameUr})
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        ID: {p.id.slice(-6)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          out
                            ? 'bg-rose-100 text-rose-700'
                            : p.currentStock <= 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {out ? (isUr ? 'ختم' : 'Out') : `${formatQty(p.currentStock)} ${p.unit}`}
                      </span>
                      <span className="text-xs font-extrabold text-[#0f6b47] min-w-[60px] text-right">
                        {currency} {formatNum(p.sellingRate)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Clean full-width Customer Cart shown in place of the register table.
 * Purchase rate / cost / profit are strictly excluded.
 */
export function CustomerCartBox({
  shopId,
  shopName,
  shopSubtitle,
  date,
  currency,
  lang,
  cart,
  showKhataTab = true,
  onCartChange,
  onCloseCart,
  onFocusSearch,
  onSalePrinted,
}: {
  shopId: string;
  shopName: string;
  shopSubtitle: string;
  date: string;
  currency: string;
  lang: Lang;
  cart: PosCartItem[];
  showKhataTab?: boolean;
  onCartChange: (next: PosCartItem[]) => void;
  onCloseCart: () => void;
  onFocusSearch?: () => void;
  onSalePrinted: (receipt: CustomerReceiptData, count: number, isCredit: boolean) => void;
}) {
  const isUr = lang === 'ur';
  const [isCredit, setIsCredit] = useState(false);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!showKhataTab && isCredit) {
      setIsCredit(false);
    }
  }, [showKhataTab, isCredit]);

  function updateQty(productId: string, nextQty: number) {
    setError('');
    const target = cart.find((c) => c.productId === productId);
    if (!target) return;
    if (nextQty <= 0) {
      onCartChange(cart.filter((c) => c.productId !== productId));
      return;
    }
    if (nextQty > target.maxStock) {
      setError(
        isUr
          ? `زیادہ سے زیادہ ${formatQty(target.maxStock)} ${target.unit} موجود ہے۔`
          : `Max available for "${target.nameEn}": ${formatQty(target.maxStock)} ${target.unit}.`
      );
      return;
    }
    onCartChange(
      cart.map((c) =>
        c.productId === productId ? { ...c, quantity: round2(nextQty) } : c
      )
    );
  }

  function updateRate(productId: string, nextRate: number) {
    if (Number.isNaN(nextRate) || nextRate < 0) return;
    onCartChange(
      cart.map((c) =>
        c.productId === productId ? { ...c, sellingRate: nextRate } : c
      )
    );
  }

  function removeItem(productId: string) {
    onCartChange(cart.filter((c) => c.productId !== productId));
  }

  const grandTotal = round2(
    cart.reduce((sum, item) => sum + item.quantity * item.sellingRate, 0)
  );

  async function handleCheckout() {
    if (cart.length === 0 || submitting) return;
    setError('');
    setSubmitting(true);

    const completedItems: CustomerReceiptData['items'] = [];
    const txnId = generateTxnId(date);

    try {
      for (const item of cart) {
        const res = await shopFetch(
          shopId,
          `/api/shop/sales?tenantId=${encodeURIComponent(shopId)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tenantId: shopId,
              productId: item.productId,
              quantity: item.quantity,
              sellingRate: item.sellingRate,
              date,
              isCredit,
              transactionId: txnId,
              notes: note.trim() || undefined,
            }),
          }
        );

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setError(errData.error || `Failed to record sale for "${item.nameEn}".`);
          if (completedItems.length === 0) return;
          break;
        }

        completedItems.push({
          nameEn: item.nameEn,
          nameUr: item.nameUr,
          unit: item.unit,
          quantity: item.quantity,
          sellingRate: item.sellingRate,
          lineTotal: round2(item.quantity * item.sellingRate),
        });
      }

      if (completedItems.length === 0) return;

      const receiptTotal = round2(completedItems.reduce((s, i) => s + i.lineTotal, 0));
      const now = new Date();
      const dateTimeLabel = now.toLocaleString('en-PK', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const receiptNo = txnId;

      const receipt: CustomerReceiptData = {
        receiptNo,
        shopName,
        shopSubtitle,
        currency,
        dateTimeLabel,
        isCredit,
        note: note.trim() || undefined,
        items: completedItems,
        grandTotal: receiptTotal,
      };

      onCartChange([]);
      setNote('');
      onSalePrinted(receipt, completedItems.length, isCredit);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div dir={isUr ? 'rtl' : 'ltr'} className="glass-card rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="glass-panel-head text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-[#FFD166]" />
          <span className={`text-sm font-extrabold ${isUr ? 'font-urdu' : ''}`}>
            {isUr ? `کسٹمر کارٹ (${cart.length})` : `Customer Cart (${cart.length})`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => onCartChange([])}
              className="rounded-lg bg-rose-500/85 hover:bg-rose-600 px-2.5 py-1 text-xs font-bold cursor-pointer transition"
            >
              {isUr ? 'خالی کریں' : 'Clear'}
            </button>
          )}
          <button
            type="button"
            onClick={onCloseCart}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 text-xs font-bold cursor-pointer transition"
          >
            <X className="w-3.5 h-3.5" />
            <span className={isUr ? 'font-urdu' : ''}>
              {isUr ? 'ٹیبل پر واپس' : 'Back to Table'}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-3 mt-3 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Clean Customer-Safe Items Table (NO purchase rate / profit) */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm border-collapse min-w-[540px]">
          <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 text-[11px] font-bold uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 text-center w-10">#</th>
              <th className={`px-3 py-2 ${isUr ? 'text-right font-urdu' : 'text-left'}`}>
                {isUr ? 'پروڈکٹ' : 'Product'}
              </th>
              <th className="px-3 py-2 text-center">{isUr ? 'اسٹاک' : 'Stock'}</th>
              <th className="px-3 py-2 text-center">{isUr ? 'مقدار' : 'Quantity'}</th>
              <th className="px-3 py-2 text-center">{isUr ? 'ریٹ' : 'Rate'}</th>
              <th className="px-3 py-2 text-right">{isUr ? 'کل رقم' : 'Line Total'}</th>
              <th className="px-3 py-2 text-center w-12" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {cart.map((item, idx) => (
              <tr key={item.productId} className="hover:bg-slate-50/70">
                <td className="px-3 py-2 text-center font-semibold text-slate-500">
                  {idx + 1}
                </td>
                <td className="px-3 py-2">
                  <div className="font-extrabold text-slate-900">{item.nameEn}</div>
                  {item.nameUr && (
                    <div className="font-urdu text-[11px] text-slate-500">{item.nameUr}</div>
                  )}
                </td>
                <td className="px-3 py-2 text-center text-xs font-semibold text-slate-600">
                  {formatQty(item.maxStock)} {item.unit}
                </td>
                <td className="px-3 py-2 text-center">
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-slate-50 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, round2(item.quantity - 1))}
                      className="px-2 py-1 hover:bg-slate-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      value={item.quantity}
                      onChange={(e) => updateQty(item.productId, Number(e.target.value))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          onFocusSearch?.();
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          updateQty(item.productId, round2(item.quantity + 1));
                        } else if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          updateQty(item.productId, round2(item.quantity - 1));
                        }
                      }}
                      className="w-14 text-center text-xs font-bold bg-white py-1 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, round2(item.quantity + 1))}
                      className="px-2 py-1 hover:bg-slate-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </td>
                <td className="px-3 py-2 text-center">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={item.sellingRate}
                    onChange={(e) => updateRate(item.productId, Number(e.target.value))}
                    className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center"
                  />
                </td>
                <td className="px-3 py-2 text-right font-extrabold text-emerald-800 whitespace-nowrap">
                  {currency} {formatNum(item.quantity * item.sellingRate)}
                </td>
                <td className="px-3 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Checkout Footer */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setIsCredit(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                !isCredit ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Banknote className="w-3.5 h-3.5" />
              <span>{isUr ? 'نقد فروخت' : 'Cash Sale'}</span>
            </button>
            {showKhataTab && (
              <button
                type="button"
                onClick={() => setIsCredit(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                  isCredit ? 'bg-amber-500 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookText className="w-3.5 h-3.5" />
                <span>{isUr ? 'ادھار / کھاتہ' : 'Khata / Udhaar'}</span>
              </button>
            )}
          </div>

          {isCredit && (
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isUr ? 'نوٹ / گاہک کا نام (اختیاری)' : 'Customer note (optional)'}
              className="px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50/80 text-xs font-medium min-w-[180px]"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-4">
          <div className="flex items-baseline gap-2">
            <span className={`text-xs font-bold text-slate-600 ${isUr ? 'font-urdu' : ''}`}>
              {isUr ? 'کل بل:' : 'Grand Total:'}
            </span>
            <span className="text-xl font-extrabold text-slate-900">
              {currency} {formatNum(grandTotal)}
            </span>
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || submitting}
            onClick={handleCheckout}
            className={`px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-md inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed ${
              isUr ? 'font-urdu' : ''
            }`}
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Printer className="w-4 h-4" />
            )}
            <span>
              {submitting
                ? isUr ? 'محفوظ ہو رہا ہے...' : 'Processing...'
                : isUr
                  ? 'سیل اور تھرمل پرنٹ'
                  : 'Sale & Print Receipt'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
