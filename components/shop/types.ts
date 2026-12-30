export interface ShopInfo {
  id: string;
  name: string;
  subtitle: string;
  category?: string;
  currencySymbol: string;
  lowStockThreshold: number;
  bilingualMode: boolean;
  showOtherExpenses: boolean;
  printFormat: string;
  status?: string;
  planExpiresAt?: string | null;
}

export interface RegisterRow {
  shopId: string;
  productId: string;
  date: string;
  nameEn: string;
  nameUr: string | null;
  unit: string;
  purchasedQty: number;
  soldQty: number;
  purchaseRate: number;
  sellingRate: number;
  totalCost: number;
  totalSelling: number;
  profit: number;
  marginPct: number;
  currentStock: number;
  lowStockAlert: number | null;
  hasPastHistory?: boolean;
  udhaarQty?: number;
  udhaarAmount?: number;
}

export interface ProductItem {
  id: string;
  shopId: string;
  nameEn: string;
  nameUr: string | null;
  unit: string;
  purchaseRate: number;
  sellingRate: number;
  currentStock: number;
  lowStockAlert: number | null;
  hasPastHistory?: boolean;
  udhaarQty?: number;
  udhaarAmount?: number;
}

export interface RegisterResponse {
  shop: ShopInfo;
  date: string;
  kpis: {
    todayPurchase: number;
    todayPurchaseCount: number;
    todaySale: number;
    todayProductSale: number;
    todayKhataPayments: number;
    todayUdhaarSales: number;
    todaySaleCost: number;
    todayProfit: number;
    todayMarginPct: number;
    totalStockValue: number;
    totalStockPurchaseValue: number;
    potentialStockProfit: number;
    potentialStockMargin: number;
  };
  rows: RegisterRow[];
  weeklySummary: Array<{
    date: string;
    label: string;
    purchase: number;
    sale: number;
    profit: number;
  }>;
  todayDetails: {
    totalPurchaseCost: number;
    totalSalesAmount: number;
    productSalesAmount: number;
    khataPaymentsToday: number;
    udhaarSalesToday: number;
    grossProfit: number;
    otherExpenses: number;
    vendorPaidToday?: number;
    netProfit: number;
    expenses: Array<{
      id: string;
      shopId: string;
      title: string;
      amount: number;
    }>;
  };
  lowStockAlerts: Array<{
    id: string;
    shopId: string;
    nameEn: string;
    nameUr: string | null;
    unit: string;
    currentStock: number;
    threshold: number;
  }>;
  stockAfterSale: {
    totalStockBeforeSale: number;
    soldToday: number;
    remainingStock: number;
    remainingStockCost: number;
  };
  allProducts: ProductItem[];
  announcement: {
    id: string;
    title: string;
    message: string;
  } | null;
}

export interface ReportResponse {
  from: string;
  to: string;
  totals: {
    purchase: number;
    sale: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
  };
  dailyRows: Array<{
    date: string;
    purchase: number;
    sale: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
  }>;
}
