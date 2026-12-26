import { Suspense } from 'react';
import { formatDateIso, parseEntryDate } from '@/lib/shop-context';
import { loadShopPageContext } from '@/lib/shop-page-loader';
import { HistoryClient } from '@/components/shop/HistoryClient';
import { ShopPageSkeleton } from '@/components/shop/ShopSkeleton';

async function HistoryContent({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  const params = await searchParams;
  const ctx = await loadShopPageContext(params);
  const todayIso = formatDateIso(parseEntryDate());

  return (
    <HistoryClient
      shop={ctx.shop}
      todayIso={todayIso}
      supportShopId={ctx.supportShopId}
      isSuperAdminSupport={ctx.isSuperAdminSupport}
    />
  );
}

export default function ShopHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <HistoryContent searchParams={searchParams} />
    </Suspense>
  );
}
