import { redirect } from 'next/navigation';
import { getSession, type SessionPayload } from '@/lib/auth';
import { prisma, withDbRetry } from '@/lib/prisma';
import type { ShopInfo } from '@/components/shop/types';

const PAGE_SHOP_CACHE_TTL_MS = 20_000;
const pageShopCache = new Map<
  string,
  {
    shop: {
      id: string;
      name: string;
      subtitle: string;
      category: string;
      currencySymbol: string;
      lowStockThreshold: number;
      bilingualMode: boolean;
      showOtherExpenses: boolean;
      printFormat: string;
      status: 'TRIAL' | 'ACTIVE' | 'SUSPENDED';
      planExpiresAt: Date | null;
    };
    expiresAt: number;
  }
>();

export function invalidatePageShopCache(shopId?: string) {
  if (shopId) {
    pageShopCache.delete(shopId);
  } else {
    pageShopCache.clear();
  }
}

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

  const now = Date.now();
  const cached = pageShopCache.get(targetShopId);
  let shop = cached && cached.expiresAt > now ? cached.shop : null;

  if (!shop) {
    shop = await withDbRetry(() =>
      prisma.shop.findUnique({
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
      })
    );
    if (shop) {
      pageShopCache.set(targetShopId, {
        shop,
        expiresAt: now + PAGE_SHOP_CACHE_TTL_MS,
      });
    }
  }

  if (!shop) {
    redirect(isSuperAdminSupport ? '/admin' : '/suspended');
  }

  if (session.role === 'SHOP_OWNER') {
    const dbUser = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.userId },
        select: { isActive: true },
      })
    );
    if (!dbUser || !dbUser.isActive) {
      redirect('/suspended');
    }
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
