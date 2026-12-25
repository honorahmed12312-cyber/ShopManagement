'use client';

import Link from 'next/link';
import {
  Handshake,
  BookText,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Leaf,
} from 'lucide-react';
import { isShopRouteCachedOffline } from '@/lib/offline-sync';
import type { Lang } from './lang';

export type ShopNavKey =
  | 'register'
  | 'vendors'
  | 'khata'
  | 'reports'
  | 'security';

export function ShopBottomNav({
  active,
  supportShopId,
  lang = 'en',
  onReportsOfflineFallback,
}: {
  active: ShopNavKey;
  supportShopId?: string | null;
  lang?: Lang;
  onReportsOfflineFallback?: () => void;
}) {
  const isUr = lang === 'ur';
  const qs = supportShopId
    ? `?tenantId=${encodeURIComponent(supportShopId)}`
    : '';

  const items: Array<{
    key: Exclude<ShopNavKey, 'register'>;
    href: string;
    title: string;
    subtitle: string;
    icon: typeof Handshake;
    iconBg: string;
    iconColor: string;
    activeRing: string;
  }> = [
    {
      key: 'vendors',
      href: `/shop/vendors${qs}`,
      title: isUr ? 'وینڈر (سپلائر)' : 'Vendor (Supplier)',
      subtitle: isUr ? 'سپلائرز کا حساب' : 'Manage your suppliers',
      icon: Handshake,
      iconBg: 'bg-blue-50 border-blue-200/80',
      iconColor: 'text-[#1251b5]',
      activeRing: 'ring-2 ring-[#1251b5]/40 bg-blue-50/90 border-blue-200',
    },
    {
      key: 'khata',
      href: `/shop/khata${qs}`,
      title: isUr ? 'کھاتہ / کسٹمرز' : 'Khata / Customers',
      subtitle: isUr ? 'ادھار اور وصولی' : 'Track customer credit',
      icon: BookText,
      iconBg: 'bg-sky-50 border-blue-200/80',
      iconColor: 'text-[#0d4bb5]',
      activeRing: 'ring-2 ring-[#0d4bb5]/40 bg-blue-50/90 border-blue-200',
    },
    {
      key: 'reports',
      href: `/shop/reports${qs}`,
      title: isUr ? 'ڈیلی رپورٹس' : 'Daily Reports',
      subtitle: isUr ? 'سیل، منافع اور اسٹاک' : 'Sales, Profit & Stock',
      icon: Calculator,
      iconBg: 'bg-emerald-50 border-emerald-200/80',
      iconColor: 'text-[#0b8a3e]',
      activeRing: 'ring-2 ring-[#0b8a3e]/40 bg-emerald-50/90 border-emerald-200',
    },
    {
      key: 'security',
      href: `/shop/security${qs}`,
      title: isUr ? 'محفوظ اور سیکیور' : 'Safe & Secure',
      subtitle: isUr ? 'آپ کا ڈیٹا محفوظ ہے' : 'Your data is protected',
      icon: ShieldCheck,
      iconBg: 'bg-emerald-50 border-emerald-200/80',
      iconColor: 'text-[#0f9d47]',
      activeRing: 'ring-2 ring-[#0f9d47]/40 bg-emerald-50/90 border-emerald-200',
    },
  ];

  return (
    <nav
      aria-label="Shop modules"
      dir={isUr ? 'rtl' : 'ltr'}
      className="no-print mx-2 sm:mx-3 mb-3 mt-1 rounded-xl bg-gradient-to-r from-[#f4f8ff] via-white to-[#f1faf4] border border-[#d8e6f5] shadow-[0_8px_28px_-14px_rgba(15,64,120,0.22)] px-2.5 py-2"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 xl:gap-0 flex-1 items-center">
          {items.map((item, idx) => {
            const isActive = active === item.key;
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className={`flex items-center min-w-0 ${
                  idx > 0 ? 'xl:border-l xl:border-[#c8d8ea] xl:pl-2.5' : ''
                } ${isUr && idx > 0 ? 'xl:border-l-0 xl:border-r xl:pl-0 xl:pr-2.5' : ''}`}
              >
                <Link
                  href={item.href}
                  onClick={
                    item.key === 'reports' && onReportsOfflineFallback
                      ? async (e) => {
                          if (typeof navigator !== 'undefined' && !navigator.onLine) {
                            e.preventDefault();
                            const cached = await isShopRouteCachedOffline('/shop/reports');
                            if (cached) {
                              window.location.assign(item.href);
                            } else {
                              onReportsOfflineFallback();
                            }
                          }
                        }
                      : undefined
                  }
                  className={`flex items-center gap-3 w-full px-3 py-2 rounded-xl border transition-all group ${
                    isActive
                      ? item.activeRing
                      : 'border-transparent hover:bg-white/95 hover:border-[#dce7f4] hover:shadow-xs'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.iconBg} ${item.iconColor}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span
                      className={`block text-[13.5px] font-extrabold text-[#0b2a5b] truncate ${
                        isUr ? 'font-urdu text-[14.5px]' : ''
                      }`}
                    >
                      {item.title}
                    </span>
                    <span
                      className={`block text-[11.5px] font-medium text-[#4e647d] truncate mt-0.5 ${
                        isUr ? 'font-urdu text-xs' : ''
                      }`}
                    >
                      {item.subtitle}
                    </span>
                  </span>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Running Smoothly Live Pill */}
        <div
          className={`flex items-center justify-center xl:justify-end xl:border-l xl:border-[#c8d8ea] xl:pl-3 shrink-0 ${
            isUr ? 'xl:border-l-0 xl:border-r xl:pl-0 xl:pr-3' : ''
          }`}
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#e3f7e9] to-[#effbf3] border border-[#b4e4c2] px-4 py-2 shadow-xs">
            <CheckCircle2 className="w-5 h-5 text-[#0a9c40] shrink-0 fill-[#0a9c40] stroke-white" />
            <span
              className={`text-[13.5px] font-bold italic text-[#0b5e29] whitespace-nowrap ${
                isUr ? 'font-urdu not-italic text-sm' : ''
              }`}
            >
              {isUr ? 'بہترین چل رہا ہے...' : 'Running Smoothly...'}
            </span>
            <Leaf className="w-4 h-4 text-[#1da84d] shrink-0" />
          </div>
        </div>
      </div>
    </nav>
  );
}
