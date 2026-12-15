import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminSidebarLayout } from '@/components/admin/AdminSidebarLayout';
import { UsersClient } from '@/components/admin/UsersClient';

async function AdminUsersContent() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'SUPER_ADMIN') redirect('/shop');

  const [users, shops, plans, templates] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
        shopId: true,
        lastLoginAt: true,
        createdAt: true,
        shop: {
          select: {
            id: true,
            name: true,
            status: true,
            city: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.shop.findMany({
      select: {
        id: true,
        name: true,
        city: true,
        status: true,
      },
      orderBy: { name: 'asc' },
    }),
    prisma.plan.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        durationDays: true,
        price: true,
      },
      orderBy: { price: 'asc' },
    }),
    prisma.starterTemplate.findMany({
      select: {
        id: true,
        name: true,
        category: true,
        _count: { select: { items: true } },
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  const serializedUsers = users.map((u) => ({
    ...u,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  }));

  const serializedPlans = plans.map((p) => ({
    ...p,
    price: Number(p.price),
  }));

  return (
    <AdminSidebarLayout activePath="/admin/users" adminName={session.fullName}>
      <UsersClient
        currentUserId={session.userId}
        initialUsers={serializedUsers}
        initialShops={shops}
        plans={serializedPlans}
        templates={templates}
      />
    </AdminSidebarLayout>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600 text-sm">
          Loading Users &amp; Tenants...
        </div>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}
