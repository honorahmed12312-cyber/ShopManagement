import { NextRequest, NextResponse } from 'next/server';
import { requireShopContext } from '@/lib/shop-context';
import { getShopRegisterData } from '@/lib/shop-register-service';

export async function GET(request: NextRequest) {
  const supportShopId = request.nextUrl.searchParams.get('supportShopId');
  const tenantId = request.nextUrl.searchParams.get('tenantId');
  const { context, errorResponse } = await requireShopContext(
    supportShopId,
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
