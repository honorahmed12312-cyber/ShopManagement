import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';

export async function PATCH(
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

  const existing = await prisma.vendor.findFirst({
    where: { id: vendorId, shopId: context.shopId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Vendor not found.' }, { status: 404 });
  }

  const name =
    body?.name !== undefined ? String(body.name).trim() : existing.name;
  if (!name) {
    return NextResponse.json(
      { error: 'Vendor name cannot be empty.' },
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

  const updated = await prisma.vendor.update({
    where: { id: existing.id },
    data: {
      name,
      companyName:
        body?.companyName !== undefined
          ? String(body.companyName).trim() || null
          : existing.companyName,
      phone:
        body?.phone !== undefined
          ? String(body.phone).trim() || null
          : existing.phone,
      city:
        body?.city !== undefined
          ? String(body.city).trim() || null
          : existing.city,
      address:
        body?.address !== undefined
          ? String(body.address).trim() || null
          : existing.address,
      category:
        body?.category !== undefined
          ? String(body.category).trim() || null
          : existing.category,
      openingBalance: round2(openingBalance),
      notes:
        body?.notes !== undefined
          ? String(body.notes).trim() || null
          : existing.notes,
    },
  });

  return NextResponse.json({ ok: true, vendor: updated });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ vendorId: string }> }
) {
  const { vendorId } = await params;
  const tenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');

  const { context, errorResponse } = await requireShopContext(
    tenantId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const existing = await prisma.vendor.findFirst({
    where: { id: vendorId, shopId: context.shopId },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Vendor not found.' }, { status: 404 });
  }

  await prisma.vendor.delete({ where: { id: existing.id } });
  return NextResponse.json({ ok: true });
}
