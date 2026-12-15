import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  const supportShopId = request.nextUrl.searchParams.get('supportShopId');
  const { productId } = await params;

  try {
    const body = await request.json();
    const { context, errorResponse } = await requireShopContext(
      supportShopId,
      body?.tenantId,
      true
    );
    if (errorResponse || !context) return errorResponse!;

    const { shopId } = context;

    const existing = await prisma.product.findFirst({
      where: { id: productId, shopId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Product not found in your shop.' }, { status: 404 });
    }

    const nameEn = String(body?.nameEn ?? existing.nameEn).trim();
    const nameUr =
      body?.nameUr !== undefined ? (body.nameUr ? String(body.nameUr).trim() : null) : existing.nameUr;
    const unit = String(body?.unit ?? existing.unit).trim() || existing.unit;
    const purchaseRate =
      body?.purchaseRate !== undefined ? Number(body.purchaseRate) : Number(existing.purchaseRate);
    const sellingRate =
      body?.sellingRate !== undefined ? Number(body.sellingRate) : Number(existing.sellingRate);
    const currentStock =
      body?.currentStock !== undefined ? Number(body.currentStock) : Number(existing.currentStock);
    const lowStockAlert =
      body?.lowStockAlert !== undefined
        ? body.lowStockAlert === '' || body.lowStockAlert === null
          ? null
          : Number(body.lowStockAlert)
        : existing.lowStockAlert
        ? Number(existing.lowStockAlert)
        : null;

    if (!nameEn || purchaseRate < 0 || sellingRate < 0 || currentStock < 0) {
      return NextResponse.json({ error: 'Invalid product values.' }, { status: 400 });
    }

    const updated = await prisma.product.updateMany({
      where: { id: productId, shopId },
      data: {
        nameEn,
        nameUr,
        unit,
        purchaseRate,
        sellingRate,
        currentStock,
        lowStockAlert,
      },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: 'Update failed.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, tenantId: shopId });
  } catch (error) {
    console.error('Update item error:', error);
    return NextResponse.json({ error: 'Failed to update item.' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  const supportShopId = request.nextUrl.searchParams.get('supportShopId');
  const tenantId = request.nextUrl.searchParams.get('tenantId');
  const { context, errorResponse } = await requireShopContext(
    supportShopId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const { shopId } = context;
  const { productId } = await params;
  const scope = request.nextUrl.searchParams.get('scope') || 'day';
  const entryDate = parseEntryDate(request.nextUrl.searchParams.get('date'));

  try {
    const product = await prisma.product.findFirst({
      where: { id: productId, shopId },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found in your shop.' }, { status: 404 });
    }

    if (scope === 'product') {
      await prisma.product.deleteMany({
        where: { id: productId, shopId },
      });
      return NextResponse.json({ ok: true, tenantId: shopId, deletedScope: 'product' });
    }

    await prisma.$transaction(async (tx) => {
      const [purchases, sales] = await Promise.all([
        tx.dailyPurchase.findMany({ where: { shopId, productId, entryDate } }),
        tx.dailySale.findMany({ where: { shopId, productId, entryDate } }),
      ]);

      const purchasedQty = purchases.reduce((s, p) => s + Number(p.quantity), 0);
      const soldQty = sales.reduce((s, x) => s + Number(x.quantity), 0);

      await Promise.all([
        tx.dailyPurchase.deleteMany({ where: { shopId, productId, entryDate } }),
        tx.dailySale.deleteMany({ where: { shopId, productId, entryDate } }),
      ]);

      const [remainingPurchases, remainingSales] = await Promise.all([
        tx.dailyPurchase.count({ where: { shopId, productId } }),
        tx.dailySale.count({ where: { shopId, productId } }),
      ]);

      if (remainingPurchases === 0 && remainingSales === 0) {
        await tx.product.deleteMany({
          where: { id: productId, shopId },
        });
      } else {
        const adjustedStock = Math.max(
          0,
          Number(product.currentStock) - purchasedQty + soldQty
        );

        await tx.product.updateMany({
          where: { id: productId, shopId },
          data: { currentStock: adjustedStock },
        });
      }
    });

    return NextResponse.json({ ok: true, tenantId: shopId, deletedScope: 'day' });
  } catch (error) {
    console.error('Delete item error:', error);
    return NextResponse.json({ error: 'Failed to delete entry.' }, { status: 500 });
  }
}
