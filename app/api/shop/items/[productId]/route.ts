import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate, requireShopContext } from '@/lib/shop-context';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  const queryTenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');
  const { productId } = await params;

  try {
    const body = await request.json();
    const { context, errorResponse } = await requireShopContext(
      queryTenantId,
      body?.tenantId || queryTenantId,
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
    const baseStock =
      body?.currentStock !== undefined ? Number(body.currentStock) : Number(existing.currentStock);

    const stockAction = body?.stockAction === 'add' || body?.stockAction === 'minus' ? body.stockAction : null;
    const stockChangeQty = Number(body?.stockChangeQty ?? 0);

    const lowStockAlert =
      body?.lowStockAlert !== undefined
        ? body.lowStockAlert === '' || body.lowStockAlert === null
          ? null
          : Number(body.lowStockAlert)
        : existing.lowStockAlert
        ? Number(existing.lowStockAlert)
        : null;

    if (
      !nameEn ||
      Number.isNaN(purchaseRate) ||
      Number.isNaN(sellingRate) ||
      Number.isNaN(baseStock) ||
      Number.isNaN(stockChangeQty) ||
      purchaseRate < 0 ||
      sellingRate < 0 ||
      baseStock < 0 ||
      stockChangeQty < 0
    ) {
      return NextResponse.json({ error: 'Invalid product values.' }, { status: 400 });
    }

    let finalStock = baseStock;
    if (stockAction === 'add' && stockChangeQty > 0) {
      finalStock = baseStock + stockChangeQty;
    } else if (stockAction === 'minus' && stockChangeQty > 0) {
      finalStock = baseStock - stockChangeQty;
      if (finalStock < 0) {
        return NextResponse.json(
          { error: 'Minus quantity cannot exceed current stock.' },
          { status: 400 }
        );
      }
    }

    const hasDate = typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date);
    const hasSourceDate =
      typeof body?.sourceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.sourceDate);
    const entryDate = parseEntryDate(body?.date);
    const sourceDate = hasSourceDate ? parseEntryDate(body.sourceDate) : null;
    const dateChanged = Boolean(hasDate && sourceDate && body.sourceDate !== body.date);

    let movedPurchaseCount = 0;

    await prisma.$transaction(async (tx) => {
      await tx.product.updateMany({
        where: { id: productId, shopId },
        data: {
          nameEn,
          nameUr,
          unit,
          purchaseRate,
          sellingRate,
          currentStock: finalStock,
          lowStockAlert,
        },
      });

      const movedPurchaseIds = new Set<string>();

      // When user changes the date in Edit Product, move that source day's purchase entry(ies)
      // to the new target date so the old date no longer shows them and the new date shows them.
      if (dateChanged && sourceDate) {
        const sourcePurchases = await tx.dailyPurchase.findMany({
          where: { shopId, productId, entryDate: sourceDate },
        });
        for (const p of sourcePurchases) {
          const qty = Number(p.quantity);
          await tx.dailyPurchase.update({
            where: { id: p.id },
            data: {
              entryDate,
              purchaseRate,
              totalCost: qty * purchaseRate,
            },
          });
          movedPurchaseIds.add(p.id);
          movedPurchaseCount += 1;
        }
      }

      // Note: Do NOT overwrite already-recorded DailySale rows here — past sales
      // must keep their exact original sale rate, cost, and profit frozen!
      // Only DailyPurchase rows on this date are kept in sync with edited purchase rate/stock.
      if (hasDate) {
        const [dayPurchases, totalSalesCount] = await Promise.all([
          tx.dailyPurchase.findMany({ where: { shopId, productId, entryDate } }),
          tx.dailySale.count({ where: { shopId, productId } }),
        ]);

        const isDirectStockFix =
          !stockAction &&
          stockChangeQty === 0 &&
          baseStock !== Number(existing.currentStock) &&
          totalSalesCount === 0 &&
          dayPurchases.length === 1 &&
          Number(dayPurchases[0].quantity) === Number(existing.currentStock);

        for (const p of dayPurchases) {
          if (movedPurchaseIds.has(p.id)) continue;
          const qty = isDirectStockFix ? finalStock : Number(p.quantity);
          await tx.dailyPurchase.update({
            where: { id: p.id },
            data: {
              quantity: qty,
              purchaseRate,
              totalCost: qty * purchaseRate,
            },
          });
        }
      }

      // If additional stock was purchased via Edit (+ Add Stock), record purchase on selected date
      if (stockAction === 'add' && stockChangeQty > 0) {
        await tx.dailyPurchase.create({
          data: {
            shopId,
            productId,
            entryDate,
            quantity: stockChangeQty,
            purchaseRate,
            totalCost: stockChangeQty * purchaseRate,
          },
        });
      }
    });

    return NextResponse.json({
      ok: true,
      tenantId: shopId,
      currentStock: finalStock,
      movedPurchaseCount,
    });
  } catch (error) {
    console.error('Update item error:', error);
    return NextResponse.json({ error: 'Failed to update item.' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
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
  const { productId } = await params;
  const scope = request.nextUrl.searchParams.get('scope') || 'day';
  const force = request.nextUrl.searchParams.get('force') === 'true';
  const entryDate = parseEntryDate(request.nextUrl.searchParams.get('date'));
  const todayDate = parseEntryDate();
  const todayIso = formatDateIso(todayDate);

  try {
    const product = await prisma.product.findFirst({
      where: { id: productId, shopId },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found in your shop.' }, { status: 404 });
    }

    if (scope === 'product') {
      const [pastPurchases, pastSales, totalPurchases, totalSales] = await Promise.all([
        prisma.dailyPurchase.count({
          where: { shopId, productId, entryDate: { not: todayDate } },
        }),
        prisma.dailySale.count({
          where: { shopId, productId, entryDate: { not: todayDate } },
        }),
        prisma.dailyPurchase.count({ where: { shopId, productId } }),
        prisma.dailySale.count({ where: { shopId, productId } }),
      ]);

      if (!force && (pastPurchases > 0 || pastSales > 0)) {
        return NextResponse.json(
          {
            error:
              'Purani date ka record delete nahi ho sakta. Is product par purani entries maujood hain — sirf aaj ka data delete kiya ja sakta hai.',
          },
          { status: 403 }
        );
      }

      if (totalPurchases > 0 || totalSales > 0) {
        // Soft-delete: hide product from active inventory/search/register while
        // preserving EVERY past DailyPurchase & DailySale report accurately!
        await prisma.product.updateMany({
          where: { id: productId, shopId },
          data: { isActive: false, currentStock: 0 },
        });
        return NextResponse.json({
          ok: true,
          tenantId: shopId,
          deletedScope: 'product',
          softDeleted: true,
          forced: force,
        });
      }

      // Truly unused product (0 purchases & 0 sales): safe to hard delete
      await prisma.product.deleteMany({
        where: { id: productId, shopId },
      });
      return NextResponse.json({
        ok: true,
        tenantId: shopId,
        deletedScope: 'product',
        softDeleted: false,
        forced: force,
      });
    }

    if (formatDateIso(entryDate) !== todayIso) {
      return NextResponse.json(
        {
          error:
            'Sirf aaj (current day) ka data delete kiya ja sakta hai. Purani date ka data delete nahi ho sakta.',
        },
        { status: 403 }
      );
    }

    let deletedScope: 'day' | 'product' = 'day';

    await prisma.$transaction(async (tx) => {
      const [purchases, sales] = await Promise.all([
        tx.dailyPurchase.findMany({ where: { shopId, productId, entryDate: todayDate } }),
        tx.dailySale.findMany({ where: { shopId, productId, entryDate: todayDate } }),
      ]);

      if (purchases.length === 0 && sales.length === 0) {
        throw new Error('NO_TODAY_ENTRIES');
      }

      const purchasedQty = purchases.reduce((s, p) => s + Number(p.quantity), 0);
      const soldQty = sales.reduce((s, x) => s + Number(x.quantity), 0);

      await Promise.all([
        tx.dailyPurchase.deleteMany({ where: { shopId, productId, entryDate: todayDate } }),
        tx.dailySale.deleteMany({ where: { shopId, productId, entryDate: todayDate } }),
      ]);

      const [remainingPurchases, remainingSales] = await Promise.all([
        tx.dailyPurchase.count({ where: { shopId, productId } }),
        tx.dailySale.count({ where: { shopId, productId } }),
      ]);

      if (remainingPurchases === 0 && remainingSales === 0) {
        await tx.product.deleteMany({
          where: { id: productId, shopId },
        });
        deletedScope = 'product';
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

    return NextResponse.json({ ok: true, tenantId: shopId, deletedScope });
  } catch (error) {
    if (error instanceof Error && error.message === 'NO_TODAY_ENTRIES') {
      return NextResponse.json(
        { error: 'Aaj ki koi entry delete karne ke liye nahi hai.' },
        { status: 400 }
      );
    }
    console.error('Delete item error:', error);
    return NextResponse.json({ error: 'Failed to delete entry.' }, { status: 500 });
  }
}
