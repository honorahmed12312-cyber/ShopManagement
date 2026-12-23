import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireShopContext } from '@/lib/shop-context';

export async function GET(request: NextRequest) {
  const tenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');
  const { context, errorResponse } = await requireShopContext(
    tenantId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const { shopId, shop } = context;

  const [
    products,
    purchases,
    sales,
    expenses,
    vendors,
    vendorTxns,
    customers,
    customerTxns,
  ] = await Promise.all([
    prisma.product.findMany({ where: { shopId } }),
    prisma.dailyPurchase.findMany({ where: { shopId } }),
    prisma.dailySale.findMany({ where: { shopId } }),
    prisma.dailyExpense.findMany({ where: { shopId } }),
    prisma.vendor.findMany({ where: { shopId } }),
    prisma.vendorTransaction.findMany({ where: { shopId } }),
    prisma.customer.findMany({ where: { shopId } }),
    prisma.customerTransaction.findMany({ where: { shopId } }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    shop: {
      id: shop.id,
      name: shop.name,
      subtitle: shop.subtitle,
      currencySymbol: shop.currencySymbol,
    },
    counts: {
      products: products.length,
      purchases: purchases.length,
      sales: sales.length,
      expenses: expenses.length,
      vendors: vendors.length,
      vendorTransactions: vendorTxns.length,
      customers: customers.length,
      customerTransactions: customerTxns.length,
    },
    data: {
      products,
      purchases,
      sales,
      expenses,
      vendors,
      vendorTransactions: vendorTxns,
      customers,
      customerTransactions: customerTxns,
    },
  };

  const slug = shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
  const filename = `${slug || 'shop'}-backup-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
