'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Store,
} from 'lucide-react';
import {
  SHOP_CATEGORY_PRESETS,
  getShopCategoryPreset,
  isPresetCategory,
} from '@/lib/shop-category-presets';

type Lang = 'en' | 'ur';

export default function RegisterPage() {
  const [lang, setLang] = useState<Lang>('en');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newShopName, setNewShopName] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('General Store');
  const [customCategory, setCustomCategory] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState<{
    email: string;
    fullName: string;
    shopName: string;
  } | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') {
      setLang(saved);
    }
    const params = new URLSearchParams(window.location.search);
    const presetCat = params.get('category')?.trim();
    if (presetCat) {
      if (isPresetCategory(presetCat)) {
        setCategory(presetCat);
      } else {
        setCategory('Other');
        setCustomCategory(presetCat);
      }
    }
  }, []);

  function switchLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  const isUr = lang === 'ur';

  const resolvedCategory =
    category === 'Other' ? customCategory.trim() || 'Other' : category;
  const activeCategoryPreset = getShopCategoryPreset(resolvedCategory);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          newShopName,
          city,
          category: resolvedCategory,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Registration failed');
        return;
      }

      setSubmitted({
        email: data.user?.email || email.trim().toLowerCase(),
        fullName: data.user?.fullName || fullName.trim(),
        shopName: data.user?.shopName || newShopName.trim(),
      });
    } catch {
      setError('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const langToggleLight = (
    <div className="inline-flex items-center rounded-full bg-white/50 border border-white/75 p-0.5 gap-0.5 shrink-0 shadow-xs">
      <button
        type="button"
        onClick={() => switchLang('en')}
        className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition ${
          lang === 'en'
            ? 'bg-[#111318] text-white shadow-xs'
            : 'text-[#1e222a] hover:text-black'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => switchLang('ur')}
        className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold font-urdu cursor-pointer transition ${
          lang === 'ur'
            ? 'bg-[#111318] text-white shadow-xs'
            : 'text-[#1e222a] hover:text-black'
        }`}
      >
        اردو
      </button>
    </div>
  );

  return (
    <main className="relative min-h-[100dvh] lg:h-[100dvh] w-full overflow-x-hidden lg:overflow-hidden flex items-center justify-center p-3 sm:p-5 lg:p-4 bg-[#1d2026]">
      {/* Matching Full-bleed Sunlit Penthouse Sunset Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src="/login-glass-bg.jpg"
          alt="Modern sunlit penthouse living room overlooking city hills at sunset"
          className="h-full w-full object-cover object-[55%_center] sm:object-center login-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/20 via-transparent to-stone-900/30" />
      </div>

      {/* Responsive Liquid-Glass Split Register Card — Zero scroll on laptops */}
      <div className="login-reveal liquid-glass-shell relative z-10 w-full max-w-[480px] sm:max-w-[580px] lg:max-w-[1020px] lg:max-h-[calc(100dvh-2rem)] rounded-[24px] sm:rounded-[30px] p-1.5 sm:p-2 grid grid-cols-1 lg:grid-cols-[0.84fr_1.16fr] gap-1.5 sm:gap-2 overflow-hidden">
        <div className="pointer-events-none absolute -top-28 -left-24 w-72 h-72 rounded-full bg-white/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-8 w-64 h-64 rounded-full bg-amber-100/25 blur-3xl" />

        {/* SHOWCASE PANEL (Below form on mobile/tablet, Left column on desktop) */}
        <section className="order-2 lg:order-1 liquid-glass-left relative z-10 rounded-[19px] sm:rounded-[24px] p-5 sm:p-6 lg:p-7 flex flex-col justify-between text-white min-w-0">
          {/* Desktop Brand Header */}
          <div className="hidden lg:flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 xl:w-9 xl:h-9 rounded-full bg-white text-[#121418] flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(0,0,0,0.3)] shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <span className="text-[14.5px] xl:text-[15px] font-bold tracking-tight text-white drop-shadow-sm truncate">
                Hisab Portal
              </span>
            </div>

            <div className="inline-flex items-center rounded-full liquid-glass-pill p-0.5 gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition ${
                  lang === 'en'
                    ? 'bg-white text-[#121418] shadow-sm'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLang('ur')}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold font-urdu cursor-pointer transition ${
                  lang === 'ur'
                    ? 'bg-white text-[#121418] shadow-sm'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                اردو
              </button>
            </div>
          </div>

          {/* Copy */}
          <div className="lg:mt-auto lg:pt-8 space-y-3.5" dir={isUr ? 'rtl' : 'ltr'}>
            <div className="space-y-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full liquid-glass-pill px-3 py-1 text-[11px] font-semibold text-white/95 shadow-sm ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                <span>{isUr ? 'نئی دکان رجسٹریشن' : 'Shop onboarding'}</span>
                <span aria-hidden="true">✨</span>
              </span>

              <h1
                className={`font-bold text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.28)] ${
                  isUr
                    ? 'font-urdu text-2xl sm:text-3xl leading-[1.35]'
                    : 'text-[1.55rem] sm:text-[1.95rem] lg:text-[2.15rem] xl:text-[2.35rem] leading-[1.1] tracking-[-0.025em]'
                }`}
              >
                {isUr ? 'اپنی دکان کو ڈیجیٹل بنائیں' : 'Bring your shop online'}
              </h1>

              <p
                className={`text-white/90 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)] ${
                  isUr ? 'font-urdu text-xs sm:text-sm' : 'text-xs sm:text-[13px]'
                }`}
              >
                {isUr
                  ? 'چند سیکنڈ میں اپنی دکان رجسٹر کریں۔ سیکیورٹی کے لیے نیا اکاؤنٹ ایڈمن کی منظوری تک inactive رہتا ہے۔'
                  : 'Submit your shop details in seconds. For security, new accounts stay inactive until approved by the Super Admin.'}
              </p>
            </div>

            {/* Verified Access Frosted Card */}
            <div className="liquid-glass-mini rounded-2xl p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/90 text-[#121418] flex items-center justify-center shrink-0 shadow-xs">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-[11.5px] leading-snug min-w-0">
                <div className={`font-bold text-white ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? 'محفوظ تصدیق شدہ رسائی' : 'Verified access only'}
                </div>
                <div className={`text-white/80 text-[10.5px] ${isUr ? 'font-urdu' : ''}`}>
                  {isUr
                    ? 'ہر اکاؤنٹ ایکٹیویشن سے پہلے چیک کیا جاتا ہے۔'
                    : 'Every shop is reviewed before activation.'}
                </div>
              </div>
            </div>

            {/* Compact Steps */}
            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <div className="liquid-glass-mini rounded-xl px-2.5 py-2 text-center">
                <div className="text-xs font-bold text-white">01</div>
                <div className={`text-[10px] text-white/80 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? 'رجسٹر' : 'Submit'}
                </div>
              </div>
              <div className="liquid-glass-mini rounded-xl px-2.5 py-2 text-center">
                <div className="text-xs font-bold text-white">02</div>
                <div className={`text-[10px] text-white/80 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? 'منظوری' : 'Approve'}
                </div>
              </div>
              <div className="liquid-glass-mini rounded-xl px-2.5 py-2 text-center">
                <div className="text-xs font-bold text-white">03</div>
                <div className={`text-[10px] text-white/80 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? 'لاگ ان' : 'Start'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FORM PANEL (First above the fold on mobile/tablet, Right column on desktop) */}
        <section className="order-1 lg:order-2 relative z-10 rounded-[19px] sm:rounded-[24px] px-4 py-5 sm:px-6 sm:py-5 lg:px-7 lg:py-5 flex flex-col justify-center bg-gradient-to-br from-white/44 via-white/28 to-white/18 min-w-0 overflow-y-auto">
          {/* Mobile / Tablet Header */}
          <div className="flex lg:hidden items-center justify-between gap-2 mb-3.5 pb-3 border-b border-black/10">
            <div className="inline-flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#111318] text-white flex items-center justify-center shadow-sm shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold tracking-tight text-[#111318] truncate">
                Hisab Portal
              </span>
            </div>
            {langToggleLight}
          </div>

          <div className="w-full max-w-[520px] mx-auto">
            {submitted ? (
              /* Pending Activation Confirmation State */
              <div className="py-5 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-600/15 border border-emerald-700/25 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-800" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2
                    className={`text-2xl font-bold tracking-tight text-[#111318] ${
                      isUr ? 'font-urdu' : ''
                    }`}
                  >
                    {isUr ? 'رجسٹریشن مکمل ہو گئی!' : 'Registration submitted!'}
                  </h2>
                  <p
                    className={`text-xs sm:text-[13px] text-[#262a33] leading-relaxed ${
                      isUr ? 'font-urdu' : ''
                    }`}
                  >
                    {isUr
                      ? 'آپ کا اکاؤنٹ فی الحال inactive ہے۔ جب ایڈمن آپ کے اکاؤنٹ کو active کرے گا تب آپ اپنی ای میل سے لاگ ان کر سکیں گے۔'
                      : 'Your account is currently inactive and pending Admin approval. Once activated, you can sign in using your email address.'}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/45 border border-white/75 p-3.5 max-w-sm mx-auto text-left space-y-1.5 text-xs text-[#181b22]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#4b515f] font-medium">Name</span>
                    <span className="font-bold truncate">{submitted.fullName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#4b515f] font-medium">Login Email</span>
                    <span className="font-bold truncate">{submitted.email}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#4b515f] font-medium">Shop</span>
                    <span className="font-bold truncate">{submitted.shopName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/10">
                    <span className="text-[#4b515f] font-medium">Status</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-700/25 text-amber-950 font-bold text-[10.5px]">
                      Inactive • Pending Approval
                    </span>
                  </div>
                </div>

                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0e0f12] hover:bg-[#1f2228] text-white text-sm font-semibold shadow-[0_14px_28px_-12px_rgba(0,0,0,0.65)] transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className={isUr ? 'font-urdu' : ''}>
                    {isUr ? 'لاگ ان پیج پر جائیں' : 'Go to Sign In'}
                  </span>
                </Link>
              </div>
            ) : (
              <>
                {/* Compact Header */}
                <div className="flex items-start justify-between gap-2 mb-3" dir={isUr ? 'rtl' : 'ltr'}>
                  <div>
                    <h2
                      className={`text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#111318] leading-tight ${
                        isUr ? 'font-urdu' : ''
                      }`}
                    >
                      {isUr ? 'نیا اکاؤنٹ بنائیں' : 'Create shop account'}
                    </h2>
                    <p
                      className={`text-[11.5px] sm:text-xs text-[#2b303b] mt-0.5 ${
                        isUr ? 'font-urdu' : ''
                      }`}
                    >
                      {isUr
                        ? 'ایڈمن کی منظوری کے بعد آپ ای میل سے لاگ ان کر سکیں گے'
                        : 'Pending Super Admin approval before first login'}
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="liquid-glass-outline-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#121418] shrink-0"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span className={isUr ? 'font-urdu' : ''}>
                      {isUr ? 'لاگ ان' : 'Sign in'}
                    </span>
                  </Link>
                </div>

                <form onSubmit={handleSubmit} className="space-y-2.5">
                  {error && (
                    <div className="flex items-start gap-2 rounded-xl bg-rose-600/15 border border-rose-700/25 px-3 py-2 text-xs font-medium text-rose-950 backdrop-blur-sm">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-700" />
                      <span className="break-words min-w-0">{error}</span>
                    </div>
                  )}

                  {/* Row 1: Full Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="fullName"
                        dir={isUr ? 'rtl' : 'ltr'}
                        className={`block text-[11.5px] font-semibold text-[#181b22] mb-1 ${
                          isUr ? 'font-urdu text-right' : ''
                        }`}
                      >
                        {isUr ? 'مکمل نام *' : 'Full name *'}
                      </label>
                      <input
                        id="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Bilal Ahmed"
                        className="liquid-glass-input w-full px-3 py-2 rounded-xl text-base sm:text-sm font-medium"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="regEmail"
                        dir={isUr ? 'rtl' : 'ltr'}
                        className={`block text-[11.5px] font-semibold text-[#181b22] mb-1 ${
                          isUr ? 'font-urdu text-right' : ''
                        }`}
                      >
                        {isUr ? 'ای میل ایڈریس *' : 'Email address *'}
                      </label>
                      <input
                        id="regEmail"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="liquid-glass-input w-full px-3 py-2 rounded-xl text-base sm:text-sm font-medium"
                      />
                    </div>
                  </div>

                  {/* Row 2: Phone & Password */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor="phone"
                        dir={isUr ? 'rtl' : 'ltr'}
                        className={`block text-[11.5px] font-semibold text-[#181b22] mb-1 ${
                          isUr ? 'font-urdu text-right' : ''
                        }`}
                      >
                        {isUr ? 'فون نمبر *' : 'Phone number *'}
                      </label>
                      <input
                        id="phone"
                        type="text"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="03001234567"
                        className="liquid-glass-input w-full px-3 py-2 rounded-xl text-base sm:text-sm font-medium"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="regPassword"
                        dir={isUr ? 'rtl' : 'ltr'}
                        className={`block text-[11.5px] font-semibold text-[#181b22] mb-1 ${
                          isUr ? 'font-urdu text-right' : ''
                        }`}
                      >
                        {isUr ? 'پاسورڈ * (کم از کم 6)' : 'Password * (min 6)'}
                      </label>
                      <div className="relative">
                        <input
                          id="regPassword"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          className="liquid-glass-input w-full pl-3 pr-10 py-2 rounded-xl text-base sm:text-sm font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#2c313c] hover:text-black hover:bg-white/45 transition cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Shop Details Frosted Group */}
                  <div className="rounded-2xl bg-white/30 border border-white/65 p-2.5 sm:p-3 space-y-2">
                    <div
                      className={`text-[10.5px] font-bold text-[#181b22]/80 ${
                        isUr ? 'font-urdu text-right' : 'uppercase tracking-widest'
                      }`}
                    >
                      {isUr ? 'دکان کی تفصیلات' : 'Shop details'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="newShopName"
                          dir={isUr ? 'rtl' : 'ltr'}
                          className={`block text-[11px] font-semibold text-[#181b22] mb-1 ${
                            isUr ? 'font-urdu text-right' : ''
                          }`}
                        >
                          {isUr ? 'دکان کا نام *' : 'Shop name *'}
                        </label>
                        <input
                          id="newShopName"
                          type="text"
                          required
                          value={newShopName}
                          onChange={(e) => setNewShopName(e.target.value)}
                          placeholder={activeCategoryPreset.shopNamePlaceholder}
                          className="liquid-glass-input w-full px-3 py-2 rounded-xl text-base sm:text-sm font-medium"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="city"
                          dir={isUr ? 'rtl' : 'ltr'}
                          className={`block text-[11px] font-semibold text-[#181b22] mb-1 ${
                            isUr ? 'font-urdu text-right' : ''
                          }`}
                        >
                          {isUr ? 'شہر' : 'City'}
                        </label>
                        <input
                          id="city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Islamabad"
                          className="liquid-glass-input w-full px-3 py-2 rounded-xl text-base sm:text-sm font-medium"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="category"
                          dir={isUr ? 'rtl' : 'ltr'}
                          className={`block text-[11px] font-semibold text-[#181b22] mb-1 ${
                            isUr ? 'font-urdu text-right' : ''
                          }`}
                        >
                          {isUr ? 'دکان کی قسم *' : 'Shop Type *'}
                        </label>
                        <select
                          id="category"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="liquid-glass-input w-full px-3 py-2 rounded-xl text-base sm:text-sm font-medium"
                        >
                          {SHOP_CATEGORY_PRESETS.map((preset) => (
                            <option key={preset.value} value={preset.value}>
                              {isUr ? preset.labelUr : preset.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      {category === 'Other' && (
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="customCategory"
                            dir={isUr ? 'rtl' : 'ltr'}
                            className={`block text-[11px] font-semibold text-[#181b22] mb-1 ${
                              isUr ? 'font-urdu text-right' : ''
                            }`}
                          >
                            {isUr ? 'اپنے کاروبار کا نام لکھیں *' : 'Enter Your Shop Type *'}
                          </label>
                          <input
                            id="customCategory"
                            type="text"
                            required
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                            placeholder={isUr ? 'مثال: فرنیچر / پرفیوم / آپٹیکل' : 'e.g. Furniture / Optical / Pet Shop'}
                            className="liquid-glass-input w-full px-3 py-2 rounded-xl text-base sm:text-sm font-medium"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Primary Submit CTA */}
                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3 px-5 rounded-xl bg-[#0e0f12] hover:bg-[#1f2228] active:scale-[0.99] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 shadow-[0_14px_28px_-12px_rgba(0,0,0,0.65)] transition cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
                      isUr ? 'font-urdu text-base' : ''
                    }`}
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {loading
                        ? isUr
                          ? 'رجسٹر ہو رہا ہے...'
                          : 'Submitting...'
                        : isUr
                          ? 'رجسٹر کریں'
                          : 'Create account'}
                    </span>
                  </button>
                </form>

                {/* Bottom Footer */}
                <div className="mt-3 pt-2.5 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#22262f]">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#111318]/80 shrink-0" />
                    <span className={isUr ? 'font-urdu' : ''}>
                      {isUr ? 'منظوری تک inactive رہے گا' : 'Starts inactive until approved'}
                    </span>
                  </span>
                  <Link
                    href="/login"
                    className={`font-bold text-[#111318] underline underline-offset-2 decoration-black/55 hover:decoration-black ${
                      isUr ? 'font-urdu' : ''
                    }`}
                  >
                    {isUr ? 'پہلے سے اکاؤنٹ ہے؟ لاگ ان' : 'Already have an account? Log in'}
                  </Link>
                </div>

                {/* Direct Contact Line */}
                <div className="mt-2 text-center text-[10.5px] text-[#2a303b]/85 flex flex-wrap items-center justify-center gap-x-3 gap-y-1" dir="ltr">
                  <a
                    href="https://wa.me/923155063557?text=Assalam%20o%20Alaikum!%20Main%20ne%20Hisab%20Portal%20par%20shop%20register%20karni%20hai."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0c5e2c] hover:underline"
                  >
                    WhatsApp: 0315-5063557
                  </a>
                  <span aria-hidden="true">•</span>
                  <a
                    href="mailto:uzairahmed1231@gmail.com"
                    className="font-semibold hover:underline"
                  >
                    uzairahmed1231@gmail.com
                  </a>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      {/* Floating WhatsApp Support Button (Bottom-Right) */}
      <a
        href="https://wa.me/923155063557?text=Assalam%20o%20Alaikum!%20Main%20ne%20Hisab%20Portal%20par%20shop%20register%20karni%20hai."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp 0315-5063557"
        title="WhatsApp: 0315-5063557"
        dir="ltr"
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5a] text-white p-3.5 sm:px-4 sm:py-3 shadow-[0_14px_34px_-8px_rgba(37,211,102,0.8)] transition-all duration-200 hover:scale-105 active:scale-95"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 shrink-0" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.14.11-1.84-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.07.12.07.72-.17 1.4Z" />
        </svg>
        <span className="hidden sm:inline text-xs font-extrabold tracking-tight pr-0.5">
          {isUr ? 'واٹس ایپ رابطہ' : 'WhatsApp'}
        </span>
      </a>
    </main>
  );
}
