'use client';

import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Database,
  Download,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Leaf,
  Server,
} from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import type { Lang } from './lang';
import type { ShopInfo } from './types';
import { ShopSubHeader } from './ShopSubHeader';
import { ShopBottomNav } from './ShopBottomNav';

export interface SecurityCounts {
  products: number;
  purchases: number;
  sales: number;
  expenses: number;
  vendors: number;
  vendorTransactions: number;
  customers: number;
  customerTransactions: number;
}

export function SecurityClient({
  shop,
  userLabel,
  counts,
  supportShopId,
  isSuperAdminSupport,
}: {
  shop: ShopInfo;
  userLabel: string;
  counts: SecurityCounts;
  supportShopId: string | null;
  isSuperAdminSupport: boolean;
}) {
  const [lang, setLang] = useState<Lang>('en');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const isUr = lang === 'ur';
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

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    if (newPassword !== confirmPassword) {
      setStatusMsg({
        msg: isUr ? 'نیا پاسورڈ اور تصدیق ایک جیسے نہیں ہیں۔' : 'New passwords do not match.',
        type: 'err',
      });
      return;
    }
    setSaving(true);
    try {
      const res = await shopFetch(tenantId, `/api/shop/security/password${tq}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMsg({ msg: data.error || 'Failed to update password.', type: 'err' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMsg({
        msg: isUr ? 'پاسورڈ کامیابی سے تبدیل ہو گیا!' : 'Password updated securely!',
        type: 'ok',
      });
    } finally {
      setSaving(false);
    }
  }

  const totalRecords =
    counts.products +
    counts.purchases +
    counts.sales +
    counts.expenses +
    counts.vendors +
    counts.vendorTransactions +
    counts.customers +
    counts.customerTransactions;

  return (
    <div className="min-h-screen w-full p-0 relative">
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/22 blur-3xl no-print" />
      <div className="pointer-events-none fixed -bottom-28 right-1/4 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl no-print" />

      <div className="relative z-10 w-full min-h-screen glass-shell rounded-none border-x-0 border-t-0 overflow-x-clip print-clean">
        <ShopSubHeader
          shopId={shop.id}
          shopName={shop.name}
          pageTitle={isUr ? 'محفوظ اور سیکیور' : 'Safe & Secure'}
          pageSubtitle={isUr ? 'آپ کی دکان کا ڈیٹا 100% محفوظ ہے' : 'Backup, isolation & account protection'}
          supportShopId={supportShopId}
          isSuperAdminSupport={isSuperAdminSupport}
          lang={lang}
          onToggleLang={toggleLang}
        />

        <div dir={isUr ? 'rtl' : 'ltr'} className="p-3.5 sm:p-5 space-y-4">
          {/* Health Hero */}
          <div className="rounded-3xl bg-gradient-to-r from-[#0b5d36] via-[#0f7443] to-[#0f6960] text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-8 h-8 text-[#FFD166]" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                  <Leaf className="w-4 h-4" />
                  <span>{isUr ? 'سسٹم بالکل بہترین چل رہا ہے' : 'All Systems Running Smoothly'}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
                  {isUr ? 'آپ کی دکان کا ڈیٹا مکمل محفوظ ہے' : 'Your Shop Data is Protected'}
                </h2>
                <p className="text-xs text-emerald-100/90 mt-0.5">
                  {userLabel} • Shop ID: <span className="font-mono">{shop.id.slice(0, 12)}</span>
                </p>
              </div>
            </div>

            <a
              href={`/api/shop/security/export${tq}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] text-sm font-extrabold shadow-md transition"
            >
              <Download className="w-4 h-4" />
              <span>{isUr ? 'مکمل بیک اپ ڈاؤن لوڈ کریں' : 'Download Full Backup (.json)'}</span>
            </a>
          </div>

          {/* 3 Protection Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-slate-900">
                {isUr ? 'مکمل الگ ڈیٹا بیس' : 'Strict Tenant Isolation'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isUr
                  ? 'آپ کی ہر انٹری آپ کی shop ID کے ساتھ مقفل ہے۔ کوئی اور دکاندار اسے نہیں دیکھ سکتا۔'
                  : 'Every product, sale, vendor, and khata entry is scoped to your unique Shop ID. Zero cross-shop access.'}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-4 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                <Database className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-slate-900">
                {isUr ? 'کلاؤڈ PostgreSQL بیک اپ' : 'Live Cloud Storage'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isUr
                  ? 'ہر سیل اور خریداری محفوظ کلاؤڈ سرور پر فوراً سیو ہوتی ہے۔'
                  : 'Every transaction saves instantaneously to Neon PostgreSQL with encrypted SSL connections.'}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-4 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Server className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-slate-900">
                {isUr ? 'انکرپٹڈ لاگ ان سیشن' : 'Encrypted Auth Sessions'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isUr
                  ? 'مضبوط bcrypt پاسورڈ اور HTTP-only JWT سیکیور کوکیز استعمال ہوتی ہیں۔'
                  : 'Protected with bcrypt password hashing and HTTP-only signed JWT session cookies.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Protected Records Count */}
            <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden">
              <div className="glass-panel-head text-white px-4 py-2.5 text-xs font-bold flex items-center justify-between">
                <span>{isUr ? 'محفوظ ریکارڈز کی تعداد' : 'Protected Record Summary'}</span>
                <span className="bg-white/20 px-2.5 py-0.5 rounded-full">
                  {totalRecords} {isUr ? 'کل ریکارڈز' : 'total'}
                </span>
              </div>
              <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  [isUr ? 'سامان' : 'Products', counts.products],
                  [isUr ? 'خریداری' : 'Purchases', counts.purchases],
                  [isUr ? 'فروخت' : 'Sales', counts.sales],
                  [isUr ? 'اخراجات' : 'Expenses', counts.expenses],
                  [isUr ? 'سپلائرز' : 'Vendors', counts.vendors],
                  [isUr ? 'سپلائر بل/ادائیگی' : 'Vendor Txns', counts.vendorTransactions],
                  [isUr ? 'کسٹمرز' : 'Customers', counts.customers],
                  [isUr ? 'کھاتہ انٹریاں' : 'Khata Txns', counts.customerTransactions],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="rounded-xl bg-white border border-slate-200 py-3 px-2"
                  >
                    <div className="text-2xl font-extrabold text-[#0f4c81]">{val}</div>
                    <div className="text-[11px] font-semibold text-slate-600 mt-0.5">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Change Password Card */}
            <div className="lg:col-span-5 glass-card rounded-2xl overflow-hidden">
              <div className="glass-panel-head text-white px-4 py-2.5 text-xs font-bold flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#FFD166]" />
                <span>{isUr ? 'پاسورڈ تبدیل کریں' : 'Change Login Password'}</span>
              </div>
              <form onSubmit={handlePasswordChange} className="p-4 space-y-3">
                {statusMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold ${
                      statusMsg.type === 'ok'
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border border-rose-200 text-rose-700'
                    }`}
                  >
                    {statusMsg.type === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{statusMsg.msg}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isUr ? 'موجودہ پاسورڈ' : 'Current Password'}
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isUr ? 'نیا پاسورڈ (کم از کم 6)' : 'New Password (min 6 chars)'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isUr ? 'نیا پاسورڈ دوبارہ' : 'Confirm New Password'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 rounded-xl bg-[#0f6b47] hover:bg-[#0b5639] text-white text-sm font-bold cursor-pointer disabled:opacity-60 transition"
                >
                  {saving
                    ? isUr
                      ? 'اپ ڈیٹ ہو رہا ہے...'
                      : 'Updating...'
                    : isUr
                    ? 'پاسورڈ تبدیل کریں'
                    : 'Update Password'}
                </button>
              </form>
            </div>
          </div>
        </div>

        <ShopBottomNav active="security" supportShopId={supportShopId} lang={lang} />
      </div>
    </div>
  );
}
