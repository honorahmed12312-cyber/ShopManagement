'use client';

export type ToggleableColumnKey =
  | 'product'
  | 'qty'
  | 'purchaseRate'
  | 'sellingRate'
  | 'totalCost'
  | 'totalSelling'
  | 'profit'
  | 'marginPct'
  | 'stockProfit'
  | 'action';

export type VisibleColumns = Record<ToggleableColumnKey, boolean>;

export const DEFAULT_VISIBLE_COLUMNS: VisibleColumns = {
  product: true,
  qty: true,
  purchaseRate: true,
  sellingRate: true,
  totalCost: true,
  totalSelling: true,
  profit: true,
  marginPct: true,
  stockProfit: true,
  action: true,
};

export const TABLE_COLUMN_DEFINITIONS: Array<{
  key: ToggleableColumnKey;
  labelEn: string;
  labelUr: string;
}> = [
  { key: 'product', labelEn: 'Product Name', labelUr: 'سامان کا نام' },
  { key: 'qty', labelEn: 'Quantity', labelUr: 'مقدار' },
  { key: 'purchaseRate', labelEn: 'Purchase Rate', labelUr: 'خرید قیمت' },
  { key: 'sellingRate', labelEn: 'Selling Rate', labelUr: 'فروخت قیمت' },
  { key: 'totalCost', labelEn: 'Total Cost', labelUr: 'کل لاگت' },
  { key: 'totalSelling', labelEn: 'Total Selling', labelUr: 'کل فروخت' },
  { key: 'profit', labelEn: 'Profit', labelUr: 'منافع' },
  { key: 'marginPct', labelEn: 'Margin %', labelUr: 'مارجن %' },
  { key: 'stockProfit', labelEn: 'Stock Profit', labelUr: 'اسٹاک منافع' },
  { key: 'action', labelEn: 'Action', labelUr: 'عمل' },
];

export function loadVisibleColumns(shopId: string): VisibleColumns {
  if (typeof window === 'undefined') return { ...DEFAULT_VISIBLE_COLUMNS };
  try {
    const raw = window.localStorage.getItem(`shop_visible_cols_${shopId}`);
    if (!raw) return { ...DEFAULT_VISIBLE_COLUMNS };
    const parsed = JSON.parse(raw) as Partial<VisibleColumns>;
    return {
      ...DEFAULT_VISIBLE_COLUMNS,
      ...Object.fromEntries(
        Object.keys(DEFAULT_VISIBLE_COLUMNS).map((k) => {
          const key = k as ToggleableColumnKey;
          return [key, typeof parsed[key] === 'boolean' ? parsed[key] : true];
        })
      ),
    } as VisibleColumns;
  } catch {
    return { ...DEFAULT_VISIBLE_COLUMNS };
  }
}

export function saveVisibleColumns(shopId: string, cols: VisibleColumns): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`shop_visible_cols_${shopId}`, JSON.stringify(cols));
  } catch {
    // ignore quota errors
  }
}

export function loadShowKhataTab(shopId: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(`shop_show_khata_tab_${shopId}`);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function saveShowKhataTab(shopId: string, show: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`shop_show_khata_tab_${shopId}`, String(show));
  } catch {
    // ignore quota errors
  }
}

export function loadShowProfits(shopId: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(`shop_show_profits_${shopId}`);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function saveShowProfits(shopId: string, show: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`shop_show_profits_${shopId}`, String(show));
  } catch {
    // ignore quota errors
  }
}

export function loadShowTodayProfit(shopId: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(`shop_show_today_profit_${shopId}`);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function saveShowTodayProfit(shopId: string, show: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`shop_show_today_profit_${shopId}`, String(show));
  } catch {
    // ignore quota errors
  }
}

export function loadShowTotalStockValue(shopId: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(`shop_show_total_stock_value_${shopId}`);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function saveShowTotalStockValue(shopId: string, show: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`shop_show_total_stock_value_${shopId}`, String(show));
  } catch {
    // ignore quota errors
  }
}
