import { Suspense } from 'react';
import { formatDateIso, parseEntryDate } from '@/lib/shop-context';
import { loadShopPageContext } from '@/lib/shop-page-loader';
import { VendorsClient } from '@/components/shop/VendorsClient';
import { ShopPageSkeleton } from '@/components/shop/ShopSkeleton';

async function VendorsContent({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  const params = await searchParams;
  const ctx = await loadShopPageContext(params);
  const todayIso = formatDateIso(parseEntryDate());

  return (
    <VendorsClient
      shop={ctx.shop}
      todayIso={todayIso}
      supportShopId={ctx.supportShopId}
      isSuperAdminSupport={ctx.isSuperAdminSupport}
    />
  );
}

export default function ShopVendorsPage({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <VendorsContent searchParams={searchParams} />
    </Suspense>
  );
}
