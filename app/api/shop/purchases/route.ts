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
    const productId = String(body?.productId ?? '').trim();
    const quantity = Number(body?.quantity ?? 0);
    const customPurchaseRate =
      body?.purchaseRate !== undefined && body?.purchaseRate !== ''
        ? Number(body.purchaseRate)
        : null;
    const customSellingRate =
      body?.sellingRate !== undefined && body?.sellingRate !== ''
        ? Number(body.sellingRate)
        : null;
    const entryDate = parseEntryDate(body?.date);

    if (!productId || quantity <= 0) {
      return NextResponse.json(
        { error: 'Select a product and enter valid purchase quantity.' },
        { status: 400 }
      );
    }

    const purchase = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: productId, shopId },
      });
      if (!product) {
        throw new Error('NOT_FOUND');
      }

      const purchaseRate =
        customPurchaseRate !== null && customPurchaseRate >= 0
          ? customPurchaseRate
          : Number(product.purchaseRate);
      const sellingRate =
        customSellingRate !== null && customSellingRate >= 0
          ? customSellingRate
          : Number(product.sellingRate);

      const created = await tx.dailyPurchase.create({
        data: {
          shopId,
          productId: product.id,
          entryDate,
          quantity,
          purchaseRate,
          totalCost: quantity * purchaseRate,
        },
      });

      await tx.product.updateMany({
        where: { id: product.id, shopId },
        data: {
          currentStock: Number(product.currentStock) + quantity,
          purchaseRate,
          sellingRate,
        },
      });

      return created;
    });

    return NextResponse.json({ ok: true, tenantId: shopId, purchase }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Product not found in your shop.' }, { status: 404 });
    }
    console.error('Record purchase error:', error);
    return NextResponse.json({ error: 'Failed to record purchase.' }, { status: 500 });
  }
}
