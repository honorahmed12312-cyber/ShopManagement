'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Store,
  Zap,
} from 'lucide-react';

type Lang = 'en' | 'ur';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') {
      setLang(saved);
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

      // Full page navigation wipes Next.js Client Router Cache and previous tenant React state
      window.location.assign(data.redirectTo || '/');
    } catch {
      setError('Server connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen lg:h-screen w-full overflow-hidden bg-[#050a14] text-white flex items-center justify-center">
      {/* Full-bleed Cinematic Real-World Backdrop with Slow Ken Burns Motion */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/login-hero.jpg"
          alt="Modern retail store counter at dusk"
          className="h-full w-full object-cover object-left lg:object-center login-ken-burns"
        />
        {/* Layered atmospheric cinema grading */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#040914]/55 via-[#060d1c]/55 to-[#040812]/92" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030710]/90 via-transparent to-[#040914]/45" />
        {/* Warm pendant rim glow & cool twilight aura */}
        <div className="absolute -top-24 left-[18%] h-80 w-80 rounded-full bg-amber-400/15 blur-[110px]" />
        <div className="absolute -bottom-32 right-[12%] h-96 w-96 rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(2,6,14,0.65)_100%)]" />
      </div>

      {/* Main Content Grid — Single Viewport, Zero Scroll on Desktop */}
      <div className="relative z-10 w-full max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 py-6 lg:py-0 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Editorial Hero Column */}
        <section className="hidden lg:flex lg:col-span-7 flex-col justify-between h-[560px] pr-6">
          {/* Brand Pill */}
          <div className="login-reveal flex items-center gap-3 w-fit rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/15 px-4 py-2 shadow-lg">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.45)]">
              <Store className="w-4 h-4 text-[#0a1220]" />
            </div>
            <div className="leading-tight">
              <span className="text-xs font-bold tracking-[0.18em] uppercase text-white/95">
                Hisab Portal
              </span>
            </div>
            <span className="h-3.5 w-px bg-white/20" />
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Register
            </span>
          </div>

          {/* Center Editorial Statement */}
          <div className="space-y-5 max-w-xl login-reveal-delay-1">
            <p className={`text-amber-300/95 font-semibold tracking-wide ${isUr ? 'font-urdu text-lg' : 'text-xs uppercase tracking-[0.24em]'}`}>
              {isUr ? 'روزانہ حساب • اسٹاک اور فروخت' : 'Next-Gen Retail Control'}
            </p>
            <h1
              className={`font-extrabold leading-[1.06] tracking-tight text-white drop-shadow-[0_12px_35px_rgba(0,0,0,0.65)] ${
                isUr ? 'font-urdu text-5xl leading-[1.35]' : 'text-5xl xl:text-[3.5rem]'
              }`}
            >
              {isUr ? (
                <>
                  اپنی دکان کا ہر حساب،{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-400">
                    شاندار وضاحت
                  </span>{' '}
                  کے ساتھ۔
                </>
              ) : (
                <>
                  Run every shop with{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-400">
                    clarity
                  </span>
                  .
                </>
              )}
            </h1>
            <p className={`text-slate-200/85 leading-relaxed max-w-md ${isUr ? 'font-urdu text-base' : 'text-sm sm:text-base'}`}>
              {isUr
                ? 'مقدار یا رقم سے فوری فروخت، لائیو اسٹاک، خودکار منافع اور محفوظ ملٹی شاپ کنٹرول — ایک ہی اسکرین پر۔'
                : 'Instant sales by quantity or amount, live inventory deduction, real-time profit margins, and multi-shop control — crafted for today.'}
            </p>
          </div>

          {/* Minimal Bottom Glass Highlights */}
          <div className="login-reveal-delay-2 grid grid-cols-3 gap-3 max-w-xl">
            <div className="rounded-2xl bg-[#07101f]/55 backdrop-blur-xl border border-white/12 px-3.5 py-3">
              <Zap className="w-4 h-4 text-amber-300 mb-1.5" />
              <div className={`text-xs font-bold text-white ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'فوری فروخت' : 'Instant Sales'}
              </div>
              <div className={`text-[11px] text-slate-300/80 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'مقدار یا رقم سے' : 'By Qty or Rs.'}
              </div>
            </div>
            <div className="rounded-2xl bg-[#07101f]/55 backdrop-blur-xl border border-white/12 px-3.5 py-3">
              <BarChart3 className="w-4 h-4 text-emerald-300 mb-1.5" />
              <div className={`text-xs font-bold text-white ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'لائیو منافع' : 'Live Margins'}
              </div>
              <div className={`text-[11px] text-slate-300/80 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'خودکار حساب' : 'Auto Profit Calc'}
              </div>
            </div>
            <div className="rounded-2xl bg-[#07101f]/55 backdrop-blur-xl border border-white/12 px-3.5 py-3">
              <ShieldCheck className="w-4 h-4 text-sky-300 mb-1.5" />
              <div className={`text-xs font-bold text-white ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'محفوظ ریکارڈ' : 'Tenant Safe'}
              </div>
              <div className={`text-[11px] text-slate-300/80 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'پچھلا ڈیٹا محفوظ' : 'Role Isolated'}
              </div>
            </div>
          </div>
        </section>

        {/* Right Floating Smoked-Glass Login Panel */}
        <section className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="login-reveal login-glass-panel w-full max-w-[430px] rounded-[28px] p-6 sm:p-8 relative overflow-hidden">
            {/* Subtle specular corner highlight */}
            <div className="pointer-events-none absolute -top-20 -right-20 w-52 h-52 rounded-full bg-amber-300/12 blur-3xl" />

            <div className="relative z-10">
              {/* Top Row: Mobile Brand + Language Toggle */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-[0_8px_24px_-6px_rgba(245,158,11,0.55)]">
                    <Store className="w-5 h-5 text-[#0a1220]" />
                  </div>
                  <div className="lg:hidden leading-tight">
                    <div className="text-sm font-extrabold tracking-tight text-white">
                      Hisab Portal
                    </div>
                    <div className="text-[10.5px] text-amber-200/85 font-medium">
                      Daily Register
                    </div>
                  </div>
                </div>

                {/* Compact Language Switch */}
                <div className="inline-flex items-center rounded-xl bg-white/[0.07] border border-white/12 p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => switchLang('en')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                      lang === 'en'
                        ? 'bg-white text-[#0a1220] shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => switchLang('ur')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-urdu cursor-pointer transition ${
                      lang === 'ur'
                        ? 'bg-white text-[#0a1220] shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    اردو
                  </button>
                </div>
              </div>

              {/* Heading */}
              <div className="mb-6" dir={isUr ? 'rtl' : 'ltr'}>
                <h2 className={`text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-white ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? 'خوش آمدید' : 'Welcome back'}
                </h2>
                <p className={`text-xs sm:text-sm text-slate-300/80 mt-1 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr
                    ? 'اپنے شاپ رجسٹر یا ایڈمن پینل میں لاگ ان کریں'
                    : 'Sign in to access your daily register or control panel'}
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="flex items-start gap-2.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs sm:text-sm text-rose-100 backdrop-blur">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="email"
                    dir={isUr ? 'rtl' : 'ltr'}
                    className={`block text-xs font-semibold text-slate-200 mb-1.5 ${isUr ? 'font-urdu text-right' : 'uppercase tracking-wider'}`}
                  >
                    {isUr ? 'ای میل ایڈریس' : 'Email Address'}
                  </label>
                  <div className="relative group">
                    <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors pointer-events-none" />
                    <input
                      id="email"
                      type="text"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="login-input w-full pl-11 pr-4 py-3 rounded-2xl text-sm font-medium text-white placeholder:text-slate-400/75 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="password"
                    dir={isUr ? 'rtl' : 'ltr'}
                    className={`block text-xs font-semibold text-slate-200 mb-1.5 ${isUr ? 'font-urdu text-right' : 'uppercase tracking-wider'}`}
                  >
                    {isUr ? 'پاسورڈ' : 'Password'}
                  </label>
                  <div className="relative group">
                    <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors pointer-events-none" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="login-input w-full pl-11 pr-11 py-3 rounded-2xl text-sm font-medium text-white placeholder:text-slate-400/75 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`login-cta w-full mt-2 py-3.5 px-5 rounded-2xl text-[#091220] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${isUr ? 'font-urdu text-base' : 'tracking-wide'}`}
                >
                  <span>
                    {loading
                      ? isUr
                        ? 'لاگ ان ہو رہا ہے...'
                        : 'Signing in...'
                      : isUr
                        ? 'لاگ ان کریں'
                        : 'Sign in to Portal'}
                  </span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              {/* Register Link */}
              <div className="mt-5 text-center" dir={isUr ? 'rtl' : 'ltr'}>
                <span className={`text-xs text-slate-300/80 ${isUr ? 'font-urdu' : ''}`}>
                  {isUr ? 'نیا اکاؤنٹ چاہیے؟ ' : "Don't have an account? "}
                </span>
                <Link
                  href="/register"
                  className={`text-xs font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 transition ${isUr ? 'font-urdu' : ''}`}
                >
                  {isUr ? 'رجسٹر کریں' : 'Create Account'}
                </Link>
              </div>

              {/* Footer Trust Bar */}
              <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Encrypted Session</span>
                </span>
                <span className={isUr ? 'font-urdu' : ''}>
                  {isUr ? 'شاپ اور ایڈمن لاگ ان' : 'Shop & Super Admin'}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
