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
    const customSellingRate =
      body?.sellingRate !== undefined && body?.sellingRate !== ''
        ? Number(body.sellingRate)
        : null;
    const entryDate = parseEntryDate(body?.date);

    if (!productId || Number.isNaN(quantity) || quantity <= 0) {
      return NextResponse.json(
        { error: 'Select a product and enter a valid quantity greater than 0.' },
        { status: 400 }
      );
    }

    if (customSellingRate !== null && (Number.isNaN(customSellingRate) || customSellingRate < 0)) {
      return NextResponse.json(
        { error: 'Enter a valid selling rate.' },
        { status: 400 }
      );
    }

    // Pre-check product and stock outside transaction to fail fast with clean 400/404
    const product = await prisma.product.findFirst({
      where: { id: productId, shopId },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found in your shop.' },
        { status: 404 }
      );
    }

    const currentStock = Number(product.currentStock);
    if (currentStock < quantity) {
      return NextResponse.json(
        {
          error: `Not enough stock! Available: ${currentStock} ${product.unit}, Requested: ${quantity} ${product.unit}.`,
        },
        { status: 400 }
      );
    }

    const purchaseRateAtSale = Number(product.purchaseRate);
    const sellingRate =
      customSellingRate !== null ? customSellingRate : Number(product.sellingRate);
    const totalCost = quantity * purchaseRateAtSale;
    const totalSelling = quantity * sellingRate;
    const profit = totalSelling - totalCost;

    const sale = await prisma.$transaction(
      async (tx) => {
        // Atomic decrement guarded by currentStock >= quantity
        const updated = await tx.product.updateMany({
          where: {
            id: product.id,
            shopId,
            currentStock: { gte: quantity },
          },
          data: {
            currentStock: { decrement: quantity },
            sellingRate,
          },
        });

        if (updated.count === 0) {
          throw new Error('INSUFFICIENT_STOCK');
        }

        return tx.dailySale.create({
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
      },
      { maxWait: 10000, timeout: 15000 }
    );

    return NextResponse.json({ ok: true, tenantId: shopId, sale }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') {
      return NextResponse.json(
        { error: 'Not enough stock available for this sale.' },
        { status: 400 }
      );
    }
    console.error('Record sale error:', error);
    const message =
      error instanceof Error && error.message
        ? error.message.slice(0, 140)
        : 'Failed to record sale.';
    return NextResponse.json(
      { error: `Failed to record sale. (${message})` },
      { status: 500 }
    );
  }
}
