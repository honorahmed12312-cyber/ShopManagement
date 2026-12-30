'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Wallet,
  X,
  ArrowDownRight,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import { formatNum, round2 } from '@/lib/format';
import type { Lang } from './lang';

interface GalaSavedState {
  openingCash: string;
  cashTakenOut: string;
  actualCash: string;
}

function getStorageKey(shopId: string, date: string): string {
  return `shop_gala_${shopId}_${date}`;
}

export function GalaModal({
  shopId,
  shopName,
  date,
  dateLabel,
  currency,
  productSale,
  khataPayments,
  totalPayment,
  expenses,
  vendorPaid,
  udhaarSales,
  lang = 'en',
  onClose,
}: {
  shopId: string;
  shopName: string;
  date: string;
  dateLabel: string;
  currency: string;
  productSale: number;
  khataPayments: number;
  totalPayment: number;
  expenses: number;
  vendorPaid: number;
  udhaarSales: number;
  lang?: Lang;
  onClose: () => void;
}) {
  const isUr = lang === 'ur';
  const [openingCash, setOpeningCash] = useState('');
  const [cashTakenOut, setCashTakenOut] = useState('');
  const [actualCash, setActualCash] = useState('');
  const [loaded, setLoaded] = useState(false);

  // Load saved daily drawer numbers (works 100% online & offline)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(getStorageKey(shopId, date));
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GalaSavedState>;
        setOpeningCash(typeof parsed.openingCash === 'string' ? parsed.openingCash : '');
        setCashTakenOut(typeof parsed.cashTakenOut === 'string' ? parsed.cashTakenOut : '');
        setActualCash(typeof parsed.actualCash === 'string' ? parsed.actualCash : '');
      } else {
        setOpeningCash('');
        setCashTakenOut('');
        setActualCash('');
      }
    } catch {
      // ignore storage errors
    } finally {
      setLoaded(true);
    }
  }, [shopId, date]);

  // Persist changes locally for this shop + date
  useEffect(() => {
    if (!loaded) return;
    try {
      const payload: GalaSavedState = { openingCash, cashTakenOut, actualCash };
      window.localStorage.setItem(getStorageKey(shopId, date), JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [loaded, shopId, date, openingCash, cashTakenOut, actualCash]);

  const openingNum = Number(openingCash || 0);
  const takenOutNum = Number(cashTakenOut || 0);
  const hasActual = actualCash.trim() !== '';
  const actualNum = hasActual ? Number(actualCash || 0) : 0;

  const safeOpening = Number.isFinite(openingNum) && openingNum >= 0 ? openingNum : 0;
  const safeTakenOut = Number.isFinite(takenOutNum) && takenOutNum >= 0 ? takenOutNum : 0;
  const safeActual = Number.isFinite(actualNum) && actualNum >= 0 ? actualNum : 0;

  // Expected cash inside drawer (Opening + Total Payment received - Expenses - Vendor Paid - Taken Out)
  const expectedInGala = round2(
    safeOpening + totalPayment - expenses - vendorPaid - safeTakenOut
  );

  // Drawer reconciliation difference (Counted Actual - Expected)
  const drawerDiff = round2(safeActual - expectedInGala);

  // Direct subtraction requested by user: Total Payment − Gala Cash
  const paymentMinusGala = round2(totalPayment - safeActual);

  function handleReset() {
    setOpeningCash('');
    setCashTakenOut('');
    setActualCash('');
    try {
      window.localStorage.removeItem(getStorageKey(shopId, date));
    } catch {
      // ignore
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 no-print">
      <div
        className="w-full max-w-xl bg-white rounded-3xl shadow-[0_28px_70px_-15px_rgba(8,37,72,0.45)] border border-slate-200 overflow-hidden max-h-[94vh] flex flex-col"
        dir={isUr ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="glass-header text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className={`font-extrabold text-base sm:text-lg leading-tight truncate ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'گلہ / کیش حساب (Gala)' : 'Cash / Gala Check'}
              </h3>
              <p className="text-[11px] sm:text-xs text-sky-100/90 truncate">
                {shopName} • {dateLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              title={isUr ? 'آج کا حساب ری سیٹ کریں' : 'Clear today inputs'}
              className="w-8 h-8 rounded-xl glass-pill-btn flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-xl glass-pill-btn flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* 1. Total Payment Summary Card (Top Highlight) */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0f2942] to-[#1a4a78] text-white p-4 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-bold text-sky-200 ${isUr ? 'font-urdu' : 'uppercase tracking-wider'}`}>
                {isUr ? 'آج کی کل پیمنٹ (Total Payment)' : 'Total Payment Today'}
              </span>
              <TrendingUp className="w-4 h-4 text-emerald-300 shrink-0" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight" dir="ltr">
              {currency} {formatNum(totalPayment)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-sky-100/90">
              <span className="px-2 py-0.5 rounded-full bg-white/15 font-semibold">
                {isUr ? 'سیل:' : 'Cash Sale:'} {currency} {formatNum(productSale)}
              </span>
              {khataPayments > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/25 text-emerald-100 font-semibold">
                  + {isUr ? 'کھاتہ وصولی:' : 'Khata Received:'} {currency} {formatNum(khataPayments)}
                </span>
              )}
              {udhaarSales > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-100 font-semibold">
                  {isUr ? 'ادھار (شامل نہیں):' : 'Udhaar (Not in Gala):'} {currency} {formatNum(udhaarSales)}
                </span>
              )}
            </div>
          </div>

          {/* 2. Simple Inputs Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-xs font-bold text-slate-700 mb-1 ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'صبح کا گلہ / کھلے پیسے (اختیاری)' : 'Opening Cash (Morning)'}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                placeholder="e.g. 5000"
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-sm font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30"
              />
            </div>

            <div>
              <label className={`block text-xs font-bold text-slate-700 mb-1 ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'گلے سے نکالے / آن لائن (اختیاری)' : 'Cash Taken Out / Online'}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={cashTakenOut}
                onChange={(e) => setCashTakenOut(e.target.value)}
                placeholder="e.g. 2000"
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-sm font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/30"
              />
            </div>
          </div>

          {/* 3. Auto Breakdown Ledger */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 divide-y divide-slate-200 text-xs sm:text-sm">
            <div className="px-4 py-2 flex items-center justify-between">
              <span className="font-semibold text-slate-600">
                {isUr ? 'کل پیمنٹ (سیل + وصولی)' : 'Total Payment (Sale + Recovery)'}
              </span>
              <span className="font-extrabold text-slate-900" dir="ltr">
                {currency} {formatNum(totalPayment)}
              </span>
            </div>
            {safeOpening > 0 && (
              <div className="px-4 py-2 flex items-center justify-between">
                <span className="font-semibold text-emerald-700">
                  + {isUr ? 'صبح کا گلہ' : 'Opening Cash'}
                </span>
                <span className="font-extrabold text-emerald-700" dir="ltr">
                  + {currency} {formatNum(safeOpening)}
                </span>
              </div>
            )}
            <div className="px-4 py-2 flex items-center justify-between">
              <span className="font-semibold text-rose-700">
                − {isUr ? 'آج کے اخراجات' : 'Today Expenses'}
              </span>
              <span className="font-extrabold text-rose-700" dir="ltr">
                − {currency} {formatNum(expenses)}
              </span>
            </div>
            {vendorPaid > 0 && (
              <div className="px-4 py-2 flex items-center justify-between">
                <span className="font-semibold text-indigo-700">
                  − {isUr ? 'وینڈر ادائیگی' : 'Vendor Cash Paid'}
                </span>
                <span className="font-extrabold text-indigo-700" dir="ltr">
                  − {currency} {formatNum(vendorPaid)}
                </span>
              </div>
            )}
            {safeTakenOut > 0 && (
              <div className="px-4 py-2 flex items-center justify-between">
                <span className="font-semibold text-amber-800">
                  − {isUr ? 'گلے سے نکالے / آن لائن' : 'Cash Taken Out / Online'}
                </span>
                <span className="font-extrabold text-amber-800" dir="ltr">
                  − {currency} {formatNum(safeTakenOut)}
                </span>
              </div>
            )}
            <div className="px-4 py-3 bg-emerald-50 flex items-center justify-between">
              <span className={`font-extrabold text-emerald-900 ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'گلے میں ہونا چاہیے:' : 'Expected Cash in Gala:'}
              </span>
              <span className="text-base sm:text-lg font-black text-emerald-800" dir="ltr">
                {currency} {formatNum(expectedInGala)}
              </span>
            </div>
          </div>

          {/* 4. Count Actual Gala Cash + Smart Minus Result */}
          <div className="rounded-2xl border-2 border-[#0F4C81]/30 bg-sky-50/70 p-4 space-y-3">
            <div>
              <label className={`block text-xs sm:text-sm font-extrabold text-[#0F4C81] mb-1.5 ${isUr ? 'font-urdu' : ''}`}>
                {isUr
                  ? 'اب گلے میں اصل کیش کتنا ہے؟ (گن کر لکھیں)'
                  : 'Actual Cash in Gala (Enter Counted Cash)'}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={actualCash}
                onChange={(e) => setActualCash(e.target.value)}
                placeholder={isUr ? 'مثلاً 15000' : `e.g. ${Math.max(0, Math.round(expectedInGala))}`}
                dir="ltr"
                className="w-full px-4 py-3 rounded-xl border-2 border-[#0F4C81]/35 bg-white text-lg font-black text-slate-900 focus:outline-none focus:border-[#0F4C81]"
              />
            </div>

            {hasActual && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Smart Total Payment − Gala Cash Card */}
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <div className={`text-[10.5px] font-bold text-slate-500 ${isUr ? 'font-urdu' : 'uppercase'}`}>
                    {isUr ? 'کل پیمنٹ − گلہ کیش' : 'Total Payment − Gala Cash'}
                  </div>
                  <div
                    className={`text-lg font-black mt-0.5 ${
                      paymentMinusGala > 0
                        ? 'text-indigo-700'
                        : paymentMinusGala < 0
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                    dir="ltr"
                  >
                    {currency} {formatNum(Math.abs(paymentMinusGala))}
                  </div>
                  <div className={`text-[10.5px] font-semibold text-slate-600 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                    {paymentMinusGala === 0
                      ? isUr
                        ? 'بالکل برابر!'
                        : 'Exactly equals Total Payment'
                      : paymentMinusGala > 0
                        ? isUr
                          ? 'پیمنٹ سے کم (خرچہ / آن لائن / نکالا گیا)'
                          : 'Remaining / Outside Gala'
                        : isUr
                          ? 'کل پیمنٹ سے زیادہ (صبح کا گلہ شامل)'
                          : 'Above Today Payment (Opening Cash)'}
                  </div>
                </div>

                {/* Expected vs Actual Drawer Status Card */}
                <div
                  className={`rounded-xl border p-3 ${
                    Math.abs(drawerDiff) < 0.01
                      ? 'bg-emerald-100/90 border-emerald-400 text-emerald-900'
                      : drawerDiff < 0
                        ? 'bg-rose-100/90 border-rose-400 text-rose-900'
                        : 'bg-sky-100/90 border-sky-400 text-sky-900'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase">
                    {Math.abs(drawerDiff) < 0.01 ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : drawerDiff < 0 ? (
                      <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className={isUr ? 'font-urdu' : ''}>
                      {Math.abs(drawerDiff) < 0.01
                        ? isUr
                          ? 'گلہ بالکل برابر ہے'
                          : 'Gala Matched'
                        : drawerDiff < 0
                          ? isUr
                            ? 'کیش کم ہے (Short)'
                            : 'Cash Short'
                          : isUr
                            ? 'کیش زیادہ ہے (Extra)'
                            : 'Cash Extra'}
                    </span>
                  </div>
                  <div className="text-lg font-black mt-0.5" dir="ltr">
                    {Math.abs(drawerDiff) < 0.01
                      ? `${currency} 0`
                      : `${drawerDiff > 0 ? '+' : '−'} ${currency} ${formatNum(Math.abs(drawerDiff))}`}
                  </div>
                  <div className={`text-[10.5px] font-semibold opacity-85 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                    {Math.abs(drawerDiff) < 0.01
                      ? isUr
                        ? 'کوئی فرق نہیں — حساب مکمل!'
                        : 'Zero mismatch — all good!'
                      : drawerDiff < 0
                        ? isUr
                          ? 'متوقع کیش سے اتنی رقم کم ہے'
                          : 'Less than expected drawer cash'
                        : isUr
                          ? 'متوقع کیش سے اتنی رقم زیادہ ہے'
                          : 'More than expected drawer cash'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Note */}
          <div className={`flex items-start gap-2 text-[11px] text-slate-600 bg-slate-100 rounded-xl px-3 py-2 ${isUr ? 'font-urdu' : ''}`}>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {isUr
                ? 'یہ صرف گلہ چیک کرنے کا حساب ہے — اس سے آپ کا منافع، سیل یا اسٹاک تبدیل نہیں ہوتا۔'
                : 'This is only a drawer check — your Profit, Sales, and Stock records stay untouched.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
