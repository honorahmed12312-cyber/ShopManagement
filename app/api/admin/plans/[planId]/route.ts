import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ planId: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;
  const { planId } = await params;

  try {
    const existing = await prisma.plan.findUnique({ where: { id: planId } });
    if (!existing) {
      return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
    }
    const body = await request.json();
    const updated = await prisma.plan.update({
      where: { id: planId },
      data: {
        name: body?.name !== undefined ? String(body.name).trim() || existing.name : existing.name,
        price: body?.price !== undefined ? Math.max(0, Number(body.price)) : existing.price,
        durationDays:
          body?.durationDays !== undefined
            ? Math.max(1, Math.round(Number(body.durationDays)))
            : existing.durationDays,
        description:
          body?.description !== undefined
            ? body.description
              ? String(body.description).trim()
              : null
            : existing.description,
        isActive: body?.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
      },
    });
    return NextResponse.json({ ok: true, plan: updated });
  } catch (error) {
    console.error('Update plan error:', error);
    return NextResponse.json({ error: 'Failed to update plan.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ planId: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;
  const { planId } = await params;

  try {
    const usedCount = await prisma.shop.count({ where: { planId } });
    if (usedCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete — ${usedCount} shop(s) are using this plan.` },
        { status: 400 }
      );
    }
    await prisma.plan.delete({ where: { id: planId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete plan error:', error);
    return NextResponse.json({ error: 'Failed to delete plan.' }, { status: 500 });
  }
}
