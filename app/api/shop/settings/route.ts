import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { invalidateShopCache, requireShopContext } from '@/lib/shop-context';
import { invalidatePageShopCache } from '@/lib/shop-page-loader';
import { hashPassword, verifyPassword } from '@/lib/password';

export async function PATCH(request: NextRequest) {
  const queryTenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');

  try {
    const body = await request.json();
    const { context, errorResponse } = await requireShopContext(
      queryTenantId,
      body?.tenantId || queryTenantId,
      true
    );
    if (errorResponse || !context) return errorResponse!;

    const { shopId, session } = context;

    if (
      body?.subtitle !== undefined ||
      body?.lowStockThreshold !== undefined ||
      body?.category !== undefined ||
      body?.printFormat !== undefined
    ) {
      const subtitle =
        body?.subtitle !== undefined ? String(body.subtitle).trim() : undefined;
      const category =
        body?.category !== undefined ? String(body.category).trim() : undefined;
      const printFormat =
        body?.printFormat === 'THERMAL_58' || body?.printFormat === 'THERMAL_80'
          ? body.printFormat
          : undefined;
      const lowStockThreshold =
        body?.lowStockThreshold !== undefined
          ? Math.max(0, Number(body.lowStockThreshold))
          : undefined;

      await prisma.shop.update({
        where: { id: shopId },
        data: {
          ...(subtitle ? { subtitle } : {}),
          ...(category ? { category } : {}),
          ...(printFormat ? { printFormat } : {}),
          ...(lowStockThreshold !== undefined && !Number.isNaN(lowStockThreshold)
            ? { lowStockThreshold }
            : {}),
        },
      });
      invalidateShopCache(shopId);
      invalidatePageShopCache(shopId);
    }

    if (body?.currentPassword && body?.newPassword) {
      const user = await prisma.user.findUnique({ where: { id: session.userId } });
      if (!user) {
        return NextResponse.json({ error: 'User not found.' }, { status: 404 });
      }
      const valid = await verifyPassword(String(body.currentPassword), user.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: 'Current password is incorrect.' },
          { status: 400 }
        );
      }
      if (String(body.newPassword).length < 6) {
        return NextResponse.json(
          { error: 'New password must be at least 6 characters.' },
          { status: 400 }
        );
      }
      const newHash = await hashPassword(String(body.newPassword));
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });
    }

    return NextResponse.json({ ok: true, tenantId: shopId });
  } catch (error) {
    console.error('Update shop settings error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings.' },
      { status: 500 }
    );
  }
}
