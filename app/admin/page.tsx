import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ExternalLink, UserPlus } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminSidebarLayout } from '@/components/admin/AdminSidebarLayout';

async function SuperAdminContent() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'SUPER_ADMIN') redirect('/shop');

  const [totalShops, activeShops, trialShops, suspendedShops, paymentsAgg, shops, recentLogs] =
    await Promise.all([
      prisma.shop.count(),
      prisma.shop.count({ where: { status: 'ACTIVE' } }),
      prisma.shop.count({ where: { status: 'TRIAL' } }),
      prisma.shop.count({ where: { status: 'SUSPENDED' } }),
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
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Super Admin Control Center
            </h1>
            <p className="text-sm text-slate-600">
              Live Neon PostgreSQL Multi-Tenant Overview
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>Manage / Add Users</span>
            </Link>
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Neon DB Live Connected
            </span>
          </div>
        </div>

        {/* Live KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold uppercase text-slate-500">Total Shops</div>
            <div className="text-3xl font-bold text-slate-900 mt-1">{totalShops}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold uppercase text-emerald-600">Active</div>
            <div className="text-3xl font-bold text-emerald-700 mt-1">{activeShops}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold uppercase text-sky-600">Trial</div>
            <div className="text-3xl font-bold text-sky-700 mt-1">{trialShops}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold uppercase text-rose-600">Suspended</div>
            <div className="text-3xl font-bold text-rose-700 mt-1">{suspendedShops}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold uppercase text-amber-600">Revenue Collected</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">
              Rs. {totalCollectedRevenue.toLocaleString('en-PK')}
            </div>
          </div>
        </div>

        {/* Live Registered Shops Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Registered Shops (Tenants)
            </h2>
            <span className="text-xs text-slate-500 font-semibold">
              {shops.length} Shops in Database
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Shop Name</th>
                  <th className="px-4 py-3 text-left">Owner / Phone</th>
                  <th className="px-4 py-3 text-left">Plan</th>
                  <th className="px-4 py-3 text-center">Products</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Support View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {shops.map((shop) => (
                  <tr key={shop.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      <div>{shop.name}</div>
                      <div className="text-xs font-normal text-slate-500">
                        {shop.city || shop.category} • ID: {shop.id.slice(0, 8)}...
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <div className="font-medium">{shop.ownerName}</div>
                      <div className="text-xs text-slate-500">{shop.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {shop.plan?.name || 'Custom'}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">
                      {shop._count.products}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          shop.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : shop.status === 'TRIAL'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {shop.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/shop?supportShopId=${shop.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-xs font-semibold"
                      >
                        <span>Open as Shop</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
                {shops.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No shops registered in database yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Live Audit Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Recent Activity Logs</h2>
          </div>
          <div className="divide-y divide-slate-200 text-sm">
            {recentLogs.map((log) => (
              <div key={log.id} className="px-6 py-3 flex items-center justify-between gap-4">
                <div>
                  <span className="font-bold text-slate-800">{log.action}</span>
                  {log.details && (
                    <span className="text-slate-600"> — {log.details}</span>
                  )}
                  {log.shop && (
                    <span className="text-xs text-teal-700 font-semibold ml-2">
                      [{log.shop.name}]
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500 shrink-0">
                  {log.createdAt.toLocaleString('en-PK')}
                </span>
              </div>
            ))}
            {recentLogs.length === 0 && (
              <div className="px-6 py-6 text-center text-slate-500">
                No activity logs yet.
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
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600 text-sm">
          Loading Super Admin Control Center...
        </div>
      }
    >
      <SuperAdminContent />
    </Suspense>
  );
}
