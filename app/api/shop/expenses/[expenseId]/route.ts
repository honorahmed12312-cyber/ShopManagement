import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireShopContext } from '@/lib/shop-context';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ expenseId: string }> }
) {
  const supportShopId = request.nextUrl.searchParams.get('supportShopId');
  const tenantId = request.nextUrl.searchParams.get('tenantId');
  const { context, errorResponse } = await requireShopContext(
    supportShopId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const { shopId } = context;
  const { expenseId } = await params;

  const deleted = await prisma.dailyExpense.deleteMany({
    where: { id: expenseId, shopId },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: 'Expense not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, tenantId: shopId });
}
