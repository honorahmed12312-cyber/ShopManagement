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
    return 'admin-chip-warning';
  }
  if (action.includes('DELETE')) {
    return 'admin-chip-danger';
  }
  if (action.includes('CREATE') || action.includes('LOGIN')) {
    return 'admin-chip-success';
  }
  return 'admin-chip-accent';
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
        <div className="admin-hero rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 right-10 w-64 h-64 rounded-full admin-hero-glow blur-3xl" />
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] admin-hero-accent">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Control Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, <span className="admin-hero-accent">{session.fullName}</span>
            </h1>
            <p className="text-xs sm:text-sm admin-hero-muted">
              Multi-tenant shop monitoring, approvals, and live PostgreSQL telemetry
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5">
            {pendingUsers > 0 && (
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl admin-chip-warning text-xs font-bold transition hover:opacity-90"
              >
                <Clock3 className="w-3.5 h-3.5" />
                <span>{pendingUsers} Pending Approval</span>
              </Link>
            )}
            <Link
              href="/admin/users"
              className="admin-cta inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold"
            >
              <UserPlus className="w-4 h-4" />
              <span>Manage / Add Users</span>
            </Link>
          </div>
        </div>

        {/* 5 Theme-Aware KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4">
          {/* Featured Hero KPI (Teal in Bitepoint / Slate Pine in Slate Gold / Royal Blue in Cobalt Drive) */}
          <div className="admin-kpi-hero admin-card-hover rounded-3xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider admin-kpi-hero-muted">
                Total Shops
              </span>
              <div className="w-9 h-9 rounded-2xl admin-kpi-hero-icon flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold tracking-tight">
              {totalShops}
            </div>
            <div className="text-[11px] admin-kpi-hero-muted mt-1">
              Registered tenants
            </div>
          </div>

          <div className="admin-card admin-card-hover rounded-3xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider admin-text-muted">
                Active
              </span>
              <div className="w-9 h-9 rounded-2xl admin-kpi-icon-success flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold admin-val-success tracking-tight">
              {activeShops}
            </div>
            <div className="text-[11px] admin-text-subtle mt-1">
              Live &amp; operating
            </div>
          </div>

          <div className="admin-card admin-card-hover rounded-3xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider admin-text-muted">
                Trial
              </span>
              <div className="w-9 h-9 rounded-2xl admin-kpi-icon-info flex items-center justify-center shrink-0">
                <Clock3 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold admin-val-info tracking-tight">
              {trialShops}
            </div>
            <div className="text-[11px] admin-text-subtle mt-1">
              On trial period
            </div>
          </div>

          <div className="admin-card admin-card-hover rounded-3xl p-4 sm:p-5 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider admin-text-muted">
                Suspended
              </span>
              <div className="w-9 h-9 rounded-2xl admin-kpi-icon-danger flex items-center justify-center shrink-0">
                <AlertOctagon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-extrabold admin-val-danger tracking-tight">
              {suspendedShops}
            </div>
            <div className="text-[11px] admin-text-subtle mt-1">
              Access paused
            </div>
          </div>

          {/* Featured Revenue KPI (Wine-Burgundy card in Burgundy Glass theme!) */}
          <div className="admin-kpi-rev admin-card-hover rounded-3xl p-4 sm:p-5 col-span-2 sm:col-span-1 relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider admin-kpi-rev-muted">
                Revenue
              </span>
              <div className="w-9 h-9 rounded-2xl admin-kpi-rev-icon flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-[1.65rem] font-extrabold tracking-tight truncate">
              Rs. {totalCollectedRevenue.toLocaleString('en-PK')}
            </div>
            <div className="text-[11px] admin-kpi-rev-muted mt-1">
              Total collected
            </div>
          </div>
        </div>

        {/* Registered Shops Table */}
        <div className="admin-card rounded-3xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b admin-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl admin-kpi-icon-primary flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-extrabold admin-text-heading">
                Registered Shops (Tenants)
              </h2>
            </div>
            <span className="text-xs font-bold admin-chip-neutral px-3 py-1 rounded-full">
              {shops.length} {shops.length === 1 ? 'Shop' : 'Shops'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="admin-table-head text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Shop Name</th>
                  <th className="px-4 py-3 text-left">Owner / Phone</th>
                  <th className="px-4 py-3 text-left">Plan</th>
                  <th className="px-4 py-3 text-center">Products</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right">Support View</th>
                </tr>
              </thead>
              <tbody className="admin-divide">
                {shops.map((shop) => (
                  <tr key={shop.id} className="admin-table-row">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl admin-avatar-admin text-xs font-extrabold flex items-center justify-center shrink-0">
                          {shop.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold admin-text-heading">{shop.name}</div>
                          <div className="text-[11.5px] admin-text-muted mt-0.5">
                            {shop.city || shop.category} •{' '}
                            <span className="font-mono admin-text-subtle">
                              {shop.id.slice(0, 8)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold admin-text">{shop.ownerName}</div>
                      <div className="text-xs admin-text-muted font-mono">{shop.phone}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex px-2.5 py-1 rounded-lg admin-chip-neutral text-xs font-bold">
                        {shop.plan?.name || 'Custom'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-extrabold admin-text-heading">
                      {shop._count.products}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          shop.status === 'ACTIVE'
                            ? 'admin-chip-success'
                            : shop.status === 'TRIAL'
                            ? 'admin-chip-info'
                            : 'admin-chip-danger'
                        }`}
                      >
                        {shop.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/shop?tenantId=${shop.id}`}
                        className="admin-btn-link inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold"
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
                      <div className="w-12 h-12 mx-auto rounded-2xl admin-kpi-icon-primary flex items-center justify-center mb-3">
                        <Store className="w-6 h-6" />
                      </div>
                      <div className="text-sm font-bold admin-text-heading">
                        No shops registered yet
                      </div>
                      <p className="text-xs admin-text-muted mt-1 mb-4">
                        Add your first shopkeeper account or wait for new self-registrations.
                      </p>
                      <Link
                        href="/admin/users"
                        className="admin-cta inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold"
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
        <div className="admin-card rounded-3xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b admin-border flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl admin-kpi-icon-warning flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold admin-text-heading">
              Recent Activity Logs
            </h2>
          </div>

          <div className="admin-divide text-xs sm:text-sm">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 admin-table-row"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold tracking-wide shrink-0 ${actionBadgeStyle(log.action)}`}
                  >
                    {log.action}
                  </span>
                  {log.details && (
                    <span className="admin-text break-words">{log.details}</span>
                  )}
                  {log.shop && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md admin-chip-info">
                      {log.shop.name}
                    </span>
                  )}
                </div>
                <span
                  className="text-[11px] admin-text-muted font-mono shrink-0"
                  suppressHydrationWarning
                >
                  {log.createdAt.toLocaleString('en-PK', {
                    timeZone: 'Asia/Karachi',
                  })}
                </span>
              </div>
            ))}
            {recentLogs.length === 0 && (
              <div className="px-6 py-10 text-center admin-text-muted text-sm">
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
