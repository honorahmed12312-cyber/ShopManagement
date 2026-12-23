import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, verifyPassword } from '@/lib/password';
import { requireShopContext } from '@/lib/shop-context';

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

  const currentPassword = String(body?.currentPassword ?? '');
  const newPassword = String(body?.newPassword ?? '');

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { error: 'Current password and new password are required.' },
      { status: 400 }
    );
  }
  if (newPassword.length < 6) {
    return NextResponse.json(
      { error: 'New password must be at least 6 characters.' },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: context.session.userId },
    select: { id: true, passwordHash: true, role: true },
  });

  if (!user) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) {
    return NextResponse.json(
      { error: 'Current password is incorrect.' },
      { status: 401 }
    );
  }

  const newHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash },
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: user.id,
      shopId: context.shopId,
      action: 'PASSWORD_CHANGE',
      details: `${user.role} changed password from Safe & Secure panel`,
    },
  });

  return NextResponse.json({ ok: true });
}
