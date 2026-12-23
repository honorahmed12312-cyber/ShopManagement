import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate, requireShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';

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

  const { shopId } = context;
  const toDate = parseEntryDate(request.nextUrl.searchParams.get('to'));
  const defaultFrom = new Date(toDate);
  defaultFrom.setUTCDate(defaultFrom.getUTCDate() - 29);
  const fromDate = request.nextUrl.searchParams.get('from')
    ? parseEntryDate(request.nextUrl.searchParams.get('from'))
    : defaultFrom;

  const [purchases, sales, khataPayments, expenses, products, vendors, customers] =
    await Promise.all([
      prisma.dailyPurchase.findMany({
        where: { shopId, entryDate: { gte: fromDate, lte: toDate } },
        orderBy: { entryDate: 'desc' },
      }),
      prisma.dailySale.findMany({
        where: { shopId, entryDate: { gte: fromDate, lte: toDate } },
        orderBy: { entryDate: 'desc' },
      }),
      prisma.customerTransaction.findMany({
        where: { shopId, type: 'PAYMENT', entryDate: { gte: fromDate, lte: toDate } },
        select: { entryDate: true, amount: true },
      }),
      prisma.dailyExpense.findMany({
        where: { shopId, entryDate: { gte: fromDate, lte: toDate } },
        orderBy: { entryDate: 'desc' },
      }),
      prisma.product.findMany({
        where: { shopId, isActive: true },
      }),
      prisma.vendor.findMany({
        where: { shopId, isActive: true },
        include: { transactions: { select: { type: true, amount: true } } },
      }),
      prisma.customer.findMany({
        where: { shopId, isActive: true },
        include: { transactions: { select: { type: true, amount: true } } },
      }),
    ]);

  const byDate = new Map<
    string,
    {
      date: string;
      purchase: number;
      sale: number;
      grossProfit: number;
      expenses: number;
      netProfit: number;
    }
  >();

  const ensureDay = (iso: string) => {
    let day = byDate.get(iso);
    if (!day) {
      day = {
        date: iso,
        purchase: 0,
        sale: 0,
        grossProfit: 0,
        expenses: 0,
        netProfit: 0,
      };
      byDate.set(iso, day);
    }
    return day;
  };

  for (const p of purchases) {
    ensureDay(formatDateIso(p.entryDate)).purchase += Number(p.totalCost);
  }
  for (const s of sales) {
    if (s.isCredit) continue;
    const day = ensureDay(formatDateIso(s.entryDate));
    day.sale += Number(s.totalSelling);
    day.grossProfit += Number(s.profit);
  }
  for (const tx of khataPayments) {
    const day = ensureDay(formatDateIso(tx.entryDate));
    day.sale += Number(tx.amount);
  }
  for (const e of expenses) {
    ensureDay(formatDateIso(e.entryDate)).expenses += Number(e.amount);
  }

  const dailyRows = Array.from(byDate.values())
    .map((d) => ({
      date: d.date,
      purchase: round2(d.purchase),
      sale: round2(d.sale),
      grossProfit: round2(d.grossProfit),
      expenses: round2(d.expenses),
      netProfit: round2(d.grossProfit - d.expenses),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const rawTotals = dailyRows.reduce(
    (acc, r) => ({
      purchase: acc.purchase + r.purchase,
      sale: acc.sale + r.sale,
      grossProfit: acc.grossProfit + r.grossProfit,
      expenses: acc.expenses + r.expenses,
      netProfit: acc.netProfit + r.netProfit,
    }),
    { purchase: 0, sale: 0, grossProfit: 0, expenses: 0, netProfit: 0 }
  );

  const totals = {
    purchase: round2(rawTotals.purchase),
    sale: round2(rawTotals.sale),
    grossProfit: round2(rawTotals.grossProfit),
    expenses: round2(rawTotals.expenses),
    netProfit: round2(rawTotals.netProfit),
  };

  const stockCostValue = round2(
    products.reduce(
      (sum, p) => sum + Number(p.currentStock) * Number(p.purchaseRate),
      0
    )
  );
  const stockSellingValue = round2(
    products.reduce(
      (sum, p) => sum + Number(p.currentStock) * Number(p.sellingRate),
      0
    )
  );
  const potentialStockProfit = round2(stockSellingValue - stockCostValue);

  const totalVendorPayable = round2(
    vendors.reduce((sum, v) => {
      const opening = Number(v.openingBalance);
      const purch = v.transactions
        .filter((t) => t.type === 'PURCHASE')
        .reduce((a, t) => a + Number(t.amount), 0);
      const paid = v.transactions
        .filter((t) => t.type === 'PAYMENT')
        .reduce((a, t) => a + Number(t.amount), 0);
      const bal = opening + purch - paid;
      return sum + (bal > 0 ? bal : 0);
    }, 0)
  );

  const totalCustomerReceivable = round2(
    customers.reduce((sum, c) => {
      const opening = Number(c.openingBalance);
      const cred = c.transactions
        .filter((t) => t.type === 'CREDIT')
        .reduce((a, t) => a + Number(t.amount), 0);
      const paid = c.transactions
        .filter((t) => t.type === 'PAYMENT')
        .reduce((a, t) => a + Number(t.amount), 0);
      const bal = opening + cred - paid;
      return sum + (bal > 0 ? bal : 0);
    }, 0)
  );

  return NextResponse.json({
    tenantId: shopId,
    from: formatDateIso(fromDate),
    to: formatDateIso(toDate),
    totals,
    dailyRows,
    snapshot: {
      productCount: products.length,
      stockCostValue,
      stockSellingValue,
      potentialStockProfit,
      potentialStockMarginPct:
        stockCostValue > 0
          ? round2((potentialStockProfit / stockCostValue) * 100)
          : 0,
      vendorCount: vendors.length,
      totalVendorPayable,
      customerCount: customers.length,
      totalCustomerReceivable,
    },
  });
}
