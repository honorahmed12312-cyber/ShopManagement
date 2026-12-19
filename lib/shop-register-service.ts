import { prisma } from '@/lib/prisma';
import { formatDateIso, parseEntryDate, type ShopContext } from '@/lib/shop-context';
import { round2 } from '@/lib/format';
import type { RegisterResponse } from '@/components/shop/types';

const ANNOUNCEMENT_CACHE_TTL_MS = 60_000;
let announcementCache: {
  value: RegisterResponse['announcement'];
  expiresAt: number;
} | null = null;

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
  windowStart.setUTCDate(windowStart.getUTCDate() - 4);

  // Reduced from 7 heavy JOIN queries to lightweight parallel single-table queries + 60s cached announcement
  const [
    products,
    weeklyPurchases,
    weeklySales,
    dayExpenses,
    activeAnnouncement,
    pastPurchaseProducts,
    pastSaleProducts,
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
      prisma.dailyExpense.findMany({
        where: { shopId, entryDate: targetDate },
        orderBy: { createdAt: 'asc' },
      }),
      getCachedAnnouncement(),
      prisma.dailyPurchase.findMany({
        where: { shopId, entryDate: { not: todayDate } },
        select: { productId: true },
        distinct: ['productId'],
      }),
      prisma.dailySale.findMany({
        where: { shopId, entryDate: { not: todayDate } },
        select: { productId: true },
        distinct: ['productId'],
      }),
    ]);

  const pastProductIds = new Set<string>([
    ...pastPurchaseProducts.map((p) => p.productId),
    ...pastSaleProducts.map((s) => s.productId),
  ]);

  const productById = new Map(products.map((p) => [p.id, p]));
  const dayPurchases = weeklyPurchases.filter(
    (p) => formatDateIso(p.entryDate) === targetDateIso
  );
  const daySales = weeklySales.filter(
    (s) => formatDateIso(s.entryDate) === targetDateIso
  );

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
    const selling = Number(s.totalSelling);
    const saleCost = Number(s.totalCost);
    const profit = Number(s.profit);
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
      });
    } else {
      existing.soldQty = round2(existing.soldQty + qty);
      existing.totalSelling = round2(existing.totalSelling + selling);
      existing.profit = round2(existing.profit + profit);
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
        date: targetDateIso,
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

  const todayPurchase = round2(
    dayPurchases.reduce((sum, p) => sum + Number(p.totalCost), 0)
  );
  const todaySale = round2(
    daySales.reduce((sum, s) => sum + Number(s.totalSelling), 0)
  );
  const todaySaleCost = round2(
    daySales.reduce((sum, s) => sum + Number(s.totalCost), 0)
  );
  const todayProfit = round2(
    daySales.reduce((sum, s) => sum + Number(s.profit), 0)
  );
  const todayMarginPct = todaySale > 0 ? round2((todayProfit / todaySale) * 100) : 0;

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

  for (let i = 0; i < 5; i++) {
    const d = new Date(windowStart);
    d.setUTCDate(windowStart.getUTCDate() + i);
    const iso = formatDateIso(d);
    const dayLabel = dayNames[d.getUTCDay()];
    const purchaseSum = round2(
      weeklyPurchases
        .filter((p) => formatDateIso(p.entryDate) === iso)
        .reduce((acc, p) => acc + Number(p.totalCost), 0)
    );
    const saleSum = round2(
      weeklySales
        .filter((s) => formatDateIso(s.entryDate) === iso)
        .reduce((acc, s) => acc + Number(s.totalSelling), 0)
    );

    weeklySummary.push({
      date: iso,
      label: dayLabel,
      purchase: purchaseSum,
      sale: saleSum,
    });
  }

  const stockBeforeSaleValue = round2(totalStockSellingValue + todaySale);
  const remainingStockValue = totalStockSellingValue;

  return {
    shop: {
      id: shop.id,
      name: shop.name,
      subtitle: shop.subtitle,
      currencySymbol: shop.currencySymbol,
      lowStockThreshold: shop.lowStockThreshold,
      bilingualMode: shop.bilingualMode,
      showOtherExpenses: shop.showOtherExpenses,
      printFormat: shop.printFormat,
    },
    date: targetDateIso,
    kpis: {
      todayPurchase,
      todayPurchaseCount: rows.length,
      todaySale,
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
      grossProfit: todayProfit,
      otherExpenses,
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
      soldToday: todaySale,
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
