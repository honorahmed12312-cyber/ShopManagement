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
  Palette,
  Check,
} from 'lucide-react';
import { LogoutButton } from '@/components/LogoutButton';

export type AdminThemeId =
  | 'bitepoint'
  | 'slate-gold'
  | 'cobalt-drive'
  | 'burgundy-glass';

const ADMIN_THEMES: Array<{
  id: AdminThemeId;
  name: string;
  tag: string;
  sidebar: string;
  canvas: string;
  accent: string;
  pill: string;
}> = [
  {
    id: 'bitepoint',
    name: 'Bitepoint',
    tag: 'Teal & Gold',
    sidebar: '#ffffff',
    canvas: '#f3f3ec',
    accent: '#0f6960',
    pill: '#ffce44',
  },
  {
    id: 'slate-gold',
    name: 'Slate Gold',
    tag: 'Pine & Brass',
    sidebar: '#3e5656',
    canvas: '#e5ecee',
    accent: '#3e5656',
    pill: '#d1a234',
  },
  {
    id: 'cobalt-drive',
    name: 'Cobalt Drive',
    tag: 'Royal Blue',
    sidebar: '#1d64dc',
    canvas: '#f7f9fe',
    accent: '#1d64dc',
    pill: '#ffffff',
  },
  {
    id: 'burgundy-glass',
    name: 'Burgundy Glass',
    tag: 'Wine & Rose',
    sidebar: '#6c494f',
    canvas: '#dfc9c7',
    accent: '#822245',
    pill: '#ffffff',
  },
];

const THEME_STORAGE_KEY = 'admin_theme';
const DEFAULT_THEME: AdminThemeId = 'bitepoint';

export function AdminSidebarLayout({
  activePath,
  adminName,
  children,
}: {
  activePath:
    | '/admin'
    | '/admin/users'
    | '/admin/billing'
    | '/admin/plans'
    | '/admin/announcements'
    | '/admin/logs';
  adminName: string;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<AdminThemeId>(DEFAULT_THEME);

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (ADMIN_THEMES.some((t) => t.id === saved)) {
      setTheme(saved as AdminThemeId);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, DEFAULT_THEME);
    }
  }, []);

  function selectTheme(next: AdminThemeId) {
    setTheme(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  const activeTheme =
    ADMIN_THEMES.find((t) => t.id === theme) ?? ADMIN_THEMES[0];

  const navItems = [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard, ready: true },
    { href: '/admin/users', label: 'Users & Tenants', icon: Users, ready: true },
    { href: '/admin/billing', label: 'Shops / Billing', icon: Store, ready: true },
    { href: '/admin/plans', label: 'Plans & Payments', icon: CreditCard, ready: true },
    { href: '/admin/announcements', label: 'Announcements', icon: Megaphone, ready: true },
    { href: '/admin/logs', label: 'Recent Activity Logs', icon: FileText, ready: true },
    { href: '#', label: 'Starter Templates', icon: Package, ready: false },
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
        <div className="px-5 py-5 border-b admin-sidebar-divider flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl admin-brand-mark flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-[15px] tracking-tight truncate">
                onlinekhataapp Admin
              </div>
              <div className="text-[11px] admin-sidebar-muted truncate">
                SaaS Control Center
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-xl admin-sidebar-panel cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="px-3 pt-4 pb-2">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] admin-sidebar-muted">
            Workspace
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = activePath === item.href;
              if (!item.ready) {
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-[13px] font-medium admin-sidebar-muted opacity-65 cursor-not-allowed select-none"
                  >
                    <span className="inline-flex items-center gap-3 min-w-0">
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider admin-sidebar-panel px-1.5 py-0.5 rounded-md shrink-0">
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
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-bold transition-all ${
                    isActive ? 'admin-nav-active' : 'admin-nav-item'
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Theme Switcher + Profile & Logout */}
      <div className="p-3.5 border-t admin-sidebar-divider space-y-2.5">
        {/* 4 Visual Theme Mini-Cards */}
        <div className="rounded-2xl admin-sidebar-panel p-2.5">
          <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider admin-sidebar-muted">
              <Palette className="w-3.5 h-3.5" />
              <span>Theme</span>
            </span>
            <span className="text-[10.5px] font-bold truncate">
              {activeTheme.name}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ADMIN_THEMES.map((item) => {
              const selected = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.name} — ${item.tag}`}
                  aria-label={`Switch to ${item.name} theme`}
                  aria-pressed={selected}
                  onClick={() => selectTheme(item.id)}
                  className={`group rounded-xl p-1.5 text-left transition cursor-pointer relative overflow-hidden border ${
                    selected
                      ? 'border-current ring-2 ring-current/30 shadow-sm'
                      : 'border-black/10 opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: item.canvas }}
                >
                  {/* Mini UI Preview */}
                  <div className="flex items-stretch h-7 rounded-md overflow-hidden border border-black/10 mb-1">
                    <div
                      className="w-4 shrink-0 flex flex-col justify-center items-center gap-0.5 p-0.5"
                      style={{ backgroundColor: item.sidebar }}
                    >
                      <span
                        className="w-2.5 h-1 rounded-full"
                        style={{ backgroundColor: item.pill }}
                      />
                      <span
                        className="w-2 h-0.5 rounded-full opacity-50"
                        style={{
                          backgroundColor:
                            item.sidebar === '#ffffff' ? '#334155' : '#ffffff',
                        }}
                      />
                    </div>
                    <div className="flex-1 p-1 flex flex-col justify-between bg-white/60">
                      <div className="flex items-center gap-0.5">
                        <span
                          className="w-3 h-2 rounded-xs"
                          style={{ backgroundColor: item.accent }}
                        />
                        <span className="flex-1 h-2 rounded-xs bg-white/90 border border-black/5" />
                      </div>
                      <span
                        className="w-full h-1.5 rounded-xs"
                        style={{ backgroundColor: item.pill }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 px-0.5">
                    <span className="text-[9.5px] font-extrabold leading-tight truncate text-slate-900">
                      {item.name}
                    </span>
                    {selected && (
                      <span
                        className="w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.accent, color: '#ffffff' }}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Profile & Logout */}
        <div className="rounded-2xl admin-sidebar-panel p-3 space-y-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl admin-brand-mark text-xs font-extrabold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">{adminName}</div>
              <div className="text-[10.5px] admin-sidebar-muted flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Super Admin</span>
              </div>
            </div>
          </div>
          <LogoutButton className="w-full justify-center admin-logout-btn rounded-xl py-2 text-xs font-bold" />
        </div>
      </div>
    </div>
  );

  return (
    <div
      data-admin-theme={theme}
      className="min-h-screen admin-shell relative flex flex-col lg:flex-row overflow-x-hidden"
    >
      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 admin-sidebar border-b px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="w-9 h-9 rounded-xl admin-sidebar-panel flex items-center justify-center cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-xl admin-brand-mark flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold leading-tight truncate">
              onlinekhataapp Admin
            </div>
            <div className="text-[10.5px] admin-sidebar-muted truncate">
              {activePath === '/admin' ? 'Overview' : 'Users & Tenants'}
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold admin-sidebar-panel shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          {activeTheme.name}
        </span>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[84vw] h-full admin-sidebar overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:w-[264px] lg:sticky lg:top-0 lg:h-screen admin-sidebar flex-col shrink-0 z-20 overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="relative z-10 flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
        {children}
      </main>
    </div>
  );
}
