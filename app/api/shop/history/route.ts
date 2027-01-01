import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate, requireShopContext } from '@/lib/shop-context';
import { formatNum, formatQty, round2 } from '@/lib/format';
import { extractTxnTag, fallbackTxnId } from '@/lib/txn-id';

export type LedgerCategory = 'SALE' | 'PURCHASE' | 'EXPENSE' | 'KHATA' | 'VENDOR';

export interface HistoryItemLine {
  saleId?: string;
  productId?: string;
  rawQty?: number;
  unit?: string;
  sellingRate?: number;
  name: string;
  nameUr?: string | null;
  qtyLabel: string;
  rateLabel?: string;
  amount: number;
}

export interface HistoryEntry {
  id: string;
  txnId: string;
  category: LedgerCategory;
  subType:
    | 'CASH_SALE'
    | 'KHATA_SALE'
    | 'STOCK_PURCHASE'
    | 'EXPENSE'
    | 'KHATA_PAYMENT'
    | 'KHATA_CREDIT'
    | 'VENDOR_PAYMENT'
    | 'VENDOR_PURCHASE';
  direction: 'IN' | 'OUT' | 'CREDIT';
  title: string;
  subtitle: string | null;
  partyLabel: string | null;
  referenceNo: string | null;
  paymentMode: string;
  entryDate: string;
  timestamp: string;
  totalAmount: number;
  note: string | null;
  items: HistoryItemLine[];
}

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
  const fromParam = request.nextUrl.searchParams.get('from');
  const toParam = request.nextUrl.searchParams.get('to');
  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const typeParam = (request.nextUrl.searchParams.get('type') || 'ALL').toUpperCase();

  const dateFilter: { gte?: Date; lte?: Date } = {};
  if (fromParam) dateFilter.gte = parseEntryDate(fromParam);
  if (toParam) dateFilter.lte = parseEntryDate(toParam);
  const hasDateFilter = Boolean(fromParam || toParam);

  const [sales, purchases, expenses, customerTxns, vendorTxns] = await Promise.all([
    prisma.dailySale.findMany({
      where: { shopId, ...(hasDateFilter ? { entryDate: dateFilter } : {}) },
      include: { product: { select: { nameEn: true, nameUr: true, unit: true } } },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
      take: 800,
    }),
    prisma.dailyPurchase.findMany({
      where: { shopId, ...(hasDateFilter ? { entryDate: dateFilter } : {}) },
      include: { product: { select: { nameEn: true, nameUr: true, unit: true } } },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    }),
    prisma.dailyExpense.findMany({
      where: { shopId, ...(hasDateFilter ? { entryDate: dateFilter } : {}) },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    }),
    prisma.customerTransaction.findMany({
      where: { shopId, ...(hasDateFilter ? { entryDate: dateFilter } : {}) },
      include: { customer: { select: { name: true, phone: true } } },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    }),
    prisma.vendorTransaction.findMany({
      where: { shopId, ...(hasDateFilter ? { entryDate: dateFilter } : {}) },
      include: { vendor: { select: { name: true, companyName: true } } },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
      take: 500,
    }),
  ]);

  const entries: HistoryEntry[] = [];

  // 1. Group Sales by embedded [TXN-...] tag so multi-item cart bills (e.g. Egg + Sugar) appear as ONE transaction!
  const groupedSales = new Map<
    string,
    {
      txnId: string;
      isCredit: boolean;
      entryDate: string;
      timestamp: string;
      totalAmount: number;
      note: string | null;
      items: HistoryItemLine[];
    }
  >();

  for (const s of sales) {
    const dateIso = formatDateIso(s.entryDate);
    const { txnId: taggedId, cleanNotes } = extractTxnTag(s.notes);
    const txnId = taggedId || fallbackTxnId('SL', dateIso, s.id);
    const qty = round2(Number(s.quantity));
    const rate = round2(Number(s.sellingRate));
    const amt = round2(Number(s.totalSelling));
    const prodName = s.product?.nameEn || 'Item';
    const prodUnit = s.product?.unit || 'Pcs';

    const line: HistoryItemLine = {
      saleId: s.id,
      productId: s.productId,
      rawQty: qty,
      unit: prodUnit,
      sellingRate: rate,
      name: prodName,
      nameUr: s.product?.nameUr ?? null,
      qtyLabel: `${formatQty(qty)} ${prodUnit}`,
      rateLabel: `@ ${formatNum(rate)}`,
      amount: amt,
    };

    const groupKey = `${dateIso}:${txnId}`;
    const existing = groupedSales.get(groupKey);
    if (!existing) {
      groupedSales.set(groupKey, {
        txnId,
        isCredit: s.isCredit,
        entryDate: dateIso,
        timestamp: s.createdAt.toISOString(),
        totalAmount: amt,
        note: cleanNotes,
        items: [line],
      });
    } else {
      existing.items.push(line);
      existing.totalAmount = round2(existing.totalAmount + amt);
      if (s.createdAt.toISOString() > existing.timestamp) {
        existing.timestamp = s.createdAt.toISOString();
      }
      if (!existing.note && cleanNotes) existing.note = cleanNotes;
    }
  }

  for (const g of groupedSales.values()) {
    const itemSummary =
      g.items.length === 1
        ? g.items[0].name
        : g.items.length === 2
        ? `${g.items[0].name} + ${g.items[1].name}`
        : `${g.items[0].name}, ${g.items[1].name} +${g.items.length - 2} more`;

    entries.push({
      id: `sale-${g.entryDate}-${g.txnId}`,
      txnId: g.txnId,
      category: 'SALE',
      subType: g.isCredit ? 'KHATA_SALE' : 'CASH_SALE',
      direction: g.isCredit ? 'CREDIT' : 'IN',
      title: itemSummary,
      subtitle: `${g.items.length} ${g.items.length === 1 ? 'item' : 'items'}`,
      partyLabel: g.isCredit ? 'Customer Khata (Udhaar)' : 'Walk-in Customer',
      referenceNo: null,
      paymentMode: g.isCredit ? 'KHATA / UDHAAR' : 'CASH PAID',
      entryDate: g.entryDate,
      timestamp: g.timestamp,
      totalAmount: g.totalAmount,
      note: g.note,
      items: g.items,
    });
  }

  // 2. Stock Purchases
  for (const p of purchases) {
    const dateIso = formatDateIso(p.entryDate);
    const { txnId: taggedId, cleanNotes } = extractTxnTag(p.notes);
    const txnId = taggedId || fallbackTxnId('PR', dateIso, p.id);
    const qty = round2(Number(p.quantity));
    const rate = round2(Number(p.purchaseRate));
    const amt = round2(Number(p.totalCost));
    const prodName = p.product?.nameEn || 'Item';
    const prodUnit = p.product?.unit || 'Pcs';

    entries.push({
      id: `purch-${p.id}`,
      txnId,
      category: 'PURCHASE',
      subType: 'STOCK_PURCHASE',
      direction: 'OUT',
      title: prodName,
      subtitle: `${formatQty(qty)} ${prodUnit} purchased`,
      partyLabel: 'Stock Purchase',
      referenceNo: null,
      paymentMode: 'STOCK IN',
      entryDate: dateIso,
      timestamp: p.createdAt.toISOString(),
      totalAmount: amt,
      note: cleanNotes,
      items: [
        {
          name: prodName,
          nameUr: p.product?.nameUr ?? null,
          qtyLabel: `${formatQty(qty)} ${prodUnit}`,
          rateLabel: `@ ${formatNum(rate)}`,
          amount: amt,
        },
      ],
    });
  }

  // 3. Daily Expenses
  for (const e of expenses) {
    const dateIso = formatDateIso(e.entryDate);
    const { txnId: taggedId, cleanNotes } = extractTxnTag(e.notes);
    const txnId = taggedId || fallbackTxnId('EX', dateIso, e.id);
    const amt = round2(Number(e.amount));

    entries.push({
      id: `exp-${e.id}`,
      txnId,
      category: 'EXPENSE',
      subType: 'EXPENSE',
      direction: 'OUT',
      title: e.title,
      subtitle: 'Shop Expense',
      partyLabel: 'Daily Expense',
      referenceNo: null,
      paymentMode: 'CASH EXPENSE',
      entryDate: dateIso,
      timestamp: e.createdAt.toISOString(),
      totalAmount: amt,
      note: cleanNotes,
      items: [
        {
          name: e.title,
          qtyLabel: '1',
          rateLabel: 'Expense',
          amount: amt,
        },
      ],
    });
  }

  // 4. Customer Khata Transactions (skip duplicate CREDIT records that already share a [TXN-...] grouped sale)
  for (const tx of customerTxns) {
    const dateIso = formatDateIso(tx.entryDate);
    const { txnId: taggedId, cleanNotes } = extractTxnTag(tx.notes);
    if (tx.type === 'CREDIT' && taggedId && groupedSales.has(taggedId)) {
      // Attach customer name to the grouped Khata sale card instead of showing duplicate row
      const saleEntry = entries.find((e) => e.txnId === taggedId && e.category === 'SALE');
      if (saleEntry && tx.customer?.name?.trim()) {
        saleEntry.partyLabel = tx.customer.name.trim();
      }
      continue;
    }

    const txnId = taggedId || fallbackTxnId('KH', dateIso, tx.id);
    const amt = round2(Number(tx.amount));
    const customerName = tx.customer?.name?.trim() || 'Unnamed Customer';

    entries.push({
      id: `cust-${tx.id}`,
      txnId,
      category: 'KHATA',
      subType: tx.type === 'PAYMENT' ? 'KHATA_PAYMENT' : 'KHATA_CREDIT',
      direction: tx.type === 'PAYMENT' ? 'IN' : 'CREDIT',
      title:
        tx.type === 'PAYMENT'
          ? `Payment from ${customerName}`
          : `Udhaar to ${customerName}`,
      subtitle: tx.type === 'PAYMENT' ? 'Khata Vasooli' : 'Customer Credit',
      partyLabel: customerName,
      referenceNo: tx.referenceNo ?? null,
      paymentMode: tx.type === 'PAYMENT' ? 'KHATA PAYMENT' : 'UDHAAR GIVEN',
      entryDate: dateIso,
      timestamp: tx.createdAt.toISOString(),
      totalAmount: amt,
      note: cleanNotes,
      items: [
        {
          name: tx.type === 'PAYMENT' ? 'Payment Received' : 'Udhaar Given',
          qtyLabel: '1',
          rateLabel: customerName,
          amount: amt,
        },
      ],
    });
  }

  // 5. Vendor Transactions
  for (const vt of vendorTxns) {
    const dateIso = formatDateIso(vt.entryDate);
    const { txnId: taggedId, cleanNotes } = extractTxnTag(vt.notes);
    const txnId = taggedId || fallbackTxnId('VD', dateIso, vt.id);
    const amt = round2(Number(vt.amount));
    const vendorName = vt.vendor?.companyName
      ? `${vt.vendor.name} (${vt.vendor.companyName})`
      : vt.vendor?.name || 'Supplier';

    entries.push({
      id: `vend-${vt.id}`,
      txnId,
      category: 'VENDOR',
      subType: vt.type === 'PAYMENT' ? 'VENDOR_PAYMENT' : 'VENDOR_PURCHASE',
      direction: vt.type === 'PAYMENT' ? 'OUT' : 'CREDIT',
      title:
        vt.type === 'PAYMENT'
          ? `Paid to ${vendorName}`
          : `Bill from ${vendorName}`,
      subtitle: vt.type === 'PAYMENT' ? 'Supplier Payment' : 'Supplier Credit Bill',
      partyLabel: vendorName,
      referenceNo: vt.referenceNo ?? null,
      paymentMode: vt.type === 'PAYMENT' ? 'VENDOR PAID' : 'VENDOR CREDIT',
      entryDate: dateIso,
      timestamp: vt.createdAt.toISOString(),
      totalAmount: amt,
      note: cleanNotes,
      items: [
        {
          name: vt.type === 'PAYMENT' ? 'Vendor Payment' : 'Purchase Bill',
          qtyLabel: '1',
          rateLabel: vendorName,
          amount: amt,
        },
      ],
    });
  }

  // Sort newest first
  entries.sort((a, b) => {
    if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
    return b.timestamp.localeCompare(a.timestamp);
  });

  // Compute summary over date-filtered entries before search/type filter
  const summary = {
    totalCount: entries.length,
    salesCount: entries.filter((e) => e.category === 'SALE').length,
    salesTotal: round2(
      entries
        .filter((e) => e.subType === 'CASH_SALE' || e.subType === 'KHATA_PAYMENT')
        .reduce((s, e) => s + e.totalAmount, 0)
    ),
    purchasesTotal: round2(
      entries
        .filter((e) => e.category === 'PURCHASE')
        .reduce((s, e) => s + e.totalAmount, 0)
    ),
    expensesTotal: round2(
      entries
        .filter((e) => e.category === 'EXPENSE')
        .reduce((s, e) => s + e.totalAmount, 0)
    ),
    khataReceivedTotal: round2(
      entries
        .filter((e) => e.subType === 'KHATA_PAYMENT')
        .reduce((s, e) => s + e.totalAmount, 0)
    ),
    vendorPaidTotal: round2(
      entries
        .filter((e) => e.subType === 'VENDOR_PAYMENT')
        .reduce((s, e) => s + e.totalAmount, 0)
    ),
  };

  // Apply category filter & search query
  const filtered = entries.filter((e) => {
    if (typeParam !== 'ALL' && e.category !== typeParam) return false;
    if (!q) return true;
    const hay = [
      e.txnId,
      e.title,
      e.subtitle || '',
      e.partyLabel || '',
      e.referenceNo || '',
      e.note || '',
      e.paymentMode,
      String(e.totalAmount),
      ...e.items.map((it) => `${it.name} ${it.nameUr || ''}`),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  return NextResponse.json({
    tenantId: shopId,
    from: fromParam || null,
    to: toParam || null,
    summary,
    entries: filtered,
  });
}
