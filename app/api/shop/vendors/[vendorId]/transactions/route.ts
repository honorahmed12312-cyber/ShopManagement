import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ vendorId: string }> }
) {
  const { vendorId } = await params;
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

  const vendor = await prisma.vendor.findFirst({
    where: { id: vendorId, shopId: context.shopId },
  });
  if (!vendor) {
    return NextResponse.json({ error: 'Vendor not found.' }, { status: 404 });
  }

  const type = body?.type === 'PAYMENT' ? 'PAYMENT' : 'PURCHASE';
  const amount = Number(body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: 'Amount must be greater than 0.' },
      { status: 400 }
    );
  }

  const tx = await prisma.vendorTransaction.create({
    data: {
      shopId: context.shopId,
      vendorId: vendor.id,
      type,
      amount: round2(amount),
      entryDate: parseEntryDate(body?.entryDate),
      referenceNo: String(body?.referenceNo ?? '').trim() || null,
      notes: String(body?.notes ?? '').trim() || null,
    },
  });

  return NextResponse.json({ ok: true, transaction: tx }, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ vendorId: string }> }
) {
  const { vendorId } = await params;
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

  const existing = await prisma.vendorTransaction.findFirst({
    where: { id: txId, vendorId, shopId: context.shopId },
  });
  if (!existing) {
    return NextResponse.json(
      { error: 'Transaction not found.' },
      { status: 404 }
    );
  }

  await prisma.vendorTransaction.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}
