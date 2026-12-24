import { redirect } from 'next/navigation';
import { getSession, type SessionPayload } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type { ShopInfo } from '@/components/shop/types';

export interface LoadedShopPageContext {
  session: SessionPayload;
  shop: ShopInfo;
  isSuperAdminSupport: boolean;
  supportShopId: string | null;
}

export async function loadShopPageContext(searchParams: {
  tenantId?: string;
  supportShopId?: string;
}): Promise<LoadedShopPageContext> {
  const session = await getSession();
  if (!session) redirect('/login');

  const isSuperAdminSupport = session.role === 'SUPER_ADMIN';
  const targetShopId = isSuperAdminSupport
    ? searchParams.tenantId || searchParams.supportShopId
    : session.shopId;

  if (!targetShopId) {
    redirect(isSuperAdminSupport ? '/admin' : '/login');
  }

  const shop = await prisma.shop.findUnique({
    where: { id: targetShopId },
    select: {
      id: true,
      name: true,
      subtitle: true,
      category: true,
      currencySymbol: true,
      lowStockThreshold: true,
      bilingualMode: true,
      showOtherExpenses: true,
      printFormat: true,
      status: true,
      planExpiresAt: true,
    },
  });

  if (!shop) {
    redirect(isSuperAdminSupport ? '/admin' : '/suspended');
  }

  if (session.role === 'SHOP_OWNER') {
    const isExpired =
      shop.planExpiresAt && shop.planExpiresAt.getTime() < Date.now();
    if (shop.status === 'SUSPENDED' || isExpired) {
      redirect('/suspended');
    }
  }

  return {
    session,
    shop: {
      id: shop.id,
      name: shop.name,
      subtitle: shop.subtitle,
      category: shop.category,
      currencySymbol: shop.currencySymbol,
      lowStockThreshold: shop.lowStockThreshold,
      bilingualMode: shop.bilingualMode,
      showOtherExpenses: shop.showOtherExpenses,
      printFormat: shop.printFormat,
    },
    isSuperAdminSupport,
    supportShopId: isSuperAdminSupport ? shop.id : null,
  };
}
