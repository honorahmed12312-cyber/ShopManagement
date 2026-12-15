import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { getSession, type SessionPayload } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export interface ShopContext {
  session: SessionPayload;
  shopId: string;
  shop: {
    id: string;
    name: string;
    subtitle: string;
    currencySymbol: string;
    lowStockThreshold: number;
    bilingualMode: boolean;
    showOtherExpenses: boolean;
    printFormat: string;
    status: 'TRIAL' | 'ACTIVE' | 'SUSPENDED';
    planExpiresAt: Date | null;
  };
}

export async function requireShopContext(
  supportShopId?: string | null,
  providedTenantId?: string | null,
  requireTenantId = false
): Promise<{ context?: ShopContext; errorResponse?: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  // Strictly derive shopId from server session for SHOP_OWNER (never trust client shopId)
  const resolvedShopId =
    session.role === 'SUPER_ADMIN' ? supportShopId || null : session.shopId;

  if (!resolvedShopId) {
    return {
      errorResponse: NextResponse.json(
        { error: 'No shop associated with this session.' },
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

  const shop = await prisma.shop.findUnique({
    where: { id: resolvedShopId },
    select: {
      id: true,
      name: true,
      subtitle: true,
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
    return {
      errorResponse: NextResponse.json({ error: 'Shop not found' }, { status: 404 }),
    };
  }

  // Multi-tab protection: if another tab logged into a different shop, reject stale tab mutations/reads
  const headerList = await headers();
  const expectedShopId = headerList.get('x-expected-shop-id');
  if (expectedShopId && expectedShopId !== shop.id) {
    return {
      errorResponse: NextResponse.json(
        {
          error: 'Session switched to another shop. Reloading...',
          code: 'TENANT_SESSION_MISMATCH',
        },
        { status: 409 }
      ),
    };
  }

  if (session.role === 'SHOP_OWNER') {
    const isExpired =
      shop.planExpiresAt && shop.planExpiresAt.getTime() < Date.now();
    if (shop.status === 'SUSPENDED' || isExpired) {
      return {
        errorResponse: NextResponse.json(
          { error: 'Subscription expired or shop suspended.' },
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
