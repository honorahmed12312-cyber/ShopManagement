import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate, requireShopContext } from '@/lib/shop-context';

/**
 * Safely moves a recorded SALE bill (all DailySale rows in that bill + linked
 * Khata CustomerTransaction if credit) from its old entryDate to a new
 * past-or-current entryDate. Product stock, rates, cost, and profit stay unchanged!
 */
export async function PATCH(request: NextRequest) {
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
  const txnId = String(body?.txnId ?? '').trim();
  const oldDateStr =
    typeof body?.oldDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.oldDate)
      ? body.oldDate
      : null;
  const newDateStr =
    typeof body?.newDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.newDate)
      ? body.newDate
      : null;
  const saleIds: string[] = Array.isArray(body?.saleIds)
    ? body.saleIds.map((id: unknown) => String(id).trim()).filter(Boolean)
    : [];

  if (!newDateStr) {
    return NextResponse.json(
      { error: 'Please select a valid new date (YYYY-MM-DD).' },
      { status: 400 }
    );
  }

  const todayIso = formatDateIso(parseEntryDate());
  if (newDateStr > todayIso) {
    return NextResponse.json(
      { error: 'Future date is not allowed. Select today or a past date.' },
      { status: 400 }
    );
  }

  if (oldDateStr && oldDateStr === newDateStr) {
    return NextResponse.json({
      ok: true,
      tenantId: shopId,
      oldDate: oldDateStr,
      newDate: newDateStr,
      updatedSales: 0,
      updatedKhata: 0,
    });
  }

  if (!txnId && saleIds.length === 0) {
    return NextResponse.json(
      { error: 'txnId or saleIds is required.' },
      { status: 400 }
    );
  }

  const oldDateFilter = oldDateStr ? parseEntryDate(oldDateStr) : null;
  const newEntryDate = parseEntryDate(newDateStr);

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const salesToMove =
          saleIds.length > 0
            ? await tx.dailySale.findMany({
                where: { shopId, id: { in: saleIds } },
                select: { id: true, entryDate: true, isCredit: true },
              })
            : await tx.dailySale.findMany({
                where: {
                  shopId,
                  ...(oldDateFilter ? { entryDate: oldDateFilter } : {}),
                  notes: { contains: `[${txnId}]` },
                },
                select: { id: true, entryDate: true, isCredit: true },
              });

        if (salesToMove.length === 0) {
          throw new Error('SALE_NOT_FOUND');
        }

        const updatedSales = await tx.dailySale.updateMany({
          where: { shopId, id: { in: salesToMove.map((s) => s.id) } },
          data: { entryDate: newEntryDate },
        });

        let updatedKhata = 0;
        const hasCredit = salesToMove.some((s) => s.isCredit);
        if (hasCredit && txnId) {
          const sourceDates = Array.from(
            new Map(
              salesToMove.map((s) => [formatDateIso(s.entryDate), s.entryDate])
            ).values()
          );
          const khataRes = await tx.customerTransaction.updateMany({
            where: {
              shopId,
              type: 'CREDIT',
              entryDate: { in: sourceDates },
              notes: { contains: `[${txnId}]` },
            },
            data: { entryDate: newEntryDate },
          });
          updatedKhata = khataRes.count;
        }

        return {
          updatedSales: updatedSales.count,
          updatedKhata,
          actualOldDate: formatDateIso(salesToMove[0].entryDate),
        };
      },
      { maxWait: 10000, timeout: 15000 }
    );

    return NextResponse.json({
      ok: true,
      tenantId: shopId,
      oldDate: result.actualOldDate,
      newDate: newDateStr,
      updatedSales: result.updatedSales,
      updatedKhata: result.updatedKhata,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'SALE_NOT_FOUND') {
      return NextResponse.json(
        { error: 'Sale bill not found.' },
        { status: 404 }
      );
    }
    console.error('Change bill date error:', error);
    return NextResponse.json(
      { error: 'Failed to change bill date.' },
      { status: 500 }
    );
  }
}
