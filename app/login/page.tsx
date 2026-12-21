'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Store,
  UserPlus,
} from 'lucide-react';

type Lang = 'en' | 'ur';
const REMEMBER_KEY = 'hisab_remember_identifier';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedLang = window.localStorage.getItem('shop_lang');
    if (savedLang === 'en' || savedLang === 'ur') {
      setLang(savedLang);
    }
    const savedId = window.localStorage.getItem(REMEMBER_KEY);
    if (savedId) {
      setEmail(savedId);
      setRememberMe(true);
    }
  }, []);

  function switchLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  const isUr = lang === 'ur';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }

      if (rememberMe && email.trim()) {
        window.localStorage.setItem(REMEMBER_KEY, email.trim());
      } else {
        window.localStorage.removeItem(REMEMBER_KEY);
      }

      // Full page navigation wipes Next.js Client Router Cache and previous tenant React state
      window.location.assign(data.redirectTo || '/');
    } catch {
      setError('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const langToggle = (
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
  );

  return (
    <main className="relative min-h-[100dvh] lg:h-[100dvh] w-full overflow-x-hidden lg:overflow-hidden flex items-center justify-center p-3 sm:p-5 lg:p-4 bg-[#1d2026]">
      {/* Full-bleed Sunlit Penthouse Sunset Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src="/login-glass-bg.jpg"
          alt="Modern sunlit penthouse living room overlooking city hills at sunset"
          className="h-full w-full object-cover object-[55%_center] sm:object-center login-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/20 via-transparent to-stone-900/30" />
      </div>

      {/* Liquid-Glass Split Login Card — Fits cleanly inside laptop viewport with no vertical scroll */}
      <div className="login-reveal liquid-glass-shell relative z-10 w-full max-w-[460px] sm:max-w-[540px] lg:max-w-[940px] xl:max-w-[980px] lg:max-h-[calc(100dvh-2rem)] rounded-[24px] sm:rounded-[30px] p-1.5 sm:p-2 grid grid-cols-1 lg:grid-cols-[1.06fr_1fr] gap-1.5 sm:gap-2 overflow-hidden">
        {/* Specular corner highlights across outer glass bezel */}
        <div className="pointer-events-none absolute -top-28 -left-24 w-72 h-72 rounded-full bg-white/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-8 w-64 h-64 rounded-full bg-amber-100/25 blur-3xl" />

        {/* SHOWCASE PANEL (Below form on mobile/tablet, Left column on desktop) */}
        <section className="order-2 lg:order-1 liquid-glass-left relative z-10 rounded-[19px] sm:rounded-[24px] p-5 sm:p-6 lg:p-7 flex flex-col justify-between text-white min-w-0">
          {/* Desktop Top Bar: Brand + Language Switch */}
          <div className="hidden lg:flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 xl:w-9 xl:h-9 rounded-full bg-white text-[#121418] flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(0,0,0,0.3)] shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <span className="text-[14.5px] xl:text-[15px] font-bold tracking-tight text-white drop-shadow-sm truncate">
                Hisab Portal
              </span>
            </div>
            {langToggle}
          </div>

          {/* Hero Copy */}
          <div className="lg:mt-auto lg:pt-8 space-y-3.5 sm:space-y-4" dir={isUr ? 'rtl' : 'ltr'}>
            <div className="space-y-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full liquid-glass-pill px-3 py-1 text-[11px] font-semibold text-white/95 shadow-sm ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                <span>{isUr ? 'دوبارہ خوش آمدید' : 'Good to see you again'}</span>
                <span aria-hidden="true">👋</span>
              </span>

              <h1
                className={`font-bold text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.28)] ${
                  isUr
                    ? 'font-urdu text-2xl sm:text-3xl lg:text-[2.1rem] leading-[1.35]'
                    : 'text-[1.6rem] sm:text-[2rem] lg:text-[2.25rem] xl:text-[2.5rem] leading-[1.08] tracking-[-0.025em]'
                }`}
              >
                {isUr ? (
                  'جہاں سے چھوڑا تھا، وہیں سے شروع کریں'
                ) : (
                  <>
                    Pick up where you
                    <br className="hidden lg:block" /> left off
                  </>
                )}
              </h1>

              <p
                className={`text-white/90 max-w-sm leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)] ${
                  isUr ? 'font-urdu text-xs sm:text-sm' : 'text-xs sm:text-[13px]'
                }`}
              >
                {isUr
                  ? 'آپ کی روزانہ فروخت، اسٹاک رجسٹر اور لائیو منافع کی رپورٹس آپ کی منتظر ہیں۔'
                  : 'Your daily sales, stock register and live profit reports are waiting for you.'}
              </p>
            </div>

            {/* 3 Frosted Highlight Mini-Cards */}
            <div className="grid grid-cols-1 min-[400px]:grid-cols-3 gap-2 pt-1">
              <div className="liquid-glass-mini rounded-2xl p-2.5 sm:p-3 flex min-[400px]:flex-col items-center min-[400px]:items-start justify-between gap-2 min-[400px]:min-h-[72px] min-w-0">
                <div className="text-base sm:text-[19px] font-bold tracking-tight text-white leading-none shrink-0">
                  24/7
                </div>
                <div
                  className={`text-[10.5px] leading-snug text-white/85 min-[400px]:mt-1.5 text-right min-[400px]:text-left ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  {isUr ? 'لائیو روزانہ حساب' : 'live daily hisab & stock'}
                </div>
              </div>

              <div className="liquid-glass-mini rounded-2xl p-2.5 sm:p-3 flex min-[400px]:flex-col items-center min-[400px]:items-start justify-between gap-2 min-[400px]:min-h-[72px] min-w-0">
                <div className="text-base sm:text-[19px] font-bold tracking-tight text-white leading-none shrink-0">
                  {isUr ? 'محفوظ' : 'Multi'}
                </div>
                <div
                  className={`text-[10.5px] leading-snug text-white/85 min-[400px]:mt-1.5 text-right min-[400px]:text-left ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  {isUr ? 'الگ الگ شاپ ڈیٹا' : 'isolated shop registers'}
                </div>
              </div>

              <div className="liquid-glass-mini rounded-2xl p-2.5 sm:p-3 flex min-[400px]:flex-col items-center min-[400px]:items-start justify-between gap-2 min-[400px]:min-h-[72px] min-w-0">
                <div className="text-base sm:text-[19px] font-bold tracking-tight text-white leading-none shrink-0">
                  {isUr ? 'فوری' : 'Live'}
                </div>
                <div
                  className={`text-[10.5px] leading-snug text-white/85 min-[400px]:mt-1.5 text-right min-[400px]:text-left ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  {isUr ? 'خودکار منافع حساب' : 'auto profit & reports'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* LOGIN FORM PANEL (First above the fold on mobile/tablet, Right column on desktop) */}
        <section className="order-1 lg:order-2 relative z-10 rounded-[19px] sm:rounded-[24px] px-4 py-5 sm:px-7 sm:py-6 lg:px-8 lg:py-6 flex flex-col justify-center bg-gradient-to-br from-white/44 via-white/28 to-white/18 min-w-0 overflow-y-auto">
          {/* Mobile / Tablet Brand & Language Header */}
          <div className="flex lg:hidden items-center justify-between gap-2 mb-4 pb-3 border-b border-black/10">
            <div className="inline-flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#111318] text-white flex items-center justify-center shadow-sm shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <span className="text-sm font-bold tracking-tight text-[#111318] truncate">
                Hisab Portal
              </span>
            </div>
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
          </div>

          <div className="w-full max-w-[355px] mx-auto">
            {/* Heading */}
            <div className="text-center mb-4 sm:mb-5" dir={isUr ? 'rtl' : 'ltr'}>
              <h2
                className={`text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#111318] ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                {isUr ? 'خوش آمدید' : 'Welcome back'}
              </h2>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-600/15 border border-rose-700/25 px-3 py-2 text-xs font-medium text-rose-950 backdrop-blur-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-700" />
                  <span className="break-words min-w-0">{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  dir={isUr ? 'rtl' : 'ltr'}
                  className={`block text-[12px] font-semibold text-[#181b22] mb-1 ${
                    isUr ? 'font-urdu text-right' : ''
                  }`}
                >
                  {isUr ? 'ای میل یا یوزر نیم' : 'Email or username'}
                </label>
                <input
                  id="email"
                  type="text"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="liquid-glass-input w-full px-3.5 py-2.5 rounded-xl text-base sm:text-sm font-medium"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  dir={isUr ? 'rtl' : 'ltr'}
                  className={`block text-[12px] font-semibold text-[#181b22] mb-1 ${
                    isUr ? 'font-urdu text-right' : ''
                  }`}
                >
                  {isUr ? 'پاسورڈ' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="liquid-glass-input w-full pl-3.5 pr-11 py-2.5 rounded-xl text-base sm:text-sm font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#2c313c] hover:text-black hover:bg-white/45 transition cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me & Forgot password */}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-[12px]">
                <label className="inline-flex items-center gap-2 text-[#1d2027] font-medium cursor-pointer select-none">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={rememberMe}
                    onClick={() => setRememberMe((v) => !v)}
                    className={`w-4 h-4 rounded-[5px] flex items-center justify-center transition cursor-pointer border shrink-0 ${
                      rememberMe
                        ? 'bg-[#111318] border-[#111318] text-white'
                        : 'bg-white/45 border-black/30'
                    }`}
                  >
                    {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span className={isUr ? 'font-urdu' : ''}>
                    {isUr ? 'مجھے یاد رکھیں' : 'Remember me'}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgotHint((v) => !v)}
                  className={`font-semibold text-[#181b22] underline underline-offset-2 decoration-black/45 hover:decoration-black cursor-pointer transition ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  {isUr ? 'پاسورڈ بھول گئے؟' : 'Forgot password?'}
                </button>
              </div>

              {showForgotHint && (
                <div className="rounded-xl bg-white/50 border border-white/75 px-3 py-2 text-[11.5px] text-[#1c2028] leading-snug">
                  {isUr
                    ? 'پاسورڈ ری سیٹ کرنے کے لیے اپنے سپر ایڈمن سے رابطہ کریں۔'
                    : 'Please contact your Super Admin to reset your account password.'}
                </div>
              )}

              {/* Primary Log In Button */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full mt-0.5 py-3 px-5 rounded-xl bg-[#0e0f12] hover:bg-[#1f2228] active:scale-[0.99] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 shadow-[0_14px_28px_-12px_rgba(0,0,0,0.65)] transition cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
                  isUr ? 'font-urdu text-base' : ''
                }`}
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {loading
                    ? isUr
                      ? 'لاگ ان ہو رہا ہے...'
                      : 'Logging in...'
                    : isUr
                      ? 'لاگ ان کریں'
                      : 'Log in'}
                </span>
              </button>
            </form>

            {/* Sign up link */}
            <div
              className="mt-3.5 text-center text-[12px] text-[#22262f]"
              dir={isUr ? 'rtl' : 'ltr'}
            >
              <span className={isUr ? 'font-urdu' : ''}>
                {isUr ? 'کیا آپ نئے ہیں؟ ' : 'New to Hisab Portal? '}
              </span>
              <Link
                href="/register"
                className={`font-bold text-[#111318] underline underline-offset-2 decoration-black/55 hover:decoration-black transition ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                {isUr ? 'اکاؤنٹ بنائیں' : 'Create an account'}
              </Link>
            </div>

            {/* Secondary Glass Outline CTA */}
            <Link
              href="/register"
              className="liquid-glass-outline-btn mt-3.5 w-full py-2.5 px-4 rounded-xl text-[12.5px] font-semibold text-[#121418] flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span className={isUr ? 'font-urdu' : ''}>
                {isUr ? 'نئی دکان رجسٹر کریں' : 'Register a new shop'}
              </span>
            </Link>

            {/* Subtle Footer */}
            <p className="mt-3.5 text-center text-[10.5px] leading-relaxed text-[#252932]/85">
              <span className="inline-flex items-center gap-1 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#111318]/80 shrink-0" />
                <span>{isUr ? 'محفوظ انکرپٹڈ سیشن' : 'Encrypted session'}</span>
              </span>
              <span className="mx-1.5">·</span>
              <span className="underline underline-offset-2 decoration-black/35">
                {isUr ? 'شاپ اور سپر ایڈمن پورٹل' : 'Shop & Super Admin Portal'}
              </span>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
