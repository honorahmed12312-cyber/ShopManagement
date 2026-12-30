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

  const totalPieces = round2(cart.reduce((sum, item) => sum + item.quantity, 0));

  return (
    <div dir={isUr ? 'rtl' : 'ltr'} className="glass-card rounded-2xl overflow-hidden border-2 border-[#0f4c81]/20 shadow-lg">
      {/* Clean Top Bar */}
      <div className="bg-[#0f2942] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#ffce44] text-[#0f2942] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <div className={`text-sm font-black leading-tight ${isUr ? 'font-urdu text-base' : ''}`}>
              {isUr ? 'کسٹمر بل / کارٹ' : 'Customer Bill / Cart'}
            </div>
            <div className={`text-[11px] text-sky-100/80 font-medium ${isUr ? 'font-urdu' : ''}`}>
              {isUr
                ? `${cart.length} آئٹم • کل ${formatQty(totalPieces)} عدد`
                : `${cart.length} ${cart.length === 1 ? 'item' : 'items'} • ${formatQty(totalPieces)} qty total`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => onCartChange([])}
              className="rounded-xl bg-rose-500/85 hover:bg-rose-600 px-3 py-1.5 text-xs font-bold cursor-pointer transition"
            >
              {isUr ? 'سب ہٹائیں' : 'Clear All'}
            </button>
          )}
          <button
            type="button"
            onClick={onCloseCart}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold cursor-pointer transition"
          >
            <X className="w-3.5 h-3.5" />
            <span className={isUr ? 'font-urdu' : ''}>
              {isUr ? 'بند کریں (ESC)' : 'Back (ESC)'}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* 2-Column POS Layout: Big Easy Item Cards + Right Bill Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-slate-50/70">
        {/* LEFT: Clean Big-Touch Item List (NO cramped table!) */}
        <div className="lg:col-span-8 p-3 sm:p-4 space-y-2.5 max-h-[420px] overflow-y-auto">
          {cart.map((item, idx) => {
            const lineTotal = round2(item.quantity * item.sellingRate);
            return (
              <div
                key={item.productId}
                className="rounded-2xl bg-white border border-slate-200 hover:border-[#0f4c81]/40 shadow-xs p-3 sm:p-3.5 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  {/* Product Name & Stock Pill */}
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-[#0f4c81]/10 text-[#0f4c81] text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-[15px] font-black text-slate-900 leading-snug break-words">
                        {item.nameEn}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        {item.nameUr && (
                          <span className="font-urdu text-xs text-slate-500">{item.nameUr}</span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10.5px] font-bold">
                          {isUr ? 'اسٹاک:' : 'Stock:'} {formatQty(item.maxStock)} {item.unit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer transition shrink-0"
                    title={isUr ? 'ہٹائیں' : 'Remove item'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Controls Row: Big Qty Stepper | Editable Rate | Bold Line Total */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Quantity Stepper */}
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-[10px] font-bold uppercase text-slate-500 ${isUr ? 'font-urdu normal-case text-[11px]' : ''}`}>
                        {isUr ? 'تعداد' : 'Quantity'}
                      </span>
                      <div className="inline-flex items-center rounded-xl border-2 border-slate-200 bg-slate-50 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, round2(item.quantity - 1))}
                          className="w-9 h-9 flex items-center justify-center hover:bg-slate-200 text-slate-800 cursor-pointer transition"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-4 h-4" />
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
                          className="w-14 h-9 text-center text-sm font-black bg-white text-slate-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateQty(item.productId, round2(item.quantity + 1))}
                          className="w-9 h-9 flex items-center justify-center hover:bg-emerald-100 text-emerald-700 cursor-pointer transition"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Editable Selling Rate */}
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-[10px] font-bold uppercase text-slate-500 ${isUr ? 'font-urdu normal-case text-[11px]' : ''}`}>
                        {isUr ? `ریٹ (${currency})` : `Rate (${currency})`}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.sellingRate}
                        onChange={(e) => updateRate(item.productId, Number(e.target.value))}
                        className="w-24 h-9 px-2.5 rounded-xl border-2 border-slate-200 bg-white text-sm font-black text-center text-slate-900 focus:outline-none focus:border-[#0f4c81]"
                      />
                    </div>
                  </div>

                  {/* Line Total */}
                  <div className="text-right min-w-[95px]">
                    <span className={`block text-[10px] font-bold uppercase text-slate-500 ${isUr ? 'font-urdu normal-case text-[11px]' : ''}`}>
                      {isUr ? 'رقم' : 'Total'}
                    </span>
                    <span className="text-lg font-black text-[#0f6b47] whitespace-nowrap" dir="ltr">
                      {currency} {formatNum(lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT: Crystal-Clear Bill Summary & One-Tap Checkout */}
        <div className="lg:col-span-4 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            {/* Big Grand Total Box */}
            <div className="rounded-2xl bg-gradient-to-br from-[#0f2942] to-[#1a4a78] text-white p-4 text-center shadow-md">
              <div className={`text-[11px] font-bold uppercase tracking-widest text-sky-200 ${isUr ? 'font-urdu tracking-normal normal-case text-xs' : ''}`}>
                {isUr ? 'کل بل رقم' : 'Total Bill'}
              </div>
              <div className="text-3xl font-black tracking-tight mt-1 text-[#ffce44]" dir="ltr">
                {currency} {formatNum(grandTotal)}
              </div>
              <div className={`text-[11px] text-sky-100/80 mt-1 ${isUr ? 'font-urdu' : ''}`}>
                {isUr
                  ? `${cart.length} آئٹمز • ${formatQty(totalPieces)} عدد`
                  : `${cart.length} ${cart.length === 1 ? 'item' : 'items'} • ${formatQty(totalPieces)} pcs`}
              </div>
            </div>

            {/* Simple Payment Mode Toggle */}
            <div className="space-y-1.5">
              <div className={`text-[11px] font-extrabold uppercase tracking-wider text-slate-500 ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                {isUr ? 'ادائیگی کا طریقہ' : 'Payment Mode'}
              </div>
              <div className={`grid gap-2 ${showKhataTab ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button
                  type="button"
                  onClick={() => setIsCredit(false)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    !isCredit
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Banknote className="w-4 h-4 shrink-0" />
                  <span className={isUr ? 'font-urdu text-sm' : ''}>
                    {isUr ? 'نقد (Cash)' : 'Cash'}
                  </span>
                </button>
                {showKhataTab && (
                  <button
                    type="button"
                    onClick={() => setIsCredit(true)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                      isCredit
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <BookText className="w-4 h-4 shrink-0" />
                    <span className={isUr ? 'font-urdu text-sm' : ''}>
                      {isUr ? 'ادھار / کھاتہ' : 'Khata'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {isCredit && (
              <div className="space-y-1">
                <label className={`text-[11px] font-bold text-amber-800 ${isUr ? 'font-urdu text-xs' : ''}`}>
                  {isUr ? 'گاہک کا نام یا نوٹ (اختیاری)' : 'Customer Name / Note (optional)'}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={isUr ? 'مثلاً علی احمد' : 'e.g. Ali Ahmed'}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-amber-300 bg-amber-50 text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}
          </div>

          {/* Primary Big Checkout Button */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={handleCheckout}
              className={`w-full py-3.5 px-4 rounded-2xl text-white text-sm sm:text-[15px] font-black shadow-lg inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed ${
                isCredit
                  ? 'bg-amber-500 hover:bg-amber-600'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              } ${isUr ? 'font-urdu text-base' : ''}`}
            >
              {submitting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Printer className="w-5 h-5" />
              )}
              <span>
                {submitting
                  ? isUr
                    ? 'محفوظ ہو رہا ہے...'
                    : 'Saving...'
                  : isCredit
                    ? isUr
                      ? 'کھاتے میں لکھیں اور پرنٹ'
                      : 'Save Khata & Print'
                    : isUr
                      ? 'سیل مکمل اور پرنٹ رسید'
                      : 'Sale & Print Receipt'}
              </span>
            </button>
            <div className="text-center text-[10.5px] font-semibold text-slate-400">
              {isUr
                ? 'مزید آئٹم ڈالنے کے لیے اوپر سرچ کریں • بند کرنے کے لیے ESC دبائیں'
                : 'Search above to add more • Press ESC to close'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
