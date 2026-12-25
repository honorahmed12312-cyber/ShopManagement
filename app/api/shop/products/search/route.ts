import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireShopContext } from '@/lib/shop-context';

/**
 * Customer-safe product search API (by English name, Urdu name, or product ID).
 * Intentionally excludes purchaseRate / cost / margin so counter cart views never expose supplier cost.
 */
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

  const { shopId } = context;
  const q = (request.nextUrl.searchParams.get('q') || '').trim();
  const limitRaw = Number(request.nextUrl.searchParams.get('limit') || 30);
  const take = Number.isFinite(limitRaw)
    ? Math.min(60, Math.max(1, Math.floor(limitRaw)))
    : 30;

  const products = await prisma.product.findMany({
    where: {
      shopId,
      isActive: true,
      ...(q
        ? {
            OR: [
              { id: { equals: q } },
              { id: { contains: q, mode: 'insensitive' } },
              { nameEn: { contains: q, mode: 'insensitive' } },
              { nameUr: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      nameEn: true,
      nameUr: true,
      unit: true,
      sellingRate: true,
      currentStock: true,
    },
    orderBy: [{ nameEn: 'asc' }],
    take,
  });

  return NextResponse.json({
    tenantId: shopId,
    query: q,
    products: products.map((p) => ({
      id: p.id,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      unit: p.unit,
      sellingRate: Number(p.sellingRate),
      currentStock: Number(p.currentStock),
    })),
  });
}
