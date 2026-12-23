import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import { loadShopPageContext } from '@/lib/shop-page-loader';
import { SecurityClient } from '@/components/shop/SecurityClient';
import { ShopPageSkeleton } from '@/components/shop/ShopSkeleton';

async function SecurityContent({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  const params = await searchParams;
  const ctx = await loadShopPageContext(params);
  const shopId = ctx.shop.id;

  const [
    products,
    purchases,
    sales,
    expenses,
    vendors,
    vendorTransactions,
    customers,
    customerTransactions,
  ] = await Promise.all([
    prisma.product.count({ where: { shopId } }),
    prisma.dailyPurchase.count({ where: { shopId } }),
    prisma.dailySale.count({ where: { shopId } }),
    prisma.dailyExpense.count({ where: { shopId } }),
    prisma.vendor.count({ where: { shopId } }),
    prisma.vendorTransaction.count({ where: { shopId } }),
    prisma.customer.count({ where: { shopId } }),
    prisma.customerTransaction.count({ where: { shopId } }),
  ]);

  return (
    <SecurityClient
      shop={ctx.shop}
      userLabel={`${ctx.session.fullName} (${ctx.session.role})`}
      counts={{
        products,
        purchases,
        sales,
        expenses,
        vendors,
        vendorTransactions,
        customers,
        customerTransactions,
      }}
      supportShopId={ctx.supportShopId}
      isSuperAdminSupport={ctx.isSuperAdminSupport}
    />
  );
}

export default function ShopSecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ tenantId?: string; supportShopId?: string }>;
}) {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <SecurityContent searchParams={searchParams} />
    </Suspense>
  );
}
