import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma, withDbRetry } from '@/lib/prisma';
import { formatDateIso, parseEntryDate } from '@/lib/shop-context';
import { getShopRegisterData } from '@/lib/shop-register-service';
import { ShopRegisterClient } from '@/components/shop/ShopRegisterClient';
import { ShopPageSkeleton } from '@/components/shop/ShopSkeleton';

async function ShopPortalContent({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect('/login');

  const resolvedParams = await searchParams;
  const isSuperAdminSupport = session.role === 'SUPER_ADMIN';
  const targetShopId = isSuperAdminSupport
    ? resolvedParams.tenantId || resolvedParams.supportShopId
    : session.shopId;

  if (!targetShopId) {
    redirect(isSuperAdminSupport ? '/admin' : '/login');
  }

  const shop = await withDbRetry(() =>
    prisma.shop.findUnique({
      where: { id: targetShopId },
      select: {
        id: true,
        name: true,
        subtitle: true,
        category: true,
        currencySymbol: true,
        lowStockThreshold: true,
        bilingualMode: true,
        showOtherExpenses: true,
        printFormat: true,
        status: true,
        planExpiresAt: true,
      },
    })
  );

  if (!shop) {
    redirect(isSuperAdminSupport ? '/admin' : '/suspended');
  }

  if (session.role === 'SHOP_OWNER') {
    const dbUser = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.userId },
        select: { isActive: true },
      })
    );
    if (!dbUser || !dbUser.isActive) {
      redirect('/suspended');
    }
    const isExpired =
      shop.planExpiresAt && shop.planExpiresAt.getTime() < Date.now();
    if (shop.status === 'SUSPENDED' || isExpired) {
      redirect('/suspended');
    }
  }

  const todayIso = formatDateIso(parseEntryDate());
  const initialData = await getShopRegisterData(shop, todayIso);

  return (
    <ShopRegisterClient
      key={shop.id}
      initialData={initialData}
      todayIso={todayIso}
      supportShopId={isSuperAdminSupport ? shop.id : null}
      isSuperAdminSupport={isSuperAdminSupport}
      ownerLabel={session.fullName}
    />
  );
}

export default function ShopRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ShopPortalContent searchParams={searchParams} />
    </Suspense>
  );
}
