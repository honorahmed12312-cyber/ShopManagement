import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ paymentId: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;
  const { paymentId } = await params;

  try {
    const body = await request.json();
    const status =
      body?.status === 'PENDING' || body?.status === 'OVERDUE' || body?.status === 'PAID'
        ? body.status
        : 'PAID';
    const updated = await prisma.subscriptionPayment.update({
      where: { id: paymentId },
      data: {
        status,
        paidAt: status === 'PAID' ? new Date() : null,
      },
    });
    return NextResponse.json({ ok: true, payment: updated });
  } catch (error) {
    console.error('Update payment error:', error);
    return NextResponse.json({ error: 'Failed to update payment.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ paymentId: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;
  const { paymentId } = await params;

  try {
    await prisma.subscriptionPayment.delete({ where: { id: paymentId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete payment error:', error);
    return NextResponse.json({ error: 'Failed to delete payment.' }, { status: 500 });
  }
}
