import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { PlansClient } from '@/components/admin/PlansClient';
import { AdminPageSkeleton } from '@/components/shop/ShopSkeleton';

async function PlansContent() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'SUPER_ADMIN') redirect('/shop');

  const [plans, payments, shops] = await Promise.all([
    prisma.plan.findMany({
      include: { _count: { select: { shops: true } } },
      orderBy: { price: 'asc' },
    }),
    prisma.subscriptionPayment.findMany({
      include: {
        shop: { select: { name: true } },
        plan: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.shop.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <PlansClient
      adminName={session.fullName}
      initialPlans={plans.map((p) => ({
        id: p.id,
        name: p.name,
        billingCycle: p.billingCycle,
        price: Number(p.price),
        durationDays: p.durationDays,
        description: p.description,
        isActive: p.isActive,
        shopCount: p._count.shops,
      }))}
      initialPayments={payments.map((p) => ({
        id: p.id,
        shopId: p.shopId,
        shopName: p.shop.name,
        planName: p.plan?.name ?? null,
        amount: Number(p.amount),
        method: p.method,
        status: p.status,
        referenceNo: p.referenceNo,
        paidAt: p.paidAt ? p.paidAt.toISOString() : null,
        notes: p.notes,
        createdAt: p.createdAt.toISOString(),
      }))}
      shops={shops}
    />
  );
}

export default function AdminPlansPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <PlansContent />
    </Suspense>
  );
}
