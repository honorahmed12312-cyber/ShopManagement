import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';

export async function POST(request: NextRequest) {
  const supportShopId = request.nextUrl.searchParams.get('supportShopId');

  try {
    const body = await request.json();
    const { context, errorResponse } = await requireShopContext(
      supportShopId,
      body?.tenantId,
      true
    );
    if (errorResponse || !context) return errorResponse!;

    const { shopId } = context;
    const productId = String(body?.productId ?? '').trim();
    const quantity = Number(body?.quantity ?? 0);
    const customSellingRate =
      body?.sellingRate !== undefined && body?.sellingRate !== ''
        ? Number(body.sellingRate)
        : null;
    const entryDate = parseEntryDate(body?.date);

    if (!productId || quantity <= 0) {
      return NextResponse.json(
        { error: 'Select a product and enter valid quantity.' },
        { status: 400 }
      );
    }

    const sale = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: productId, shopId },
      });

      if (!product) {
        throw new Error('NOT_FOUND');
      }

      const currentStock = Number(product.currentStock);
      if (currentStock < quantity) {
        throw new Error('INSUFFICIENT_STOCK');
      }

      const purchaseRateAtSale = Number(product.purchaseRate);
      const sellingRate =
        customSellingRate !== null && customSellingRate >= 0
          ? customSellingRate
          : Number(product.sellingRate);
      const totalCost = quantity * purchaseRateAtSale;
      const totalSelling = quantity * sellingRate;
      const profit = totalSelling - totalCost;

      const createdSale = await tx.dailySale.create({
        data: {
          shopId,
          productId: product.id,
          entryDate,
          quantity,
          purchaseRateAtSale,
          sellingRate,
          totalCost,
          totalSelling,
          profit,
        },
      });

      await tx.product.updateMany({
        where: { id: product.id, shopId },
        data: {
          currentStock: currentStock - quantity,
          sellingRate,
        },
      });

      return createdSale;
    });

    return NextResponse.json({ ok: true, tenantId: shopId, sale }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Product not found in your shop.' }, { status: 404 });
    }
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') {
      return NextResponse.json(
        { error: 'Not enough stock available for this sale.' },
        { status: 400 }
      );
    }
    console.error('Record sale error:', error);
    return NextResponse.json({ error: 'Failed to record sale.' }, { status: 500 });
  }
}
