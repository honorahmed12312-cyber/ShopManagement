import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Activity, ArrowLeft } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminSidebarLayout } from '@/components/admin/AdminSidebarLayout';
import { AdminPageSkeleton } from '@/components/shop/ShopSkeleton';

function actionBadgeStyle(action: string): string {
  if (action.includes('REGISTER')) {
    return 'admin-chip-warning';
  }
  if (action.includes('DELETE') || action.includes('RETURN')) {
    return 'admin-chip-danger';
  }
  if (action.includes('CREATE') || action.includes('LOGIN')) {
    return 'admin-chip-success';
  }
  return 'admin-chip-accent';
}

async function ActivityLogsContent() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'SUPER_ADMIN') redirect('/shop');

  const logs = await prisma.auditLog.findMany({
    where: { action: { not: 'SALE_RETURN' } },
    include: {
      shop: { select: { name: true } },
      actorUser: { select: { username: true, fullName: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <AdminSidebarLayout activePath="/admin/logs" adminName={session.fullName}>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="admin-hero rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 right-10 w-64 h-64 rounded-full admin-hero-glow blur-3xl" />
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] admin-hero-accent">
              <Activity className="w-3.5 h-3.5" />
              <span>Audit Trail</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Recent Activity Logs
            </h1>
            <p className="text-xs sm:text-sm admin-hero-muted">
              Latest 100 admin, tenant, login, and system actions across all shops
            </p>
          </div>
          <div className="relative z-10">
            <Link
              href="/admin"
              className="admin-cta inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </Link>
          </div>
        </div>

        {/* Logs Card */}
        <div className="admin-card rounded-3xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b admin-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl admin-kpi-icon-warning flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-extrabold admin-text-heading">
                Activity Timeline
              </h2>
            </div>
            <span className="text-xs font-bold admin-chip-neutral px-3 py-1 rounded-full">
              {logs.length} {logs.length === 1 ? 'Entry' : 'Entries'}
            </span>
          </div>

          <div className="admin-divide text-xs sm:text-sm">
            {logs.map((log) => (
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
                  {log.actorUser && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md admin-chip-neutral">
                      by {log.actorUser.username}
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
            {logs.length === 0 && (
              <div className="px-6 py-12 text-center admin-text-muted text-sm">
                No activity logs recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSidebarLayout>
  );
}

export default function AdminActivityLogsPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <ActivityLogsContent />
    </Suspense>
  );
}
