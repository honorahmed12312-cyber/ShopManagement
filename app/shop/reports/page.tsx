import { Suspense } from 'react';
import { formatDateIso, parseEntryDate } from '@/lib/shop-context';
import { loadShopPageContext } from '@/lib/shop-page-loader';
import { ReportsPageClient } from '@/components/shop/ReportsPageClient';
import { ShopPageSkeleton } from '@/components/shop/ShopSkeleton';

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  const params = await searchParams;
  const ctx = await loadShopPageContext(params);
  const todayIso = formatDateIso(parseEntryDate());

  return (
    <ReportsPageClient
      shop={ctx.shop}
      todayIso={todayIso}
      supportShopId={ctx.supportShopId}
      isSuperAdminSupport={ctx.isSuperAdminSupport}
    />
  );
}

export default function ShopReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
