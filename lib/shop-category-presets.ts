export interface ShopCategoryPreset {
  value: string;
  labelEn: string;
  labelUr: string;
  shopNamePlaceholder: string;
  productEnPlaceholder: string;
  productUrPlaceholder: string;
  defaultUnit: string;
  purchaseRatePlaceholder: string;
  sellingRatePlaceholder: string;
  qtyPlaceholder: string;
  lowStockPlaceholder: string;
  expensePlaceholder: string;
  vendorNamePlaceholder: string;
  vendorCompanyPlaceholder: string;
  vendorCategoryPlaceholder: string;
  vendorTxNotePlaceholder: string;
  customerTxNotePlaceholder: string;
}

export const SHOP_CATEGORY_PRESETS: ShopCategoryPreset[] = [
  {
    value: 'Mobile Shop',
    labelEn: 'Mobile & Accessories Shop',
    labelUr: 'موبائل اور اسیسریز شاپ',
    shopNamePlaceholder: 'e.g. Star Mobile Zone',
    productEnPlaceholder: 'e.g. 25W Fast Charger',
    productUrPlaceholder: 'مثال: فاسٹ چارجر 25W',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '850',
    sellingRatePlaceholder: '1100',
    qtyPlaceholder: '20',
    lowStockPlaceholder: '5',
    expensePlaceholder: 'e.g. Courier / Electricity / Tea',
    vendorNamePlaceholder: 'e.g. Al-Harmain Mobile Wholesale',
    vendorCompanyPlaceholder: 'e.g. Anker / Samsung Distributor',
    vendorCategoryPlaceholder: 'Chargers / Covers / Cables',
    vendorTxNotePlaceholder: 'e.g. 20 fast chargers, 30 covers',
    customerTxNotePlaceholder: 'e.g. 1 Fast Charger, 1 Glass Protector',
  },
  {
    value: 'Kiryana Store',
    labelEn: 'Kiryana & Grocery Store',
    labelUr: 'کریانہ اور گروسری اسٹور',
    shopNamePlaceholder: 'e.g. Al-Madina Kiryana Store',
    productEnPlaceholder: 'e.g. Sugar / Cooking Oil',
    productUrPlaceholder: 'مثال: چینی / کوکنگ آئل',
    defaultUnit: 'kg',
    purchaseRatePlaceholder: '150',
    sellingRatePlaceholder: '170',
    qtyPlaceholder: '50',
    lowStockPlaceholder: '5',
    expensePlaceholder: 'e.g. Electricity / Tea / Rent',
    vendorNamePlaceholder: 'e.g. Usman Traders',
    vendorCompanyPlaceholder: 'e.g. Nestle / Dalda Agency',
    vendorCategoryPlaceholder: 'Grocery / Flour / Oil',
    vendorTxNotePlaceholder: 'e.g. 10 cartons milk pack, 2 bags sugar',
    customerTxNotePlaceholder: 'e.g. 2kg sugar, 1L cooking oil',
  },
  {
    value: 'General Store',
    labelEn: 'General Store',
    labelUr: 'جنرل اسٹور',
    shopNamePlaceholder: 'e.g. Bismillah General Store',
    productEnPlaceholder: 'e.g. Shampoo / Soap / Tea',
    productUrPlaceholder: 'مثال: شیمپو / صابن / چائے',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '120',
    sellingRatePlaceholder: '150',
    qtyPlaceholder: '24',
    lowStockPlaceholder: '5',
    expensePlaceholder: 'e.g. Electricity / Tea / Packing',
    vendorNamePlaceholder: 'e.g. Ali Wholesale Traders',
    vendorCompanyPlaceholder: 'e.g. Unilever / P&G Agency',
    vendorCategoryPlaceholder: 'Daily Items / Cosmetics / Grocery',
    vendorTxNotePlaceholder: 'e.g. 5 cartons household items',
    customerTxNotePlaceholder: 'e.g. Daily household items',
  },
  {
    value: 'Tuck Shop',
    labelEn: 'Tuck Shop & Bakery',
    labelUr: 'ٹک شاپ اور بیکری',
    shopNamePlaceholder: 'e.g. Abbasi Tuck Shop',
    productEnPlaceholder: 'e.g. Cold Drink / Chips / Bread',
    productUrPlaceholder: 'مثال: کولڈ ڈرنک / چپس / ڈبل روٹی',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '45',
    sellingRatePlaceholder: '50',
    qtyPlaceholder: '30',
    lowStockPlaceholder: '5',
    expensePlaceholder: 'e.g. Ice / Electricity / Tea',
    vendorNamePlaceholder: 'e.g. Metro Beverage Supply',
    vendorCompanyPlaceholder: 'e.g. Pepsi / Dawn Bread Agency',
    vendorCategoryPlaceholder: 'Drinks / Snacks / Bakery',
    vendorTxNotePlaceholder: 'e.g. 6 crates cold drinks, 20 breads',
    customerTxNotePlaceholder: 'e.g. 2 cold drinks, 1 bread',
  },
  {
    value: 'Medical Store',
    labelEn: 'Medical Store & Pharmacy',
    labelUr: 'میڈیکل اسٹور اور فارمیسی',
    shopNamePlaceholder: 'e.g. City Medical Store',
    productEnPlaceholder: 'e.g. Panadol Extra',
    productUrPlaceholder: 'مثال: پیناڈول ایکسٹرا',
    defaultUnit: 'Strip',
    purchaseRatePlaceholder: '38',
    sellingRatePlaceholder: '50',
    qtyPlaceholder: '40',
    lowStockPlaceholder: '10',
    expensePlaceholder: 'e.g. Delivery / Fridge Bill / Misc',
    vendorNamePlaceholder: 'e.g. National Pharma Traders',
    vendorCompanyPlaceholder: 'e.g. GSK / Getz Distributor',
    vendorCategoryPlaceholder: 'Tablets / Syrups / Surgical',
    vendorTxNotePlaceholder: 'e.g. Invoice #405 medicine stock',
    customerTxNotePlaceholder: 'e.g. Tablets, syrup prescription',
  },
  {
    value: 'Garments & Shoes',
    labelEn: 'Garments, Boutique & Shoes',
    labelUr: 'گارمنٹس، بوتیک اور جوتے',
    shopNamePlaceholder: 'e.g. Royal Garments',
    productEnPlaceholder: 'e.g. Cotton Suit (L)',
    productUrPlaceholder: 'مثال: کاٹن سوٹ',
    defaultUnit: 'Suit',
    purchaseRatePlaceholder: '1850',
    sellingRatePlaceholder: '2500',
    qtyPlaceholder: '12',
    lowStockPlaceholder: '3',
    expensePlaceholder: 'e.g. Alteration / Packing / Rent',
    vendorNamePlaceholder: 'e.g. Faisalabad Fabrics',
    vendorCompanyPlaceholder: 'e.g. Gul Ahmed / Local Mill',
    vendorCategoryPlaceholder: 'Suits / Shirts / Footwear',
    vendorTxNotePlaceholder: 'e.g. 20 unstitched cotton suits',
    customerTxNotePlaceholder: 'e.g. 1 suit, 1 pair shoes',
  },
  {
    value: 'Electronics Shop',
    labelEn: 'Electronics & Appliances',
    labelUr: 'الیکٹرانکس اور اپلائنسز',
    shopNamePlaceholder: 'e.g. Hamza Electronics',
    productEnPlaceholder: 'e.g. 12W LED Bulb / Iron',
    productUrPlaceholder: 'مثال: ایل ای ڈی بلب / استری',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '180',
    sellingRatePlaceholder: '250',
    qtyPlaceholder: '15',
    lowStockPlaceholder: '4',
    expensePlaceholder: 'e.g. Loader / Testing / Electricity',
    vendorNamePlaceholder: 'e.g. Pak Electric Supply',
    vendorCompanyPlaceholder: 'e.g. Philips / Orient Dealer',
    vendorCategoryPlaceholder: 'LEDs / Fans / Appliances',
    vendorTxNotePlaceholder: 'e.g. 24 LED bulbs, 4 ceiling fans',
    customerTxNotePlaceholder: 'e.g. 1 Iron (remaining balance)',
  },
  {
    value: 'Hardware & Paint',
    labelEn: 'Hardware, Paint & Sanitary',
    labelUr: 'ہارڈویئر، پینٹ اور سینیٹری',
    shopNamePlaceholder: 'e.g. Al-Rehman Hardware',
    productEnPlaceholder: 'e.g. Paint Brush 4" / PVC Pipe',
    productUrPlaceholder: 'مثال: پینٹ برش / پی وی سی پائپ',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '190',
    sellingRatePlaceholder: '270',
    qtyPlaceholder: '20',
    lowStockPlaceholder: '5',
    expensePlaceholder: 'e.g. Loader Fare / Rent / Tea',
    vendorNamePlaceholder: 'e.g. Diamond Paint Traders',
    vendorCompanyPlaceholder: 'e.g. Berger / Master Pipe Agency',
    vendorCategoryPlaceholder: 'Paints / Pipes / Tools',
    vendorTxNotePlaceholder: 'e.g. 10 gallon paint, 15 PVC pipes',
    customerTxNotePlaceholder: 'e.g. Contractor material slip',
  },
  {
    value: 'Cosmetics & Gift Shop',
    labelEn: 'Cosmetics & Gift Shop',
    labelUr: 'کاسمیٹکس اور گفٹ شاپ',
    shopNamePlaceholder: 'e.g. Noor Cosmetics',
    productEnPlaceholder: 'e.g. Perfume 100ml / Face Wash',
    productUrPlaceholder: 'مثال: پرفیوم / فیس واش',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '450',
    sellingRatePlaceholder: '650',
    qtyPlaceholder: '12',
    lowStockPlaceholder: '3',
    expensePlaceholder: 'e.g. Gift Wrap / Lights / Rent',
    vendorNamePlaceholder: 'e.g. Glamour Wholesale',
    vendorCompanyPlaceholder: 'e.g. Rivaj / WB Agency',
    vendorCategoryPlaceholder: 'Skincare / Perfumes / Makeup',
    vendorTxNotePlaceholder: 'e.g. 24 perfumes, skincare carton',
    customerTxNotePlaceholder: 'e.g. Perfume & cosmetics set',
  },
  {
    value: 'Stationery & Bookshop',
    labelEn: 'Stationery & Bookshop',
    labelUr: 'اسٹیشنری اور بک شاپ',
    shopNamePlaceholder: 'e.g. Scholars Book Depot',
    productEnPlaceholder: 'e.g. Ballpoint Box / Register',
    productUrPlaceholder: 'مثال: بال پوائنٹ / رجسٹر',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '120',
    sellingRatePlaceholder: '160',
    qtyPlaceholder: '25',
    lowStockPlaceholder: '5',
    expensePlaceholder: 'e.g. Photocopier Toner / Rent',
    vendorNamePlaceholder: 'e.g. Urdu Bazar Wholesalers',
    vendorCompanyPlaceholder: 'e.g. Dollar / Piano Agency',
    vendorCategoryPlaceholder: 'Books / Registers / Pens',
    vendorTxNotePlaceholder: 'e.g. 50 registers, 10 pen boxes',
    customerTxNotePlaceholder: 'e.g. School books & copies',
  },
  {
    value: 'Auto Parts & Workshop',
    labelEn: 'Auto Parts & Workshop',
    labelUr: 'آٹو پارٹس اور ورکشاپ',
    shopNamePlaceholder: 'e.g. Bilal Auto Parts',
    productEnPlaceholder: 'e.g. Engine Oil 1L / Brake Shoe',
    productUrPlaceholder: 'مثال: انجن آئل / بریک شو',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '650',
    sellingRatePlaceholder: '850',
    qtyPlaceholder: '15',
    lowStockPlaceholder: '4',
    expensePlaceholder: 'e.g. Courier / Oil Rags / Electricity',
    vendorNamePlaceholder: 'e.g. Atlas Spare Parts Depot',
    vendorCompanyPlaceholder: 'e.g. Honda / Shell Distributor',
    vendorCategoryPlaceholder: 'Oils / Filters / Spare Parts',
    vendorTxNotePlaceholder: 'e.g. 2 cartons engine oil, filters',
    customerTxNotePlaceholder: 'e.g. Oil change + brake shoe',
  },
  {
    value: 'Other',
    labelEn: 'Other / Custom Business',
    labelUr: 'دیگر / کسٹم کاروبار',
    shopNamePlaceholder: 'e.g. Your Shop Name',
    productEnPlaceholder: 'e.g. Product / Item Name',
    productUrPlaceholder: 'مثال: آئٹم کا نام',
    defaultUnit: 'Pcs',
    purchaseRatePlaceholder: '100',
    sellingRatePlaceholder: '150',
    qtyPlaceholder: '20',
    lowStockPlaceholder: '5',
    expensePlaceholder: 'e.g. Rent / Electricity / Delivery',
    vendorNamePlaceholder: 'e.g. Main Supplier Name',
    vendorCompanyPlaceholder: 'e.g. Agency / Distributor',
    vendorCategoryPlaceholder: 'e.g. Product Category',
    vendorTxNotePlaceholder: 'e.g. Stock purchase invoice details',
    customerTxNotePlaceholder: 'e.g. Item / order description',
  },
];

const FALLBACK_PRESET = SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Other')!;

export function isPresetCategory(category?: string | null): boolean {
  if (!category) return false;
  const clean = category.trim().toLowerCase();
  return SHOP_CATEGORY_PRESETS.some(
    (p) => p.value !== 'Other' && p.value.toLowerCase() === clean
  );
}

function matchPresetByText(raw?: string | null): ShopCategoryPreset | null {
  if (!raw) return null;
  const clean = raw.trim().toLowerCase();
  if (!clean) return null;

  const exact = SHOP_CATEGORY_PRESETS.find((p) => p.value.toLowerCase() === clean);
  if (exact) return exact;

  // Smart keyword matching for custom category names or shop names (including common typos)
  if (
    clean.includes('mobile') ||
    clean.includes('moblail') ||
    clean.includes('mobail') ||
    clean.includes('phone') ||
    clean.includes('cell')
  ) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Mobile Shop')!;
  }
  if (
    clean.includes('kiryana') ||
    clean.includes('kariyana') ||
    clean.includes('karyana') ||
    clean.includes('grocery') ||
    clean.includes('mart')
  ) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Kiryana Store')!;
  }
  if (clean.includes('tuck') || clean.includes('bakery') || clean.includes('snack') || clean.includes('confection')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Tuck Shop')!;
  }
  if (clean.includes('medical') || clean.includes('pharm') || clean.includes('chemist') || clean.includes('clinic')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Medical Store')!;
  }
  if (clean.includes('garment') || clean.includes('cloth') || clean.includes('boutique') || clean.includes('shoe') || clean.includes('kapra')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Garments & Shoes')!;
  }
  if (clean.includes('electro') || clean.includes('appliance') || clean.includes('electric')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Electronics Shop')!;
  }
  if (clean.includes('hardware') || clean.includes('paint') || clean.includes('sanitary') || clean.includes('tool')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Hardware & Paint')!;
  }
  if (clean.includes('cosmetic') || clean.includes('perfume') || clean.includes('gift') || clean.includes('beauty')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Cosmetics & Gift Shop')!;
  }
  if (clean.includes('station') || clean.includes('book') || clean.includes('copy')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Stationery & Bookshop')!;
  }
  if (
    clean.includes('auto') ||
    clean.includes('bike') ||
    clean.includes('car') ||
    clean.includes('spare') ||
    clean.includes('workshop') ||
    clean.includes('mechanic') ||
    clean.includes('motor')
  ) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'Auto Parts & Workshop')!;
  }
  if (clean.includes('general')) {
    return SHOP_CATEGORY_PRESETS.find((p) => p.value === 'General Store')!;
  }

  return null;
}

export function getShopCategoryPreset(
  category?: string | null,
  shopName?: string | null
): ShopCategoryPreset {
  const fromCategory = matchPresetByText(category);
  const fromShopName = matchPresetByText(shopName);

  // If category was left as a generic/old default ("Tuck Shop" / "General Store" / "Other" / empty)
  // but the shop name clearly identifies a specific business (e.g. "Auto Part Workshop", "Mobile Zone"),
  // prefer the shop-name match so placeholders ALWAYS fit the shop!
  const isDefaultCat =
    !fromCategory ||
    fromCategory.value === 'Tuck Shop' ||
    fromCategory.value === 'General Store' ||
    fromCategory.value === 'Other';

  if (isDefaultCat && fromShopName && fromShopName.value !== 'Other') {
    return fromShopName;
  }

  return fromCategory || fromShopName || FALLBACK_PRESET;
}
