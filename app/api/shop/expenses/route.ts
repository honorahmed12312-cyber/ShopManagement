import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';

export async function POST(request: NextRequest) {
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

    const { shopId } = context;
    const title = String(body?.title ?? '').trim() || 'Daily Expense';
    const amount = Number(body?.amount ?? 0);
    const entryDate = parseEntryDate(body?.date);

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Please enter an expense amount greater than 0.' },
        { status: 400 }
      );
    }

    const expense = await prisma.dailyExpense.create({
      data: {
        shopId,
        entryDate,
        title,
        amount,
      },
    });

    return NextResponse.json({ ok: true, tenantId: shopId, expense }, { status: 201 });
  } catch (error) {
    console.error('Expense create error:', error);
    return NextResponse.json({ error: 'Failed to add expense.' }, { status: 500 });
  }
}
