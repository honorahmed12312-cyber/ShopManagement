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

  const [
    purchases,
    sales,
    khataPayments,
    expenses,
    vendorTxns,
    returnLogs,
    products,
    vendors,
    customers,
  ] = await Promise.all([
    prisma.dailyPurchase.findMany({
      where: { shopId, entryDate: { gte: fromDate, lte: toDate } },
      include: { product: { select: { nameEn: true, nameUr: true, unit: true } } },
      orderBy: { entryDate: 'desc' },
    }),
    prisma.dailySale.findMany({
      where: { shopId, entryDate: { gte: fromDate, lte: toDate } },
      include: { product: { select: { nameEn: true, nameUr: true, unit: true } } },
      orderBy: { entryDate: 'desc' },
    }),
    prisma.customerTransaction.findMany({
      where: { shopId, type: 'PAYMENT', entryDate: { gte: fromDate, lte: toDate } },
      include: { customer: { select: { name: true } } },
      orderBy: { entryDate: 'desc' },
    }),
    prisma.dailyExpense.findMany({
      where: { shopId, entryDate: { gte: fromDate, lte: toDate } },
      orderBy: { entryDate: 'desc' },
    }),
    prisma.vendorTransaction.findMany({
      where: { shopId, entryDate: { gte: fromDate, lte: toDate } },
      include: { vendor: { select: { name: true, companyName: true } } },
      orderBy: { entryDate: 'desc' },
    }),
    prisma.auditLog.findMany({
      where: { shopId, action: 'SALE_RETURN' },
      orderBy: { createdAt: 'desc' },
      take: 500,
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

  interface DayDetails {
    purchases: Array<{
      nameEn: string;
      nameUr: string | null;
      qty: number;
      unit: string;
      amount: number;
    }>;
    sales: Array<{
      nameEn: string;
      nameUr: string | null;
      qty: number;
      unit: string;
      amount: number;
      profit: number;
      isCredit: boolean;
    }>;
    expenses: Array<{ title: string; amount: number }>;
    khataPayments: Array<{ customerName: string; amount: number; notes: string | null }>;
    vendorTxns: Array<{
      vendorName: string;
      type: 'PURCHASE' | 'PAYMENT';
      amount: number;
      notes: string | null;
    }>;
    returns: Array<{
      txnId: string | null;
      productName: string;
      qty: number;
      unit: string;
      amount: number;
      isCredit: boolean;
      mode: 'ITEM' | 'FULL_TXN';
    }>;
  }

  const byDate = new Map<
    string,
    {
      date: string;
      purchase: number;
      sale: number;
      grossProfit: number;
      expenses: number;
      vendorPaid: number;
      returnsTotal: number;
      netProfit: number;
      details: DayDetails;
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
        vendorPaid: 0,
        returnsTotal: 0,
        netProfit: 0,
        details: {
          purchases: [],
          sales: [],
          expenses: [],
          khataPayments: [],
          vendorTxns: [],
          returns: [],
        },
      };
      byDate.set(iso, day);
    }
    return day;
  };

  for (const p of purchases) {
    const day = ensureDay(formatDateIso(p.entryDate));
    const amt = Number(p.totalCost);
    day.purchase += amt;
    day.details.purchases.push({
      nameEn: p.product?.nameEn || 'Item',
      nameUr: p.product?.nameUr ?? null,
      qty: round2(Number(p.quantity)),
      unit: p.product?.unit || 'Pcs',
      amount: round2(amt),
    });
  }
  for (const s of sales) {
    const day = ensureDay(formatDateIso(s.entryDate));
    const amt = Number(s.totalSelling);
    const prof = Number(s.profit);
    day.details.sales.push({
      nameEn: s.product?.nameEn || 'Item',
      nameUr: s.product?.nameUr ?? null,
      qty: round2(Number(s.quantity)),
      unit: s.product?.unit || 'Pcs',
      amount: round2(amt),
      profit: round2(s.isCredit ? 0 : prof),
      isCredit: s.isCredit,
    });
    if (s.isCredit) continue;
    day.sale += amt;
    day.grossProfit += prof;
  }
  for (const tx of khataPayments) {
    const day = ensureDay(formatDateIso(tx.entryDate));
    const amt = Number(tx.amount);
    day.sale += amt;
    day.details.khataPayments.push({
      customerName: tx.customer?.name?.trim() || 'Unnamed Customer',
      amount: round2(amt),
      notes: tx.notes ?? null,
    });
  }
  for (const e of expenses) {
    const day = ensureDay(formatDateIso(e.entryDate));
    const amt = Number(e.amount);
    day.expenses += amt;
    day.details.expenses.push({
      title: e.title,
      amount: round2(amt),
    });
  }
  for (const vt of vendorTxns) {
    const day = ensureDay(formatDateIso(vt.entryDate));
    const amt = Number(vt.amount);
    if (vt.type === 'PAYMENT') {
      day.vendorPaid += amt;
    }
    day.details.vendorTxns.push({
      vendorName: vt.vendor?.companyName
        ? `${vt.vendor.name} (${vt.vendor.companyName})`
        : vt.vendor?.name || 'Vendor',
      type: vt.type,
      amount: round2(amt),
      notes: vt.notes ?? null,
    });
  }

  const fromIsoStr = formatDateIso(fromDate);
  const toIsoStr = formatDateIso(toDate);
  for (const log of returnLogs) {
    if (!log.details) continue;
    try {
      const parsed = JSON.parse(log.details) as {
        txnId?: string | null;
        entryDate?: string;
        productName?: string;
        qty?: number;
        unit?: string;
        amount?: number;
        isCredit?: boolean;
        mode?: 'ITEM' | 'FULL_TXN';
      };
      const entryIso = parsed.entryDate || formatDateIso(log.createdAt);
      if (entryIso < fromIsoStr || entryIso > toIsoStr) continue;
      const amt = round2(Number(parsed.amount ?? 0));
      const day = ensureDay(entryIso);
      day.returnsTotal += amt;
      day.details.returns.push({
        txnId: parsed.txnId ?? null,
        productName: parsed.productName || 'Item',
        qty: round2(Number(parsed.qty ?? 1)),
        unit: parsed.unit || 'Pcs',
        amount: amt,
        isCredit: Boolean(parsed.isCredit),
        mode: parsed.mode === 'FULL_TXN' ? 'FULL_TXN' : 'ITEM',
      });
    } catch {
      // ignore malformed log entries
    }
  }

  const dailyRows = Array.from(byDate.values())
    .map((d) => ({
      date: d.date,
      purchase: round2(d.purchase),
      sale: round2(d.sale),
      grossProfit: round2(d.grossProfit),
      expenses: round2(d.expenses),
      vendorPaid: round2(d.vendorPaid),
      returnsTotal: round2(d.returnsTotal),
      netProfit: round2(d.grossProfit - d.expenses),
      details: d.details,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const rawTotals = dailyRows.reduce(
    (acc, r) => ({
      purchase: acc.purchase + r.purchase,
      sale: acc.sale + r.sale,
      grossProfit: acc.grossProfit + r.grossProfit,
      expenses: acc.expenses + r.expenses,
      vendorPaid: acc.vendorPaid + r.vendorPaid,
      returnsTotal: acc.returnsTotal + r.returnsTotal,
      netProfit: acc.netProfit + r.netProfit,
    }),
    {
      purchase: 0,
      sale: 0,
      grossProfit: 0,
      expenses: 0,
      vendorPaid: 0,
      returnsTotal: 0,
      netProfit: 0,
    }
  );

  const totals = {
    purchase: round2(rawTotals.purchase),
    sale: round2(rawTotals.sale),
    grossProfit: round2(rawTotals.grossProfit),
    expenses: round2(rawTotals.expenses),
    vendorPaid: round2(rawTotals.vendorPaid),
    returnsTotal: round2(rawTotals.returnsTotal),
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
