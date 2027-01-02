'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Globe, Home, LogOut, Menu, Store, X } from 'lucide-react';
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
  const [showMobileMenu, setShowMobileMenu] = useState(false);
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
        <div className="bg-amber-100/90 border-b border-amber-300/70 text-amber-900 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold flex flex-wrap items-center justify-between gap-1 no-print">
          <span className="truncate">
            Support Mode Active • {shopName}
          </span>
          <Link href="/admin" className="underline font-bold shrink-0">
            Back to Super Admin
          </Link>
        </div>
      )}

      <header
        dir={isUr ? 'rtl' : 'ltr'}
        className="sticky top-0 z-40 glass-header text-white px-2.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 shadow-[0_6px_22px_-10px_rgba(10,48,85,0.5)]"
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
          <Link
            href={backHref}
            onClick={(e) => {
              if (typeof navigator !== 'undefined' && !navigator.onLine) {
                e.preventDefault();
                window.location.assign(backHref);
              }
            }}
            title={isUr ? 'رجسٹر پر واپس' : 'Back to Register'}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl glass-pill-btn flex items-center justify-center shrink-0 hover:-translate-x-0.5 transition"
          >
            <ArrowLeft className={`w-4 h-4 sm:w-5 sm:h-5 ${isUr ? 'rotate-180' : ''}`} />
          </Link>
          <div className="w-11 h-11 rounded-2xl glass-pill-btn hidden sm:flex items-center justify-center shrink-0">
            <Store className="w-5 h-5 text-[#FFD166]" />
          </div>
          <div className="min-w-0">
            <h1
              className={`text-[15px] sm:text-xl font-extrabold text-[#FFD166] tracking-tight leading-tight truncate ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              {pageTitle}
            </h1>
            <p
              className={`text-[10.5px] sm:text-[11.5px] text-sky-100/90 truncate ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              <span className="sm:hidden">{shopName}</span>
              <span className="hidden sm:inline">{shopName} • {pageSubtitle}</span>
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0 no-print">
          {shopId && (
            <ShopPwaControls shopId={shopId} lang={lang} onSynced={onSynced} />
          )}

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            aria-label={isUr ? 'مینیو کھولیں' : 'Open menu'}
            onClick={() => setShowMobileMenu(true)}
            className="sm:hidden inline-flex items-center justify-center glass-pill-btn w-8 h-8 rounded-xl cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4 text-[#FFD166]" />
          </button>

          {/* Desktop Controls (exact original layout, hidden on mobile) */}
          <div className="hidden sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
            {rightSlot}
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
        </div>
      </header>

      {/* Mobile Slide-Over Menu Drawer */}
      {showMobileMenu && (
        <div className="sm:hidden fixed inset-0 z-[70] no-print flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={() => setShowMobileMenu(false)}
          />
          <aside
            dir={isUr ? 'rtl' : 'ltr'}
            className="relative z-10 w-[82vw] max-w-[300px] h-full bg-white shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="glass-header text-white px-4 py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className={`text-sm font-extrabold text-[#FFD166] truncate ${isUr ? 'font-urdu' : ''}`}>
                  {pageTitle}
                </div>
                <div className="text-[10.5px] text-sky-100/85 truncate">
                  {shopName}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileMenu(false)}
                aria-label="Close menu"
                className="w-8 h-8 rounded-xl glass-pill-btn flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              {rightSlot && (
                <div>
                  <div className={`text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1 ${isUr ? 'font-urdu text-[11px]' : ''}`}>
                    {isUr ? 'پرنٹ / ایکسپورٹ' : 'Page Actions'}
                  </div>
                  <div
                    onClick={() => setShowMobileMenu(false)}
                    className="rounded-xl bg-[#0b3564] p-2.5 flex flex-wrap items-center gap-2 text-white"
                  >
                    {rightSlot}
                  </div>
                </div>
              )}

              <div>
                <div className={`text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1 ${isUr ? 'font-urdu text-[11px]' : ''}`}>
                  {isUr ? 'زبان اور تھیم' : 'Preferences'}
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                    <span className={`inline-flex items-center gap-2 text-xs font-bold text-slate-700 ${isUr ? 'font-urdu' : ''}`}>
                      <Globe className="w-4 h-4 text-amber-600" />
                      <span>{isUr ? 'زبان' : 'Language'}</span>
                    </span>
                    <div className="inline-flex items-center rounded-lg bg-slate-200/80 p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => onToggleLang('en')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                          lang === 'en'
                            ? 'bg-[#0A3055] text-white shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleLang('ur')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold font-urdu cursor-pointer transition ${
                          lang === 'ur'
                            ? 'bg-[#0A3055] text-white shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        اردو
                      </button>
                    </div>
                  </div>
                  <ShopThemeSelect lang={lang} variant="drawer" />
                </div>
              </div>

              <div>
                <div className={`text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1 ${isUr ? 'font-urdu text-[11px]' : ''}`}>
                  {isUr ? 'نیویگیشن' : 'Navigation'}
                </div>
                <Link
                  href={backHref}
                  onClick={(e) => {
                    setShowMobileMenu(false);
                    if (typeof navigator !== 'undefined' && !navigator.onLine) {
                      e.preventDefault();
                      window.location.assign(backHref);
                    }
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 text-xs font-bold ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  <Home className="w-4 h-4 text-[#0F4C81]" />
                  <span>{isUr ? 'ہوم رجسٹر پر واپس' : 'Back to Register'}</span>
                </Link>
              </div>
            </div>

            <div className="p-3.5 border-t border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() => {
                  setShowMobileMenu(false);
                  handleLogout();
                }}
                className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm cursor-pointer transition ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                <LogOut className="w-4 h-4" />
                <span>{isUr ? 'لاگ آؤٹ' : 'Logout'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
