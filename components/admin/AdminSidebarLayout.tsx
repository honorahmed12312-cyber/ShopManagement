'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Users,
  Store,
  CreditCard,
  Package,
  Megaphone,
  ShieldCheck,
  FileText,
  Menu,
  X,
  Sparkles,
  Palette,
} from 'lucide-react';
import { LogoutButton } from '@/components/LogoutButton';

type AdminThemeId = 'obsidian' | 'emerald' | 'ocean' | 'sunset' | 'royal';

const ADMIN_THEMES: Array<{
  id: AdminThemeId;
  name: string;
  swatch: string;
  dot: string;
}> = [
  {
    id: 'obsidian',
    name: 'Midnight Aurora',
    swatch: 'from-indigo-500 via-violet-500 to-amber-400',
    dot: 'bg-indigo-400',
  },
  {
    id: 'emerald',
    name: 'Emerald Luxe',
    swatch: 'from-emerald-500 via-teal-400 to-yellow-300',
    dot: 'bg-emerald-400',
  },
  {
    id: 'ocean',
    name: 'Sapphire Abyss',
    swatch: 'from-sky-500 via-cyan-400 to-blue-500',
    dot: 'bg-cyan-400',
  },
  {
    id: 'sunset',
    name: 'Velvet Crimson',
    swatch: 'from-rose-500 via-fuchsia-500 to-orange-300',
    dot: 'bg-rose-400',
  },
  {
    id: 'royal',
    name: 'Royal Gold',
    swatch: 'from-amber-600 via-amber-400 to-yellow-200',
    dot: 'bg-amber-400',
  },
];

const THEME_STORAGE_KEY = 'admin_theme';

export function AdminSidebarLayout({
  activePath,
  adminName,
  children,
}: {
  activePath: '/admin' | '/admin/users';
  adminName: string;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<AdminThemeId>('obsidian');

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (ADMIN_THEMES.some((t) => t.id === saved)) {
      setTheme(saved as AdminThemeId);
    }
  }, []);

  function selectTheme(next: AdminThemeId) {
    setTheme(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  const activeTheme = ADMIN_THEMES.find((t) => t.id === theme) ?? ADMIN_THEMES[0];

  const navItems = [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard, ready: true },
    { href: '/admin/users', label: 'Users & Tenants', icon: Users, ready: true },
    { href: '#', label: 'Shops / Billing', icon: Store, ready: false },
    { href: '#', label: 'Plans & Payments', icon: CreditCard, ready: false },
    { href: '#', label: 'Starter Templates', icon: Package, ready: false },
    { href: '#', label: 'Announcements', icon: Megaphone, ready: false },
    { href: '#', label: 'Audit Logs', icon: FileText, ready: false },
  ];

  const initials = (adminName || 'A')
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div>
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-[#091220] flex items-center justify-center shadow-[0_10px_25px_-8px_rgba(245,158,11,0.65)] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm tracking-wide text-white flex items-center gap-1.5">
                <span>HISAB ADMIN</span>
                <Sparkles className="w-3 h-3 text-amber-300" />
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                SaaS Control Center
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="px-3 pt-4 pb-2">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Workspace
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = activePath === item.href;
              if (!item.ready) {
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-[13px] font-medium text-slate-500/85 cursor-not-allowed select-none"
                  >
                    <span className="inline-flex items-center gap-3 min-w-0">
                      <item.icon className="w-4 h-4 shrink-0 opacity-70" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="text-[9.5px] font-bold uppercase tracking-wider bg-white/[0.05] border border-white/[0.08] text-slate-400 px-1.5 py-0.5 rounded-md shrink-0">
                      Soon
                    </span>
                  </div>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-all ${
                    isActive
                      ? 'admin-nav-active text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
                  }`}
                >
                  <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-indigo-300/80'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Theme Switcher + Profile & Logout Glass Card */}
      <div className="p-3.5 border-t border-white/[0.08] space-y-2.5">
        {/* 5-Theme Glass Switcher */}
        <div className="rounded-2xl bg-white/[0.045] border border-white/[0.09] p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              <Palette className="w-3.5 h-3.5 text-amber-300" />
              <span>Theme</span>
            </span>
            <span className="text-[10.5px] font-semibold text-white/90 truncate">
              {activeTheme.name}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {ADMIN_THEMES.map((item) => {
              const selected = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.name}
                  aria-label={`Switch to ${item.name} theme`}
                  onClick={() => selectTheme(item.id)}
                  className={`h-7 rounded-xl bg-gradient-to-br ${item.swatch} cursor-pointer transition-all relative ${
                    selected
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950 scale-105 shadow-lg'
                      : 'opacity-70 hover:opacity-100 hover:scale-105'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.045] border border-white/[0.09] p-3 space-y-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 shadow-md">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{adminName}</div>
              <div className="text-[10.5px] font-semibold text-emerald-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Super Admin</span>
              </div>
            </div>
          </div>
          <LogoutButton className="w-full justify-center bg-rose-500/15 hover:bg-rose-500/28 border border-rose-400/25 text-rose-200 hover:text-white rounded-xl py-2 text-xs font-bold" />
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-admin-theme={theme}
      className="min-h-screen admin-aurora-bg relative flex flex-col lg:flex-row overflow-x-hidden"
    >
      {/* Ambient Floating Aurora Orbs */}
      <div className="pointer-events-none fixed -top-32 -left-24 w-[420px] h-[420px] rounded-full admin-orb-1 blur-[120px] transition-colors duration-500" />
      <div className="pointer-events-none fixed top-1/3 -right-32 w-[400px] h-[400px] rounded-full admin-orb-2 blur-[130px] transition-colors duration-500" />
      <div className="pointer-events-none fixed -bottom-32 left-1/3 w-[440px] h-[440px] rounded-full admin-orb-3 blur-[130px] transition-colors duration-500" />

      {/* Mobile Glass Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 admin-sidebar-glass border-b px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="w-9 h-9 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-[#091220] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-white leading-tight truncate">
              HISAB ADMIN
            </div>
            <div className="text-[10.5px] text-slate-400 truncate">
              {activePath === '/admin' ? 'Overview' : 'Users & Tenants'}
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Live
        </span>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full admin-sidebar-glass border-r">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Glass Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] lg:sticky lg:top-0 lg:h-screen admin-sidebar-glass border-r flex-col shrink-0 z-20">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="relative z-10 flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
        {children}
      </main>
    </div>
  );
}
