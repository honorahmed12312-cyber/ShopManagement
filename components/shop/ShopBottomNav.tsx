'use client';

import Link from 'next/link';
import {
  Handshake,
  BookText,
  Calculator,
  ShieldCheck,
  History,
} from 'lucide-react';
import { isShopRouteCachedOffline } from '@/lib/offline-sync';
import type { Lang } from './lang';

export type ShopNavKey =
  | 'register'
  | 'vendors'
  | 'khata'
  | 'reports'
  | 'security'
  | 'history';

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
      title: isUr ? 'منافع اور رپورٹس' : 'Profit & Reports',
      subtitle: isUr ? 'سیل، خرچہ اور خالص منافع' : 'Daily sale, expense & profit',
      icon: Calculator,
      iconBg: 'bg-emerald-50 border-emerald-200/80',
      iconColor: 'text-[#0b8a3e]',
      activeRing: 'ring-2 ring-[#0b8a3e]/40 bg-emerald-50/90 border-emerald-200',
    },
    {
      key: 'history',
      href: `/shop/history${qs}`,
      title: isUr ? 'بل اور واپسی' : 'Bills & Returns',
      subtitle: isUr ? 'بل تلاش، پرنٹ اور واپسی' : 'Find, print & return bills',
      icon: History,
      iconBg: 'bg-indigo-50 border-indigo-200/80',
      iconColor: 'text-[#4338ca]',
      activeRing: 'ring-2 ring-[#4338ca]/40 bg-indigo-50/90 border-indigo-200',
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2 xl:gap-0 items-center">
        {items.map((item, idx) => {
          const isActive = active === item.key;
          const Icon = item.icon;
          return (
            <div
              key={item.key}
              className={`flex items-center min-w-0 ${
                idx > 0 ? 'xl:border-l xl:border-[#c8d8ea] xl:pl-2' : ''
              } ${isUr && idx > 0 ? 'xl:border-l-0 xl:border-r xl:pl-0 xl:pr-2' : ''}`}
            >
              <Link
                href={item.href}
                onClick={async (e) => {
                  if (typeof navigator === 'undefined' || navigator.onLine) return;
                  if (
                    item.key === 'reports' ||
                    item.key === 'history' ||
                    item.key === 'khata' ||
                    item.key === 'vendors'
                  ) {
                    e.preventDefault();
                    const pathOnly = item.href.split('?')[0];
                    const cached = await isShopRouteCachedOffline(pathOnly);
                    if (cached) {
                      window.location.assign(item.href);
                    } else if (item.key === 'reports' && onReportsOfflineFallback) {
                      onReportsOfflineFallback();
                    } else {
                      window.location.assign(item.href);
                    }
                  }
                }}
                className={`flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl border transition-all group ${
                  isActive
                    ? item.activeRing
                    : 'border-transparent hover:bg-white/95 hover:border-[#dce7f4] hover:shadow-xs'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.iconBg} ${item.iconColor}`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span
                    className={`block text-[13px] font-extrabold text-[#0b2a5b] truncate ${
                      isUr ? 'font-urdu text-[14px]' : ''
                    }`}
                  >
                    {item.title}
                  </span>
                  <span
                    className={`block text-[11px] font-medium text-[#4e647d] truncate mt-0.5 ${
                      isUr ? 'font-urdu text-[11.5px]' : ''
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
    </nav>
  );
}
