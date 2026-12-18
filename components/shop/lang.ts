export type Lang = 'en' | 'ur';

export function useShopText(lang: Lang) {
  const isUr = lang === 'ur';
  return {
    isUr,
    dir: isUr ? ('rtl' as const) : ('ltr' as const),
    // Header
    date: isUr ? 'تاریخ:' : 'Date:',
    print: isUr ? 'پرنٹ' : 'Print',
    settings: isUr ? 'سیٹنگز' : 'Settings',
    home: isUr ? 'ہوم' : 'Home',
    logout: isUr ? 'لاگ آؤٹ' : 'Logout',
    // KPIs
    todayPurchase: isUr ? 'آج کی خریداری' : 'Today Purchase',
    productsCount: (n: number) => (isUr ? `(${n} اشیاء)` : `(${n} Products)`),
    todaySale: isUr ? 'آج کی فروخت' : 'Today Sale',
    todayProfit: isUr ? 'آج کا منافع' : 'Today Profit',
    marginLabel: (pct: string) => (isUr ? `(منافع: ${pct}%)` : `(Margin: ${pct}%)`),
    totalStockValue: isUr ? 'موجودہ اسٹاک کی قیمت' : 'Total Stock Value',
    // Toolbar
    searchPlaceholder: isUr ? 'سامان تلاش کریں...' : 'Search Product...',
    productsBtn: isUr ? 'سامان' : 'Products',
    salesBtn: isUr ? 'فروخت' : 'Sales',
    reportsBtn: isUr ? 'رپورٹس' : 'Reports',
    addItemBtn: isUr ? 'نیا سامان شامل کریں' : 'Add Item',
    // Table Headers
    thDate: isUr ? 'تاریخ' : 'Date',
    thProduct: isUr ? 'سامان کا نام' : 'Product Name',
    thQty: isUr ? 'مقدار' : 'Quantity',
    thPurchaseRate: isUr ? 'خریداری ریٹ' : 'Purchase Rate',
    thSellingRate: isUr ? 'سیلنگ ریٹ' : 'Selling Rate',
    thTotalCost: isUr ? 'کل قیمت' : 'Total Cost',
    thTotalSelling: isUr ? 'کل فروخت قیمت' : 'Total Selling',
    thProfit: isUr ? 'منافع' : 'Profit',
    thMargin: isUr ? 'منافع کا تناسب' : 'Margin %',
    thCurrentStock: isUr ? 'موجودہ اسٹاک' : 'Current Stock',
    thAction: isUr ? 'کارروائی' : 'Action',
    soldLabel: isUr ? 'فروخت' : 'Sold',
    totalRow: isUr ? 'کل:' : 'Total:',
    loadingEntries: isUr ? 'ریکارڈ لوڈ ہو رہا ہے...' : 'Loading register entries...',
    noEntries: (d: string) =>
      isUr
        ? `${d} کو کوئی اندراج نہیں ہے۔ نیا سامان یا فروخت شامل کریں۔`
        : `No entries on ${d}. Click "+ Add Item" or "Sales" to add entries.`,
    // Panel 1: Total Stock Summary
    totalStockSummary: isUr ? 'کل اسٹاک کا خلاصہ' : 'Total Stock Summary',
    stockValueCenter1: isUr ? 'کل اسٹاک' : 'Total Stock',
    stockValueCenter2: isUr ? 'قیمت' : 'Value',
    purchaseValue: isUr ? 'خریداری قیمت' : 'Purchase Value',
    currentStockValue: isUr ? 'موجودہ اسٹاک قیمت' : 'Current Stock Value',
    totalProfit: isUr ? 'کل منافع' : 'Total Profit',
    profitMargin: (pct: string) =>
      isUr ? `منافع کا تناسب: ${pct}%` : `Profit Margin: ${pct}%`,
    // Panel 2: Weekly Summary
    weeklySummary: isUr ? 'ہفتہ وار خلاصہ' : 'Weekly Summary',
    purchaseLegend: isUr ? 'خریداری' : 'Purchase',
    saleLegend: isUr ? 'فروخت' : 'Sale',
    // Panel 3: Today's Details
    todaysDetails: isUr ? 'آج کی تفصیلات' : "Today's Details",
    totalPurchaseCost: isUr ? 'کل خریداری قیمت' : 'Total Purchase Cost',
    totalSalesAmount: isUr ? 'کل فروخت کی رقم' : 'Total Sales Amount',
    grossProfit: isUr ? 'مجموعی منافع' : 'Gross Profit',
    otherExpenses: isUr ? 'دیگر اخراجات' : 'Other Expenses',
    editBtn: isUr ? '+ شامل کریں' : '+ Edit',
    netProfit: isUr ? 'آج کا خالص منافع' : 'Net Profit',
    // Panel 4: Alerts & Stock After Sale
    lowStockAlert: isUr ? 'کم اسٹاک کی اطلاع' : 'Low Stock Alert',
    stockAfterSale: isUr ? 'آج کی فروخت کے بعد اسٹاک' : "Stock After Today's Sale",
    totalStockBeforeSale: isUr ? 'فروخت سے پہلے اسٹاک' : 'Total Stock Before Sale',
    soldToday: isUr ? 'آج فروخت ہوا' : 'Sold Today',
    remainingStock: isUr ? 'باقی اسٹاک' : 'Remaining Stock',
    remainingStockValue: isUr ? 'باقی اسٹاک کی قیمت' : 'Remaining Stock Value',
    // Modals
    addItemTitle: isUr ? 'نیا سامان شامل کریں' : 'Add Item',
    editProductTitle: isUr ? 'سامان میں ترمیم' : 'Edit Product',
    recordSaleTitle: isUr ? 'آج کی فروخت درج کریں' : 'Record Sale',
    allProductsTitle: isUr ? 'مکمل سامان کی فہرست' : 'All Products',
    expensesTitle: isUr ? 'دیگر اخراجات' : 'Other Expenses',
    reportsTitle: isUr ? 'رپورٹس اور خلاصہ' : 'Reports',
    settingsTitle: isUr ? 'دکان کی سیٹنگز' : 'Shop Settings',
    cancel: isUr ? 'منسوخ' : 'Cancel',
    close: isUr ? 'بند کریں' : 'Close',
    saveItem: isUr ? 'سامان محفوظ کریں' : 'Save Item',
    saving: isUr ? 'محفوظ ہو رہا ہے...' : 'Saving...',
    updateProduct: isUr ? 'اپ ڈیٹ کریں' : 'Update Product',
    updating: isUr ? 'اپ ڈیٹ ہو رہا ہے...' : 'Updating...',
    saveSale: isUr ? 'فروخت محفوظ کریں' : 'Save Sale',
    saveSettings: isUr ? 'سیٹنگز محفوظ کریں' : 'Save Settings',
  };
}

export function pickName(lang: Lang, nameEn: string, nameUr?: string | null): string {
  if (lang === 'ur' && nameUr && nameUr.trim()) {
    return nameUr;
  }
  return nameEn;
}
