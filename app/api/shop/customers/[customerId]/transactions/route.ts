import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;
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

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, shopId: context.shopId },
  });
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  const type = body?.type === 'PAYMENT' ? 'PAYMENT' : 'CREDIT';
  const amount = Number(body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: 'Amount must be greater than 0.' },
      { status: 400 }
    );
  }

  const result = await prisma.$transaction(async (db) => {
    const tx = await db.customerTransaction.create({
      data: {
        shopId: context.shopId,
        customerId: customer.id,
        type,
        amount: round2(amount),
        entryDate: parseEntryDate(body?.entryDate),
        referenceNo: String(body?.referenceNo ?? '').trim() || null,
        notes: String(body?.notes ?? '').trim() || null,
      },
    });

    const allTxns = await db.customerTransaction.findMany({
      where: { shopId: context.shopId, customerId: customer.id },
      select: { type: true, amount: true },
    });

    const totalCredit = allTxns
      .filter((t) => t.type === 'CREDIT')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const totalPaid = allTxns
      .filter((t) => t.type === 'PAYMENT')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const balanceDue = round2(Number(customer.openingBalance) + totalCredit - totalPaid);

    let autoCleared = false;
    if (type === 'PAYMENT' && balanceDue <= 0) {
      // Soft-archive so the customer khata is automatically removed from the active list
      // while preserving payment history for Today's Sale, Total Payment & Daily Reports.
      await db.customer.update({
        where: { id: customer.id },
        data: { isActive: false },
      });
      autoCleared = true;
    } else if (type === 'CREDIT' && balanceDue > 0 && !customer.isActive) {
      await db.customer.update({
        where: { id: customer.id },
        data: { isActive: true },
      });
    }

    return { tx, balanceDue, autoCleared };
  });

  return NextResponse.json(
    {
      ok: true,
      transaction: result.tx,
      balanceDue: result.balanceDue,
      autoCleared: result.autoCleared,
    },
    { status: 201 }
  );
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;
  const tenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');
  const txId = request.nextUrl.searchParams.get('txId');

  const { context, errorResponse } = await requireShopContext(
    tenantId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  if (!txId) {
    return NextResponse.json({ error: 'txId is required.' }, { status: 400 });
  }

  const existing = await prisma.customerTransaction.findFirst({
    where: { id: txId, customerId, shopId: context.shopId },
  });
  if (!existing) {
    return NextResponse.json(
      { error: 'Transaction not found.' },
      { status: 404 }
    );
  }

  await prisma.$transaction(async (db) => {
    await db.customerTransaction.delete({ where: { id: existing.id } });
    const customer = await db.customer.findUnique({
      where: { id: customerId },
      select: { id: true, openingBalance: true, isActive: true },
    });
    if (customer && !customer.isActive) {
      const remainingTxns = await db.customerTransaction.findMany({
        where: { shopId: context.shopId, customerId },
        select: { type: true, amount: true },
      });
      const credit = remainingTxns
        .filter((t) => t.type === 'CREDIT')
        .reduce((sum, t) => sum + Number(t.amount), 0);
      const paid = remainingTxns
        .filter((t) => t.type === 'PAYMENT')
        .reduce((sum, t) => sum + Number(t.amount), 0);
      const bal = round2(Number(customer.openingBalance) + credit - paid);
      if (bal > 0) {
        await db.customer.update({
          where: { id: customer.id },
          data: { isActive: true },
        });
      }
    }
  });

  return NextResponse.json({ ok: true });
}
