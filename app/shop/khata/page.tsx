import { Suspense } from 'react';
import { formatDateIso, parseEntryDate } from '@/lib/shop-context';
import { loadShopPageContext } from '@/lib/shop-page-loader';
import { KhataClient } from '@/components/shop/KhataClient';
import { ShopPageSkeleton } from '@/components/shop/ShopSkeleton';

async function KhataContent({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  const params = await searchParams;
  const ctx = await loadShopPageContext(params);
  const todayIso = formatDateIso(parseEntryDate());

  return (
    <KhataClient
      shop={ctx.shop}
      todayIso={todayIso}
      supportShopId={ctx.supportShopId}
      isSuperAdminSupport={ctx.isSuperAdminSupport}
    />
  );
}

export default function ShopKhataPage({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <KhataContent searchParams={searchParams} />
    </Suspense>
  );
}
