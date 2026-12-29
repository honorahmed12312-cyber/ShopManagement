import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';

export async function POST(request: Request) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;

  try {
    const body = await request.json();
    const kind = body?.kind === 'payment' ? 'payment' : 'plan';

    if (kind === 'payment') {
      const shopId = String(body?.shopId ?? '').trim();
      const planId = body?.planId ? String(body.planId).trim() : null;
      const amount = Number(body?.amount ?? 0);
      const method =
        body?.method === 'EASYPAISA' ||
        body?.method === 'JAZZCASH' ||
        body?.method === 'BANK_TRANSFER' ||
        body?.method === 'CASH'
          ? body.method
          : 'CASH';
      const status =
        body?.status === 'PENDING' || body?.status === 'OVERDUE' || body?.status === 'PAID'
          ? body.status
          : 'PAID';
      const referenceNo = body?.referenceNo ? String(body.referenceNo).trim() : null;
      const notes = body?.notes ? String(body.notes).trim() : null;

      if (!shopId || !Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json(
          { error: 'Please select a shop and enter a valid amount.' },
          { status: 400 }
        );
      }

      const shop = await prisma.shop.findUnique({ where: { id: shopId } });
      if (!shop) {
        return NextResponse.json({ error: 'Shop not found.' }, { status: 404 });
      }

      const payment = await prisma.$transaction(async (tx) => {
        const created = await tx.subscriptionPayment.create({
          data: {
            shopId,
            planId,
            amount,
            method,
            status,
            referenceNo,
            paidAt: status === 'PAID' ? new Date() : null,
            notes,
          },
          include: {
            shop: { select: { name: true } },
            plan: { select: { name: true } },
          },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: session.userId,
            shopId,
            action: 'RECORD_PAYMENT',
            details: `Recorded ${status} payment of Rs. ${amount} (${method}) for "${shop.name}"`,
          },
        });
        return created;
      });

      return NextResponse.json({ ok: true, payment }, { status: 201 });
    }

    const name = String(body?.name ?? '').trim();
    const billingCycle =
      body?.billingCycle === 'TRIAL' ||
      body?.billingCycle === 'MONTHLY' ||
      body?.billingCycle === 'YEARLY'
        ? body.billingCycle
        : 'MONTHLY';
    const price = Number(body?.price ?? 0);
    const durationDays = Math.max(1, Math.round(Number(body?.durationDays ?? 30)));
    const description = body?.description ? String(body.description).trim() : null;

    if (!name || Number.isNaN(price) || price < 0) {
      return NextResponse.json(
        { error: 'Please provide valid plan name, price, and duration.' },
        { status: 400 }
      );
    }

    const existing = await prisma.plan.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json(
        { error: `Plan "${name}" already exists.` },
        { status: 409 }
      );
    }

    const plan = await prisma.plan.create({
      data: { name, billingCycle, price, durationDays, description, isActive: true },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.userId,
        action: 'CREATE_PLAN',
        details: `Created plan "${plan.name}" (Rs. ${price}, ${durationDays} days)`,
      },
    });

    return NextResponse.json({ ok: true, plan }, { status: 201 });
  } catch (error) {
    console.error('Plans/Payments POST error:', error);
    return NextResponse.json({ error: 'Operation failed.' }, { status: 500 });
  }
}
