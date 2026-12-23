import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';

export async function PATCH(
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

  const existing = await prisma.customer.findFirst({
    where: { id: customerId, shopId: context.shopId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  const name =
    body?.name !== undefined ? String(body.name).trim() : existing.name;
  if (!name) {
    return NextResponse.json(
      { error: 'Customer name cannot be empty.' },
      { status: 400 }
    );
  }

  const openingBalance =
    body?.openingBalance !== undefined
      ? Number(body.openingBalance)
      : Number(existing.openingBalance);
  if (!Number.isFinite(openingBalance) || openingBalance < 0) {
    return NextResponse.json(
      { error: 'Invalid opening balance.' },
      { status: 400 }
    );
  }

  let creditLimit = existing.creditLimit ? Number(existing.creditLimit) : null;
  if (body?.creditLimit !== undefined) {
    if (body.creditLimit === null || String(body.creditLimit).trim() === '') {
      creditLimit = null;
    } else {
      const parsed = Number(body.creditLimit);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return NextResponse.json(
          { error: 'Invalid credit limit.' },
          { status: 400 }
        );
      }
      creditLimit = round2(parsed);
    }
  }

  const updated = await prisma.customer.update({
    where: { id: existing.id },
    data: {
      name,
      phone:
        body?.phone !== undefined
          ? String(body.phone).trim() || null
          : existing.phone,
      cnic:
        body?.cnic !== undefined
          ? String(body.cnic).trim() || null
          : existing.cnic,
      city:
        body?.city !== undefined
          ? String(body.city).trim() || null
          : existing.city,
      address:
        body?.address !== undefined
          ? String(body.address).trim() || null
          : existing.address,
      creditLimit,
      openingBalance: round2(openingBalance),
      notes:
        body?.notes !== undefined
          ? String(body.notes).trim() || null
          : existing.notes,
    },
  });

  return NextResponse.json({ ok: true, customer: updated });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;
  const tenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');

  const { context, errorResponse } = await requireShopContext(
    tenantId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const existing = await prisma.customer.findFirst({
    where: { id: customerId, shopId: context.shopId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  await prisma.customer.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}
