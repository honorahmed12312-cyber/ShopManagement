import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';
import { hashPassword } from '@/lib/password';
import { invalidateUserStatusCache } from '@/lib/shop-context';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;

  const { userId } = await params;

  try {
    const existing = await prisma.user.findUnique({
      where: { id: userId },
      include: { shop: { select: { name: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const body = await request.json();
    const fullName =
      body?.fullName !== undefined ? String(body.fullName).trim() : existing.fullName;
    const email =
      body?.email !== undefined
        ? body.email
          ? String(body.email).trim().toLowerCase()
          : null
        : existing.email;
    const phone =
      body?.phone !== undefined ? (body.phone ? String(body.phone).trim() : null) : existing.phone;
    const isActive =
      body?.isActive !== undefined ? Boolean(body.isActive) : existing.isActive;
    const role =
      body?.role === 'SUPER_ADMIN' || body?.role === 'SHOP_OWNER'
        ? body.role
        : existing.role;

    if (email && email !== existing.email) {
      const takenEmail = await prisma.user.findFirst({
        where: {
          email: { equals: email, mode: 'insensitive' },
          id: { not: userId },
        },
        select: { id: true },
      });
      if (takenEmail) {
        return NextResponse.json(
          { error: `Email "${email}" is already in use.` },
          { status: 409 }
        );
      }
    }

    if (userId === session.userId && (!isActive || role !== 'SUPER_ADMIN')) {
      return NextResponse.json(
        { error: 'You cannot deactivate or demote your own Super Admin account.' },
        { status: 400 }
      );
    }

    let shopId = existing.shopId;
    if (role === 'SUPER_ADMIN') {
      shopId = null;
    } else if (body?.shopId !== undefined) {
      const requestedShop = await prisma.shop.findUnique({
        where: { id: String(body.shopId) },
      });
      if (!requestedShop) {
        return NextResponse.json({ error: 'Assigned shop not found.' }, { status: 404 });
      }
      shopId = requestedShop.id;
    }

    if (role === 'SHOP_OWNER' && !shopId) {
      return NextResponse.json(
        { error: 'Shopkeeper user must be assigned to a shop.' },
        { status: 400 }
      );
    }

    let passwordHash = existing.passwordHash;
    let passwordChanged = false;
    if (body?.newPassword && String(body.newPassword).trim() !== '') {
      const newPw = String(body.newPassword);
      if (newPw.length < 6) {
        return NextResponse.json(
          { error: 'New password must be at least 6 characters.' },
          { status: 400 }
        );
      }
      passwordHash = await hashPassword(newPw);
      passwordChanged = true;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: {
          fullName,
          email,
          phone,
          isActive,
          role,
          shopId,
          passwordHash,
        },
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          isActive: true,
          shopId: true,
          lastLoginAt: true,
          createdAt: true,
          shop: {
            select: { id: true, name: true, status: true, city: true },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.userId,
          shopId,
          action: passwordChanged ? 'RESET_PASSWORD' : 'UPDATE_USER',
          details: `Updated user "${existing.username}" (role: ${role}, active: ${isActive})`,
        },
      });

      return user;
    });

    invalidateUserStatusCache(userId);
    return NextResponse.json({ ok: true, user: updated });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;

  const { userId } = await params;

  if (userId === session.userId) {
    return NextResponse.json(
      { error: 'You cannot delete your own active Super Admin account.' },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.delete({ where: { id: userId } });

    let deletedOrphanShop = false;
    if (existing.shopId) {
      const remainingUsers = await tx.user.count({
        where: { shopId: existing.shopId },
      });
      if (remainingUsers === 0) {
        await tx.shop.delete({ where: { id: existing.shopId } });
        deletedOrphanShop = true;
      }
    }

    await tx.auditLog.create({
      data: {
        actorUserId: session.userId,
        shopId: deletedOrphanShop ? null : existing.shopId,
        action: 'DELETE_USER',
        details: deletedOrphanShop
          ? `Deleted ${existing.role} user "${existing.username}" and removed its empty shop`
          : `Deleted ${existing.role} user "${existing.username}"`,
      },
    });
  });

  invalidateUserStatusCache(userId);
  return NextResponse.json({ ok: true });
}
