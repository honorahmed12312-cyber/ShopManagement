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

  const vendors = await prisma.vendor.findMany({
    where: { shopId, isActive: true },
    include: {
      transactions: {
        orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  let totalPurchases = 0;
  let totalPayments = 0;
  let totalPayable = 0;

  const rows = vendors.map((v) => {
    const openingBalance = round2(Number(v.openingBalance));
    const purchased = round2(
      v.transactions
        .filter((tx) => tx.type === 'PURCHASE')
        .reduce((sum, tx) => sum + Number(tx.amount), 0)
    );
    const paid = round2(
      v.transactions
        .filter((tx) => tx.type === 'PAYMENT')
        .reduce((sum, tx) => sum + Number(tx.amount), 0)
    );
    const balanceDue = round2(openingBalance + purchased - paid);

    totalPurchases = round2(totalPurchases + openingBalance + purchased);
    totalPayments = round2(totalPayments + paid);
    if (balanceDue > 0) {
      totalPayable = round2(totalPayable + balanceDue);
    }

    return {
      id: v.id,
      shopId: v.shopId,
      name: v.name,
      companyName: v.companyName,
      phone: v.phone,
      city: v.city,
      address: v.address,
      category: v.category,
      openingBalance,
      notes: v.notes,
      totalPurchased: purchased,
      totalPaid: paid,
      balanceDue,
      txCount: v.transactions.length,
      transactions: v.transactions.map((tx) => ({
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

  return NextResponse.json({
    tenantId: shopId,
    summary: {
      vendorCount: rows.length,
      totalPurchases,
      totalPayments,
      totalPayable,
      pendingVendors: rows.filter((r) => r.balanceDue > 0).length,
    },
    vendors: rows,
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
      { error: 'Vendor name is required.' },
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

  const vendor = await prisma.vendor.create({
    data: {
      shopId: context.shopId,
      name,
      companyName: String(body?.companyName ?? '').trim() || null,
      phone: String(body?.phone ?? '').trim() || null,
      city: String(body?.city ?? '').trim() || null,
      address: String(body?.address ?? '').trim() || null,
      category: String(body?.category ?? '').trim() || null,
      openingBalance: round2(openingBalance),
      notes: String(body?.notes ?? '').trim() || null,
    },
  });

  return NextResponse.json({ ok: true, vendor }, { status: 201 });
}
