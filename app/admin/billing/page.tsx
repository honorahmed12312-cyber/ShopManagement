import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { BillingClient } from '@/components/admin/BillingClient';
import { AdminPageSkeleton } from '@/components/shop/ShopSkeleton';

async function BillingContent() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'SUPER_ADMIN') redirect('/shop');

  const [shops, plans] = await Promise.all([
    prisma.shop.findMany({
      include: {
        plan: { select: { id: true, name: true, price: true } },
        payments: {
          where: { status: 'PAID' },
          select: { amount: true, paidAt: true },
          orderBy: { paidAt: 'desc' },
        },
      },
      orderBy: [{ planExpiresAt: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { price: 'asc' },
    }),
  ]);

  return (
    <BillingClient
      adminName={session.fullName}
      initialShops={shops.map((s) => ({
        id: s.id,
        name: s.name,
        ownerName: s.ownerName,
        phone: s.phone,
        city: s.city,
        category: s.category,
        status: s.status,
        planId: s.planId,
        planName: s.plan?.name ?? null,
        planPrice: s.plan ? Number(s.plan.price) : null,
        planExpiresAt: s.planExpiresAt ? s.planExpiresAt.toISOString() : null,
        totalPaid: s.payments.reduce((sum, p) => sum + Number(p.amount), 0),
        lastPaidAt: s.payments[0]?.paidAt ? s.payments[0].paidAt.toISOString() : null,
      }))}
      plans={plans.map((p) => ({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        durationDays: p.durationDays,
      }))}
    />
  );
}

export default function AdminBillingPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <BillingContent />
    </Suspense>
  );
}
