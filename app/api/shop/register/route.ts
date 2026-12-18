import { NextRequest, NextResponse } from 'next/server';
import { requireShopContext } from '@/lib/shop-context';
import { getShopRegisterData } from '@/lib/shop-register-service';

export async function GET(request: NextRequest) {
  const tenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');
  const { context, errorResponse } = await requireShopContext(
    tenantId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const dateParam = request.nextUrl.searchParams.get('date');
  const data = await getShopRegisterData(context.shop, dateParam);
  return NextResponse.json({
    tenantId: context.shopId,
    ...data,
  });
}
