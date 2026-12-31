import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';

function sanitizeReqId(raw?: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (clean.length < 4 || clean.length > 40) return null;
  return clean.startsWith('REQ-') ? clean : `REQ-${clean}`;
}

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
    const lowStockAlertRaw = body?.lowStockAlert;
    const lowStockAlert =
      lowStockAlertRaw !== undefined && lowStockAlertRaw !== '' && lowStockAlertRaw !== null
        ? Number(lowStockAlertRaw)
        : null;
    const entryDate = parseEntryDate(body?.date);
    const createNewProduct = Boolean(body?.createNewProduct);
    const reqId = sanitizeReqId(body?.clientRequestId);
    const reqTag = reqId ? `[${reqId}]` : null;

    if (
      !nameEn ||
      !Number.isFinite(purchaseRate) ||
      purchaseRate <= 0 ||
      !Number.isFinite(sellingRate) ||
      sellingRate <= 0 ||
      !Number.isFinite(purchaseQty) ||
      purchaseQty <= 0 ||
      !Number.isFinite(soldQty) ||
      soldQty < 0 ||
      lowStockAlert === null ||
      !Number.isFinite(lowStockAlert) ||
      lowStockAlert < 0
    ) {
      return NextResponse.json(
        { error: 'Please provide valid product name, rates, quantities, and low stock alert limit.' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Idempotency guard: if this exact clientRequestId was already processed
      // (e.g. slow network retry, offline queue flush after timeout, or double submit),
      // return the already-created product without doubling stock or DailyPurchase!
      if (reqTag) {
        const alreadyPurchase = await tx.dailyPurchase.findFirst({
          where: { shopId, notes: { contains: reqTag } },
          include: { product: true },
        });
        if (alreadyPurchase?.product) {
          return { product: alreadyPurchase.product, duplicatePrevented: true };
        }
        const alreadySale = await tx.dailySale.findFirst({
          where: { shopId, notes: { contains: reqTag } },
          include: { product: true },
        });
        if (alreadySale?.product) {
          return { product: alreadySale.product, duplicatePrevented: true };
        }
      }

      let product;
      if (createNewProduct) {
        // Always create a separate brand-new Product row (never overwrite the selected product's ID!)
        const similar = await tx.product.findMany({
          where: {
            shopId,
            nameEn: { startsWith: nameEn, mode: 'insensitive' },
          },
          select: { nameEn: true },
        });
        const taken = new Set(similar.map((p) => p.nameEn.toLowerCase()));
        let uniqueName = nameEn;
        if (taken.has(uniqueName.toLowerCase())) {
          const dd = String(entryDate.getUTCDate()).padStart(2, '0');
          const mm = String(entryDate.getUTCMonth() + 1).padStart(2, '0');
          const yyyy = entryDate.getUTCFullYear();
          const dateTag = `${dd}-${mm}-${yyyy}`;
          uniqueName = `${nameEn} (${dateTag})`;
          let seq = 2;
          while (taken.has(uniqueName.toLowerCase())) {
            uniqueName = `${nameEn} (${dateTag} #${seq})`;
            seq += 1;
          }
        }

        const newStock = Math.max(0, openingStock) + purchaseQty - soldQty;
        if (newStock < 0) {
          throw new Error('INSUFFICIENT_STOCK');
        }

        product = await tx.product.create({
          data: {
            shopId,
            nameEn: uniqueName,
            nameUr,
            unit,
            purchaseRate,
            sellingRate,
            currentStock: newStock,
            lowStockAlert,
          },
        });
      } else {
        // Case-insensitive lookup prevents "Sugar" vs "sugar" duplicate products on normal entry
        const existing = await tx.product.findFirst({
          where: {
            shopId,
            nameEn: { equals: nameEn, mode: 'insensitive' },
          },
        });

        const currentStockBase =
          existing && existing.isActive
            ? Number(existing.currentStock)
            : Math.max(0, openingStock);

        const newStock = currentStockBase + purchaseQty - soldQty;
        if (newStock < 0) {
          throw new Error('INSUFFICIENT_STOCK');
        }

        product = existing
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
      }

      if (purchaseQty > 0) {
        await tx.dailyPurchase.create({
          data: {
            shopId,
            productId: product.id,
            entryDate,
            quantity: purchaseQty,
            purchaseRate,
            totalCost: purchaseQty * purchaseRate,
            ...(reqTag ? { notes: reqTag } : {}),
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
            ...(reqTag ? { notes: reqTag } : {}),
          },
        });
      }

      return { product, duplicatePrevented: false };
    });

    return NextResponse.json(
      {
        ok: true,
        tenantId: shopId,
        product: result.product,
        duplicatePrevented: result.duplicatePrevented,
      },
      { status: result.duplicatePrevented ? 200 : 201 }
    );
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
