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
} from 'lucide-react';
import { LogoutButton } from '@/components/LogoutButton';

export function AdminSidebarLayout({
  activePath,
  adminName,
  children,
}: {
  activePath: '/admin' | '/admin/users';
  adminName: string;
  children: React.ReactNode;
}) {
  const navItems = [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard, ready: true },
    { href: '/admin/users', label: 'Users & Tenants', icon: Users, ready: true },
    { href: '#', label: 'Shops / Billing', icon: Store, ready: false },
    { href: '#', label: 'Plans & Payments', icon: CreditCard, ready: false },
    { href: '#', label: 'Starter Templates', icon: Package, ready: false },
    { href: '#', label: 'Announcements', icon: Megaphone, ready: false },
    { href: '#', label: 'Audit Logs', icon: FileText, ready: false },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Super Admin Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-100 flex flex-col justify-between shrink-0">
        <div>
          <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide">SUPER ADMIN</div>
              <div className="text-xs text-slate-400">Multi-Tenant SaaS</div>
            </div>
          </div>

          <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = activePath === item.href;
              if (!item.ready) {
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 cursor-not-allowed whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-3">
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                      Phase 2
                    </span>
                  </div>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-600 text-white shadow'
                      : 'text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 flex md:flex-col items-center md:items-stretch justify-between gap-2">
          <div className="text-xs text-slate-400">
            Signed in as <span className="text-white font-semibold">{adminName}</span>
          </div>
          <LogoutButton className="justify-center bg-slate-800 hover:bg-slate-700 text-slate-200" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">{children}</main>
    </div>
  );
}
