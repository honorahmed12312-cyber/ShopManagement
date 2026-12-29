import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';
import { invalidateShopCache } from '@/lib/shop-context';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ shopId: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;

  const { shopId } = await params;

  try {
    const existing = await prisma.shop.findUnique({
      where: { id: shopId },
      include: { plan: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Shop not found.' }, { status: 404 });
    }

    const body = await request.json();
    const status =
      body?.status === 'TRIAL' ||
      body?.status === 'ACTIVE' ||
      body?.status === 'SUSPENDED'
        ? body.status
        : existing.status;

    let planId: string | null = existing.planId;
    let planRecord = existing.plan;
    if (body?.planId !== undefined) {
      if (!body.planId) {
        planId = null;
        planRecord = null;
      } else {
        const found = await prisma.plan.findUnique({
          where: { id: String(body.planId) },
        });
        if (!found) {
          return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
        }
        planId = found.id;
        planRecord = found;
      }
    }

    let planExpiresAt: Date | null = existing.planExpiresAt;
    const extendDays = Number(body?.extendDays ?? 0);
    if (extendDays > 0 && Number.isFinite(extendDays)) {
      const now = Date.now();
      const baseMs =
        existing.planExpiresAt && existing.planExpiresAt.getTime() > now
          ? existing.planExpiresAt.getTime()
          : now;
      planExpiresAt = new Date(baseMs + Math.round(extendDays) * 24 * 60 * 60 * 1000);
    } else if (body?.planExpiresAt !== undefined) {
      if (!body.planExpiresAt) {
        planExpiresAt = null;
      } else {
        const parsed = new Date(`${String(body.planExpiresAt).slice(0, 10)}T23:59:59.000Z`);
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json({ error: 'Invalid expiry date.' }, { status: 400 });
        }
        planExpiresAt = parsed;
      }
    }

    const recordPayment = Boolean(body?.recordPayment);
    const paymentAmount =
      body?.paymentAmount !== undefined && body?.paymentAmount !== ''
        ? Number(body.paymentAmount)
        : planRecord
          ? Number(planRecord.price)
          : 0;
    const paymentMethod =
      body?.paymentMethod === 'EASYPAISA' ||
      body?.paymentMethod === 'JAZZCASH' ||
      body?.paymentMethod === 'BANK_TRANSFER' ||
      body?.paymentMethod === 'CASH'
        ? body.paymentMethod
        : 'CASH';
    const referenceNo = body?.referenceNo ? String(body.referenceNo).trim() : null;
    const notes = body?.notes ? String(body.notes).trim() : null;

    const updated = await prisma.$transaction(async (tx) => {
      const shop = await tx.shop.update({
        where: { id: shopId },
        data: { status, planId, planExpiresAt },
        include: {
          plan: { select: { id: true, name: true, price: true, durationDays: true } },
        },
      });

      if (recordPayment && paymentAmount > 0) {
        await tx.subscriptionPayment.create({
          data: {
            shopId,
            planId,
            amount: paymentAmount,
            method: paymentMethod,
            status: 'PAID',
            referenceNo,
            paidAt: new Date(),
            periodStart: new Date(),
            periodEnd: planExpiresAt,
            notes,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorUserId: session.userId,
          shopId,
          action: recordPayment ? 'RENEW_SUBSCRIPTION' : 'UPDATE_BILLING',
          details: recordPayment
            ? `Renewed "${existing.name}" (${status}, Rs. ${paymentAmount} via ${paymentMethod})`
            : `Updated billing for "${existing.name}" (status: ${status}${planExpiresAt ? `, expires: ${planExpiresAt.toISOString().slice(0, 10)}` : ''})`,
        },
      });

      return shop;
    });

    invalidateShopCache(shopId);

    return NextResponse.json({
      ok: true,
      shop: {
        id: updated.id,
        status: updated.status,
        planId: updated.planId,
        planName: updated.plan?.name ?? null,
        planPrice: updated.plan ? Number(updated.plan.price) : null,
        planExpiresAt: updated.planExpiresAt ? updated.planExpiresAt.toISOString() : null,
      },
    });
  } catch (error) {
    console.error('Update billing error:', error);
    return NextResponse.json({ error: 'Failed to update billing.' }, { status: 500 });
  }
}
