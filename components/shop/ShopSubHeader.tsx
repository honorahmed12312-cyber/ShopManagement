'use client';

import Link from 'next/link';
import { ArrowLeft, Globe, LogOut, Store } from 'lucide-react';
import type { Lang } from './lang';
import { ShopThemeSelect } from './ShopThemeSelect';
import { ShopPwaControls } from './ShopPwaControls';

export function ShopSubHeader({
  shopId,
  shopName,
  pageTitle,
  pageSubtitle,
  supportShopId,
  isSuperAdminSupport,
  lang,
  onToggleLang,
  onSynced,
  rightSlot,
}: {
  shopId?: string;
  shopName: string;
  pageTitle: string;
  pageSubtitle: string;
  supportShopId?: string | null;
  isSuperAdminSupport: boolean;
  lang: Lang;
  onToggleLang: (next: Lang) => void;
  onSynced?: () => void;
  rightSlot?: React.ReactNode;
}) {
  const isUr = lang === 'ur';
  const backHref = supportShopId
    ? `/shop?tenantId=${encodeURIComponent(supportShopId)}`
    : '/shop';

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.assign('/login');
  }

  return (
    <>
      {isSuperAdminSupport && supportShopId && (
        <div className="bg-amber-100/90 border-b border-amber-300/70 text-amber-900 px-4 py-1.5 text-xs font-semibold flex items-center justify-between no-print">
          <span>
            Support Mode Active • Tenant ID: {supportShopId} ({shopName})
          </span>
          <Link href="/admin" className="underline font-bold">
            Back to Super Admin
          </Link>
        </div>
      )}

      <header
        dir={isUr ? 'rtl' : 'ltr'}
        className="sticky top-0 z-40 glass-header text-white px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-[0_6px_22px_-10px_rgba(10,48,85,0.5)]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={backHref}
            onClick={(e) => {
              if (typeof navigator !== 'undefined' && !navigator.onLine) {
                e.preventDefault();
                window.location.assign(backHref);
              }
            }}
            title={isUr ? 'رجسٹر پر واپس' : 'Back to Register'}
            className="w-10 h-10 rounded-xl glass-pill-btn flex items-center justify-center shrink-0 hover:-translate-x-0.5 transition"
          >
            <ArrowLeft className={`w-5 h-5 ${isUr ? 'rotate-180' : ''}`} />
          </Link>
          <div className="w-11 h-11 rounded-2xl glass-pill-btn hidden sm:flex items-center justify-center shrink-0">
            <Store className="w-5 h-5 text-[#FFD166]" />
          </div>
          <div className="min-w-0">
            <h1
              className={`text-lg sm:text-xl font-extrabold text-[#FFD166] tracking-tight leading-tight truncate ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              {pageTitle}
            </h1>
            <p
              className={`text-[11.5px] text-sky-100/90 truncate ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              {shopName} • {pageSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 no-print">
          {rightSlot}
          {shopId && <ShopPwaControls shopId={shopId} lang={lang} onSynced={onSynced} />}
          <ShopThemeSelect lang={lang} />
          <div className="inline-flex items-center rounded-xl glass-pill-btn p-0.5 gap-0.5">
            <Globe className="w-3.5 h-3.5 text-amber-300 mx-1.5" />
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                lang === 'en'
                  ? 'bg-white text-[#0A3055] shadow-sm'
                  : 'text-sky-100 hover:bg-white/10'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('ur')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-urdu cursor-pointer transition ${
                lang === 'ur'
                  ? 'bg-white text-[#0A3055] shadow-sm'
                  : 'text-sky-100 hover:bg-white/10'
              }`}
            >
              اردو
            </button>
          </div>
          <Link
            href={backHref}
            onClick={(e) => {
              if (typeof navigator !== 'undefined' && !navigator.onLine) {
                e.preventDefault();
                window.location.assign(backHref);
              }
            }}
            className={`inline-flex items-center gap-1.5 glass-pill-btn px-3.5 py-1.5 rounded-xl text-xs font-bold ${
              isUr ? 'font-urdu' : ''
            }`}
          >
            <span>{isUr ? 'ہوم رجسٹر' : 'Register'}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="inline-flex items-center gap-1 bg-rose-500/90 hover:bg-rose-600 border border-white/25 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-md cursor-pointer transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>
    </>
  );
}
