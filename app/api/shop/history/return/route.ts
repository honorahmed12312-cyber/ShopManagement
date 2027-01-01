import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate, requireShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';
import { extractTxnTag } from '@/lib/txn-id';

/**
 * Reverses either a full sale transaction (all items in a TXN) or a single
 * product line (full or partial quantity) from Complete Transaction Ledger.
 * Atomically restores product stock, adjusts DailySale (cost/selling/profit),
 * and adjusts/clears linked Khata CustomerTransaction if it was a credit sale.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const tenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId') ||
    body?.tenantId;

  const { context, errorResponse } = await requireShopContext(
    tenantId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const { shopId } = context;
  const mode = body?.mode === 'ITEM' ? 'ITEM' : 'FULL_TXN';
  const txnId = String(body?.txnId ?? '').trim();
  const entryDateParam =
    typeof body?.entryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.entryDate)
      ? body.entryDate
      : null;
  const entryDateFilter = entryDateParam ? parseEntryDate(entryDateParam) : null;
  const saleId = body?.saleId ? String(body.saleId).trim() : '';
  const productIdParam = body?.productId ? String(body.productId).trim() : '';
  const saleIds: string[] = Array.isArray(body?.saleIds)
    ? body.saleIds.map((id: unknown) => String(id).trim()).filter(Boolean)
    : [];
  const requestedQty =
    body?.returnQty !== undefined && body?.returnQty !== null && body?.returnQty !== ''
      ? Number(body.returnQty)
      : null;

  try {
    if (mode === 'ITEM') {
      if (!saleId && !(txnId && productIdParam)) {
        return NextResponse.json(
          { error: 'saleId (or txnId + productId) is required for item return.' },
          { status: 400 }
        );
      }

      const result = await prisma.$transaction(
        async (tx) => {
          let sale = saleId
            ? await tx.dailySale.findFirst({
                where: { id: saleId, shopId },
                include: { product: { select: { nameEn: true, unit: true } } },
              })
            : null;
          // Fallback for offline-sold items whose DB saleId was assigned during queue flush
          // Always scope by entryDate when provided so two different days sharing a 4-digit BILL-XXXX never collide!
          if (!sale && txnId && productIdParam) {
            sale = await tx.dailySale.findFirst({
              where: {
                shopId,
                productId: productIdParam,
                ...(entryDateFilter ? { entryDate: entryDateFilter } : {}),
                notes: { contains: `[${txnId}]` },
              },
              include: { product: { select: { nameEn: true, unit: true } } },
            });
          }
          if (!sale) {
            throw new Error('SALE_NOT_FOUND');
          }

          const origQty = Number(sale.quantity);
          const origSelling = Number(sale.totalSelling);
          const origCost = Number(sale.totalCost);
          const sellingRate = Number(sale.sellingRate);
          const purchaseRateAtSale = Number(sale.purchaseRateAtSale);
          const qtyToReturn =
            requestedQty !== null && Number.isFinite(requestedQty)
              ? Math.round((requestedQty + Number.EPSILON) * 1000) / 1000
              : origQty;

          if (!Number.isFinite(qtyToReturn) || qtyToReturn <= 0) {
            throw new Error('INVALID_QTY');
          }
          if (qtyToReturn > origQty + 0.0001) {
            throw new Error('QTY_EXCEEDS_SALE');
          }

          const isFullLineReturn = qtyToReturn >= origQty - 0.0001;
          const actualReturnQty = isFullLineReturn ? origQty : qtyToReturn;
          const returnAmount = isFullLineReturn
            ? round2(origSelling)
            : round2(actualReturnQty * sellingRate);
          const returnCost = isFullLineReturn
            ? round2(origCost)
            : round2(actualReturnQty * purchaseRateAtSale);

          // 1. Restore product stock
          await tx.product.updateMany({
            where: { id: sale.productId, shopId },
            data: { currentStock: { increment: actualReturnQty } },
          });

          // 2. Delete or proportionally update DailySale row
          if (isFullLineReturn) {
            await tx.dailySale.delete({ where: { id: sale.id } });
          } else {
            const newQty = round2(origQty - actualReturnQty);
            const newSelling = round2(Math.max(0, origSelling - returnAmount));
            const newCost = round2(Math.max(0, origCost - returnCost));
            const newProfit = round2(newSelling - newCost);
            await tx.dailySale.update({
              where: { id: sale.id },
              data: {
                quantity: newQty,
                totalSelling: newSelling,
                totalCost: newCost,
                profit: newProfit,
              },
            });
          }

          // 3. If Udhaar / Khata sale, reduce or remove linked CustomerTransaction
          // Scope by the exact sale.entryDate so another day's bill with the same BILL-XXXX is NEVER touched!
          const { txnId: taggedId } = extractTxnTag(sale.notes);
          const effectiveTxnId = taggedId || txnId;
          let khataAdjusted = false;
          if (sale.isCredit && effectiveTxnId) {
            const creditTx = await tx.customerTransaction.findFirst({
              where: {
                shopId,
                type: 'CREDIT',
                entryDate: sale.entryDate,
                notes: { contains: `[${effectiveTxnId}]` },
              },
            });
            if (creditTx) {
              const curAmt = Number(creditTx.amount);
              const nextAmt = round2(curAmt - returnAmount);
              if (nextAmt <= 0.01) {
                await tx.customerTransaction.delete({ where: { id: creditTx.id } });
                // If auto-created unnamed customer has 0 opening & 0 remaining txns, clean up
                const remainingCount = await tx.customerTransaction.count({
                  where: { shopId, customerId: creditTx.customerId },
                });
                if (remainingCount === 0) {
                  const cust = await tx.customer.findUnique({
                    where: { id: creditTx.customerId },
                    select: { id: true, name: true, openingBalance: true },
                  });
                  if (cust && !cust.name.trim() && Number(cust.openingBalance) === 0) {
                    await tx.customer.delete({ where: { id: cust.id } });
                  }
                }
              } else {
                await tx.customerTransaction.update({
                  where: { id: creditTx.id },
                  data: { amount: nextAmt },
                });
              }
              khataAdjusted = true;
            }
          }

          const entryDateIso = formatDateIso(sale.entryDate);
          await tx.auditLog.create({
            data: {
              actorUserId: context.session.userId,
              shopId,
              action: 'SALE_RETURN',
              details: JSON.stringify({
                mode: 'ITEM',
                txnId: effectiveTxnId || null,
                entryDate: entryDateIso,
                productName: sale.product?.nameEn || 'Item',
                qty: actualReturnQty,
                unit: sale.product?.unit || 'Pcs',
                amount: returnAmount,
                isCredit: sale.isCredit,
                items: [
                  {
                    name: sale.product?.nameEn || 'Item',
                    qty: actualReturnQty,
                    unit: sale.product?.unit || 'Pcs',
                    amount: returnAmount,
                  },
                ],
              }),
            },
          });

          return {
            returnedItems: 1,
            returnedQty: actualReturnQty,
            returnedUnit: sale.product?.unit || 'Pcs',
            productName: sale.product?.nameEn || 'Item',
            returnedAmount: returnAmount,
            entryDate: entryDateIso,
            isCredit: sale.isCredit,
            khataAdjusted,
          };
        },
        { maxWait: 10000, timeout: 15000 }
      );

      return NextResponse.json({
        ok: true,
        mode: 'ITEM',
        tenantId: shopId,
        ...result,
      });
    }

    // FULL_TXN mode: reverse every DailySale row belonging to this transaction
    if (!txnId && saleIds.length === 0) {
      return NextResponse.json(
        { error: 'txnId or saleIds is required for full return.' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const salesToReverse =
          saleIds.length > 0
            ? await tx.dailySale.findMany({
                where: { shopId, id: { in: saleIds } },
                include: { product: { select: { nameEn: true, unit: true } } },
              })
            : [];
        if (salesToReverse.length === 0 && txnId) {
          const byTxn = await tx.dailySale.findMany({
            where: {
              shopId,
              ...(entryDateFilter ? { entryDate: entryDateFilter } : {}),
              notes: { contains: `[${txnId}]` },
            },
            include: { product: { select: { nameEn: true, unit: true } } },
          });
          salesToReverse.push(...byTxn);
        }

        if (salesToReverse.length === 0) {
          throw new Error('SALE_NOT_FOUND');
        }

        // Aggregate stock restore per product
        const stockRestoreMap = new Map<string, number>();
        let totalRefund = 0;
        let hasCredit = false;
        let detectedTxnId = txnId;

        for (const s of salesToReverse) {
          stockRestoreMap.set(
            s.productId,
            round2((stockRestoreMap.get(s.productId) ?? 0) + Number(s.quantity))
          );
          totalRefund = round2(totalRefund + Number(s.totalSelling));
          if (s.isCredit) hasCredit = true;
          if (!detectedTxnId) {
            const { txnId: t } = extractTxnTag(s.notes);
            if (t) detectedTxnId = t;
          }
        }

        // 1. Restore stock for every product
        for (const [productId, restoreQty] of stockRestoreMap.entries()) {
          await tx.product.updateMany({
            where: { id: productId, shopId },
            data: { currentStock: { increment: restoreQty } },
          });
        }

        // 2. Delete all DailySale rows in this transaction
        await tx.dailySale.deleteMany({
          where: { shopId, id: { in: salesToReverse.map((s) => s.id) } },
        });

        // 3. If Udhaar / Khata sale, remove linked CustomerTransaction and clean ghost unnamed customer
        // Scope strictly by exact entryDates of the reversed sales (zero cross-date BILL-XXXX collision!)
        let khataAdjusted = false;
        if (hasCredit && detectedTxnId) {
          const saleDates = Array.from(
            new Map(
              salesToReverse.map((s) => [formatDateIso(s.entryDate), s.entryDate])
            ).values()
          );
          const creditTxns = await tx.customerTransaction.findMany({
            where: {
              shopId,
              type: 'CREDIT',
              entryDate: { in: saleDates },
              notes: { contains: `[${detectedTxnId}]` },
            },
          });
          if (creditTxns.length > 0) {
            const affectedCustomerIds = new Set(creditTxns.map((c) => c.customerId));
            await tx.customerTransaction.deleteMany({
              where: { shopId, id: { in: creditTxns.map((c) => c.id) } },
            });
            for (const custId of affectedCustomerIds) {
              const remaining = await tx.customerTransaction.count({
                where: { shopId, customerId: custId },
              });
              if (remaining === 0) {
                const cust = await tx.customer.findUnique({
                  where: { id: custId },
                  select: { id: true, name: true, openingBalance: true },
                });
                if (cust && !cust.name.trim() && Number(cust.openingBalance) === 0) {
                  await tx.customer.delete({ where: { id: cust.id } });
                }
              }
            }
            khataAdjusted = true;
          }
        }

        const entryDateIso = formatDateIso(salesToReverse[0].entryDate);
        const returnItemsPayload = salesToReverse.map((s) => ({
          name: s.product?.nameEn || 'Item',
          qty: round2(Number(s.quantity)),
          unit: s.product?.unit || 'Pcs',
          amount: round2(Number(s.totalSelling)),
        }));
        await tx.auditLog.create({
          data: {
            actorUserId: context.session.userId,
            shopId,
            action: 'SALE_RETURN',
            details: JSON.stringify({
              mode: 'FULL_TXN',
              txnId: detectedTxnId || null,
              entryDate: entryDateIso,
              productName:
                returnItemsPayload.length === 1
                  ? returnItemsPayload[0].name
                  : `${returnItemsPayload[0].name} +${returnItemsPayload.length - 1} more`,
              qty: returnItemsPayload.length,
              unit: returnItemsPayload.length === 1 ? returnItemsPayload[0].unit : 'items',
              amount: totalRefund,
              isCredit: hasCredit,
              items: returnItemsPayload,
            }),
          },
        });

        return {
          returnedItems: salesToReverse.length,
          returnedAmount: totalRefund,
          entryDate: entryDateIso,
          isCredit: hasCredit,
          khataAdjusted,
          items: returnItemsPayload,
        };
      },
      { maxWait: 10000, timeout: 15000 }
    );

    return NextResponse.json({
      ok: true,
      mode: 'FULL_TXN',
      tenantId: shopId,
      ...result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'SALE_NOT_FOUND') {
        return NextResponse.json(
          { error: 'Transaction or item not found (maybe already returned).' },
          { status: 404 }
        );
      }
      if (error.message === 'INVALID_QTY') {
        return NextResponse.json(
          { error: 'Return quantity must be greater than 0.' },
          { status: 400 }
        );
      }
      if (error.message === 'QTY_EXCEEDS_SALE') {
        return NextResponse.json(
          { error: 'Return quantity cannot exceed sold quantity.' },
          { status: 400 }
        );
      }
    }
    console.error('History return error:', error);
    return NextResponse.json(
      { error: 'Failed to process return. Please try again.' },
      { status: 500 }
    );
  }
}
