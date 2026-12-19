import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';

export async function POST(request: NextRequest) {
  const queryTenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');

  try {
    const body = await request.json();
    const { context, errorResponse } = await requireShopContext(
      queryTenantId,
      body?.tenantId || queryTenantId,
      true
    );
    if (errorResponse || !context) return errorResponse!;

    const { shopId } = context;
    const nameEn = String(body?.nameEn ?? '').trim();
    const nameUr = body?.nameUr ? String(body.nameUr).trim() : null;
    const unit = String(body?.unit ?? 'Pcs').trim() || 'Pcs';
    const purchaseRate = Number(body?.purchaseRate ?? 0);
    const sellingRate = Number(body?.sellingRate ?? 0);
    const purchaseQty = Number(body?.purchaseQty ?? 0);
    const soldQty = Number(body?.soldQty ?? 0);
    const openingStock = Number(body?.openingStock ?? 0);
    const lowStockAlert =
      body?.lowStockAlert !== undefined && body?.lowStockAlert !== '' && body?.lowStockAlert !== null
        ? Number(body.lowStockAlert)
        : null;
    const entryDate = parseEntryDate(body?.date);

    if (!nameEn || purchaseRate < 0 || sellingRate < 0 || purchaseQty < 0 || soldQty < 0) {
      return NextResponse.json(
        { error: 'Please provide valid product name, rates, and quantities.' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { shopId_nameEn: { shopId, nameEn } },
      });

      const currentStockBase =
        existing && existing.isActive
          ? Number(existing.currentStock)
          : Math.max(0, openingStock);

      const newStock = currentStockBase + purchaseQty - soldQty;
      if (newStock < 0) {
        throw new Error('INSUFFICIENT_STOCK');
      }

      const product = existing
        ? await tx.product.update({
            where: { id: existing.id },
            data: {
              nameUr: nameUr ?? existing.nameUr,
              unit,
              purchaseRate,
              sellingRate,
              currentStock: newStock,
              lowStockAlert,
              isActive: true,
            },
          })
        : await tx.product.create({
            data: {
              shopId,
              nameEn,
              nameUr,
              unit,
              purchaseRate,
              sellingRate,
              currentStock: newStock,
              lowStockAlert,
            },
          });

      if (purchaseQty > 0) {
        await tx.dailyPurchase.create({
          data: {
            shopId,
            productId: product.id,
            entryDate,
            quantity: purchaseQty,
            purchaseRate,
            totalCost: purchaseQty * purchaseRate,
          },
        });
      }

      if (soldQty > 0) {
        const totalCost = soldQty * purchaseRate;
        const totalSelling = soldQty * sellingRate;
        await tx.dailySale.create({
          data: {
            shopId,
            productId: product.id,
            entryDate,
            quantity: soldQty,
            purchaseRateAtSale: purchaseRate,
            sellingRate,
            totalCost,
            totalSelling,
            profit: totalSelling - totalCost,
          },
        });
      }

      return product;
    });

    return NextResponse.json({ ok: true, tenantId: shopId, product: result }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') {
      return NextResponse.json(
        { error: 'Sold quantity cannot exceed available stock.' },
        { status: 400 }
      );
    }
    console.error('Add item error:', error);
    return NextResponse.json(
      { error: 'Failed to save item.' },
      { status: 500 }
    );
  }
}
