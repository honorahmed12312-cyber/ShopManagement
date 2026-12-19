import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Sparkles,
  Store,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminSidebarLayout } from '@/components/admin/AdminSidebarLayout';
import { AdminPageSkeleton } from '@/components/shop/ShopSkeleton';

function actionBadgeStyle(action: string): string {
  if (action.includes('REGISTER')) {
    return 'bg-amber-500/15 border-amber-400/30 text-amber-200';
  }
  if (action.includes('DELETE')) {
    return 'bg-rose-500/15 border-rose-400/30 text-rose-200';
  }
  if (action.includes('CREATE') || action.includes('LOGIN')) {
    return 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200';
  }
  return 'bg-indigo-500/15 border-indigo-400/30 text-indigo-200';
}

async function SuperAdminContent() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'SUPER_ADMIN') redirect('/shop');

  const [
    totalShops,
    activeShops,
    trialShops,
    suspendedShops,
    pendingUsers,
    paymentsAgg,
    shops,
    recentLogs,
  ] = await Promise.all([
    prisma.shop.count(),
    prisma.shop.count({ where: { status: 'ACTIVE' } }),
    prisma.shop.count({ where: { status: 'TRIAL' } }),
    prisma.shop.count({ where: { status: 'SUSPENDED' } }),
    prisma.user.count({ where: { isActive: false } }),
    prisma.subscriptionPayment.aggregate({
      where: { status: 'PAID' },
      _sum: { amount: true },
    }),
    prisma.shop.findMany({
      include: {
        plan: { select: { name: true, price: true } },
        _count: { select: { products: true, sales: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.auditLog.findMany({
      include: {
        shop: { select: { name: true } },
        actorUser: { select: { username: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  const totalCollectedRevenue = Number(paymentsAgg._sum.amount ?? 0);

  return (
    <AdminSidebarLayout activePath="/admin" adminName={session.fullName}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Hero Header */}
        <div className="admin-glass rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 right-10 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Control Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Welcome back,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-300 to-indigo-200">
                {session.fullName}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/80">
              Multi-tenant shop monitoring, approvals, and live PostgreSQL telemetry
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5">
            {pendingUsers > 0 && (
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-bold transition"
              >
                <Clock3 className="w-3.5 h-3.5" />
                <span>{pendingUsers} Pending Approval</span>
              </Link>
            )}
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/12 border border-emerald-400/25 text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Neon DB Live</span>
            </span>
            <Link
              href="/admin/users"
              className="login-cta inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[#091220] text-xs sm:text-sm font-extrabold"
            >
              <UserPlus className="w-4 h-4" />
              <span>Manage / Add Users</span>
            </Link>
          </div>
        </div>

        {/* 5 Luminous Glass KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4">
          <div className="admin-glass admin-glass-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300/85">
                Total Shops
              </span>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-white tracking-tight">
              {totalShops}
            </div>
          </div>

          <div className="admin-glass admin-glass-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300/90">
                Active
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-emerald-300 tracking-tight">
              {activeShops}
            </div>
          </div>

          <div className="admin-glass admin-glass-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300/90">
                Trial
              </span>
              <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 flex items-center justify-center">
                <Clock3 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-cyan-300 tracking-tight">
              {trialShops}
            </div>
          </div>

          <div className="admin-glass admin-glass-hover rounded-2xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300/90">
                Suspended
              </span>
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/30 text-rose-300 flex items-center justify-center">
                <AlertOctagon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-rose-300 tracking-tight">
              {suspendedShops}
            </div>
          </div>

          <div className="admin-glass admin-glass-hover rounded-2xl p-4 sm:p-5 col-span-2 sm:col-span-1 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90">
                Revenue
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-[1.7rem] font-extrabold text-amber-300 tracking-tight truncate">
              Rs. {totalCollectedRevenue.toLocaleString('en-PK')}
            </div>
          </div>
        </div>

        {/* Registered Shops Glass Table */}
        <div className="admin-glass rounded-3xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Registered Shops (Tenants)
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-300 bg-white/[0.06] border border-white/10 px-3 py-1 rounded-full">
              {shops.length} {shops.length === 1 ? 'Shop' : 'Shops'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="bg-white/[0.035] text-slate-400 text-[11px] font-bold uppercase tracking-wider border-b border-white/[0.08]">
                  <th className="px-5 py-3 text-left">Shop Name</th>
                  <th className="px-4 py-3 text-left">Owner / Phone</th>
                  <th className="px-4 py-3 text-left">Plan</th>
                  <th className="px-4 py-3 text-center">Products</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Support View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {shops.map((shop) => (
                  <tr key={shop.id} className="hover:bg-white/[0.04] transition">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-white">{shop.name}</div>
                      <div className="text-[11.5px] text-slate-400 mt-0.5">
                        {shop.city || shop.category} •{' '}
                        <span className="font-mono text-slate-500">{shop.id.slice(0, 8)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-200">{shop.ownerName}</div>
                      <div className="text-xs text-slate-400 font-mono">{shop.phone}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-semibold text-slate-200">
                        {shop.plan?.name || 'Custom'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-white">
                      {shop._count.products}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          shop.status === 'ACTIVE'
                            ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                            : shop.status === 'TRIAL'
                            ? 'bg-cyan-500/15 border-cyan-400/30 text-cyan-300'
                            : 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                        }`}
                      >
                        {shop.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/shop?tenantId=${shop.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/35 text-indigo-200 hover:text-white text-xs font-bold transition"
                      >
                        <span>Open Shop</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
                {shops.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-400 mb-3">
                        <Store className="w-6 h-6" />
                      </div>
                      <div className="text-sm font-bold text-slate-200">
                        No shops registered yet
                      </div>
                      <p className="text-xs text-slate-400 mt-1 mb-4">
                        Add your first shopkeeper account or wait for new self-registrations.
                      </p>
                      <Link
                        href="/admin/users"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/35 text-indigo-100 text-xs font-bold transition"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Go to Users &amp; Tenants</span>
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity Logs Timeline */}
        <div className="admin-glass rounded-3xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-500/20 border border-violet-400/30 text-violet-300 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Recent Activity Logs
            </h2>
          </div>

          <div className="divide-y divide-white/[0.06] text-xs sm:text-sm">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-white/[0.03] transition"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold tracking-wide shrink-0 ${actionBadgeStyle(log.action)}`}
                  >
                    {log.action}
                  </span>
                  {log.details && (
                    <span className="text-slate-200/90 break-words">{log.details}</span>
                  )}
                  {log.shop && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-cyan-500/12 border border-cyan-400/25 text-cyan-300">
                      {log.shop.name}
                    </span>
                  )}
                </div>
                <span
                  className="text-[11px] text-slate-400 font-mono shrink-0"
                  suppressHydrationWarning
                >
                  {log.createdAt.toLocaleString('en-PK', {
                    timeZone: 'Asia/Karachi',
                  })}
                </span>
              </div>
            ))}
            {recentLogs.length === 0 && (
              <div className="px-6 py-10 text-center text-slate-400 text-sm">
                No activity logs recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSidebarLayout>
  );
}

export default function SuperAdminDashboardPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <SuperAdminContent />
    </Suspense>
  );
}
