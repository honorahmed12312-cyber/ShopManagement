import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate, type ShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';
import type { RegisterResponse } from '@/components/shop/types';

const ANNOUNCEMENT_CACHE_TTL_MS = 60_000;
let announcementCache: {
  value: RegisterResponse['announcement'];
  expiresAt: number;
} | null = null;

export function invalidateAnnouncementCache() {
  announcementCache = null;
}

async function getCachedAnnouncement(): Promise<RegisterResponse['announcement']> {
  const now = Date.now();
  if (announcementCache && announcementCache.expiresAt > now) {
    return announcementCache.value;
  }
  const value = await prisma.announcement.findFirst({
    where: {
      isActive: true,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, message: true },
  });
  announcementCache = { value, expiresAt: now + ANNOUNCEMENT_CACHE_TTL_MS };
  return value;
}

export async function getShopRegisterData(
  shop: ShopContext['shop'],
  dateParam?: string | null
): Promise<RegisterResponse> {
  const shopId = shop.id;
  const targetDate = parseEntryDate(dateParam);
  const targetDateIso = formatDateIso(targetDate);
  const todayDate = parseEntryDate();

  const windowStart = new Date(targetDate);
  windowStart.setUTCDate(windowStart.getUTCDate() - 6);

  // Run all independent read queries in a single parallel batch (1 round-trip instead of 2!)
  const [
    products,
    weeklyPurchases,
    weeklySales,
    weeklyKhataPayments,
    dayExpenses,
    activeAnnouncement,
    purchaseDateStats,
    pastSaleProducts,
    dayVendorPayments,
  ] = await Promise.all([
    prisma.product.findMany({
      where: { shopId, isActive: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.dailyPurchase.findMany({
      where: {
        shopId,
        entryDate: { gte: windowStart, lte: targetDate },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.dailySale.findMany({
      where: {
        shopId,
        entryDate: { gte: windowStart, lte: targetDate },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.customerTransaction.findMany({
      where: {
        shopId,
        type: 'PAYMENT',
        entryDate: { gte: windowStart, lte: targetDate },
      },
      select: { entryDate: true, amount: true },
    }),
    prisma.dailyExpense.findMany({
      where: { shopId, entryDate: targetDate },
      orderBy: { createdAt: 'asc' },
    }),
    getCachedAnnouncement(),
    prisma.dailyPurchase.groupBy({
      by: ['productId'],
      where: { shopId },
      _min: { entryDate: true },
      _max: { entryDate: true },
    }),
    prisma.dailySale.findMany({
      where: { shopId, entryDate: { not: todayDate } },
      select: { productId: true },
      distinct: ['productId'],
    }),
    prisma.vendorTransaction.aggregate({
      where: { shopId, type: 'PAYMENT', entryDate: targetDate },
      _sum: { amount: true },
    }),
  ]);

  const todayIso = formatDateIso(todayDate);
  const lastPurchaseDateByProductId = new Map<string, string>();
  const pastProductIds = new Set<string>(pastSaleProducts.map((s) => s.productId));
  for (const stat of purchaseDateStats) {
    const minIso = stat._min.entryDate ? formatDateIso(stat._min.entryDate) : null;
    const maxIso = stat._max.entryDate ? formatDateIso(stat._max.entryDate) : null;
    if (maxIso) {
      lastPurchaseDateByProductId.set(stat.productId, maxIso);
    }
    if ((minIso && minIso !== todayIso) || (maxIso && maxIso !== todayIso)) {
      pastProductIds.add(stat.productId);
    }
  }

  const productById = new Map(products.map((p) => [p.id, p]));
  const dayPurchases = weeklyPurchases.filter(
    (p) => formatDateIso(p.entryDate) === targetDateIso
  );
  const daySales = weeklySales.filter(
    (s) => formatDateIso(s.entryDate) === targetDateIso
  );

  // Include soft-deleted (isActive: false) products ONLY when historical rows on this date
  // reference them, so past purchase/sale rows and totals NEVER silently disappear!
  const missingHistoricalIds = Array.from(
    new Set(
      [...dayPurchases, ...daySales]
        .map((x) => x.productId)
        .filter((id) => !productById.has(id))
    )
  );
  if (missingHistoricalIds.length > 0) {
    const inactiveProducts = await prisma.product.findMany({
      where: { shopId, id: { in: missingHistoricalIds } },
    });
    for (const p of inactiveProducts) {
      productById.set(p.id, p);
    }
  }

  const productRowMap = new Map<string, RegisterResponse['rows'][number]>();

  for (const p of dayPurchases) {
    const prod = productById.get(p.productId);
    if (!prod) continue;
    const existing = productRowMap.get(p.productId);
    const qty = Number(p.quantity);
    const cost = Number(p.totalCost);
    const pRate = Number(p.purchaseRate);
    const sRate = Number(prod.sellingRate);

    if (!existing) {
      productRowMap.set(p.productId, {
        shopId,
        productId: p.productId,
        date: targetDateIso,
        nameEn: prod.nameEn,
        nameUr: prod.nameUr,
        unit: prod.unit,
        purchasedQty: round2(qty),
        soldQty: 0,
        purchaseRate: round2(pRate),
        sellingRate: round2(sRate),
        totalCost: round2(cost),
        totalSelling: 0,
        profit: 0,
        marginPct: pRate > 0 ? round2(((sRate - pRate) / pRate) * 100) : 0,
        currentStock: round2(Number(prod.currentStock)),
        lowStockAlert: prod.lowStockAlert ? round2(Number(prod.lowStockAlert)) : null,
      });
    } else {
      existing.purchasedQty = round2(existing.purchasedQty + qty);
      existing.totalCost = round2(existing.totalCost + cost);
      existing.purchaseRate = round2(pRate);
    }
  }

  for (const s of daySales) {
    const prod = productById.get(s.productId);
    if (!prod) continue;
    const existing = productRowMap.get(s.productId);
    const qty = Number(s.quantity);
    const saleCost = Number(s.totalCost);
    const profit = s.isCredit ? 0 : Number(s.profit);
    const selling = s.isCredit ? 0 : Number(s.totalSelling);
    const udhaarQty = s.isCredit ? qty : 0;
    const udhaarAmt = s.isCredit ? Number(s.totalSelling) : 0;
    const pRate = Number(s.purchaseRateAtSale);
    const sRate = Number(s.sellingRate);

    if (!existing) {
      productRowMap.set(s.productId, {
        shopId,
        productId: s.productId,
        date: targetDateIso,
        nameEn: prod.nameEn,
        nameUr: prod.nameUr,
        unit: prod.unit,
        purchasedQty: 0,
        soldQty: round2(qty),
        purchaseRate: round2(pRate),
        sellingRate: round2(sRate),
        totalCost: round2(saleCost),
        totalSelling: round2(selling),
        profit: round2(profit),
        marginPct: pRate > 0 ? round2(((sRate - pRate) / pRate) * 100) : 0,
        currentStock: round2(Number(prod.currentStock)),
        lowStockAlert: prod.lowStockAlert ? round2(Number(prod.lowStockAlert)) : null,
        udhaarQty: round2(udhaarQty),
        udhaarAmount: round2(udhaarAmt),
      });
    } else {
      existing.soldQty = round2(existing.soldQty + qty);
      existing.totalSelling = round2(existing.totalSelling + selling);
      existing.profit = round2(existing.profit + profit);
      existing.udhaarQty = round2((existing.udhaarQty ?? 0) + udhaarQty);
      existing.udhaarAmount = round2((existing.udhaarAmount ?? 0) + udhaarAmt);
      existing.sellingRate = round2(sRate);
      existing.marginPct =
        existing.purchaseRate > 0
          ? round2(
              ((existing.sellingRate - existing.purchaseRate) / existing.purchaseRate) * 100
            )
          : 0;
    }
  }

  // Add all active products that had no entry on this date
  for (const p of products) {
    if (!productRowMap.has(p.id)) {
      const pRate = Number(p.purchaseRate);
      const sRate = Number(p.sellingRate);
      productRowMap.set(p.id, {
        shopId,
        productId: p.id,
        // Show the product's actual last purchase date instead of blindly copying the navbar date!
        date: lastPurchaseDateByProductId.get(p.id) || '',
        nameEn: p.nameEn,
        nameUr: p.nameUr,
        unit: p.unit,
        purchasedQty: 0,
        soldQty: 0,
        purchaseRate: round2(pRate),
        sellingRate: round2(sRate),
        totalCost: 0,
        totalSelling: 0,
        profit: 0,
        marginPct: pRate > 0 ? round2(((sRate - pRate) / pRate) * 100) : 0,
        currentStock: round2(Number(p.currentStock)),
        lowStockAlert: p.lowStockAlert ? round2(Number(p.lowStockAlert)) : null,
      });
    }
  }

  const rows = Array.from(productRowMap.values()).map((r) => ({
    ...r,
    hasPastHistory: pastProductIds.has(r.productId),
  }));

  const todayCashSales = daySales.filter((s) => !s.isCredit);
  const todayCreditSales = daySales.filter((s) => s.isCredit);

  const todayPurchase = round2(
    dayPurchases.reduce((sum, p) => sum + Number(p.totalCost), 0)
  );
  const todayProductSale = round2(
    todayCashSales.reduce((sum, s) => sum + Number(s.totalSelling), 0)
  );
  const todayUdhaarSales = round2(
    todayCreditSales.reduce((sum, s) => sum + Number(s.totalSelling), 0)
  );
  const todayKhataPayments = round2(
    weeklyKhataPayments
      .filter((tx) => formatDateIso(tx.entryDate) === targetDateIso)
      .reduce((sum, tx) => sum + Number(tx.amount), 0)
  );
  // Udhaar (credit) sales go to Khata — NOT into Today's Sale. Khata payments received DO go into Today's Sale.
  const todaySale = round2(todayProductSale + todayKhataPayments);
  const todaySaleCost = round2(
    todayCashSales.reduce((sum, s) => sum + Number(s.totalCost), 0)
  );
  const todayProfit = round2(
    todayCashSales.reduce((sum, s) => sum + Number(s.profit), 0)
  );
  const todayMarginPct =
    todayProductSale > 0 ? round2((todayProfit / todayProductSale) * 100) : 0;

  const totalStockPurchaseValue = round2(
    products.reduce(
      (sum, p) => sum + Number(p.currentStock) * Number(p.purchaseRate),
      0
    )
  );
  const totalStockSellingValue = round2(
    products.reduce(
      (sum, p) => sum + Number(p.currentStock) * Number(p.sellingRate),
      0
    )
  );
  const potentialStockProfit = round2(
    totalStockSellingValue - totalStockPurchaseValue
  );
  const potentialStockMargin =
    totalStockPurchaseValue > 0
      ? round2((potentialStockProfit / totalStockPurchaseValue) * 100)
      : 0;

  const otherExpenses = round2(
    dayExpenses.reduce((sum, e) => sum + Number(e.amount), 0)
  );
  const vendorPaidToday = round2(Number(dayVendorPayments._sum.amount ?? 0));
  const netProfit = round2(todayProfit - otherExpenses);

  const lowStockAlerts = products
    .filter((p) => {
      const limit =
        p.lowStockAlert !== null ? Number(p.lowStockAlert) : shop.lowStockThreshold;
      return Number(p.currentStock) <= limit;
    })
    .map((p) => ({
      id: p.id,
      shopId: p.shopId,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      unit: p.unit,
      currentStock: round2(Number(p.currentStock)),
      threshold:
        p.lowStockAlert !== null
          ? round2(Number(p.lowStockAlert))
          : shop.lowStockThreshold,
    }));

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklySummary: RegisterResponse['weeklySummary'] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(windowStart);
    d.setUTCDate(windowStart.getUTCDate() + i);
    const iso = formatDateIso(d);
    const dayLabel = dayNames[d.getUTCDay()];
    const purchaseSum = round2(
      weeklyPurchases
        .filter((p) => formatDateIso(p.entryDate) === iso)
        .reduce((acc, p) => acc + Number(p.totalCost), 0)
    );
    const productSaleSum = weeklySales
      .filter((s) => formatDateIso(s.entryDate) === iso && !s.isCredit)
      .reduce((acc, s) => acc + Number(s.totalSelling), 0);
    const khataPaySum = weeklyKhataPayments
      .filter((tx) => formatDateIso(tx.entryDate) === iso)
      .reduce((acc, tx) => acc + Number(tx.amount), 0);
    const saleSum = round2(productSaleSum + khataPaySum);
    const profitSum = round2(
      weeklySales
        .filter((s) => formatDateIso(s.entryDate) === iso && !s.isCredit)
        .reduce((acc, s) => acc + Number(s.profit), 0)
    );

    weeklySummary.push({
      date: iso,
      label: dayLabel,
      purchase: purchaseSum,
      sale: saleSum,
      profit: profitSum,
    });
  }

  const todayAllStockSoldValue = round2(todayProductSale + todayUdhaarSales);
  const stockBeforeSaleValue = round2(totalStockSellingValue + todayAllStockSoldValue);
  const remainingStockValue = totalStockSellingValue;

  return {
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
      status: shop.status,
      planExpiresAt: shop.planExpiresAt ? shop.planExpiresAt.toISOString() : null,
    },
    date: targetDateIso,
    kpis: {
      todayPurchase,
      todayPurchaseCount: rows.filter((r) => r.purchasedQty > 0).length,
      todaySale,
      todayProductSale,
      todayKhataPayments,
      todayUdhaarSales,
      todaySaleCost,
      todayProfit,
      todayMarginPct,
      totalStockValue: totalStockSellingValue,
      totalStockPurchaseValue,
      potentialStockProfit,
      potentialStockMargin,
    },
    rows,
    weeklySummary,
    todayDetails: {
      totalPurchaseCost: todayPurchase,
      totalSalesAmount: todaySale,
      productSalesAmount: todayProductSale,
      khataPaymentsToday: todayKhataPayments,
      udhaarSalesToday: todayUdhaarSales,
      grossProfit: todayProfit,
      otherExpenses,
      vendorPaidToday,
      netProfit,
      expenses: dayExpenses.map((e) => ({
        id: e.id,
        shopId: e.shopId,
        title: e.title,
        amount: round2(Number(e.amount)),
      })),
    },
    lowStockAlerts,
    stockAfterSale: {
      totalStockBeforeSale: stockBeforeSaleValue,
      soldToday: todayAllStockSoldValue,
      remainingStock: remainingStockValue,
      remainingStockCost: totalStockPurchaseValue,
    },
    allProducts: products.map((p) => ({
      id: p.id,
      shopId: p.shopId,
      nameEn: p.nameEn,
      nameUr: p.nameUr,
      unit: p.unit,
      purchaseRate: round2(Number(p.purchaseRate)),
      sellingRate: round2(Number(p.sellingRate)),
      currentStock: round2(Number(p.currentStock)),
      lowStockAlert: p.lowStockAlert ? round2(Number(p.lowStockAlert)) : null,
      hasPastHistory: pastProductIds.has(p.id),
    })),
    announcement: activeAnnouncement,
  };
}
