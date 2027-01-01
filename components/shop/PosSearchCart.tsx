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
  CheckCircle2,
  Mic,
  MicOff,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { formatNum, formatQty, formatSubUnit, round2 } from '@/lib/format';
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
  mode?: 'qty' | 'amount';
  amountInput?: string;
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
  onVoiceCompleteSale,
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
  /** Called when user says a voice checkout phrase (e.g. "complete sale" / "sale kar do"). Returns true if cart had items & triggered. */
  onVoiceCompleteSale?: () => boolean;
}) {
  const isUr = lang === 'ur';
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const recognitionRef = useRef<{ stop: () => void; abort?: () => void } | null>(null);
  const keepListeningRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emptyRestartCountRef = useRef(0);
  const fatalVoiceErrorRef = useRef(false);
  const processedResultIdxRef = useRef(0);
  const localProductsRef = useRef(localProducts);
  const onChangeRef = useRef(onChange);
  const onSelectProductRef = useRef(onSelectProduct);
  const onVoiceCompleteSaleRef = useRef(onVoiceCompleteSale);
  const isUrRef = useRef(isUr);
  localProductsRef.current = localProducts;
  onChangeRef.current = onChange;
  onSelectProductRef.current = onSelectProduct;
  onVoiceCompleteSaleRef.current = onVoiceCompleteSale;
  isUrRef.current = isUr;

  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<SafeSearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');
  const [voiceTone, setVoiceTone] = useState<'warn' | 'ok'>('warn');

  function stopVoiceSearch() {
    keepListeningRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setListening(false);
  }

  // Clean up active mic session on unmount
  useEffect(() => {
    return () => {
      keepListeningRef.current = false;
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = null;
      }
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  function flashVoiceMsg(msg: string, tone: 'warn' | 'ok' = 'warn') {
    setVoiceTone(tone);
    setVoiceMsg(msg);
    setTimeout(() => setVoiceMsg((cur) => (cur === msg ? '' : cur)), 3200);
  }

  function startVoiceSession() {
    if (typeof window === 'undefined') return;
    if (!navigator.onLine) {
      stopVoiceSearch();
      flashVoiceMsg(
        isUrRef.current
          ? 'آواز سے سرچ کے لیے انٹرنیٹ ضروری ہے — ٹائپنگ سرچ آف لائن چلتی ہے!'
          : 'Voice search needs internet (typing search still works offline).'
      );
      return;
    }

    type SpeechRecInstance = {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      continuous: boolean;
      onstart: (() => void) | null;
      onresult:
        | ((e: {
            resultIndex: number;
            results: ArrayLike<
              ArrayLike<{ transcript: string }> & { isFinal?: boolean }
            >;
          }) => void)
        | null;
      onerror: ((e: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
      abort: () => void;
    };

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };

    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      stopVoiceSearch();
      flashVoiceMsg(
        isUrRef.current
          ? 'یہ براؤزر وائس سرچ سپورٹ نہیں کرتا — Chrome یا Edge استعمال کریں۔'
          : 'Voice search is not supported in this browser. Use Chrome or Edge.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = isUrRef.current ? 'ur-PK' : 'en-PK';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = true;
      processedResultIdxRef.current = 0;

      rec.onstart = () => {
        setListening(true);
      };

      rec.onresult = (event) => {
        emptyRestartCountRef.current = 0;
        const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
        const startIdx = Math.max(event.resultIndex ?? 0, processedResultIdxRef.current);
        let interimText = '';

        for (let i = startIdx; i < event.results.length; i++) {
          const result = event.results[i];
          const raw = result[0]?.transcript || '';
          const cleaned = raw.trim().replace(/[.,!?۔]+$/, '');
          if (!cleaned) continue;

          if (result.isFinal) {
            processedResultIdxRef.current = i + 1;
            const q = norm(cleaned);

            // Voice command: complete sale (English / Roman Urdu / Urdu)
            const isCompleteSaleCmd =
              /^(?:please\s+)?(?:complete\s+(?:the\s+)?sale|complete\s+(?:the\s+)?bill|finish\s+(?:the\s+)?sale|sale\s+complete|sale\s+k(?:a)?r\s*do|bill\s+bana\s*do|sell\s+all|checkout|سیل\s*کر\s*دو|سیل\s*کردو|سیل\s*مکمل|مکمل\s*سیل|بل\s*بنا\s*دو)$/.test(
                q
              );
            if (isCompleteSaleCmd && onVoiceCompleteSaleRef.current) {
              const triggered = onVoiceCompleteSaleRef.current();
              onChangeRef.current('');
              setOpen(false);
              setActiveIndex(0);
              if (triggered) {
                stopVoiceSearch();
                flashVoiceMsg(
                  isUrRef.current
                    ? 'سیل مکمل کی جا رہی ہے...'
                    : 'Completing sale...',
                  'ok'
                );
              } else {
                flashVoiceMsg(
                  isUrRef.current
                    ? 'کارٹ خالی ہے — پہلے کوئی پروڈکٹ بول کر شامل کریں۔'
                    : 'Cart is empty — speak a product name first.'
                );
              }
              continue;
            }

            const list = localProductsRef.current;

            if (list && list.length > 0) {
              const matches = list.filter(
                (p) =>
                  p.id.toLowerCase().includes(q) ||
                  norm(p.nameEn).includes(q) ||
                  (p.nameUr ? norm(p.nameUr).includes(q) : false)
              );
              const inStock = matches.filter((p) => p.currentStock > 0);
              const exactInStock = inStock.find(
                (p) => norm(p.nameEn) === q || (p.nameUr ? norm(p.nameUr) === q : false)
              );
              const autoPick = exactInStock || (inStock.length === 1 ? inStock[0] : null);

              if (autoPick) {
                // Found unique/exact product: auto-add to Cart, CLEAR search box, keep mic ON!
                onSelectProductRef.current({
                  id: autoPick.id,
                  nameEn: autoPick.nameEn,
                  nameUr: autoPick.nameUr,
                  unit: autoPick.unit,
                  sellingRate: autoPick.sellingRate,
                  currentStock: autoPick.currentStock,
                });
                onChangeRef.current('');
                setOpen(false);
                setActiveIndex(0);
                flashVoiceMsg(
                  isUrRef.current
                    ? `شامل ہو گیا: ${autoPick.nameEn} — اگلا پروڈکٹ بولیں`
                    : `Added: ${autoPick.nameEn} — speak next item`,
                  'ok'
                );
              } else if (inStock.length > 1) {
                // Multiple matches: show dropdown so user can pick (mic stays ON)
                onChangeRef.current(cleaned);
                setOpen(true);
                flashVoiceMsg(
                  isUrRef.current
                    ? `${inStock.length} پروڈکٹس ملے — صحیح منتخب کریں`
                    : `${inStock.length} matches found — pick one`
                );
              } else if (matches.length > 0) {
                // Out of stock: clear box so user can immediately speak next item
                onChangeRef.current('');
                setOpen(false);
                flashVoiceMsg(
                  isUrRef.current
                    ? `اسٹاک ختم: ${matches[0].nameEn} — اگلا بولیں`
                    : `Out of stock: ${matches[0].nameEn} — speak next`
                );
              } else {
                // Not found: clear box so user doesn't have to clear manually
                onChangeRef.current('');
                setOpen(false);
                flashVoiceMsg(
                  isUrRef.current
                    ? `نہیں ملا: "${cleaned}" — دوبارہ بولیں`
                    : `Not found: "${cleaned}" — speak again`
                );
              }
            } else {
              onChangeRef.current(cleaned);
              setOpen(true);
            }
          } else {
            interimText = cleaned;
          }
        }

        if (interimText) {
          onChangeRef.current(interimText);
          setOpen(true);
        }
      };

      rec.onerror = (event) => {
        const code = event?.error || '';
        if (
          code === 'not-allowed' ||
          code === 'service-not-allowed' ||
          code === 'audio-capture'
        ) {
          fatalVoiceErrorRef.current = true;
          stopVoiceSearch();
          flashVoiceMsg(
            isUrRef.current
              ? 'مائیکروفون کی اجازت دیں (Browser Address Bar سے Allow کریں)۔'
              : 'Microphone permission denied. Allow mic in browser settings.'
          );
        } else if (code === 'network') {
          fatalVoiceErrorRef.current = true;
          stopVoiceSearch();
          flashVoiceMsg(
            isUrRef.current
              ? 'انٹرنیٹ مسئلہ — وائس سرچ ابھی نہیں چل سکی۔'
              : 'Network error — voice search requires internet.'
          );
        } else if (code === 'no-speech' && !keepListeningRef.current) {
          flashVoiceMsg(
            isUrRef.current
              ? 'کوئی آواز سنائی نہیں دی — دوبارہ بولیں۔'
              : 'No speech detected. Try again.'
          );
        }
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (
          keepListeningRef.current &&
          !fatalVoiceErrorRef.current &&
          typeof navigator !== 'undefined' &&
          navigator.onLine &&
          emptyRestartCountRef.current < 15
        ) {
          emptyRestartCountRef.current += 1;
          restartTimerRef.current = setTimeout(() => {
            if (keepListeningRef.current) {
              startVoiceSession();
            }
          }, 180);
          return;
        }
        keepListeningRef.current = false;
        setListening(false);
        setTimeout(() => inputRef?.current?.focus(), 0);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      stopVoiceSearch();
      flashVoiceMsg(
        isUrRef.current ? 'مائیکروفون شروع نہیں ہو سکا۔' : 'Could not start microphone.'
      );
    }
  }

  function handleVoiceSearch() {
    if (listening || keepListeningRef.current) {
      stopVoiceSearch();
      return;
    }
    fatalVoiceErrorRef.current = false;
    emptyRestartCountRef.current = 0;
    keepListeningRef.current = true;
    setVoiceMsg('');
    setOpen(true);
    startVoiceSession();
  }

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
              stopVoiceSearch();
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
            listening
              ? isUr
                ? 'سن رہا ہوں... پروڈکٹ کا نام بولیں'
                : 'Listening... speak product name'
              : isUr
                ? 'پروڈکٹ نام یا ID سے سرچ / منتخب کریں...'
                : 'Search & select product by name or ID...'
          }
          dir={isUr ? 'rtl' : 'ltr'}
          className={`shop-search-input w-full pl-10 pr-24 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none transition ${
            listening ? 'ring-2 ring-rose-400 border-rose-400' : ''
          } ${isUr ? 'font-urdu' : ''}`}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1">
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
            onClick={handleVoiceSearch}
            aria-label={listening ? 'Stop voice search' : 'Voice search'}
            title={
              listening
                ? isUr
                  ? 'سننا بند کریں'
                  : 'Stop listening'
                : isUr
                  ? 'بول کر سرچ کریں (انٹرنیٹ ضروری)'
                  : 'Speak to search (needs internet)'
            }
            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer transition ${
              listening
                ? 'bg-rose-500 text-white animate-pulse shadow-sm'
                : 'text-[#0F4C81] hover:bg-sky-100'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>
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

      {voiceMsg && (
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className={`absolute left-0 right-0 mt-1 px-3 py-1.5 rounded-lg border text-[11px] font-bold shadow-sm z-[55] ${
            voiceTone === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          {voiceMsg}
        </div>
      )}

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
  todayIso,
  currency,
  lang,
  cart,
  showKhataTab = true,
  onCartChange,
  onCloseCart,
  onFocusSearch,
  onSalePrinted,
  checkoutTriggerRef,
}: {
  shopId: string;
  shopName: string;
  shopSubtitle: string;
  date: string;
  todayIso: string;
  currency: string;
  lang: Lang;
  cart: PosCartItem[];
  showKhataTab?: boolean;
  onCartChange: (next: PosCartItem[]) => void;
  onCloseCart: () => void;
  onFocusSearch?: () => void;
  onSalePrinted: (
    receipt: CustomerReceiptData,
    count: number,
    isCredit: boolean,
    shouldPrint: boolean,
    saleDate: string
  ) => void;
  checkoutTriggerRef?: React.MutableRefObject<(() => void) | null>;
}) {
  const isUr = lang === 'ur';
  const maxDateIso = todayIso || date;
  const [saleDate, setSaleDate] = useState<string>(maxDateIso);
  const [isCredit, setIsCredit] = useState(false);
  const [note, setNote] = useState('');
  const [cashReceived, setCashReceived] = useState('');
  const [printReceipt, setPrintReceipt] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const cartRootRef = useRef<HTMLDivElement | null>(null);
  const latestCheckoutRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!showKhataTab && isCredit) {
      setIsCredit(false);
    }
  }, [showKhataTab, isCredit]);

  // Global Enter shortcut when Cart is open (works even after clicking anywhere on Cart background!)
  // Skips when user is typing in Search combobox, pressing a button/link, or inside another modal.
  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
      if (cart.length === 0 || submitting) return;

      const active = document.activeElement as HTMLElement | null;
      if (active) {
        if (active.getAttribute('role') === 'combobox') return;
        if (active.tagName === 'BUTTON' || active.tagName === 'A' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT') return;
        // If focus is inside some other modal/overlay outside the cart, ignore
        if (active !== document.body && cartRootRef.current && !cartRootRef.current.contains(active)) {
          return;
        }
      }

      e.preventDefault();
      latestCheckoutRef.current();
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [cart.length, submitting]);

  function updateQty(productId: string, nextQty: number) {
    setError('');
    const target = cart.find((c) => c.productId === productId);
    if (!target) return;
    if (nextQty <= 0) {
      onCartChange(cart.filter((c) => c.productId !== productId));
      return;
    }
    const cleanQty = Math.round((nextQty + Number.EPSILON) * 1000) / 1000;
    if (cleanQty > target.maxStock) {
      setError(
        isUr
          ? `زیادہ سے زیادہ ${formatQty(target.maxStock)} ${target.unit} موجود ہے۔`
          : `Max available for "${target.nameEn}": ${formatQty(target.maxStock)} ${target.unit}.`
      );
      return;
    }
    onCartChange(
      cart.map((c) =>
        c.productId === productId
          ? { ...c, quantity: cleanQty, mode: 'qty', amountInput: '' }
          : c
      )
    );
  }

  function updateMode(productId: string, mode: 'qty' | 'amount') {
    setError('');
    onCartChange(
      cart.map((c) => {
        if (c.productId !== productId) return c;
        if (mode === 'amount') {
          const initialAmt = round2(c.quantity * c.sellingRate);
          return {
            ...c,
            mode: 'amount',
            amountInput: initialAmt > 0 ? String(initialAmt) : '',
          };
        }
        return { ...c, mode: 'qty', amountInput: '' };
      })
    );
  }

  function updateAmount(productId: string, rawVal: string) {
    setError('');
    const target = cart.find((c) => c.productId === productId);
    if (!target) return;
    const amt = Number(rawVal || 0);
    if (rawVal !== '' && target.sellingRate > 0) {
      const calcQty = Math.round(((amt / target.sellingRate) + Number.EPSILON) * 1000) / 1000;
      if (calcQty > target.maxStock) {
        const maxAmt = round2(target.maxStock * target.sellingRate);
        setError(
          isUr
            ? `زیادہ سے زیادہ رقم ${currency} ${formatNum(maxAmt)} (${formatQty(target.maxStock)} ${target.unit}) ہے۔`
            : `Max amount for "${target.nameEn}": ${currency} ${formatNum(maxAmt)} (${formatQty(target.maxStock)} ${target.unit}).`
        );
      }
      onCartChange(
        cart.map((c) =>
          c.productId === productId
            ? { ...c, mode: 'amount', amountInput: rawVal, quantity: Math.max(0, calcQty) }
            : c
        )
      );
      return;
    }
    onCartChange(
      cart.map((c) =>
        c.productId === productId ? { ...c, mode: 'amount', amountInput: rawVal, quantity: 0 } : c
      )
    );
  }

  function updateRate(productId: string, nextRate: number) {
    if (Number.isNaN(nextRate) || nextRate < 0) return;
    onCartChange(
      cart.map((c) => {
        if (c.productId !== productId) return c;
        if (c.mode === 'amount' && c.amountInput && nextRate > 0) {
          const calcQty =
            Math.round(((Number(c.amountInput) / nextRate) + Number.EPSILON) * 1000) / 1000;
          return { ...c, sellingRate: nextRate, quantity: Math.max(0, calcQty) };
        }
        return { ...c, sellingRate: nextRate };
      })
    );
  }

  function removeItem(productId: string) {
    onCartChange(cart.filter((c) => c.productId !== productId));
  }

  function getLineTotal(item: PosCartItem): number {
    if (item.mode === 'amount') {
      return round2(Number(item.amountInput || 0));
    }
    return round2(item.quantity * item.sellingRate);
  }

  const grandTotal = round2(
    cart.reduce((sum, item) => sum + getLineTotal(item), 0)
  );

  async function handleCheckout() {
    if (cart.length === 0 || submitting) return;
    setError('');
    for (const item of cart) {
      if (item.quantity <= 0) {
        setError(
          isUr
            ? `"${item.nameEn}" کی مقدار یا رقم درج کریں۔`
            : `Enter a valid qty or amount for "${item.nameEn}".`
        );
        return;
      }
      if (item.quantity > item.maxStock) {
        setError(
          isUr
            ? `"${item.nameEn}" کا اسٹاک کم ہے (زیادہ سے زیادہ ${formatQty(item.maxStock)} ${item.unit})۔`
            : `Not enough stock for "${item.nameEn}" (max ${formatQty(item.maxStock)} ${item.unit}).`
        );
        return;
      }
    }

    // Never allow future dates (only past or current date)
    const effectiveSaleDate = saleDate && saleDate <= maxDateIso ? saleDate : maxDateIso;

    setSubmitting(true);

    const completedItems: CustomerReceiptData['items'] = [];
    const txnId = generateTxnId(effectiveSaleDate);

    try {
      for (const item of cart) {
        const isAmt = item.mode === 'amount';
        const lineTotal = getLineTotal(item);
        const bodyPayload = isAmt
          ? {
              tenantId: shopId,
              productId: item.productId,
              amount: lineTotal,
              sellingRate: item.sellingRate,
              date: effectiveSaleDate,
              isCredit,
              transactionId: txnId,
              notes: note.trim() || undefined,
            }
          : {
              tenantId: shopId,
              productId: item.productId,
              quantity: item.quantity,
              sellingRate: item.sellingRate,
              date: effectiveSaleDate,
              isCredit,
              transactionId: txnId,
              notes: note.trim() || undefined,
            };

        const res = await shopFetch(
          shopId,
          `/api/shop/sales?tenantId=${encodeURIComponent(shopId)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload),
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
          lineTotal,
        });
      }

      if (completedItems.length === 0) return;

      const receiptTotal = round2(completedItems.reduce((s, i) => s + i.lineTotal, 0));
      const now = new Date();
      const saleDt = new Date(`${effectiveSaleDate}T00:00:00Z`);
      const formattedSaleDate = saleDt.toLocaleDateString('en-PK', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      });
      const dateTimeLabel =
        effectiveSaleDate === maxDateIso
          ? `${formattedSaleDate}, ${now.toLocaleTimeString('en-PK', {
              hour: '2-digit',
              minute: '2-digit',
            })}`
          : formattedSaleDate;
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
      setCashReceived('');
      setSaleDate(maxDateIso);
      onSalePrinted(receipt, completedItems.length, isCredit, printReceipt, effectiveSaleDate);
    } finally {
      setSubmitting(false);
    }
  }

  latestCheckoutRef.current = () => {
    void handleCheckout();
  };

  useEffect(() => {
    if (!checkoutTriggerRef) return;
    checkoutTriggerRef.current = () => {
      latestCheckoutRef.current();
    };
    return () => {
      checkoutTriggerRef.current = null;
    };
  }, [checkoutTriggerRef]);

  const totalPieces = Math.round(
    (cart.reduce((sum, item) => sum + item.quantity, 0) + Number.EPSILON) * 1000
  ) / 1000;
  const cashReceivedNum = cashReceived === '' ? null : Number(cashReceived);
  const changeToReturn =
    !isCredit && cashReceivedNum !== null && Number.isFinite(cashReceivedNum)
      ? round2(cashReceivedNum - grandTotal)
      : null;

  return (
    <div
      ref={cartRootRef}
      tabIndex={-1}
      dir={isUr ? 'rtl' : 'ltr'}
      className="h-full bg-white rounded-none sm:rounded-tl-2xl overflow-hidden border-l-2 border-t-2 border-[#0b233a]/25 shadow-[-20px_0_50px_-14px_rgba(10,37,64,0.38)] flex flex-col focus:outline-none"
    >
      {/* 1. HEADER BAR (Pinned Top — includes Past/Current Sale Date Picker, NO future dates) */}
      <div className="shrink-0 bg-[#0b233a] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <ShoppingBag className="w-5 h-5 text-[#ffce44] shrink-0" />
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h2 className={`text-base sm:text-lg font-black tracking-tight leading-none ${isUr ? 'font-urdu text-xl' : ''}`}>
              {isUr ? 'موجودہ سیل' : 'Current Sale'}
            </h2>
            <span className="text-white/30 font-light hidden sm:inline">|</span>
            <span className={`text-xs font-semibold text-sky-100/90 ${isUr ? 'font-urdu' : ''}`}>
              {isUr
                ? `${cart.length} آئٹم • کل مقدار: ${formatQty(totalPieces)}`
                : `${cart.length} ${cart.length === 1 ? 'Item' : 'Items'} • Quantity: ${formatQty(totalPieces)}`}
            </span>
            <label
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer transition ${
                saleDate !== maxDateIso
                  ? 'bg-amber-400/20 border-amber-300/70 text-amber-200'
                  : 'bg-white/10 border-white/25 text-sky-100 hover:bg-white/20'
              }`}
              title={
                isUr
                  ? 'فروخت کی تاریخ (صرف آج یا پرانی تاریخ)'
                  : 'Sale date (today or past date only)'
              }
            >
              <span className={isUr ? 'font-urdu' : ''}>{isUr ? 'تاریخ:' : 'Date:'}</span>
              <input
                type="date"
                value={saleDate}
                max={maxDateIso}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    setSaleDate(maxDateIso);
                    return;
                  }
                  if (val > maxDateIso) {
                    setSaleDate(maxDateIso);
                    return;
                  }
                  setSaleDate(val);
                }}
                aria-label={isUr ? 'فروخت کی تاریخ تبدیل کریں' : 'Change sale date'}
                className="bg-transparent text-white font-bold focus:outline-none cursor-pointer [color-scheme:dark] text-[11px]"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onCartChange([]);
                setCashReceived('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer transition shadow-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className={isUr ? 'font-urdu' : ''}>{isUr ? 'سب صاف' : 'Clear All'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCloseCart}
            className="inline-flex items-center justify-center rounded-lg hover:bg-white/15 p-1.5 cursor-pointer transition text-white"
            title={isUr ? 'بند کریں (ESC)' : 'Close (ESC)'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="shrink-0 mx-3 mt-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-xs font-bold leading-snug">
          {error}
        </div>
      )}

      {/* 2. SIMPLE, CLEAN HORIZONTAL TABLE (Item | Quantity / Amount | Rate | Action) */}
      <div className="flex-1 min-h-0 overflow-auto bg-white">
        <table className="w-full border-collapse min-w-[540px]">
          <thead className="sticky top-0 z-10 bg-[#f1f5f9] border-b border-slate-200 text-[#0f2942] text-xs font-extrabold">
            <tr>
              <th className={`py-2.5 px-3 ${isUr ? 'text-right' : 'text-left'}`}>
                {isUr ? 'آئٹم' : 'Item'}
              </th>
              <th className="py-2.5 px-2 text-center w-[325px]">
                {isUr ? 'مقدار / رقم' : 'Quantity / Amount'}
              </th>
              <th className="py-2.5 px-2 text-center w-[100px]">
                {isUr ? 'ریٹ' : 'Rate'}
              </th>
              <th className="py-2.5 px-2.5 text-center w-[64px]">
                {isUr ? 'ہٹائیں' : 'Action'}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {cart.map((item, idx) => {
              const isAmt = item.mode === 'amount';
              const subUnit = formatSubUnit(item.quantity, item.unit);
              const unitLower = item.unit.toLowerCase();
              const quickFractions =
                unitLower === 'kg'
                  ? [
                      { label: '250g', val: 0.25 },
                      { label: '500g', val: 0.5 },
                      { label: '750g', val: 0.75 },
                      { label: '1kg', val: 1 },
                    ]
                  : unitLower === 'litre'
                    ? [
                        { label: '250ml', val: 0.25 },
                        { label: '500ml', val: 0.5 },
                        { label: '1L', val: 1 },
                      ]
                    : null;

              return (
                <tr key={item.productId} className="hover:bg-sky-50/45 transition-colors">
                  {/* ITEM NAME */}
                  <td className="py-2.5 px-3 align-middle">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-[#e6effa] text-[#0F4C81] text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-extrabold text-[#0b233a] leading-snug break-words">
                          {item.nameEn}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {item.nameUr && (
                            <span className="font-urdu text-[11.5px] font-semibold text-[#1e4a7a]">
                              {item.nameUr}
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-slate-400">
                            ({item.unit})
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* QTY / AMOUNT (simple single-row bigger buttons + stepper) */}
                  <td className="py-2.5 px-2 align-middle">
                    <div className="flex flex-col items-center gap-1">
                      <div className="inline-flex items-center gap-2">
                        {/* Bigger, easy-to-click Quantity | Amount toggle */}
                        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateMode(item.productId, 'qty')}
                            className={`px-2.5 h-7 rounded-md text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap ${
                              !isAmt
                                ? 'bg-[#0F4C81] text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {isUr ? 'مقدار' : 'Quantity'}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateMode(item.productId, 'amount')}
                            className={`px-2.5 h-7 rounded-md text-[11px] font-extrabold cursor-pointer transition whitespace-nowrap ${
                              isAmt
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {isUr ? 'رقم' : 'Amount'}
                          </button>
                        </div>

                        {isAmt ? (
                          <div className="relative w-[124px]">
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={item.amountInput ?? ''}
                              onChange={(e) => updateAmount(item.productId, e.target.value)}
                              placeholder={isUr ? 'رقم' : 'Amount'}
                              className="w-full h-8 px-2.5 pr-8 rounded-lg border border-emerald-400 bg-emerald-50/50 text-xs font-black text-center text-slate-900 focus:outline-none focus:border-emerald-600"
                            />
                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-extrabold text-emerald-700 pointer-events-none">
                              {currency}
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden shadow-2xs">
                            <button
                              type="button"
                              onClick={() =>
                                updateQty(
                                  item.productId,
                                  unitLower === 'kg' || unitLower === 'litre'
                                    ? item.quantity <= 1
                                      ? item.quantity - 0.25
                                      : item.quantity - 1
                                    : item.quantity - 1
                                )
                              }
                              className="w-8 h-8 flex items-center justify-center text-[#0F4C81] hover:bg-sky-50 cursor-pointer transition"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min="0.001"
                              step="any"
                              value={item.quantity}
                              onChange={(e) => updateQty(item.productId, Number(e.target.value))}
                              className="w-12 h-8 text-center text-sm font-black text-slate-900 bg-white outline-none border-x border-slate-100"
                            />
                            <button
                              type="button"
                              onClick={() => updateQty(item.productId, item.quantity + 1)}
                              className="w-8 h-8 flex items-center justify-center text-[#0F4C81] hover:bg-sky-50 cursor-pointer transition"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Subtle sub-line only for kg/litre grams or amount conversion */}
                      {(subUnit || isAmt || quickFractions) && (
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          {!isAmt &&
                            quickFractions?.map((chip) => (
                              <button
                                key={chip.label}
                                type="button"
                                onClick={() => updateQty(item.productId, chip.val)}
                                className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border cursor-pointer transition ${
                                  Math.abs(item.quantity - chip.val) < 0.001
                                    ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
                                }`}
                              >
                                {chip.label}
                              </button>
                            ))}
                          {isAmt && (
                            <span className="text-[9.5px] font-bold text-[#0F4C81] bg-sky-50 border border-sky-200 rounded px-1.5 py-0.5">
                              {formatQty(item.quantity)} {item.unit}
                              {subUnit ? ` (${subUnit})` : ''}
                            </span>
                          )}
                          {!isAmt && subUnit && !quickFractions && (
                            <span className="text-[9.5px] font-bold text-[#0F4C81] bg-sky-50 border border-sky-200 rounded px-1.5 py-0.5">
                              {subUnit}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* RATE (simple clean editable input) */}
                  <td className="py-2.5 px-2 text-center align-middle whitespace-nowrap">
                    <div className="inline-flex items-center justify-center gap-0.5 text-xs font-semibold text-slate-700" dir="ltr">
                      <span className="text-[10.5px] text-slate-500">{currency}</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.sellingRate}
                        onChange={(e) => updateRate(item.productId, Number(e.target.value))}
                        className="w-16 h-8 px-1 rounded-md border border-transparent hover:border-slate-300 focus:border-[#0F4C81] focus:bg-white bg-transparent text-xs sm:text-[13px] font-bold text-center text-slate-800 outline-none transition"
                      />
                    </div>
                  </td>

                  {/* DELETE ACTION */}
                  <td className="py-2 px-2.5 text-center align-middle">
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-600 cursor-pointer transition"
                      title={isUr ? 'ہٹائیں' : 'Remove item'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 3. SUMMARY STRIP + PAYMENT + PRINT (Pinned Bottom — NEVER clipped!) */}
      <div className="shrink-0 bg-white border-t border-slate-200 px-3.5 py-2.5 space-y-2.5">
        {/* Neat Horizontal Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden pl-3">
          <div className="flex flex-wrap items-center gap-3 py-1.5 text-xs font-bold text-slate-700">
            <span className="inline-flex items-center gap-1">
              <span className="text-[#0F4C81]">●</span>
              {cart.length} {isUr ? 'آئٹم' : cart.length === 1 ? 'Item' : 'Items'}
            </span>
            <span className="text-slate-300">|</span>
            <span>
              {formatQty(totalPieces)} {isUr ? 'مقدار' : 'Quantity'}
            </span>
            <span className="text-slate-300">|</span>
            <span>
              {isUr ? 'سب ٹوٹل:' : 'Sub Total:'}{' '}
              <strong className="text-[#0b233a]" dir="ltr">
                {currency} {formatNum(grandTotal)}
              </strong>
            </span>
            <span className="text-slate-300">|</span>
            <label
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border cursor-pointer select-none transition ${
                printReceipt
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-300 text-slate-500'
              }`}
              title={
                isUr
                  ? 'رسید پرنٹ آن/آف کریں'
                  : 'Turn receipt printing ON or OFF'
              }
            >
              <input
                type="checkbox"
                checked={printReceipt}
                onChange={(e) => setPrintReceipt(e.target.checked)}
                className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
              />
              <Printer className="w-3 h-3 shrink-0" />
              <span className={`text-[11px] font-extrabold ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'پرنٹ رسید' : 'Print'}
              </span>
            </label>
          </div>

          <div className="bg-[#0b233a] text-white px-4 py-2 flex items-center gap-2 ml-auto">
            <span className={`text-xs font-bold text-sky-100 ${isUr ? 'font-urdu' : ''}`}>
              {isUr ? 'گرینڈ ٹوٹل:' : 'Grand Total:'}
            </span>
            <span className="text-lg sm:text-xl font-black text-[#ffce44] whitespace-nowrap" dir="ltr">
              {currency} {formatNum(grandTotal)}
            </span>
          </div>
        </div>

        {/* Clean 2-Column Cash / Khata Toggle */}
        <div className={`grid gap-2 ${showKhataTab ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            onClick={() => setIsCredit(false)}
            className={`h-10 px-3 rounded-xl border-2 inline-flex items-center justify-center gap-2 text-sm font-extrabold cursor-pointer transition ${
              !isCredit
                ? 'bg-[#0b426b] border-[#0b426b] text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Banknote className="w-4 h-4 shrink-0" />
            <span className={isUr ? 'font-urdu' : ''}>{isUr ? 'نقد (Cash)' : 'Cash'}</span>
          </button>
          {showKhataTab && (
            <button
              type="button"
              onClick={() => setIsCredit(true)}
              className={`h-10 px-3 rounded-xl border-2 inline-flex items-center justify-center gap-2 text-sm font-extrabold cursor-pointer transition ${
                isCredit
                  ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <BookText className="w-4 h-4 shrink-0" />
              <span className={isUr ? 'font-urdu' : ''}>{isUr ? 'ادھار / کھاتہ' : 'Khata'}</span>
            </button>
          )}
        </div>

        {/* Bottom Action Row: Cash Received | Change Due | Complete Sale & Print */}
        {isCredit ? (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isUr ? 'گاہک کا نام یا نوٹ (اختیاری)...' : 'Customer name or note (optional)...'}
              className="flex-1 h-11 px-3.5 rounded-xl border-2 border-amber-300 bg-amber-50 text-sm font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={handleCheckout}
              className={`h-11 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-black shadow-md inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ${
                isUr ? 'font-urdu text-base' : ''
              }`}
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : printReceipt ? (
                <Printer className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {submitting
                  ? isUr
                    ? 'محفوظ ہو رہا ہے...'
                    : 'Saving...'
                  : isUr
                    ? 'کھاتہ محفوظ'
                    : 'Save Khata'}
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4">
              <label className={`block text-[11px] font-bold text-slate-600 mb-1 ${isUr ? 'font-urdu text-xs' : ''}`}>
                {isUr ? `وصول نقد (${currency})` : `Cash Received (${currency})`}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                placeholder={isUr ? 'رقم درج کریں...' : 'Enter amount...'}
                className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:border-[#0F4C81]"
              />
            </div>

            <div
              className={`sm:col-span-3 h-11 rounded-xl border px-3 flex flex-col justify-center leading-tight ${
                changeToReturn !== null && changeToReturn < 0
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-[#e6f9ed] border-[#b7ebc9] text-[#0b6b3a]'
              }`}
            >
              <span className={`text-[10px] font-bold ${isUr ? 'font-urdu' : ''}`}>
                {changeToReturn !== null && changeToReturn < 0
                  ? isUr
                    ? 'کم رقم:'
                    : 'Short:'
                  : isUr
                    ? 'بقایا واپس:'
                    : 'Change Due:'}
              </span>
              <span className="text-sm sm:text-base font-black whitespace-nowrap" dir="ltr">
                {currency} {formatNum(changeToReturn === null ? 0 : Math.abs(changeToReturn))}
              </span>
            </div>

            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={handleCheckout}
              className={`sm:col-span-5 h-11 px-4 rounded-xl bg-[#00a651] hover:bg-[#008f45] text-white text-sm font-black shadow-md inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed ${
                isUr ? 'font-urdu text-base' : ''
              }`}
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : printReceipt ? (
                <Printer className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {submitting
                  ? isUr
                    ? 'محفوظ ہو رہا ہے...'
                    : 'Saving...'
                  : isUr
                    ? 'سیل مکمل'
                    : 'Complete Sale'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
