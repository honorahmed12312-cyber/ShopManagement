import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate } from '@/lib/shop-context';
import { getShopRegisterData } from '@/lib/shop-register-service';
import { ShopRegisterClient } from '@/components/shop/ShopRegisterClient';

async function ShopPortalContent({
  searchParams,
}: {
  searchParams: Promise<{ supportShopId?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect('/login');

  const resolvedParams = await searchParams;
  const isSuperAdminSupport = session.role === 'SUPER_ADMIN';
  const targetShopId = isSuperAdminSupport
    ? resolvedParams.supportShopId
    : session.shopId;

  if (!targetShopId) {
    redirect(isSuperAdminSupport ? '/admin' : '/login');
  }

  const shop = await prisma.shop.findUnique({
    where: { id: targetShopId },
    select: {
      id: true,
      name: true,
      subtitle: true,
      currencySymbol: true,
      lowStockThreshold: true,
      bilingualMode: true,
      showOtherExpenses: true,
      printFormat: true,
      status: true,
      planExpiresAt: true,
    },
  });

  if (!shop) {
    redirect(isSuperAdminSupport ? '/admin' : '/suspended');
  }

  if (session.role === 'SHOP_OWNER') {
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
  searchParams: Promise<{ supportShopId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#DCE8F5] flex items-center justify-center text-slate-700 text-sm font-semibold">
          Loading Shop Register...
        </div>
      }
    >
      <ShopPortalContent searchParams={searchParams} />
    </Suspense>
  );
}
