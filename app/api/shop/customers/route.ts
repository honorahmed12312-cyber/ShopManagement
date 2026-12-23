import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateIso, requireShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';

export async function GET(request: NextRequest) {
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

  const [customers, allOpeningAgg, allTxns] = await Promise.all([
    prisma.customer.findMany({
      where: { shopId, isActive: true },
      include: {
        transactions: {
          orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.customer.aggregate({
      where: { shopId },
      _sum: { openingBalance: true },
    }),
    prisma.customerTransaction.findMany({
      where: { shopId },
      select: { type: true, amount: true },
    }),
  ]);

  let totalReceivable = 0;

  const rows = customers.map((c) => {
    const openingBalance = round2(Number(c.openingBalance));
    const credit = round2(
      c.transactions
        .filter((tx) => tx.type === 'CREDIT')
        .reduce((sum, tx) => sum + Number(tx.amount), 0)
    );
    const paid = round2(
      c.transactions
        .filter((tx) => tx.type === 'PAYMENT')
        .reduce((sum, tx) => sum + Number(tx.amount), 0)
    );
    const balanceDue = round2(openingBalance + credit - paid);
    const creditLimit =
      c.creditLimit !== null ? round2(Number(c.creditLimit)) : null;

    if (balanceDue > 0) {
      totalReceivable = round2(totalReceivable + balanceDue);
    }

    return {
      id: c.id,
      shopId: c.shopId,
      name: c.name,
      phone: c.phone,
      cnic: c.cnic,
      city: c.city,
      address: c.address,
      creditLimit,
      openingBalance,
      notes: c.notes,
      totalCredit: credit,
      totalPaid: paid,
      balanceDue,
      overLimit: creditLimit !== null && creditLimit > 0 && balanceDue > creditLimit,
      txCount: c.transactions.length,
      transactions: c.transactions.map((tx) => ({
        id: tx.id,
        type: tx.type,
        amount: round2(Number(tx.amount)),
        entryDate: formatDateIso(tx.entryDate),
        referenceNo: tx.referenceNo,
        notes: tx.notes,
        createdAt: tx.createdAt.toISOString(),
      })),
    };
  });

  // Compute lifetime credit & recovered totals across ALL customers (including auto-cleared settled khatas)
  const totalOpening = Number(allOpeningAgg._sum.openingBalance ?? 0);
  const allCreditTx = allTxns
    .filter((tx) => tx.type === 'CREDIT')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  const totalCreditGiven = round2(totalOpening + allCreditTx);
  const totalRecovered = round2(
    allTxns
      .filter((tx) => tx.type === 'PAYMENT')
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
  );

  return NextResponse.json({
    tenantId: shopId,
    summary: {
      customerCount: rows.length,
      totalCreditGiven,
      totalRecovered,
      totalReceivable,
      pendingCustomers: rows.filter((r) => r.balanceDue > 0).length,
      overLimitCount: rows.filter((r) => r.overLimit).length,
    },
    customers: rows,
  });
}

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

  const name = String(body?.name ?? '').trim();
  if (!name) {
    return NextResponse.json(
      { error: 'Customer name is required.' },
      { status: 400 }
    );
  }

  const openingBalance = Number(body?.openingBalance ?? 0);
  if (!Number.isFinite(openingBalance) || openingBalance < 0) {
    return NextResponse.json(
      { error: 'Opening balance must be a non-negative number.' },
      { status: 400 }
    );
  }

  const rawLimit = body?.creditLimit;
  const creditLimit =
    rawLimit !== undefined && rawLimit !== null && String(rawLimit).trim() !== ''
      ? Number(rawLimit)
      : null;
  if (creditLimit !== null && (!Number.isFinite(creditLimit) || creditLimit < 0)) {
    return NextResponse.json(
      { error: 'Credit limit must be a non-negative number.' },
      { status: 400 }
    );
  }

  const customer = await prisma.customer.create({
    data: {
      shopId: context.shopId,
      name,
      phone: String(body?.phone ?? '').trim() || null,
      cnic: String(body?.cnic ?? '').trim() || null,
      city: String(body?.city ?? '').trim() || null,
      address: String(body?.address ?? '').trim() || null,
      creditLimit: creditLimit !== null ? round2(creditLimit) : null,
      openingBalance: round2(openingBalance),
      notes: String(body?.notes ?? '').trim() || null,
    },
  });

  return NextResponse.json({ ok: true, customer }, { status: 201 });
}
