import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { getSession, SESSION_COOKIE_NAME, type SessionPayload } from '@/lib/auth';
import { prisma, withDbRetry } from '@/lib/prisma';

export interface ShopContext {
  session: SessionPayload;
  shopId: string;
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
}

const SHOP_CACHE_TTL_MS = 60_000;
const USER_ACTIVE_CACHE_TTL_MS = 30_000;
const shopCache = new Map<
  string,
  { shop: ShopContext['shop']; expiresAt: number }
>();
const userActiveCache = new Map<
  string,
  { isActive: boolean; expiresAt: number }
>();

export function invalidateShopCache(shopId?: string) {
  if (shopId) {
    shopCache.delete(shopId);
  } else {
    shopCache.clear();
  }
}

export function invalidateUserStatusCache(userId?: string) {
  if (userId) {
    userActiveCache.delete(userId);
  } else {
    userActiveCache.clear();
  }
}

export async function requireShopContext(
  supportTenantId?: string | null,
  providedTenantId?: string | null,
  requireTenantId = false
): Promise<{ context?: ShopContext; errorResponse?: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  // Strictly derive tenant/shop ID from server session for SHOP_OWNER (never trust client tenantId)
  const resolvedShopId =
    session.role === 'SUPER_ADMIN'
      ? supportTenantId || providedTenantId || null
      : session.shopId;

  if (!resolvedShopId) {
    return {
      errorResponse: NextResponse.json(
        { error: 'No tenant shop associated with this session.' },
        { status: 403 }
      ),
    };
  }

  if (requireTenantId) {
    const cleanTenantId = String(providedTenantId ?? '').trim();
    if (!cleanTenantId) {
      return {
        errorResponse: NextResponse.json(
          { error: 'tenantId is required in payload/query.' },
          { status: 400 }
        ),
      };
    }
    if (cleanTenantId !== resolvedShopId) {
      return {
        errorResponse: NextResponse.json(
          { error: 'Tenant ID mismatch — cross-tenant access denied.' },
          { status: 403 }
        ),
      };
    }
  }

  const nowMs = Date.now();
  const cached = shopCache.get(resolvedShopId);
  let shop = cached && cached.expiresAt > nowMs ? cached.shop : null;

  const needsUserCheck = session.role === 'SHOP_OWNER';
  const cachedUser = needsUserCheck ? userActiveCache.get(session.userId) : undefined;
  let preloadedIsActive: boolean | null =
    needsUserCheck && cachedUser && cachedUser.expiresAt > nowMs
      ? cachedUser.isActive
      : null;

  // Fetch shop and user.isActive in PARALLEL when both cache entries miss (1 round-trip instead of 2!)
  if (!shop || (needsUserCheck && preloadedIsActive === null)) {
    const [fetchedShop, fetchedUser] = await Promise.all([
      !shop
        ? withDbRetry(() =>
            prisma.shop.findUnique({
              where: { id: resolvedShopId },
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
          )
        : Promise.resolve(shop),
      needsUserCheck && preloadedIsActive === null
        ? withDbRetry(() =>
            prisma.user.findUnique({
              where: { id: session.userId },
              select: { isActive: true },
            })
          )
        : Promise.resolve(null),
    ]);

    if (!shop && fetchedShop) {
      shop = fetchedShop;
      shopCache.set(resolvedShopId, {
        shop,
        expiresAt: nowMs + SHOP_CACHE_TTL_MS,
      });
    }
    if (needsUserCheck && preloadedIsActive === null) {
      preloadedIsActive = Boolean(fetchedUser?.isActive);
      userActiveCache.set(session.userId, {
        isActive: preloadedIsActive,
        expiresAt: nowMs + USER_ACTIVE_CACHE_TTL_MS,
      });
    }
  }

  if (!shop) {
    return {
      errorResponse: NextResponse.json({ error: 'Shop not found' }, { status: 404 }),
    };
  }

  // Multi-tab protection: if another tab logged into a different tenant, reject stale tab mutations/reads
  const headerList = await headers();
  const expectedTenantId =
    headerList.get('x-expected-tenant-id') || headerList.get('x-expected-shop-id');
  if (expectedTenantId && expectedTenantId !== shop.id) {
    return {
      errorResponse: NextResponse.json(
        {
          error: 'Session switched to another tenant. Reloading...',
          code: 'TENANT_SESSION_MISMATCH',
        },
        { status: 409 }
      ),
    };
  }

  if (session.role === 'SHOP_OWNER') {
    const isActive = Boolean(preloadedIsActive);

    if (!isActive) {
      const blockedRes = NextResponse.json(
        {
          error: 'Your account has been deactivated by Admin.',
          code: 'ACCOUNT_BLOCKED',
        },
        { status: 403 }
      );
      blockedRes.cookies.set(SESSION_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
      return { errorResponse: blockedRes };
    }

    const isExpired =
      shop.planExpiresAt && shop.planExpiresAt.getTime() < Date.now();
    if (shop.status === 'SUSPENDED' || isExpired) {
      return {
        errorResponse: NextResponse.json(
          {
            error: 'Subscription expired or shop suspended.',
            code: 'SHOP_SUSPENDED',
          },
          { status: 403 }
        ),
      };
    }
  }

  return {
    context: {
      session,
      shopId: shop.id,
      shop,
    },
  };
}

/** Parse YYYY-MM-DD into a UTC midnight Date for @db.Date columns */
export function parseEntryDate(dateStr?: string | null): Date {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T00:00:00.000Z`);
  }
  const now = new Date();
  const pktOffsetMs = 5 * 60 * 60 * 1000;
  const pktDate = new Date(now.getTime() + pktOffsetMs);
  const y = pktDate.getUTCFullYear();
  const m = String(pktDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(pktDate.getUTCDate()).padStart(2, '0');
  return new Date(`${y}-${m}-${d}T00:00:00.000Z`);
}

export function formatDateIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
