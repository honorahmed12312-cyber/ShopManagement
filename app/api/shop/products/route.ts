import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireShopContext } from '@/lib/shop-context';

export async function GET(request: NextRequest) {
  const supportShopId = request.nextUrl.searchParams.get('supportShopId');
  const tenantId = request.nextUrl.searchParams.get('tenantId');

  const { context, errorResponse } = await requireShopContext(
    supportShopId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const { shopId } = context;

  const products = await prisma.product.findMany({
    where: { shopId, isActive: true },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({
    tenantId: shopId,
    products: products.map((p) => ({
      id: p.id,
      tenantId: p.shopId,
      shopId: p.shopId,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      unit: p.unit,
      purchaseRate: Number(p.purchaseRate),
      sellingRate: Number(p.sellingRate),
      currentStock: Number(p.currentStock),
      lowStockAlert: p.lowStockAlert ? Number(p.lowStockAlert) : null,
    })),
  });
}
