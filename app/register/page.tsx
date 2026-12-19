'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  Tag,
  User,
} from 'lucide-react';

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
  const [category, setCategory] = useState('Tuck Shop');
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
          category,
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

  return (
    <main className="relative min-h-screen lg:h-screen w-full overflow-hidden bg-[#050a14] text-white flex items-center justify-center">
      {/* Cinematic Real-World Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/login-hero.jpg"
          alt="Modern retail store counter at dusk"
          className="h-full w-full object-cover object-left lg:object-center login-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040914]/65 via-[#060d1c]/65 to-[#040812]/94" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030710]/92 via-transparent to-[#040914]/50" />
        <div className="absolute -top-24 left-[18%] h-80 w-80 rounded-full bg-amber-400/14 blur-[110px]" />
        <div className="absolute -bottom-32 right-[12%] h-96 w-96 rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_38%,rgba(2,6,14,0.72)_100%)]" />
      </div>

      {/* Single Viewport Content Grid */}
      <div className="relative z-10 w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 py-5 lg:py-0 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
        {/* Left Editorial Hero Column */}
        <section className="hidden lg:flex lg:col-span-5 flex-col justify-between h-[560px] pr-4">
          <div className="login-reveal flex items-center gap-3 w-fit rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/15 px-4 py-2 shadow-lg">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.45)]">
              <Store className="w-4 h-4 text-[#0a1220]" />
            </div>
            <span className="text-xs font-bold tracking-[0.18em] uppercase text-white/95">
              Hisab Portal
            </span>
          </div>

          <div className="space-y-4 max-w-md login-reveal-delay-1">
            <p className={`text-amber-300/95 font-semibold ${isUr ? 'font-urdu text-lg' : 'text-xs uppercase tracking-[0.22em]'}`}>
              {isUr ? 'نئی دکان رجسٹریشن' : 'Shop Onboarding'}
            </p>
            <h1
              className={`font-extrabold leading-[1.08] tracking-tight text-white drop-shadow-[0_12px_35px_rgba(0,0,0,0.65)] ${
                isUr ? 'font-urdu text-4xl leading-[1.35]' : 'text-4xl xl:text-[2.9rem]'
              }`}
            >
              {isUr ? (
                <>
                  اپنی دکان کو{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-400">
                    ڈیجیٹل
                  </span>{' '}
                  بنائیں۔
                </>
              ) : (
                <>
                  Bring your shop{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-400">
                    online
                  </span>
                  .
                </>
              )}
            </h1>
            <p className={`text-slate-200/85 leading-relaxed ${isUr ? 'font-urdu text-base' : 'text-sm'}`}>
              {isUr
                ? 'فارم مکمل کریں۔ سیکیورٹی کے لیے آپ کا اکاؤنٹ پہلے inactive رہے گا — ایڈمن کی منظوری کے بعد آپ ای میل سے لاگ ان کر سکیں گے۔'
                : 'Submit your shop details in seconds. For security, new accounts stay inactive until the Super Admin approves and activates them.'}
            </p>
          </div>

          <div className="login-reveal-delay-2 flex items-center gap-3 rounded-2xl bg-[#07101f]/60 backdrop-blur-xl border border-white/12 px-4 py-3 max-w-md">
            <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
            <div className="text-xs text-slate-200/90 leading-snug">
              <div className="font-bold text-white">Verified Access Only</div>
              <div className="text-slate-400 text-[11px] mt-0.5">
                Every new account is reviewed before activation.
              </div>
            </div>
          </div>
        </section>

        {/* Right Floating Smoked-Glass Register Card */}
        <section className="lg:col-span-7 flex justify-center lg:justify-end">
          <div className="login-reveal login-glass-panel w-full max-w-[600px] rounded-[28px] p-5 sm:p-7 relative overflow-hidden">
            <div className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 rounded-full bg-amber-300/12 blur-3xl" />

            <div className="relative z-10">
              {/* Top Bar */}
              <div className="flex items-center justify-between mb-4">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className={isUr ? 'font-urdu' : ''}>
                    {isUr ? 'واپس لاگ ان' : 'Back to Sign In'}
                  </span>
                </Link>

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

              {submitted ? (
                /* Pending Activation Confirmation State */
                <div className="py-8 text-center space-y-5">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.28)]">
                    <CheckCircle2 className="w-9 h-9 text-emerald-300" />
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h2 className={`text-2xl font-extrabold text-white ${isUr ? 'font-urdu' : ''}`}>
                      {isUr ? 'رجسٹریشن مکمل ہو گئی!' : 'Registration Submitted!'}
                    </h2>
                    <p className={`text-sm text-slate-300/90 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                      {isUr
                        ? 'آپ کا اکاؤنٹ فی الحال inactive ہے۔ جب ایڈمن آپ کے اکاؤنٹ کو active کرے گا تب آپ اپنی ای میل سے لاگ ان کر سکیں گے۔'
                        : 'Your account is currently inactive and pending Admin approval. Once activated, you can sign in using your email address.'}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/[0.05] border border-white/12 p-4 max-w-sm mx-auto text-left space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Name</span>
                      <span className="font-bold text-white truncate">{submitted.fullName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Login Email</span>
                      <span className="font-bold text-amber-300 truncate">{submitted.email}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Shop</span>
                      <span className="font-bold text-white truncate">{submitted.shopName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                      <span className="text-slate-400">Status</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/35 text-amber-200 font-bold text-[10.5px]">
                        Inactive • Pending Approval
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/login"
                    className="login-cta inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl text-[#091220] text-sm font-extrabold"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span className={isUr ? 'font-urdu' : ''}>
                      {isUr ? 'لاگ ان پیج پر جائیں' : 'Go to Sign In'}
                    </span>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Heading */}
                  <div className="mb-4" dir={isUr ? 'rtl' : 'ltr'}>
                    <h2 className={`text-xl sm:text-2xl font-extrabold tracking-tight text-white ${isUr ? 'font-urdu' : ''}`}>
                      {isUr ? 'نیا اکاؤنٹ بنائیں' : 'Create Shop Account'}
                    </h2>
                    <p className={`text-xs text-slate-300/80 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                      {isUr
                        ? 'ایڈمن کی منظوری کے بعد آپ ای میل سے لاگ ان کر سکیں گے'
                        : 'Accounts remain inactive until approved by the Super Admin'}
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-3">
                    {error && (
                      <div className="flex items-start gap-2 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-100">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-300" />
                        <span>{error}</span>
                      </div>
                    )}

                    {/* Row 1: Full Name & Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="fullName"
                          className={`block text-[11px] font-semibold text-slate-200 mb-1 ${isUr ? 'font-urdu text-right' : 'uppercase tracking-wider'}`}
                        >
                          {isUr ? 'مکمل نام *' : 'Full Name *'}
                        </label>
                        <div className="relative group">
                          <User className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="fullName"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="e.g. Bilal Ahmed"
                            className="login-input w-full pl-9 pr-3 py-2.5 rounded-xl text-sm font-medium text-white placeholder:text-slate-400/70 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="regEmail"
                          className={`block text-[11px] font-semibold text-slate-200 mb-1 ${isUr ? 'font-urdu text-right' : 'uppercase tracking-wider'}`}
                        >
                          {isUr ? 'ای میل ایڈریس *' : 'Email Address *'}
                        </label>
                        <div className="relative group">
                          <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="regEmail"
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="login-input w-full pl-9 pr-3 py-2.5 rounded-xl text-sm font-medium text-white placeholder:text-slate-400/70 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Phone / Username & Password */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="phone"
                          className={`block text-[11px] font-semibold text-slate-200 mb-1 ${isUr ? 'font-urdu text-right' : 'uppercase tracking-wider'}`}
                        >
                          {isUr ? 'فون نمبر *' : 'Phone Number *'}
                        </label>
                        <div className="relative group">
                          <Phone className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="phone"
                            type="text"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="03001234567"
                            className="login-input w-full pl-9 pr-3 py-2.5 rounded-xl text-sm font-medium text-white placeholder:text-slate-400/70 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="regPassword"
                          className={`block text-[11px] font-semibold text-slate-200 mb-1 ${isUr ? 'font-urdu text-right' : 'uppercase tracking-wider'}`}
                        >
                          {isUr ? 'پاسورڈ * (کم از کم 6)' : 'Password * (min 6)'}
                        </label>
                        <div className="relative group">
                          <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="regPassword"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min 6 characters"
                            className="login-input w-full pl-9 pr-10 py-2.5 rounded-xl text-sm font-medium text-white placeholder:text-slate-400/70 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Shop Details */}
                    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2.5">
                      <div className={`text-[10.5px] font-bold text-amber-300/90 ${isUr ? 'font-urdu text-right' : 'uppercase tracking-widest'}`}>
                        {isUr ? 'دکان کی تفصیلات' : 'Shop Details'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-3">
                          <label
                            htmlFor="newShopName"
                            className={`block text-[11px] font-semibold text-slate-200 mb-1 ${isUr ? 'font-urdu text-right' : ''}`}
                          >
                            {isUr ? 'دکان کا نام *' : 'Shop Name *'}
                          </label>
                          <div className="relative group">
                            <Building2 className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="newShopName"
                              type="text"
                              required
                              value={newShopName}
                              onChange={(e) => setNewShopName(e.target.value)}
                              placeholder="e.g. Bilal Tuck Shop"
                              className="login-input w-full pl-9 pr-3 py-2 rounded-xl text-sm font-medium text-white placeholder:text-slate-400/70 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="city"
                            className={`block text-[11px] font-semibold text-slate-200 mb-1 ${isUr ? 'font-urdu text-right' : ''}`}
                          >
                            {isUr ? 'شہر' : 'City'}
                          </label>
                          <div className="relative group">
                            <MapPin className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="city"
                              type="text"
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              placeholder="e.g. Islamabad"
                              className="login-input w-full pl-9 pr-3 py-2 rounded-xl text-sm font-medium text-white placeholder:text-slate-400/70 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="category"
                            className={`block text-[11px] font-semibold text-slate-200 mb-1 ${isUr ? 'font-urdu text-right' : ''}`}
                          >
                            {isUr ? 'قسم' : 'Category'}
                          </label>
                          <div className="relative group">
                            <Tag className="w-4 h-4 text-slate-400 group-focus-within:text-amber-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="category"
                              type="text"
                              value={category}
                              onChange={(e) => setCategory(e.target.value)}
                              placeholder="Tuck Shop"
                              className="login-input w-full pl-9 pr-3 py-2 rounded-xl text-sm font-medium text-white placeholder:text-slate-400/70 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className={`login-cta w-full py-3 px-5 rounded-2xl text-[#091220] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${isUr ? 'font-urdu text-base' : 'tracking-wide'}`}
                    >
                      <span>
                        {loading
                          ? isUr
                            ? 'رجسٹر ہو رہا ہے...'
                            : 'Submitting...'
                          : isUr
                            ? 'رجسٹر کریں'
                            : 'Register Account'}
                      </span>
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>

                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Starts inactive until approved</span>
                    </span>
                    <Link href="/login" className="text-amber-300 hover:text-amber-200 font-bold">
                      {isUr ? 'لاگ ان' : 'Sign In'}
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
