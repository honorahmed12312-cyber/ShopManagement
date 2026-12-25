'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BookUser,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Cpu,
  Gift,
  Handshake,
  Languages,
  Layers,
  Lock,
  Mail,
  Menu,
  MessageCircle,
  Pill,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
  Wallet,
  Wifi,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { HisabLogo } from './HisabLogo';

type Lang = 'en' | 'ur';
type ShopPresetKey = 'mobile' | 'kiryana' | 'medical' | 'garments' | 'hardware' | 'tuck';

const CONTACT_PHONE_DISPLAY = '0315-5063557';
const CONTACT_EMAIL = 'uzairahmed1231@gmail.com';
const CONTACT_WHATSAPP_URL =
  'https://wa.me/923155063557?text=' +
  encodeURIComponent(
    'Assalam o Alaikum! Mujhe onlinekhataapp (1 Month Free) apni shop ke liye chahiye.'
  );

interface DemoItem {
  id: string;
  nameEn: string;
  nameUr: string;
  unit: string;
  cost: number;
  sell: number;
  stock: number;
  sold: number;
}

interface ShopPreset {
  key: ShopPresetKey;
  labelEn: string;
  labelUr: string;
  categoryValue: string;
  shopNameEn: string;
  shopNameUr: string;
  heroToastEn: string;
  heroToastUr: string;
  heroToastProfitEn: string;
  heroToastProfitUr: string;
  heroProfit: string;
  heroGrowth: string;
  heroSales: string;
  heroCost: string;
  heroExp: string;
  expenseAmt: number;
  expenseLabelEn: string;
  expenseLabelUr: string;
  defaultExpense: number;
  lowStockAlertEn: string;
  lowStockAlertUr: string;
  items: DemoItem[];
}

const SHOP_PRESETS: Record<ShopPresetKey, ShopPreset> = {
  mobile: {
    key: 'mobile',
    labelEn: 'Mobile Shop',
    labelUr: 'موبائل شاپ',
    categoryValue: 'Mobile Shop',
    shopNameEn: 'Star Mobile Zone — Live Register',
    shopNameUr: 'اسٹار موبائل زون — لائیو رجسٹر',
    heroToastEn: 'Sold: 25W Fast Charger',
    heroToastUr: 'فروخت: 25W فاسٹ چارجر',
    heroToastProfitEn: '+Rs. 250 profit · Just now',
    heroToastProfitUr: '+Rs. 250 منافع · ابھی',
    heroProfit: '+Rs. 18,450',
    heroGrowth: '+22.1%',
    heroSales: '86,200',
    heroCost: '66,550',
    heroExp: '1,200',
    expenseAmt: 200,
    expenseLabelEn: '+ Add Courier Expense (Rs. 200)',
    expenseLabelUr: '+ کوریئر / چائے خرچ (Rs. 200)',
    defaultExpense: 200,
    lowStockAlertEn: 'Type-C Cable · 3 pcs left',
    lowStockAlertUr: 'ٹائپ سی کیبل · 3 عدد باقی',
    items: [
      { id: 'charger', nameEn: '25W Fast Charger', nameUr: 'فاسٹ چارجر 25W', unit: 'Pcs', cost: 850, sell: 1100, stock: 16, sold: 5 },
      { id: 'cover', nameEn: 'Silicone Phone Cover', nameUr: 'موبائل کور', unit: 'Pcs', cost: 140, sell: 280, stock: 34, sold: 9 },
      { id: 'glass', nameEn: '11D Tempered Glass', nameUr: 'پروٹیکٹر گلاس', unit: 'Pcs', cost: 70, sell: 200, stock: 45, sold: 12 },
      { id: 'earbuds', nameEn: 'Wireless Earbuds Pro', nameUr: 'وائرلیس ایئربڈز', unit: 'Box', cost: 1900, sell: 2500, stock: 7, sold: 3 },
      { id: 'cable', nameEn: 'Type-C Braided Cable', nameUr: 'ٹائپ سی کیبل', unit: 'Pcs', cost: 160, sell: 300, stock: 4, sold: 6 },
    ],
  },
  kiryana: {
    key: 'kiryana',
    labelEn: 'Kiryana Store',
    labelUr: 'کریانہ اسٹور',
    categoryValue: 'Kiryana Store',
    shopNameEn: 'Al-Madina Kiryana — Live Register',
    shopNameUr: 'المدینہ کریانہ اسٹور — لائیو رجسٹر',
    heroToastEn: 'Sold: 2 kg Sugar',
    heroToastUr: 'فروخت: 2 کلو چینی',
    heroToastProfitEn: '+Rs. 40 profit · Just now',
    heroToastProfitUr: '+Rs. 40 منافع · ابھی',
    heroProfit: '+Rs. 14,820',
    heroGrowth: '+18.4%',
    heroSales: '48,600',
    heroCost: '32,430',
    heroExp: '1,350',
    expenseAmt: 150,
    expenseLabelEn: '+ Add Tea Expense (Rs. 150)',
    expenseLabelUr: '+ چائے کا خرچ (Rs. 150)',
    defaultExpense: 150,
    lowStockAlertEn: 'Cooking Oil · 4 L left',
    lowStockAlertUr: 'کوکنگ آئل · 4 لیٹر باقی',
    items: [
      { id: 'sugar', nameEn: 'Sugar', nameUr: 'چینی', unit: 'kg', cost: 150, sell: 170, stock: 24, sold: 6 },
      { id: 'milk', nameEn: 'Milk Pack', nameUr: 'ملک پیک', unit: 'Pack', cost: 60, sell: 75, stock: 30, sold: 14 },
      { id: 'tea', nameEn: 'Tea Pack', nameUr: 'چائے پتی', unit: 'Pack', cost: 400, sell: 480, stock: 12, sold: 3 },
      { id: 'oil', nameEn: 'Cooking Oil', nameUr: 'کوکنگ آئل', unit: '1L', cost: 450, sell: 520, stock: 4, sold: 5 },
      { id: 'rice', nameEn: 'Basmati Rice', nameUr: 'باسمتی چاول', unit: 'kg', cost: 270, sell: 320, stock: 38, sold: 8 },
    ],
  },
  medical: {
    key: 'medical',
    labelEn: 'Medical Store',
    labelUr: 'میڈیکل اسٹور',
    categoryValue: 'Medical Store',
    shopNameEn: 'City Pharmacy — Live Register',
    shopNameUr: 'سٹی میڈیکل اسٹور — لائیو رجسٹر',
    heroToastEn: 'Sold: Panadol Extra Box',
    heroToastUr: 'فروخت: پیناڈول ایکسٹرا',
    heroToastProfitEn: '+Rs. 60 profit · Just now',
    heroToastProfitUr: '+Rs. 60 منافع · ابھی',
    heroProfit: '+Rs. 21,600',
    heroGrowth: '+19.8%',
    heroSales: '94,500',
    heroCost: '71,400',
    heroExp: '1,500',
    expenseAmt: 150,
    expenseLabelEn: '+ Add Delivery Expense (Rs. 150)',
    expenseLabelUr: '+ ڈیلیوری خرچ (Rs. 150)',
    defaultExpense: 150,
    lowStockAlertEn: 'ORS Sachet · 5 pcs left',
    lowStockAlertUr: 'او آر ایس ساشے · 5 باقی',
    items: [
      { id: 'panadol', nameEn: 'Panadol Extra', nameUr: 'پیناڈول ایکسٹرا', unit: 'Strip', cost: 38, sell: 50, stock: 48, sold: 16 },
      { id: 'vitc', nameEn: 'Vitamin C Tablets', nameUr: 'وٹامن سی', unit: 'Tube', cost: 210, sell: 275, stock: 18, sold: 6 },
      { id: 'ors', nameEn: 'ORS Sachet', nameUr: 'او آر ایس ساشے', unit: 'Pcs', cost: 28, sell: 40, stock: 5, sold: 14 },
      { id: 'bandage', nameEn: 'Sterile Bandage Roll', nameUr: 'پٹی رول', unit: 'Roll', cost: 65, sell: 100, stock: 26, sold: 7 },
      { id: 'sanitizer', nameEn: 'Hand Sanitizer 250ml', nameUr: 'ہینڈ سینیٹائزر', unit: 'Btl', cost: 240, sell: 320, stock: 14, sold: 4 },
    ],
  },
  garments: {
    key: 'garments',
    labelEn: 'Garments & Shoes',
    labelUr: 'گارمنٹس اور جوتے',
    categoryValue: 'Garments & Shoes',
    shopNameEn: 'Royal Garments — Live Register',
    shopNameUr: 'رائل گارمنٹس — لائیو رجسٹر',
    heroToastEn: 'Sold: Cotton Suit (L)',
    heroToastUr: 'فروخت: کاٹن سوٹ',
    heroToastProfitEn: '+Rs. 650 profit · Just now',
    heroToastProfitUr: '+Rs. 650 منافع · ابھی',
    heroProfit: '+Rs. 26,900',
    heroGrowth: '+24.6%',
    heroSales: '78,400',
    heroCost: '49,600',
    heroExp: '1,900',
    expenseAmt: 250,
    expenseLabelEn: '+ Add Alteration Expense (Rs. 250)',
    expenseLabelUr: '+ پیکنگ / الٹریشن خرچ (Rs. 250)',
    defaultExpense: 250,
    lowStockAlertEn: 'Leather Belt · 3 pcs left',
    lowStockAlertUr: 'لیدر بیلٹ · 3 عدد باقی',
    items: [
      { id: 'suit', nameEn: 'Cotton Shalwar Kameez', nameUr: 'کاٹن شلوار قمیض', unit: 'Suit', cost: 1850, sell: 2500, stock: 14, sold: 5 },
      { id: 'polo', nameEn: "Men's Polo Shirt", nameUr: 'پولو شرٹ', unit: 'Pcs', cost: 680, sell: 1100, stock: 22, sold: 8 },
      { id: 'sneakers', nameEn: 'Casual Sneakers', nameUr: 'کیژول شوز', unit: 'Pair', cost: 2100, sell: 2950, stock: 9, sold: 3 },
      { id: 'kids', nameEn: 'Kids T-Shirt Set', nameUr: 'بچوں کا سوٹ', unit: 'Set', cost: 520, sell: 850, stock: 18, sold: 6 },
      { id: 'belt', nameEn: 'Genuine Leather Belt', nameUr: 'لیدر بیلٹ', unit: 'Pcs', cost: 420, sell: 700, stock: 3, sold: 4 },
    ],
  },
  hardware: {
    key: 'hardware',
    labelEn: 'Hardware & Paint',
    labelUr: 'ہارڈویئر اور پینٹ',
    categoryValue: 'Hardware & Paint',
    shopNameEn: 'Al-Rehman Hardware — Live Register',
    shopNameUr: 'الرحمٰن ہارڈویئر — لائیو رجسٹر',
    heroToastEn: 'Sold: 12W LED Bulb × 4',
    heroToastUr: 'فروخت: 12W ایل ای ڈی بلب',
    heroToastProfitEn: '+Rs. 280 profit · Just now',
    heroToastProfitUr: '+Rs. 280 منافع · ابھی',
    heroProfit: '+Rs. 19,340',
    heroGrowth: '+16.5%',
    heroSales: '72,800',
    heroCost: '51,960',
    heroExp: '1,500',
    expenseAmt: 300,
    expenseLabelEn: '+ Add Loader Fare (Rs. 300)',
    expenseLabelUr: '+ لوڈر کرایہ (Rs. 300)',
    defaultExpense: 300,
    lowStockAlertEn: 'PVC Pipe 1" · 5 lengths left',
    lowStockAlertUr: 'پی وی سی پائپ · 5 باقی',
    items: [
      { id: 'led', nameEn: '12W LED Bulb', nameUr: 'ایل ای ڈی بلب', unit: 'Pcs', cost: 180, sell: 250, stock: 40, sold: 14 },
      { id: 'brush', nameEn: 'Paint Brush 4"', nameUr: 'پینٹ برش 4 انچ', unit: 'Pcs', cost: 190, sell: 270, stock: 22, sold: 7 },
      { id: 'pvc', nameEn: 'PVC Pipe 1 inch', nameUr: 'پی وی سی پائپ', unit: 'Len', cost: 340, sell: 430, stock: 5, sold: 9 },
      { id: 'screws', nameEn: 'Wall Screw Box', nameUr: 'اسکرو باکس', unit: 'Box', cost: 260, sell: 350, stock: 16, sold: 6 },
      { id: 'ext', nameEn: 'Heavy Extension Lead', nameUr: 'ایکسٹینشن بورڈ', unit: 'Pcs', cost: 720, sell: 950, stock: 10, sold: 3 },
    ],
  },
  tuck: {
    key: 'tuck',
    labelEn: 'Tuck Shop & Bakery',
    labelUr: 'ٹک شاپ اور بیکری',
    categoryValue: 'Tuck Shop',
    shopNameEn: 'Abbasi Tuck Shop — Live Register',
    shopNameUr: 'عباسی ٹک شاپ — لائیو رجسٹر',
    heroToastEn: 'Sold: Cold Drink 1.5L',
    heroToastUr: 'فروخت: کولڈ ڈرنک 1.5 لیٹر',
    heroToastProfitEn: '+Rs. 45 profit · Just now',
    heroToastProfitUr: '+Rs. 45 منافع · ابھی',
    heroProfit: '+Rs. 9,480',
    heroGrowth: '+17.2%',
    heroSales: '38,200',
    heroCost: '27,820',
    heroExp: '900',
    expenseAmt: 150,
    expenseLabelEn: '+ Add Ice / Tea Expense (Rs. 150)',
    expenseLabelUr: '+ برف / چائے خرچ (Rs. 150)',
    defaultExpense: 150,
    lowStockAlertEn: 'Large Bread · 3 packs left',
    lowStockAlertUr: 'ڈبل روٹی · 3 باقی',
    items: [
      { id: 'drink', nameEn: 'Cold Drink 1.5L', nameUr: 'کولڈ ڈرنک', unit: 'Btl', cost: 155, sell: 200, stock: 22, sold: 11 },
      { id: 'bread', nameEn: 'Large Bread', nameUr: 'ڈبل روٹی', unit: 'Pack', cost: 140, sell: 170, stock: 3, sold: 12 },
      { id: 'eggs', nameEn: 'Fresh Eggs', nameUr: 'انڈے', unit: 'Pcs', cost: 28, sell: 32, stock: 60, sold: 24 },
      { id: 'lays', nameEn: 'Lays Classic', nameUr: 'لیز چپس', unit: 'Pack', cost: 38, sell: 50, stock: 42, sold: 18 },
      { id: 'biscuit', nameEn: 'Family Biscuit Pack', nameUr: 'فیملی بسکٹ', unit: 'Pack', cost: 45, sell: 55, stock: 30, sold: 15 },
    ],
  },
};

const PRESET_ORDER: ShopPresetKey[] = [
  'mobile',
  'kiryana',
  'medical',
  'garments',
  'hardware',
  'tuck',
];

const BUSINESS_CARDS: Array<{
  key: string;
  presetKey?: ShopPresetKey;
  category: string;
  icon: typeof Smartphone;
  accent: string;
  titleEn: string;
  titleUr: string;
  descEn: string;
  descUr: string;
  tagsEn: string[];
  tagsUr: string[];
}> = [
  {
    key: 'mobile',
    presetKey: 'mobile',
    category: 'Mobile Shop',
    icon: Smartphone,
    accent: 'bg-sky-100 text-sky-700',
    titleEn: 'Mobile & Accessories Shop',
    titleUr: 'موبائل اور اسیسریز شاپ',
    descEn: 'Track phones, chargers, covers, cables, earbuds, repair parts, profit per sale & customer khata.',
    descUr: 'موبائل فون، چارجر، کور، ایئربڈز، ریپئرنگ پارٹس، ہر سیل کا منافع اور کسٹمر کھاتہ۔',
    tagsEn: ['Chargers', 'Covers', 'Earbuds', 'Khata'],
    tagsUr: ['چارجر', 'کور', 'ایئربڈز', 'کھاتہ'],
  },
  {
    key: 'kiryana',
    presetKey: 'kiryana',
    category: 'Kiryana Store',
    icon: ShoppingBasket,
    accent: 'bg-emerald-100 text-emerald-700',
    titleEn: 'Kiryana & General Store',
    titleUr: 'کریانہ اور جنرل اسٹور',
    descEn: 'Sell by weight (kg/g) or rupee amount, manage monthly household udhaar & wholesaler bills.',
    descUr: 'وزن یا سیدھی رقم سے سیل، محلے کا ماہانہ ادھار کھاتہ اور ہول سیلر بلز۔',
    tagsEn: ['By Amount', 'Grocery', 'Udhaar', 'Suppliers'],
    tagsUr: ['رقم سے سیل', 'راشن', 'ادھار', 'سپلائرز'],
  },
  {
    key: 'tuck',
    presetKey: 'tuck',
    category: 'Tuck Shop',
    icon: Store,
    accent: 'bg-amber-100 text-amber-800',
    titleEn: 'Tuck Shop & Bakery',
    titleUr: 'ٹک شاپ اور بیکری',
    descEn: 'Fast counter entries for drinks, snacks, eggs, bread & confectionery with live closing profit.',
    descUr: 'کولڈ ڈرنکس، اسنیکس، انڈے اور بیکری آئٹمز کے لیے تیز روزانہ رجسٹر اور فوری منافع۔',
    tagsEn: ['Fast Entry', 'Snacks', 'Bakery', 'Daily Profit'],
    tagsUr: ['تیز انٹری', 'اسنیکس', 'بیکری', 'روزانہ منافع'],
  },
  {
    key: 'medical',
    presetKey: 'medical',
    category: 'Medical Store',
    icon: Pill,
    accent: 'bg-rose-100 text-rose-700',
    titleEn: 'Medical Store & Pharmacy',
    titleUr: 'میڈیکل اسٹور اور فارمیسی',
    descEn: 'Keep stock alerts before medicines run out, log distributor payments & clean daily reports.',
    descUr: 'دوائیاں ختم ہونے سے پہلے لو اسٹاک الرٹ، ڈسٹری بیوٹر کھاتہ اور صاف رپورٹس۔',
    tagsEn: ['Low Alerts', 'Tablets', 'Distributors', 'Thermal Print'],
    tagsUr: ['لو الرٹ', 'ادویات', 'سپلائر بل', 'پرنٹ'],
  },
  {
    key: 'garments',
    presetKey: 'garments',
    category: 'Garments & Shoes',
    icon: Shirt,
    accent: 'bg-violet-100 text-violet-700',
    titleEn: 'Garments, Boutique & Shoes',
    titleUr: 'گارمنٹس، بوتیک اور جوتے',
    descEn: 'Record suits, shirts, footwear & accessories with high-margin profit tracking and balance khata.',
    descUr: 'سوٹ، شرٹس، جوتے اور فیشن آئٹمز کا منافع، اسٹاک ویلیو اور گاہک ادھار ریکارڈ۔',
    tagsEn: ['Suits', 'Shoes', 'Margins', 'Advance'],
    tagsUr: ['سوٹ', 'جوتے', 'منافع مارجن', 'بقایا'],
  },
  {
    key: 'hardware',
    presetKey: 'hardware',
    category: 'Hardware & Paint',
    icon: Wrench,
    accent: 'bg-orange-100 text-orange-700',
    titleEn: 'Hardware, Paint & Sanitary',
    titleUr: 'ہارڈویئر، پینٹ اور سینیٹری',
    descEn: 'Manage tools, pipes, bulbs, contractor credit accounts & big supplier invoices effortlessly.',
    descUr: 'ٹولز، پائپ، بلب، ٹھیکیداروں کے ادھار کھاتے اور بڑے سپلائر بل آسانی سے سنبھالیں۔',
    tagsEn: ['Tools', 'Pipes', 'Contractors', 'Stock Value'],
    tagsUr: ['ٹولز', 'پائپ', 'ٹھیکیدار', 'اسٹاک ویلیو'],
  },
  {
    key: 'electronics',
    category: 'Electronics Shop',
    icon: Cpu,
    accent: 'bg-teal-100 text-teal-700',
    titleEn: 'Electronics & Appliances',
    titleUr: 'الیکٹرانکس اور اپلائنسز',
    descEn: 'Track fans, irons, LEDs, UPS parts, cost vs. selling price & pending customer payments.',
    descUr: 'پنکھے، استری، ایل ای ڈی، یو پی ایس پارٹس کی لاگت، منافع اور ادھار ٹریکنگ۔',
    tagsEn: ['Appliances', 'LEDs', 'Net Margin', 'Khata'],
    tagsUr: ['اپلائنسز', 'ایل ای ڈی', 'خالص منافع', 'کھاتہ'],
  },
  {
    key: 'any',
    category: 'General Store',
    icon: Sparkles,
    accent: 'bg-[#fff3cf] text-[#8a5c00]',
    titleEn: 'Cosmetics, Stationery & Any Shop',
    titleUr: 'کاسمیٹکس، اسٹیشنری اور ہر دکان',
    descEn: 'Auto parts, perfumes, books, optical, pet shops — add your own items in seconds and start free.',
    descUr: 'آٹو پارٹس، پرفیوم، بک شاپ، آپٹیکل — اپنے آئٹمز خود شامل کریں اور آج ہی شروع کریں۔',
    tagsEn: ['Auto Parts', 'Cosmetics', 'Books', 'Custom Items'],
    tagsUr: ['آٹو پارٹس', 'کاسمیٹکس', 'کتابیں', 'کسٹم آئٹمز'],
  },
];

const COPY = {
  en: {
    nav: {
      shops: 'Shops',
      demo: 'Live Demo',
      features: 'Features',
      pricing: 'Pricing',
      faq: 'FAQ',
      signIn: 'Sign In',
      startFree: 'Start 1 Month Free',
    },
    hero: {
      badge: '1st Month 100% Free · For Every Type of Shop',
      titleStart: 'One Smart Hisab App for',
      titleAccent: 'Every Shop',
      titleEnd: 'in Pakistan.',
      sub: 'Mobile Shop, Kiryana Store, Medical Store, Garments, Hardware, Tuck Shop, or any retail business — track daily sales, stock profit, customer udhaar khata & supplier bills in simple English and Urdu.',
      switcherLabel: 'Pick your shop type to preview:',
      ctaPrimary: 'Start 1 Month Free',
      ctaSecondary: 'Try Live Demo',
      floatProfitLabel: "Today's Net Profit",
      metrics: [
        { value: 'All Shops', label: 'Mobile, Kiryana, Medical & more' },
        { value: 'Rs. 0', label: 'First 30 days completely free' },
        { value: 'EN + اردو', label: 'One-tap bilingual switch' },
        { value: '100%', label: 'Private isolated shop data' },
      ],
    },
    marquee: [
      'Mobile & Accessories Shops',
      'Kiryana & General Stores',
      'Medical Stores & Pharmacies',
      'Garments & Shoes',
      'Hardware & Paint Stores',
      'Electronics & Appliances',
      'Tuck Shops & Bakeries',
      'Customer Khata (Udhaar)',
      'Vendor / Supplier Ledger',
      'Online & Offline Mode',
      'Installable App (PWA)',
      '80mm / 58mm Thermal Print',
      'English & Urdu RTL',
      '1st Month 100% Free',
    ],
    businesses: {
      badge: 'Multi-Business Ready',
      heading: 'Built for Any Shop — Not Just One Kind',
      sub: 'Add your own products, custom units (Pcs, Pack, Box, kg, Pair, Meter, Dozen), and exact rates. Your shop workspace adapts completely to your business.',
      tryDemo: 'Preview in Demo',
      startWith: 'Start Free',
    },
    demo: {
      badge: 'Interactive Preview',
      heading: 'Switch Shop Type & Try a Real Register Live',
      sub: 'Pick a business above — Mobile, Kiryana, Medical, Garments, Hardware, or Tuck Shop — then tap "+ Sell 1" to watch stock & net profit update instantly.',
      sales: "Today's Sales",
      cost: 'Total Cost',
      expenses: 'Expenses',
      netProfit: 'Real Net Profit',
      colItem: 'Product',
      colRate: 'Buy / Sell',
      colStock: 'Stock',
      colSold: 'Sold',
      colAction: 'Quick Sale',
      sellBtn: '+ Sell 1',
      reset: 'Reset Demo',
      outOfStock: 'Out',
      ctaNote: 'Works the exact same way with your own shop items — free for 30 full days.',
      ctaBtn: 'Create My Free Shop',
    },
    bento: {
      badge: 'Complete Shop Toolkit',
      heading: 'Every Module a Real Shopkeeper Needs',
      sub: 'Zero accounting jargon, zero clutter — fast enough for rush hours on mobile or laptop.',
      card1Tag: 'Smart Sale Entry',
      card1Title: 'Sell by Quantity, Direct Rupees, or Khata (Udhaar)',
      card1Desc: 'Customer buying 2 chargers, Rs. 500 of sugar, or taking items on udhaar? Choose the mode — stock, cash sale, udhaar khata, and profit calculate automatically.',
      card1ModeQty: 'By Qty',
      card1ModeAmt: 'By Amount',
      card1ModeKhata: 'Udhaar / Khata',
      card2Tag: 'Stock & Alerts',
      card2Title: 'Live Stock Value & Low-Stock Alerts',
      card2Desc: 'See total stock cost, total selling value, expected stock profit, and red/amber alerts before fast-selling items run out.',
      card3Tag: 'Khata / Customers',
      card3Title: 'Digital Customer Udhaar Khata',
      card3Desc: 'Track credit limits, opening balance, vasooli payments & auto-clear settled accounts with one-tap phone/WhatsApp popup.',
      card4Tag: 'Vendor Ledger',
      card4Title: 'Supplier & Wholesaler Bills',
      card4Desc: 'Keep every distributor purchase, payment, and remaining payable organized separately from customer khata.',
      card5Tag: 'Bilingual EN ↔ اردو',
      card5Title: 'Switch Language Anytime',
      card5Desc: 'Clean English and authentic RTL Urdu labels across your entire shop panel for owners and counter staff.',
      card6Tag: 'Reports, Charts & Thermal Print',
      card6Title: 'Sales Overview Charts & Instant 80mm / 58mm Thermal Receipts',
      card6Desc: 'Switch between This Week, This Month & This Year to compare sales vs. profit, inspect daily reports, or print crisp 80mm/58mm thermal receipts even offline. Every shop stays locked inside its own private PostgreSQL workspace.',
    },
    compare: {
      heading: 'Old Paper Notebook vs. onlinekhataapp',
      sub: 'Whatever you sell — phones, groceries, medicines, or clothes — close your day cleanly in minutes.',
      oldTitle: 'Old Paper Register',
      oldItems: [
        'Calculation mistakes and unclear daily profit',
        'Udhaar entries scattered across torn notebook pages',
        'No idea which item is running low until the shelf is empty',
        'Takes 30–60 minutes every night to add up sales & expenses',
      ],
      newTitle: 'With onlinekhataapp',
      newItems: [
        'Exact sales, cost, expenses & net profit calculated automatically',
        'Clean Customer Khata & Supplier Ledger in one organized place',
        'Live stock deduction, stock profit & low-stock alerts',
        'Close your entire day in under 3 minutes & print thermal receipts',
      ],
    },
    steps: {
      badge: 'Effortless Setup',
      heading: 'Up & Running for Your Shop in 3 Simple Steps',
      sub: 'Starts clean with zero unwanted clutter — add only the products your business actually sells.',
      items: [
        {
          num: '01',
          title: 'Register Your Shop Type',
          desc: 'Tap "Start 1 Month Free", enter your details, and pick your shop category (Mobile, Kiryana, Medical, Garments, etc.).',
        },
        {
          num: '02',
          title: 'Verified Activation',
          desc: 'Our Admin reviews and activates your shop so only trusted, verified store owners access the platform.',
        },
        {
          num: '03',
          title: 'Add Items & Track Profit',
          desc: 'Add your real products and rates, record cash or udhaar sales, and watch your daily profit live from phone or PC.',
        },
      ],
    },
    pricing: {
      badge: 'Honest Launch Pricing',
      heading: '1st Month Completely FREE, Then Very Affordable',
      sub: 'One simple flat price for any type of shop. Try 30 full days at Rs. 0 before paying anything.',
      plans: [
        {
          name: '1st Month Free Trial',
          tag: 'START HERE · FREE',
          price: 'Rs. 0',
          period: 'first 30 days',
          desc: 'Zero payment today. Full access to test everything inside your own real shop.',
          features: [
            'Custom products & units for any shop type',
            'Sell by quantity, rupee amount, or khata/udhaar',
            'Customer Khata & Vendor (Supplier) ledgers',
            'Online + Offline Mode (installable app with auto-sync)',
            'Live stock profit & low-stock alerts',
            'Bilingual English & Urdu (RTL) interface',
            'Sales charts & 80mm/58mm thermal receipt print',
          ],
          cta: 'Claim 1 Month Free',
          highlighted: true,
        },
        {
          name: 'Monthly Standard',
          tag: 'MOST POPULAR',
          price: 'Rs. 1,500',
          period: 'per month (after free month)',
          desc: 'Less than Rs. 50 a day — cheaper than a cup of tea for total peace of mind.',
          features: [
            'Everything inside the Free Month',
            'Unlimited products, purchases & daily sales',
            'Private isolated PostgreSQL cloud vault',
            'Works on Android, iPhone, Tablet & PC',
            'Priority Super Admin WhatsApp/Phone help',
          ],
          cta: 'Start Free, Pay Later',
          highlighted: false,
        },
        {
          name: 'Yearly Pro',
          tag: 'SAVE 2 MONTHS',
          price: 'Rs. 15,000',
          period: 'per year (Rs. 1,250 / mo)',
          desc: 'Best deal for growing retail stores — get 2 full months free every single year.',
          features: [
            'Everything in Monthly Standard',
            'Save Rs. 3,000 (2 months completely free)',
            'Dedicated shop setup & onboarding support',
            'Price locked for 12 full months',
            'Cash, Easypaisa, JazzCash or Bank billing',
          ],
          cta: 'Start 1 Month Free',
          highlighted: false,
        },
      ],
      paymentsLabel: 'Easy Local Payment After Free Month:',
      payments: ['Cash', 'Easypaisa', 'JazzCash', 'Bank Transfer'],
    },
    security: {
      badge: 'Privacy & Trust',
      heading: 'Your Business Numbers Stay 100% Yours',
      sub: 'No ads. No data selling. Enterprise-grade multi-tenant isolation built for every shopkeeper.',
      pillars: [
        {
          title: 'Verified Accounts Only',
          desc: 'Every newly registered shopkeeper is reviewed by Admin before activation.',
        },
        {
          title: 'Encrypted Passwords & Sessions',
          desc: 'Protected using bcrypt password hashing and HTTP-only signed JWT cookies.',
        },
        {
          title: 'Strict Tenant Isolation',
          desc: 'Every row in PostgreSQL is locked to your unique shop ID — zero cross-shop leakage.',
        },
        {
          title: 'Zero Ads, Zero Spam',
          desc: 'Clean, focused workspace built solely to help you manage and grow your business.',
        },
      ],
    },
    faq: {
      heading: 'Simple Answers to Common Questions',
      sub: 'Everything clear before you start your free month.',
      items: [
        {
          q: 'Is the first month really 100% free?',
          a: 'Yes! Your first 30 days are completely free with full access to all shop features. You only pay the affordable monthly plan (Rs. 1,500/month) if you decide to continue after the free month.',
        },
        {
          q: 'What happens to my shop data if I want to continue after 1 month?',
          a: 'Nothing is lost. All your products, stock, sales, purchases, and expense history stay safely stored and ready as soon as your plan is renewed.',
        },
        {
          q: 'Can I use it in Urdu on my mobile phone?',
          a: 'Yes! It works smoothly on Android, iPhone, tablets, and laptops, and you can switch between English and Urdu (with clean RTL text) in one click.',
        },
        {
          q: 'Can other shopkeepers see my prices or daily sales?',
          a: 'Never. Every shop runs inside a completely isolated database workspace. Only your login (and Super Admin support when needed) can access your register.',
        },
        {
          q: 'Can I use it offline without internet?',
          a: 'Yes! Install onlinekhataapp once on your phone or laptop (via the Install App button). After your first online login, your shop panel works completely offline — add, edit, or delete products, record sales, expenses, reports, and print thermal receipts with zero internet. As soon as Wi-Fi or mobile data reconnects, everything auto-syncs safely to the cloud.',
        },
        {
          q: 'How can I pay after the free month ends?',
          a: 'Renewal is simple and local-friendly via Cash, Easypaisa, JazzCash, or Bank Transfer.',
        },
      ],
    },
    finalCta: {
      title: 'Mobile, Kiryana, Medical, Garments — Run Your Shop Smarter.',
      sub: 'Start your 1st full month at Rs. 0 today. Add your own products, track daily profit, khata & suppliers in English or Urdu.',
      btn: 'Start My 1 Month Free',
      loginLink: 'Already have an account? Sign In',
    },
    footer: {
      tagline: 'Trusted bilingual daily hisab, digital khata & stock management system for every type of retail shop in Pakistan.',
      colProduct: 'Product',
      colAccount: 'Account',
      colResources: 'Discovery',
      rights: 'All rights reserved.',
    },
  },
  ur: {
    nav: {
      shops: 'دکانوں کی اقسام',
      demo: 'لائیو ڈیمو',
      features: 'خصوصیات',
      pricing: 'قیمت اور آفر',
      faq: 'سوالات',
      signIn: 'لاگ ان',
      startFree: '1 مہینہ فری شروع کریں',
    },
    hero: {
      badge: 'پہلا مہینہ 100% فری · ہر قسم کی دکان کے لیے',
      titleStart: 'پاکستان کی',
      titleAccent: 'ہر دکان کے لیے',
      titleEnd: 'ایک آسان حساب ایپ۔',
      sub: 'موبائل شاپ، کریانہ اسٹور، میڈیکل اسٹور، گارمنٹس، ہارڈویئر، ٹک شاپ یا کوئی بھی کاروبار — روزانہ سیل، اسٹاک منافع، کسٹمر ادھار کھاتہ اور سپلائر بل آسان اردو اور انگریزی میں سنبھالیں۔',
      switcherLabel: 'اپنی دکان کی قسم منتخب کر کے دیکھیں:',
      ctaPrimary: '1 مہینہ بالکل فری شروع کریں',
      ctaSecondary: 'لائیو ڈیمو آزمائیں',
      floatProfitLabel: 'آج کا خالص منافع',
      metrics: [
        { value: 'ہر دکان', label: 'موبائل، کریانہ، میڈیکل و دیگر' },
        { value: 'Rs. 0', label: 'پہلے 30 دن بالکل فری' },
        { value: 'اردو + EN', label: 'ایک کلک میں زبان بدلیں' },
        { value: '100%', label: 'محفوظ اور الگ دکان ڈیٹا' },
      ],
    },
    marquee: [
      'موبائل اور اسیسریز شاپ',
      'کریانہ اور جنرل اسٹور',
      'میڈیکل اسٹور اور فارمیسی',
      'گارمنٹس اور جوتے',
      'ہارڈویئر اور پینٹ اسٹور',
      'الیکٹرانکس اور اپلائنسز',
      'ٹک شاپ اور بیکری',
      'کسٹمر ادھار کھاتہ',
      'سپلائر / وینڈر لیجر',
      'آن لائن اور آف لائن موڈ',
      'ایپ انسٹال کریں (PWA)',
      'تھرمل رسید پرنٹ',
      'اردو اور انگریزی RTL',
      'پہلا مہینہ 100% فری',
    ],
    businesses: {
      badge: 'ہر کاروبار کے لیے تیار',
      heading: 'صرف ایک نہیں — ہر قسم کی دکان کے لیے بنایا گیا',
      sub: 'اپنے آئٹمز، یونٹ (عدد، پیک، باکس، کلو، جوڑا، میٹر، درجن) اور ریٹ خود شامل کریں۔ آپ کا ڈیش بورڈ آپ کے کاروبار کے مطابق کام کرتا ہے۔',
      tryDemo: 'ڈیمو میں دیکھیں',
      startWith: 'فری شروع کریں',
    },
    demo: {
      badge: 'لائیو انٹرایکٹو ڈیمو',
      heading: 'اپنی دکان کی قسم چنیں اور لائیو رجسٹر آزمائیں',
      sub: 'اوپر سے موبائل، کریانہ، میڈیکل، گارمنٹس، ہارڈویئر یا ٹک شاپ منتخب کریں — پھر "+ فروخت 1" دبائیں اور اسٹاک و منافع فوراً دیکھیں۔',
      sales: 'آج کی سیل',
      cost: 'کل لاگت',
      expenses: 'اخراجات',
      netProfit: 'اصل خالص منافع',
      colItem: 'آئٹم',
      colRate: 'خرید / فروخت',
      colStock: 'اسٹاک',
      colSold: 'فروخت',
      colAction: 'فوری سیل',
      sellBtn: '+ فروخت 1',
      reset: 'ڈیمو ری سیٹ',
      outOfStock: 'ختم',
      ctaNote: 'بالکل اسی طرح آپ کے اپنے آئٹمز پر چلتا ہے — پہلا پورا مہینہ بالکل فری۔',
      ctaBtn: 'میری فری شاپ بنائیں',
    },
    bento: {
      badge: 'مکمل شاپ ٹول کٹ',
      heading: 'ہر فیچر حقیقی دکانداری کے لیے بنایا گیا ہے',
      sub: 'کوئی مشکل اکاؤنٹنگ نہیں — رش کے وقت بھی موبائل یا لیپ ٹاپ پر نہایت تیز اور آسان۔',
      card1Tag: 'اسمارٹ سیل انٹری',
      card1Title: 'مقدار، سیدھی رقم یا کھاتہ / ادھار سے فروخت',
      card1Desc: 'گاہک 2 چارجر لے، Rs. 500 کی چینی مانگے یا ادھار لکھوائے — اسٹاک، کیش سیل، کھاتہ اور منافع خودکار اپ ڈیٹ ہوتا ہے۔',
      card1ModeQty: 'مقدار سے',
      card1ModeAmt: 'رقم سے',
      card1ModeKhata: 'ادھار / کھاتہ',
      card2Tag: 'اسٹاک اور الرٹ',
      card2Title: 'لائیو اسٹاک ویلیو اور کم اسٹاک الرٹ',
      card2Desc: 'پورے اسٹاک کی لاگت، سیل ویلیو، متوقع منافع اور چیزیں ختم ہونے سے پہلے واضح الرٹ دیکھیں۔',
      card3Tag: 'کسٹمر کھاتہ',
      card3Title: 'ڈیجیٹل کسٹمر ادھار کھاتہ',
      card3Desc: 'کریڈٹ لیمٹ، وصولی، آٹو کلیئر کھاتہ اور ایک کلک میں کال / واٹس ایپ پاپ اپ۔',
      card4Tag: 'سپلائر لیجر',
      card4Title: 'وینڈر اور ہول سیلر بلز',
      card4Desc: 'ہر ڈسٹری بیوٹر کی خریداری، ادائیگی اور بقایا رقم کسٹمر کھاتے سے الگ محفوظ رکھیں۔',
      card5Tag: 'دو زبانیں EN ↔ اردو',
      card5Title: 'جب چاہیں زبان بدلیں',
      card5Desc: 'مالک اور عملے دونوں کے لیے صاف اردو RTL فونٹ اور انگریزی موڈ پورے سسٹم میں۔',
      card6Tag: 'چارٹس، رپورٹس اور تھرمل پرنٹ',
      card6Title: 'سیلز گراف اور فوری 80mm / 58mm تھرمل رسید پرنٹ',
      card6Desc: 'ہفتہ، مہینہ اور سال کے سیل بمقابلہ منافع چارٹس دیکھیں، روزانہ رپورٹس چیک کریں یا آف لائن بھی صاف تھرمل رسید پرنٹ کریں۔ ہر دکان کا ڈیٹا الگ محفوظ رہتا ہے۔',
    },
    compare: {
      heading: 'پرانا کاغذی رجسٹر بمقابلہ onlinekhataapp',
      sub: 'چاہے موبائل بیچیں، راشن، دوائیاں یا کپڑے — دن کا حساب منٹوں میں مکمل کریں۔',
      oldTitle: 'پرانا کاغذی رجسٹر',
      oldItems: [
        'جمع تفریق کی غلطیاں اور اصل منافع کا اندازہ نہیں',
        'ادھار کی انٹریاں پھٹے ہوئے صفحات میں بکھری ہوئی',
        'مال ختم ہونے تک اسٹاک کا صحیح پتا نہیں چلتا',
        'ہر رات حساب بند کرنے میں 30 سے 60 منٹ ضائع',
      ],
      newTitle: 'onlinekhataapp کے ساتھ',
      newItems: [
        'سیل، لاگت، اخراجات اور خالص منافع خودکار درست حساب',
        'منظم کسٹمر کھاتہ اور سپلائر لیجر ایک ہی جگہ',
        'لائیو اسٹاک کٹوتی، اسٹاک منافع اور لو اسٹاک الرٹ',
        'صرف 3 منٹ میں دن کا حساب بند اور تھرمل رسید پرنٹ تیار',
      ],
    },
    steps: {
      badge: 'نہایت آسان آغاز',
      heading: 'صرف 3 آسان مراحل میں اپنی دکان شروع کریں',
      sub: 'کوئی فالتو آئٹمز نہیں — صرف وہی پروڈکٹس شامل کریں جو آپ کی دکان میں بکتی ہیں۔',
      items: [
        {
          num: '01',
          title: 'اپنی دکان کی قسم رجسٹر کریں',
          desc: 'اوپر بٹن دبائیں، اپنی تفصیل لکھیں اور کیٹیگری منتخب کریں (موبائل، کریانہ، میڈیکل، گارمنٹس وغیرہ)۔',
        },
        {
          num: '02',
          title: 'تصدیق شدہ ایکٹیویشن',
          desc: 'ہمارا ایڈمن اکاؤنٹ چیک کر کے آپ کا محفوظ شاپ پورٹل آن کر دیتا ہے۔',
        },
        {
          num: '03',
          title: 'آئٹمز ڈالیں اور منافع دیکھیں',
          desc: 'اپنے آئٹمز اور ریٹ شامل کریں، کیش یا ادھار سیل درج کریں اور روزانہ کی اصل بچت دیکھیں۔',
        },
      ],
    },
    pricing: {
      badge: 'شفاف لانچ قیمت',
      heading: 'پہلا مہینہ بالکل فری، پھر انتہائی مناسب ماہانہ قیمت',
      sub: 'ہر قسم کی دکان کے لیے ایک ہی سیدھا اور سستا پلان۔ پہلے 30 دن Rs. 0 میں آزمائیں۔',
      plans: [
        {
          name: 'پہلا مہینہ فری ٹرائل',
          tag: 'یہاں سے شروع کریں · فری',
          price: 'Rs. 0',
          period: 'پہلے 30 دن',
          desc: 'آج کوئی ادائیگی نہیں۔ اپنی اصل دکان پر تمام فیچرز مکمل طور پر آزمائیں۔',
          features: [
            'ہر دکان کے لیے اپنے پروڈکٹس اور یونٹ',
            'مقدار، رقم یا کھاتہ / ادھار سے فروخت',
            'کسٹمر کھاتہ اور سپلائر (وینڈر) لیجر',
            'آن لائن اور آف لائن موڈ (خودکار کلاؤڈ سنک کے ساتھ)',
            'لائیو اسٹاک منافع اور کم اسٹاک الرٹ',
            'اردو اور انگریزی (RTL) دونوں زبانیں',
            'سیلز چارٹس اور تھرمل رسید پرنٹ',
          ],
          cta: '1 مہینہ فری حاصل کریں',
          highlighted: true,
        },
        {
          name: 'ماہانہ اسٹینڈرڈ',
          tag: 'سب سے مقبول',
          price: 'Rs. 1,500',
          period: 'ماہانہ (فری مہینے کے بعد)',
          desc: 'روزانہ Rs. 50 سے بھی کم — ایک کپ چائے سے سستا اور مکمل سکون۔',
          features: [
            'فری مہینے کے تمام فیچرز شامل',
            'لامحدود آئٹمز، خریداری اور روزانہ سیل',
            'محفوظ اور الگ کلاؤڈ اسٹوریج',
            'Android، iPhone، ٹیبلیٹ اور پی سی پر چلتا ہے',
            'ترجیحی ایڈمن سپورٹ',
          ],
          cta: 'پہلے فری شروع کریں',
          highlighted: false,
        },
        {
          name: 'سالانہ پرو پلان',
          tag: '2 مہینے فری بچت',
          price: 'Rs. 15,000',
          period: 'سالانہ (Rs. 1,250 / ماہ)',
          desc: 'بڑھتی ہوئی دکانوں کے لیے بہترین پیکج — ہر سال 2 مہینے بالکل فری۔',
          features: [
            'ماہانہ پلان کے تمام فیچرز شامل',
            'Rs. 3,000 کی بچت (2 مہینے مکمل فری)',
            'مکمل دکان سیٹ اپ اور آن بورڈنگ مدد',
            'پورے سال کے لیے فکس قیمت',
            'کیش، EasyPaisa، JazzCash یا بینک ادائیگی',
          ],
          cta: '1 مہینہ فری شروع کریں',
          highlighted: false,
        },
      ],
      paymentsLabel: 'فری مہینے کے بعد آسان ادائیگی:',
      payments: ['کیش', 'EasyPaisa', 'JazzCash', 'بینک ٹرانسفر'],
    },
    security: {
      badge: 'پرائیویسی اور بھروسہ',
      heading: 'آپ کے کاروبار کا ریکارڈ 100% صرف آپ کا ہے',
      sub: 'نہ کوئی اشتہار، نہ ڈیٹا فروخت — ہر دکاندار کے لیے محفوظ ملٹی شاپ سسٹم۔',
      pillars: [
        {
          title: 'صرف تصدیق شدہ اکاؤنٹس',
          desc: 'ہر نئی رجسٹریشن ایکٹیویشن سے پہلے ایڈمن چیک کرتا ہے۔',
        },
        {
          title: 'انکرپٹڈ پاسورڈ اور سیشن',
          desc: 'مضبوط bcrypt انکرپشن اور محفوظ HTTP-only لاگ ان سیشن۔',
        },
        {
          title: 'مکمل الگ ڈیٹا بیس',
          desc: 'ہر دکان کا ڈیٹا منفرد shop ID کے تحت الگ اور مقفل رہتا ہے۔',
        },
        {
          title: 'کوئی اشتہار نہیں',
          desc: 'صاف ستھرا ورک اسپیس جو صرف آپ کے کاروبار کو بہتر بنانے کے لیے بنا ہے۔',
        },
      ],
    },
    faq: {
      heading: 'عام سوالات کے آسان جوابات',
      sub: 'فری مہینہ شروع کرنے سے پہلے تمام باتیں واضح۔',
      items: [
        {
          q: 'Is the first month really 100% free?',
          a: 'Yes! Your first 30 days are completely free with full access to all shop features. You only pay the affordable monthly plan (Rs. 1,500/month) if you decide to continue after the free month.',
        },
        {
          q: 'What happens to my shop data if I want to continue after 1 month?',
          a: 'Nothing is lost. All your products, stock, sales, purchases, and expense history stay safely stored and ready as soon as your plan is renewed.',
        },
        {
          q: 'Can I use it in Urdu on my mobile phone?',
          a: 'Yes! It works smoothly on Android, iPhone, tablets, and laptops, and you can switch between English and Urdu (with clean RTL text) in one click.',
        },
        {
          q: 'Can other shopkeepers see my prices or daily sales?',
          a: 'Never. Every shop runs inside a completely isolated database workspace. Only your login (and Super Admin support when needed) can access your register.',
        },
        {
          q: 'Can I use it offline without internet?',
          a: 'Yes! Install onlinekhataapp once on your phone or laptop (via the Install App button). After your first online login, your shop panel works completely offline — add, edit, or delete products, record sales, expenses, reports, and print thermal receipts with zero internet. As soon as Wi-Fi or mobile data reconnects, everything auto-syncs safely to the cloud.',
        },
        {
          q: 'How can I pay after the free month ends?',
          a: 'Renewal is simple and local-friendly via Cash, Easypaisa, JazzCash, or Bank Transfer.',
        },
      ],
    },
    finalCta: {
      title: 'موبائل، کریانہ، میڈیکل یا گارمنٹس — اپنی دکان اسمارٹ بنائیں۔',
      sub: 'آج ہی پورا 1 مہینہ Rs. 0 میں شروع کریں۔ اپنے آئٹمز شامل کریں اور اردو یا انگریزی میں سیل، کھاتہ اور منافع دیکھیں۔',
      btn: 'میرا 1 مہینہ فری شروع کریں',
      loginLink: 'پہلے سے اکاؤنٹ موجود ہے؟ لاگ ان کریں',
    },
    footer: {
      tagline: 'پاکستان کی ہر قسم کی ریٹیل دکان کے لیے قابلِ اعتماد اردو اور انگریزی روزانہ حساب، کھاتہ اور اسٹاک سسٹم۔',
      colProduct: 'پروڈکٹ',
      colAccount: 'اکاؤنٹ',
      colResources: 'لنکس',
      rights: 'تمام حقوق محفوظ ہیں۔',
    },
  },
} as const;

const UR_FAQ_DISPLAY = [
  {
    q: 'کیا پہلا مہینہ واقعی بالکل فری ہے؟',
    a: 'جی ہاں! پہلے پورے 30 دن بالکل فری ہیں اور تمام فیچرز مکمل کھلے ہوں گے۔ اگر پسند آئے تو ہی بعد میں انتہائی مناسب ماہانہ پلان (Rs. 1,500/ماہ) ادا کریں۔',
  },
  {
    q: '1 مہینے بعد میرے ڈیٹا کا کیا ہوگا؟',
    a: 'کچھ بھی ضائع نہیں ہوگا۔ آپ کے تمام آئٹمز، اسٹاک، سیل اور اخراجات محفوظ رہیں گے اور پلان جاری رکھتے ہی وہیں سے چلیں گے۔',
  },
  {
    q: 'کیا موبائل پر اردو میں چلا سکتے ہیں؟',
    a: 'جی ہاں! یہ Android، iPhone، ٹیبلیٹ اور لیپ ٹاپ پر بہترین چلتا ہے اور ایک کلک میں اردو یا انگریزی بدلی جا سکتی ہے۔',
  },
  {
    q: 'کیا کوئی اور دکاندار میرا ریٹ یا سیل دیکھ سکتا ہے؟',
    a: 'بالکل نہیں۔ ہر دکان کا ڈیٹا مکمل طور پر الگ اور پرائیویٹ ہوتا ہے۔ صرف آپ اپنے لاگ ان سے دیکھ سکتے ہیں۔',
  },
  {
    q: 'کیا انٹرنیٹ نہ ہو تب بھی آف لائن چل سکتا ہے؟',
    a: 'جی ہاں! بس ایک بار اپنے موبائل یا لیپ ٹاپ میں Install App بٹن سے ایپ انسٹال کریں۔ پہلی لاگ ان کے بعد انٹرنیٹ بند ہونے پر بھی آئٹمز شامل، تبدیل، حذف، فروخت، اخراجات، رپورٹس اور تھرمل رسید پرنٹ سب آف لائن چلے گا۔ جیسے ہی نیٹ واپس آئے گا، تمام ڈیٹا خودکار کلاؤڈ پر سنک ہو جائے گا۔',
  },
  {
    q: 'فری مہینے کے بعد ادائیگی کیسے ہوگی؟',
    a: 'ادائیگی بہت آسان ہے: کیش، EasyPaisa، JazzCash یا بینک ٹرانسفر کے ذریعے۔',
  },
];

export function LandingClient() {
  const [lang, setLang] = useState<Lang>('en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activePresetKey, setActivePresetKey] = useState<ShopPresetKey>('mobile');
  const [demoItems, setDemoItems] = useState<DemoItem[]>(SHOP_PRESETS.mobile.items);
  const [demoExpenses, setDemoExpenses] = useState<number>(SHOP_PRESETS.mobile.defaultExpense);
  const [pulseKey, setPulseKey] = useState(0);
  const [entryMode, setEntryMode] = useState<'qty' | 'amt' | 'khata'>('qty');
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activePreset = SHOP_PRESETS[activePresetKey];

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') {
      setLang(saved);
    }
    setCurrentYear(new Date().getFullYear());
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const elements = Array.from(root.querySelectorAll('.landing-reveal'));
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [lang]);

  function switchLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  function selectShopPreset(key: ShopPresetKey, scrollToDemo = false) {
    const next = SHOP_PRESETS[key];
    setActivePresetKey(key);
    setDemoItems(next.items.map((item) => ({ ...item })));
    setDemoExpenses(next.defaultExpense);
    setPulseKey((k) => k + 1);
    if (scrollToDemo) {
      document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function sellOne(id: string) {
    setDemoItems((prev) =>
      prev.map((item) =>
        item.id === id && item.stock > 0
          ? { ...item, stock: item.stock - 1, sold: item.sold + 1 }
          : item
      )
    );
    setPulseKey((k) => k + 1);
  }

  function addExpense() {
    setDemoExpenses((e) => e + activePreset.expenseAmt);
    setPulseKey((k) => k + 1);
  }

  function resetDemo() {
    setDemoItems(activePreset.items.map((item) => ({ ...item })));
    setDemoExpenses(activePreset.defaultExpense);
    setPulseKey((k) => k + 1);
  }

  const demoSales = demoItems.reduce((sum, i) => sum + i.sold * i.sell, 0);
  const demoCost = demoItems.reduce((sum, i) => sum + i.sold * i.cost, 0);
  const demoNetProfit = demoSales - demoCost - demoExpenses;

  const isUr = lang === 'ur';
  const t = COPY[lang];
  const faqItems = isUr ? UR_FAQ_DISPLAY : t.faq.items;

  const navLinks = [
    { href: '#businesses', label: t.nav.shops },
    { href: '#demo', label: t.nav.demo },
    { href: '#features', label: t.nav.features },
    { href: '#pricing', label: t.nav.pricing },
    { href: '#faq', label: t.nav.faq },
  ];

  const registerHref = `/register?category=${encodeURIComponent(activePreset.categoryValue)}`;

  return (
    <div
      ref={containerRef}
      className="min-h-[100dvh] w-full overflow-x-clip bg-[#f5f5ee] text-[#10201d]"
      dir={isUr ? 'rtl' : 'ltr'}
    >
      {/* SOLID RESPONSIVE NAVBAR */}
      <header className="sticky top-0 z-50 bg-white border-b border-[#e4e6dc] shadow-[0_4px_20px_-14px_rgba(16,42,38,0.2)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="shrink-0"
            aria-label="onlinekhataapp Home"
          >
            <HisabLogo size="sm" tone="dark" />
          </Link>

          <nav
            aria-label="Primary"
            className={`hidden lg:flex items-center gap-1 rounded-full bg-[#f4f5ed] border border-[#e3e5da] p-1 ${
              isUr ? 'font-urdu text-sm' : 'text-[13px]'
            }`}
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3.5 py-1.5 rounded-full font-bold text-[#334643] hover:text-[#0f6960] hover:bg-white transition"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-full bg-[#f1f2ea] border border-[#dfe2d5] p-0.5">
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                  lang === 'en'
                    ? 'bg-[#0f6960] text-white shadow-xs'
                    : 'text-[#334643] hover:text-[#0f6960]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLang('ur')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-urdu cursor-pointer transition ${
                  lang === 'ur'
                    ? 'bg-[#0f6960] text-white shadow-xs'
                    : 'text-[#334643] hover:text-[#0f6960]'
                }`}
              >
                اردو
              </button>
            </div>

            <Link
              href="/login"
              className={`px-4 py-2 rounded-full border border-[#dfe2d5] bg-white hover:bg-[#f4f5ed] text-xs font-extrabold text-[#10201d] transition ${
                isUr ? 'font-urdu text-[13px]' : ''
              }`}
            >
              {t.nav.signIn}
            </Link>

            <Link
              href={registerHref}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] text-xs font-extrabold shadow-[0_8px_18px_-8px_rgba(230,165,12,0.8)] transition ${
                isUr ? 'font-urdu text-[13px]' : ''
              }`}
            >
              <span>{t.nav.startFree}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-full bg-[#f1f2ea] border border-[#dfe2d5] p-0.5">
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={`px-2 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition ${
                  lang === 'en' ? 'bg-[#0f6960] text-white' : 'text-[#334643]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLang('ur')}
                className={`px-2 py-1 rounded-full text-[10.5px] font-bold font-urdu cursor-pointer transition ${
                  lang === 'ur' ? 'bg-[#0f6960] text-white' : 'text-[#334643]'
                }`}
              >
                اردو
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="w-10 h-10 rounded-xl bg-[#f4f5ed] hover:bg-[#e8eae0] border border-[#dfe2d5] flex items-center justify-center text-[#10201d] cursor-pointer transition"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full bg-gradient-to-r from-[#0f6960] via-[#159386] to-[#ffce44] transition-[width] duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden landing-drawer-in bg-white border-t border-[#e4e6dc] shadow-[0_24px_48px_-20px_rgba(16,42,38,0.28)]">
            <div className="px-4 py-4 space-y-1.5">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold text-[#142220] hover:bg-[#f4f5ed] transition ${
                    isUr ? 'font-urdu text-base' : ''
                  }`}
                >
                  <span>{link.label}</span>
                  <ArrowRight className={`w-4 h-4 text-[#0f6960] ${isUr ? 'rotate-180' : ''}`} />
                </a>
              ))}

              <div className="pt-3 mt-2 border-t border-[#eaebe2] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full py-3 px-4 rounded-2xl border border-[#dfe2d5] bg-[#f4f5ed] text-[#10201d] text-sm font-extrabold text-center ${
                    isUr ? 'font-urdu text-base' : ''
                  }`}
                >
                  {t.nav.signIn}
                </Link>
                <Link
                  href={registerHref}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full py-3 px-4 rounded-2xl bg-[#ffce44] text-[#142220] text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm ${
                    isUr ? 'font-urdu text-base' : ''
                  }`}
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>{t.nav.startFree}</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* HERO — MULTI-BUSINESS RETAIL COMMAND STAGE */}
        <section className="relative bg-[#fbfbf7] landing-grid-bg border-b border-[#e4e6dc] overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[360px] rounded-full bg-[#ffce44]/14 blur-[90px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-[440px] h-[340px] rounded-full bg-[#0f6960]/10 blur-[100px]"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-11 lg:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* LEFT: UNIVERSAL SHOP COPY + LIVE BUSINESS SWITCHER */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-start">
              <div className="hero-enter inline-flex items-center gap-2 rounded-full bg-white border border-[#d6e4e0] px-3.5 py-1.5 shadow-[0_6px_20px_-12px_rgba(15,105,96,0.3)]">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#0f6960] text-[#ffce44]">
                  <BadgeCheck className="w-3.5 h-3.5" />
                </span>
                <span className={`text-[11.5px] sm:text-xs font-extrabold text-[#0f2420] ${isUr ? 'font-urdu text-[13px]' : ''}`}>
                  {t.hero.badge}
                </span>
              </div>

              <h1
                className={`hero-enter hero-enter-1 font-extrabold text-[#0d1f1c] ${
                  isUr
                    ? 'font-urdu text-3xl sm:text-[2.65rem] lg:text-[3rem] leading-[1.45]'
                    : 'text-[2.2rem] sm:text-[3.1rem] lg:text-[3.45rem] xl:text-[3.7rem] leading-[1.04] tracking-[-0.04em]'
                }`}
              >
                {t.hero.titleStart}{' '}
                <span className="relative inline-block text-[#0f6960]">
                  <span className="relative z-10">{t.hero.titleAccent}</span>
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0.5 sm:bottom-1 h-2.5 sm:h-3 bg-[#ffce44]/85 -z-0 rounded-sm"
                  />
                </span>{' '}
                {t.hero.titleEnd}
              </h1>

              <p
                className={`hero-enter hero-enter-2 text-[#465955] max-w-xl mx-auto lg:mx-0 leading-relaxed ${
                  isUr ? 'font-urdu text-sm sm:text-[17px]' : 'text-sm sm:text-[16px]'
                }`}
              >
                {t.hero.sub}
              </p>

              {/* INTERACTIVE SHOP-TYPE PILLS */}
              <div className="hero-enter hero-enter-2 space-y-2">
                <div className={`text-[11px] font-bold uppercase tracking-wider text-[#556965] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                  {t.hero.switcherLabel}
                </div>
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                  {PRESET_ORDER.map((key) => {
                    const preset = SHOP_PRESETS[key];
                    const active = key === activePresetKey;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => selectShopPreset(key)}
                        className={`px-3 py-1.5 rounded-full text-xs font-extrabold cursor-pointer transition border ${
                          active
                            ? 'bg-[#0f6960] text-white border-[#0f6960] shadow-[0_8px_18px_-10px_rgba(15,105,96,0.75)]'
                            : 'bg-white text-[#2f423f] border-[#dfe2d5] hover:border-[#0f6960] hover:text-[#0f6960]'
                        } ${isUr ? 'font-urdu text-[13px]' : ''}`}
                      >
                        {isUr ? preset.labelUr : preset.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DUAL CTAs */}
              <div className="hero-enter hero-enter-3 space-y-3 pt-1">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                  <Link
                    href={registerHref}
                    className={`group px-7 py-4 rounded-2xl bg-[#0f6960] hover:bg-[#0b524b] active:scale-[0.985] text-white text-sm sm:text-[15px] font-extrabold shadow-[0_18px_36px_-14px_rgba(15,105,96,0.62)] transition inline-flex items-center justify-center gap-2.5 ${
                      isUr ? 'font-urdu text-base' : ''
                    }`}
                  >
                    <span className="w-6 h-6 rounded-lg bg-[#ffce44] text-[#0f201d] flex items-center justify-center shrink-0">
                      <Gift className="w-3.5 h-3.5" />
                    </span>
                    <span>{t.hero.ctaPrimary}</span>
                    <ArrowRight
                      className={`w-4 h-4 text-[#ffce44] transition-transform group-hover:translate-x-0.5 ${
                        isUr ? 'rotate-180 group-hover:-translate-x-0.5' : ''
                      }`}
                    />
                  </Link>

                  <a
                    href="#demo"
                    className={`group px-6 py-4 rounded-2xl bg-white hover:bg-[#f2f4eb] border-2 border-[#dfe3d6] text-[#10201d] text-sm sm:text-[15px] font-extrabold shadow-xs transition inline-flex items-center justify-center gap-2 ${
                      isUr ? 'font-urdu text-base' : ''
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-[#ffce44]/25 text-[#0f6960] flex items-center justify-center shrink-0">
                      <Play className="w-3 h-3 fill-current" />
                    </span>
                    <span>{t.hero.ctaSecondary}</span>
                  </a>
                </div>

                <div className={`flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5 text-[11.5px] font-bold text-[#4d615d] ${isUr ? 'font-urdu text-xs' : ''}`}>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0f6960]" />
                    <span>{isUr ? 'آج Rs. 0' : 'Rs. 0 today'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0f6960]" />
                    <span>{isUr ? '2 منٹ میں سیٹ اپ' : '2-min setup'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0f6960]" />
                    <span>{isUr ? 'آن لائن + آف لائن' : 'Online + Offline Ready'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0f6960]" />
                    <span>{isUr ? 'بعد میں صرف Rs. 1,500/ماہ' : 'Rs. 1,500/mo after'}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT: LIVE PREVIEW STAGE THAT ADAPTS TO SELECTED SHOP TYPE */}
            <div className="hero-enter hero-enter-2 lg:col-span-6 relative pb-10 sm:pb-8 lg:pl-4">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -inset-2.5 lg:left-2 lg:right-2 lg:-top-2 lg:bottom-4 rounded-[36px] bg-gradient-to-br from-[#e7efe9] via-[#f2f1e4] to-[#e2ebe7] border border-[#dce4de]"
              />

              <div className="relative rounded-[28px] overflow-hidden border-2 border-white shadow-[0_32px_70px_-28px_rgba(15,45,40,0.36)] bg-[#eef0e6]">
                <img
                  src="/landing-shop-bg.jpg"
                  alt="Modern retail shop counter powered by onlinekhataapp for mobile, kiryana, medical, garments and general stores"
                  className="w-full h-[270px] sm:h-[360px] lg:h-[420px] object-cover object-center"
                />
                <div className="absolute top-3.5 left-3.5 bg-white border border-[#e3e5da] rounded-full px-3 py-1.5 shadow-md flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                  </span>
                  <span className={`text-[11px] font-extrabold text-[#10201d] ${isUr ? 'font-urdu text-xs' : ''}`}>
                    {isUr ? activePreset.labelUr : activePreset.labelEn} · {isUr ? 'لائیو' : 'Live'}
                  </span>
                </div>
              </div>

              {/* Dynamic Floating Sale Toast */}
              <div
                key={`toast-${activePresetKey}`}
                className="landing-float-b hidden sm:flex absolute -top-4 right-2 lg:-right-2 z-20 bg-white border border-[#dfe4d9] rounded-2xl px-3.5 py-2.5 shadow-[0_18px_40px_-14px_rgba(15,45,40,0.28)] items-center gap-2.5"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="leading-tight">
                  <div className={`text-xs font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? activePreset.heroToastUr : activePreset.heroToastEn}
                  </div>
                  <div className={`text-[11px] font-bold text-emerald-700 mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                    {isUr ? activePreset.heroToastProfitUr : activePreset.heroToastProfitEn}
                  </div>
                </div>
              </div>

              {/* Dynamic Bottom-Left Closing Profit Card */}
              <div
                key={`card-${activePresetKey}`}
                className="landing-float-a absolute -bottom-1 left-2 sm:-left-3 lg:-left-1 z-20 bg-[#0f6960] text-white border border-[#ffce44]/65 rounded-2xl p-4 shadow-[0_26px_54px_-16px_rgba(12,68,62,0.58)] w-[250px] sm:w-[292px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10.5px] font-bold uppercase tracking-wider text-[#ffce44] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                    {t.hero.floatProfitLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold text-white" dir="ltr">
                    <TrendingUp className="w-3 h-3 text-[#ffce44]" />
                    {activePreset.heroGrowth}
                  </span>
                </div>
                <div className="text-2xl sm:text-[1.7rem] font-extrabold tracking-tight mt-1" dir="ltr">
                  {activePreset.heroProfit}
                </div>

                <svg viewBox="0 0 240 36" className="w-full h-8 mt-1.5" aria-hidden="true">
                  <defs>
                    <linearGradient id="heroCurveFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ffce44" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#ffce44" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M2 30 L40 24 L82 26 L122 16 L160 19 L198 9 L236 4 L236 36 L2 36 Z"
                    fill="url(#heroCurveFill)"
                  />
                  <path
                    d="M2 30 L40 24 L82 26 L122 16 L160 19 L198 9 L236 4"
                    fill="none"
                    stroke="#ffce44"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="236" cy="4" r="4" fill="#ffffff" stroke="#ffce44" strokeWidth="2.2" />
                </svg>

                <div className="grid grid-cols-3 gap-1.5 pt-2.5 mt-1 border-t border-white/15 text-center" dir="ltr">
                  <div>
                    <div className="text-[9.5px] text-white/70 font-semibold">Sales</div>
                    <div className="text-[11px] font-extrabold text-white font-mono">{activePreset.heroSales}</div>
                  </div>
                  <div className="border-x border-white/15">
                    <div className="text-[9.5px] text-white/70 font-semibold">Cost</div>
                    <div className="text-[11px] font-extrabold text-white font-mono">{activePreset.heroCost}</div>
                  </div>
                  <div>
                    <div className="text-[9.5px] text-white/70 font-semibold">Exp</div>
                    <div className="text-[11px] font-extrabold text-[#ffce44] font-mono">{activePreset.heroExp}</div>
                  </div>
                </div>
              </div>

              {/* Rotating Trust Seal */}
              <div
                aria-hidden="true"
                className="hidden sm:flex absolute -bottom-3 right-3 lg:right-4 z-20 w-24 h-24 rounded-full bg-[#ffce44] border-[3px] border-white shadow-[0_14px_30px_-10px_rgba(20,34,32,0.35)] items-center justify-center"
              >
                <svg viewBox="0 0 100 100" className="w-20 h-20 landing-spin-slow">
                  <defs>
                    <path
                      id="sealCircle"
                      d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                    />
                  </defs>
                  <text fill="#10201d" fontSize="10.2" fontWeight="800" letterSpacing="2.2">
                    <textPath href="#sealCircle">
                      30 DAYS FREE • ALL SHOPS •
                    </textPath>
                  </text>
                </svg>
                <span className="absolute inset-0 flex flex-col items-center justify-center text-[#10201d] leading-none">
                  <span className="text-sm font-extrabold">Rs.0</span>
                  <span className="text-[8.5px] font-extrabold uppercase tracking-wider mt-0.5">
                    1st Mo
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {t.hero.metrics.map((m, i) => (
                <div
                  key={m.label}
                  className={`landing-reveal landing-delay-${i} rounded-2xl bg-white border border-[#e3e5da] px-4 py-4 sm:px-5 shadow-[0_8px_22px_-16px_rgba(15,45,40,0.18)] text-center sm:text-start`}
                >
                  <div className={`text-2xl sm:text-[1.85rem] font-extrabold text-[#0f6960] tracking-tight ${isUr ? 'font-urdu' : ''}`}>
                    {m.value}
                  </div>
                  <div className={`text-xs sm:text-[12.5px] font-semibold text-[#4e615d] mt-0.5 ${isUr ? 'font-urdu' : ''}`}>
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* INFINITE BUSINESS MARQUEE */}
        <div
          className="landing-marquee-wrap bg-[#0a3f39] text-white py-3.5 overflow-hidden border-y border-[#145951]"
          dir="ltr"
          aria-hidden="true"
        >
          <div className="landing-marquee-track">
            {[...t.marquee, ...t.marquee].map((label, idx) => (
              <span
                key={`${label}-${idx}`}
                className={`inline-flex items-center gap-4 px-5 text-xs sm:text-sm font-extrabold tracking-wide whitespace-nowrap ${
                  isUr ? 'font-urdu tracking-normal' : 'uppercase'
                }`}
              >
                <span>{label}</span>
                <span className="w-2 h-2 rotate-45 bg-[#ffce44] shrink-0" />
              </span>
            ))}
          </div>
        </div>

        {/* ALL BUSINESS TYPES SHOWCASE */}
        <section id="businesses" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
          <div className="landing-reveal text-center space-y-2.5 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f3f1] border border-[#bfe0da] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0f6960]">
              <Store className="w-3.5 h-3.5" />
              <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                {t.businesses.badge}
              </span>
            </span>
            <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu leading-[1.35]' : ''}`}>
              {t.businesses.heading}
            </h2>
            <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
              {t.businesses.sub}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {BUSINESS_CARDS.map((card, i) => {
              const Icon = card.icon;
              const isSelected = card.presetKey === activePresetKey;
              return (
                <article
                  key={card.key}
                  className={`landing-reveal landing-delay-${i % 4} rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4 border transition hover:-translate-y-0.5 ${
                    isSelected
                      ? 'bg-white border-2 border-[#0f6960] shadow-[0_20px_44px_-22px_rgba(15,105,96,0.45)]'
                      : 'bg-white border-[#e2e4d8] shadow-xs hover:border-[#0f6960]/45'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${card.accent}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      {isSelected && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#0f6960] text-[#ffce44] text-[10px] font-extrabold uppercase tracking-wider">
                          Active
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <h3 className={`text-base font-extrabold text-[#10201d] ${isUr ? 'font-urdu text-lg leading-[1.35]' : ''}`}>
                        {isUr ? card.titleUr : card.titleEn}
                      </h3>
                      <p className={`text-xs sm:text-[13px] text-[#526561] leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                        {isUr ? card.descUr : card.descEn}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(isUr ? card.tagsUr : card.tagsEn).map((tag) => (
                        <span
                          key={tag}
                          className={`px-2 py-0.5 rounded-md bg-[#f4f5ee] border border-[#e3e5da] text-[10.5px] font-bold text-[#3f534f] ${
                            isUr ? 'font-urdu' : ''
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {card.presetKey ? (
                    <button
                      type="button"
                      onClick={() => selectShopPreset(card.presetKey!, true)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        isSelected
                          ? 'bg-[#0f6960] text-white'
                          : 'bg-[#f4f5ee] hover:bg-[#0f6960] text-[#10201d] hover:text-white'
                      } ${isUr ? 'font-urdu text-[13px]' : ''}`}
                    >
                      <span>{t.businesses.tryDemo}</span>
                      <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
                    </button>
                  ) : (
                    <Link
                      href={`/register?category=${encodeURIComponent(card.category)}`}
                      className={`w-full py-2.5 px-3 rounded-xl bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                        isUr ? 'font-urdu text-[13px]' : ''
                      }`}
                    >
                      <span>{t.businesses.startWith}</span>
                      <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* INTERACTIVE LIVE MULTI-BUSINESS REGISTER SIMULATOR */}
        <section id="demo" className="bg-white border-y border-[#e4e6dc] py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="landing-reveal text-center space-y-2.5 max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f6960] text-[#ffce44] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                  {t.demo.badge}
                </span>
              </span>
              <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu leading-[1.35]' : ''}`}>
                {t.demo.heading}
              </h2>
              <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                {t.demo.sub}
              </p>

              {/* Demo Business Switcher Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
                {PRESET_ORDER.map((key) => {
                  const preset = SHOP_PRESETS[key];
                  const active = key === activePresetKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => selectShopPreset(key)}
                      className={`px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer transition border ${
                        active
                          ? 'bg-[#0f6960] text-white border-[#0f6960] shadow-sm'
                          : 'bg-[#f5f5ee] text-[#2f423f] border-[#dfe2d5] hover:border-[#0f6960]'
                      } ${isUr ? 'font-urdu text-sm' : ''}`}
                    >
                      {isUr ? preset.labelUr : preset.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="landing-reveal rounded-[30px] bg-white border border-[#dfe2d6] shadow-[0_30px_70px_-30px_rgba(15,45,40,0.28)] overflow-hidden">
              <div className="bg-[#0f6960] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ffce44]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                  </div>
                  <span className={`text-xs sm:text-sm font-extrabold tracking-tight ${isUr ? 'font-urdu text-sm' : ''}`}>
                    {isUr ? activePreset.shopNameUr : activePreset.shopNameEn}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={addExpense}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold cursor-pointer transition ${
                      isUr ? 'font-urdu' : ''
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5 text-[#ffce44]" />
                    <span>{isUr ? activePreset.expenseLabelUr : activePreset.expenseLabelEn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetDemo}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] text-xs font-extrabold cursor-pointer transition ${
                      isUr ? 'font-urdu' : ''
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.demo.reset}</span>
                  </button>
                </div>
              </div>

              <div key={pulseKey} className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 sm:p-6 bg-[#f6f6f0] border-b border-[#e5e7dc]">
                <div className="rounded-2xl bg-white border border-[#e3e5da] p-4">
                  <div className={`text-[11px] font-bold uppercase tracking-wider text-[#5b6f6b] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                    {t.demo.sales}
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#10201d] mt-1 landing-pop" dir="ltr">
                    Rs. {demoSales.toLocaleString('en-PK')}
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-[#e3e5da] p-4">
                  <div className={`text-[11px] font-bold uppercase tracking-wider text-[#5b6f6b] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                    {t.demo.cost}
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#475b57] mt-1" dir="ltr">
                    Rs. {demoCost.toLocaleString('en-PK')}
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-[#e3e5da] p-4">
                  <div className={`text-[11px] font-bold uppercase tracking-wider text-rose-700 ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                    {t.demo.expenses}
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold text-rose-700 mt-1 landing-pop" dir="ltr">
                    Rs. {demoExpenses.toLocaleString('en-PK')}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0f6960] text-white p-4 shadow-md">
                  <div className={`text-[11px] font-bold uppercase tracking-wider text-[#ffce44] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                    {t.demo.netProfit}
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold mt-1 landing-pop" dir="ltr">
                    Rs. {demoNetProfit.toLocaleString('en-PK')}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[540px]">
                  <thead>
                    <tr className="bg-[#f4f5ee] text-[#536764] text-[11px] font-bold uppercase tracking-wider border-b border-[#e5e7dc]">
                      <th className={`px-5 py-3 ${isUr ? 'text-right font-urdu text-xs' : 'text-left'}`}>{t.demo.colItem}</th>
                      <th className={`px-4 py-3 text-center ${isUr ? 'font-urdu text-xs' : ''}`}>{t.demo.colRate}</th>
                      <th className={`px-4 py-3 text-center ${isUr ? 'font-urdu text-xs' : ''}`}>{t.demo.colStock}</th>
                      <th className={`px-4 py-3 text-center ${isUr ? 'font-urdu text-xs' : ''}`}>{t.demo.colSold}</th>
                      <th className={`px-5 py-3 ${isUr ? 'text-left font-urdu text-xs' : 'text-right'}`}>{t.demo.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eceee6]">
                    {demoItems.map((item) => {
                      const low = item.stock <= 5;
                      return (
                        <tr key={item.id} className="hover:bg-[#fafaf5] transition">
                          <td className="px-5 py-3.5">
                            <div className="font-extrabold text-[#10201d]">{item.nameEn}</div>
                            <div className="font-urdu text-xs text-[#5b6f6b]">{item.nameUr} · {item.unit}</div>
                          </td>
                          <td className="px-4 py-3.5 text-center font-mono text-xs text-[#475b57]" dir="ltr">
                            <span>Rs. {item.cost.toLocaleString('en-PK')}</span>
                            <span className="mx-1 text-[#95a4a0]">/</span>
                            <strong className="text-[#0f6960]">Rs. {item.sell.toLocaleString('en-PK')}</strong>
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                                item.stock === 0
                                  ? 'bg-rose-100 text-rose-700'
                                  : low
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {item.stock === 0 ? t.demo.outOfStock : `${item.stock} ${item.unit}`}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center font-extrabold text-[#10201d]">
                            {item.sold}
                          </td>
                          <td className={`px-5 py-3.5 ${isUr ? 'text-left' : 'text-right'}`}>
                            <button
                              type="button"
                              disabled={item.stock === 0}
                              onClick={() => sellOne(item.id)}
                              className={`px-3.5 py-1.5 rounded-xl bg-[#ffce44] hover:bg-[#f4be26] active:scale-95 text-[#142220] text-xs font-extrabold cursor-pointer transition disabled:opacity-40 disabled:cursor-not-allowed ${
                                isUr ? 'font-urdu' : ''
                              }`}
                            >
                              {t.demo.sellBtn}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="bg-[#fafaf5] border-t border-[#e5e7dc] px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className={`text-xs sm:text-sm font-semibold text-[#475b57] text-center sm:text-start ${isUr ? 'font-urdu' : ''}`}>
                  {t.demo.ctaNote}
                </p>
                <Link
                  href={registerHref}
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0f6960] hover:bg-[#0a514a] text-white text-xs sm:text-sm font-extrabold transition shrink-0 ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  <span>{t.demo.ctaBtn}</span>
                  <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* BENTO GRID — COMPLETE SHOP TOOLKIT */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
          <div className="landing-reveal text-center space-y-2.5 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f3f1] border border-[#bfe0da] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0f6960]">
              <Layers className="w-3.5 h-3.5" />
              <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                {t.bento.badge}
              </span>
            </span>
            <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu leading-[1.35]' : ''}`}>
              {t.bento.heading}
            </h2>
            <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
              {t.bento.sub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
            {/* Wide Card 1: Qty / Amount / Udhaar */}
            <div className="landing-reveal md:col-span-7 rounded-[28px] bg-[#0f6960] text-white p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_22px_50px_-24px_rgba(15,105,96,0.55)]">
              <div className="space-y-3">
                <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-[#ffce44] text-[10.5px] font-extrabold uppercase tracking-wider">
                  {t.bento.card1Tag}
                </span>
                <h3 className={`text-xl sm:text-2xl font-extrabold ${isUr ? 'font-urdu leading-[1.35]' : ''}`}>
                  {t.bento.card1Title}
                </h3>
                <p className={`text-sm text-white/88 max-w-lg leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card1Desc}
                </p>
              </div>
              <div className="rounded-2xl bg-[#094842] border border-white/15 p-4 space-y-3">
                <div className="inline-flex flex-wrap rounded-xl bg-black/20 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setEntryMode('qty')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                      entryMode === 'qty'
                        ? 'bg-[#ffce44] text-[#142220]'
                        : 'text-white/80 hover:text-white'
                    } ${isUr ? 'font-urdu' : ''}`}
                  >
                    {t.bento.card1ModeQty}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryMode('amt')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                      entryMode === 'amt'
                        ? 'bg-[#ffce44] text-[#142220]'
                        : 'text-white/80 hover:text-white'
                    } ${isUr ? 'font-urdu' : ''}`}
                  >
                    {t.bento.card1ModeAmt}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryMode('khata')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                      entryMode === 'khata'
                        ? 'bg-[#ffce44] text-[#142220]'
                        : 'text-white/80 hover:text-white'
                    } ${isUr ? 'font-urdu' : ''}`}
                  >
                    {t.bento.card1ModeKhata}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs sm:text-sm" dir="ltr">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <div className="text-[10px] text-white/70 font-sans">Example</div>
                    <div className="font-extrabold text-[#ffce44] mt-0.5">
                      {entryMode === 'qty'
                        ? '2 Chargers'
                        : entryMode === 'amt'
                          ? 'Rs. 500'
                          : '1 Earbuds'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <div className="text-[10px] text-white/70 font-sans">Mode</div>
                    <div className="font-extrabold mt-0.5">
                      {entryMode === 'khata' ? 'Khata Due' : 'Cash Sale'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/15 p-2.5">
                    <div className="text-[10px] text-white/70 font-sans">Result</div>
                    <div className="font-extrabold text-emerald-300 mt-0.5">
                      {entryMode === 'qty'
                        ? 'Rs. 2,200'
                        : entryMode === 'amt'
                          ? '2.94 kg'
                          : '+Khata Entry'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Live Stock Bars */}
            <div className="landing-reveal landing-delay-1 md:col-span-5 rounded-[28px] bg-white border border-[#e3e5da] p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <span className="inline-block px-3 py-1 rounded-full bg-[#0f6960]/12 text-[#0f6960] text-[10.5px] font-extrabold uppercase tracking-wider">
                  {t.bento.card2Tag}
                </span>
                <h3 className={`text-xl font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card2Title}
                </h3>
                <p className={`text-sm text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card2Desc}
                </p>
              </div>
              <div className="space-y-3">
                {[
                  { name: '25W Fast Charger', pct: 80, label: '16 pcs', color: 'bg-emerald-600' },
                  { name: 'Cooking Oil (1L)', pct: 26, label: '4 L LOW', color: 'bg-amber-500' },
                  { name: 'Type-C Cable', pct: 14, label: '3 pcs ALERT', color: 'bg-rose-500' },
                ].map((bar) => (
                  <div key={bar.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{bar.name}</span>
                      <span className="text-[#475b57]">{bar.label}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#f4f5ee] border border-[#e2e4d8] overflow-hidden">
                      <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 3: Customer Khata */}
            <div className="landing-reveal md:col-span-4 rounded-[28px] bg-[#fff5d6] border border-[#f2dc96] p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#10201d] text-[#ffce44] flex items-center justify-center">
                <BookUser className="w-5 h-5" />
              </div>
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#8a5c00]">
                {t.bento.card3Tag}
              </span>
              <h3 className={`text-lg font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                {t.bento.card3Title}
              </h3>
              <p className={`text-sm text-[#4f4320] ${isUr ? 'font-urdu' : ''}`}>
                {t.bento.card3Desc}
              </p>
            </div>

            {/* Card 4: Vendor Ledger */}
            <div className="landing-reveal landing-delay-1 md:col-span-4 rounded-[28px] bg-white border border-[#e3e5da] p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0f6960] text-[#ffce44] flex items-center justify-center">
                <Handshake className="w-5 h-5" />
              </div>
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#0f6960]">
                {t.bento.card4Tag}
              </span>
              <h3 className={`text-lg font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                {t.bento.card4Title}
              </h3>
              <p className={`text-sm text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                {t.bento.card4Desc}
              </p>
            </div>

            {/* Card 5: Bilingual Flip */}
            <div className="landing-reveal landing-delay-2 md:col-span-4 rounded-[28px] bg-[#10201d] text-white p-6 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#ffce44] text-[#10201d] flex items-center justify-center">
                <Languages className="w-5 h-5" />
              </div>
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#ffce44]">
                {t.bento.card5Tag}
              </span>
              <h3 className={`text-lg font-extrabold ${isUr ? 'font-urdu' : ''}`}>
                {t.bento.card5Title}
              </h3>
              <p className={`text-sm text-white/80 ${isUr ? 'font-urdu' : ''}`}>
                {t.bento.card5Desc}
              </p>
            </div>

            {/* Dedicated Full-Width Online + Offline Feature Highlight */}
            <div className="landing-reveal md:col-span-12 rounded-[28px] bg-gradient-to-r from-[#0b4f48] via-[#0f6960] to-[#115e56] text-white p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-[0_24px_54px_-24px_rgba(11,79,72,0.65)]">
              <div className="space-y-3 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffce44] text-[#10201d] text-[10.5px] font-extrabold uppercase tracking-wider">
                    <Wifi className="w-3.5 h-3.5" />
                    <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                      {isUr ? 'آن لائن + آف لائن سروس' : 'Online + Offline Service'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[10.5px] font-bold">
                    <Smartphone className="w-3.5 h-3.5 text-[#ffce44]" />
                    <span>{isUr ? 'ایپ انسٹال کریں' : 'Installable App (PWA)'}</span>
                  </span>
                </div>
                <h3 className={`text-xl sm:text-2xl lg:text-[1.7rem] font-extrabold leading-tight ${isUr ? 'font-urdu leading-[1.4]' : ''}`}>
                  {isUr
                    ? 'انٹرنیٹ بند ہو جائے؟ کوئی فکر نہیں — دکان کا حساب پھر بھی چلتا رہے گا!'
                    : 'No Internet? Your Shop Still Runs Smoothly Offline — Then Auto-Syncs.'}
                </h3>
                <p className={`text-sm text-white/90 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                  {isUr
                    ? 'بس ایک بار موبائل یا لیپ ٹاپ پر ایپ انسٹال کریں۔ لائٹ یا نیٹ چلا جائے تو بھی آئٹم شامل/ایڈٹ/ڈیلیٹ، سیل، اخراجات، رپورٹس اور تھرمل پرنٹ سب آف لائن کام کرے گا۔ جیسے ہی نیٹ واپس آئے گا، سارا ڈیٹا خودکار کلاؤڈ پر محفوظ (سنک) ہو جائے گا!'
                    : 'Install onlinekhataapp once on Android, Windows, or Chrome. Even when Wi-Fi or mobile data drops, add/edit/delete items, record cash or udhaar sales, expenses, reports & print thermal receipts locally. When internet returns, every entry auto-syncs to the cloud.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 w-full lg:w-auto lg:min-w-[340px] shrink-0">
                {[
                  { en: 'Offline Sales & Stock', ur: 'آف لائن سیل اور اسٹاک' },
                  { en: 'Auto Cloud Sync', ur: 'خودکار کلاؤڈ سنک' },
                  { en: 'Install on Phone & PC', ur: 'موبائل اور پی سی ایپ' },
                  { en: 'Offline Thermal Print', ur: 'آف لائن تھرمل پرنٹ' },
                ].map((chip) => (
                  <div
                    key={chip.en}
                    className="rounded-2xl bg-white/12 border border-white/20 px-3.5 py-3 flex items-center gap-2 text-xs font-extrabold text-white"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#ffce44] shrink-0" />
                    <span className={isUr ? 'font-urdu text-[13px]' : ''}>
                      {isUr ? chip.ur : chip.en}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Full-Width Card 6: Thermal Receipt + Multi-Shop Security */}
            <div className="landing-reveal md:col-span-12 rounded-[28px] bg-white border border-[#e3e5da] p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f4f5ee] border border-[#dfe2d5] text-[#0f6960] text-[10.5px] font-extrabold uppercase tracking-wider">
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t.bento.card6Tag}</span>
                </span>
                <h3 className={`text-xl sm:text-2xl font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card6Title}
                </h3>
                <p className={`text-sm text-[#4d605c] leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card6Desc}
                </p>
                <div className="flex items-center gap-2 pt-1 text-xs font-extrabold text-[#0f6960]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Shop A ✕ Shop B — Strict PostgreSQL Isolation</span>
                </div>
              </div>

              <div className="w-full max-w-md rounded-2xl bg-[#f8f8f2] border border-[#d6d8cb] shadow-[0_18px_40px_-20px_rgba(16,42,38,0.22)] p-4 sm:p-5 space-y-2.5 shrink-0" dir="ltr">
                <div className="flex items-center justify-between border-b border-[#e5e7dc] pb-2">
                  <div className="text-xs font-extrabold text-[#0f6960]">THERMAL RECEIPT — 80mm / 58mm</div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    PRINT READY
                  </span>
                </div>
                {[
                  ['25W Fast Charger', '5 pcs', 'Rs. 5,500', '+Rs. 1,250'],
                  ['Sugar (چینی)', '6 kg', 'Rs. 1,020', '+Rs. 120'],
                  ['Cotton Suit (L)', '2 pcs', 'Rs. 5,000', '+Rs. 1,300'],
                ].map(([name, qty, total, profit]) => (
                  <div key={name} className="grid grid-cols-4 text-[11px] py-1 border-b border-dashed border-[#e0e2d6] items-center">
                    <span className="font-bold text-[#10201d] col-span-1 truncate">{name}</span>
                    <span className="text-center text-[#5b6f6b]">{qty}</span>
                    <span className="text-center font-mono text-[#10201d]">{total}</span>
                    <span className="text-right font-mono font-extrabold text-emerald-700">{profit}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-1 text-xs font-extrabold text-[#0f6960]">
                  <span>Net Profit (After Expenses)</span>
                  <span className="font-mono">Rs. 18,450</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BEFORE vs AFTER */}
        <section className="bg-white border-y border-[#e4e6dc] py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-9">
            <div className="landing-reveal text-center space-y-2 max-w-2xl mx-auto">
              <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                {t.compare.heading}
              </h2>
              <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                {t.compare.sub}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="landing-reveal rounded-[28px] bg-[#fdfaf9] border border-rose-200 p-6 sm:p-8 space-y-4 shadow-xs">
                <div className="inline-flex items-center gap-2.5 text-rose-800 font-extrabold text-base">
                  <span className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center">
                    <X className="w-5 h-5" />
                  </span>
                  <span className={isUr ? 'font-urdu' : ''}>{t.compare.oldTitle}</span>
                </div>
                <ul className="space-y-3 text-sm text-[#3d2828]">
                  {t.compare.oldItems.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <X className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span className={isUr ? 'font-urdu' : ''}>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="landing-reveal landing-delay-1 rounded-[28px] bg-[#0f6960] text-white p-6 sm:p-8 space-y-4 shadow-[0_22px_50px_-24px_rgba(15,105,96,0.6)]">
                <div className="inline-flex items-center gap-2.5 font-extrabold text-base">
                  <span className="w-9 h-9 rounded-xl bg-[#ffce44] text-[#142220] flex items-center justify-center">
                    <Check className="w-5 h-5 stroke-[3]" />
                  </span>
                  <span className={isUr ? 'font-urdu' : ''}>{t.compare.newTitle}</span>
                </div>
                <ul className="space-y-3 text-sm text-white/95">
                  {t.compare.newItems.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#ffce44] shrink-0 mt-0.5" />
                      <span className={isUr ? 'font-urdu' : ''}>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 3-STEP ONBOARDING */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
          <div className="landing-reveal text-center space-y-2 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff3cf] border border-[#f2dc96] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8a5c00]">
              <Zap className="w-3.5 h-3.5" />
              <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                {t.steps.badge}
              </span>
            </span>
            <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
              {t.steps.heading}
            </h2>
            <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
              {t.steps.sub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {t.steps.items.map((step, i) => (
              <article
                key={step.num}
                className={`landing-reveal landing-delay-${i} rounded-[26px] bg-white border border-[#e3e5da] p-6 sm:p-7 space-y-3 shadow-xs`}
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#0f6960] text-[#ffce44] text-base font-extrabold shadow-sm">
                  {step.num}
                </div>
                <h3 className={`text-lg font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                  {step.title}
                </h3>
                <p className={`text-sm leading-relaxed text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                  {step.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" className="bg-white border-y border-[#e4e6dc] py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="landing-reveal text-center space-y-2.5 max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f6960] text-[#ffce44] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                <Gift className="w-3.5 h-3.5" />
                <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                  {t.pricing.badge}
                </span>
              </span>
              <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu leading-[1.35]' : ''}`}>
                {t.pricing.heading}
              </h2>
              <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                {t.pricing.sub}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {t.pricing.plans.map((plan, i) => (
                <div
                  key={plan.name}
                  className={`landing-reveal landing-delay-${i} rounded-[30px] p-6 sm:p-8 flex flex-col justify-between gap-6 transition hover:-translate-y-1 ${
                    plan.highlighted
                      ? 'bg-[#0f6960] text-white border-2 border-[#ffce44] shadow-[0_28px_56px_-22px_rgba(15,105,96,0.6)]'
                      : 'bg-[#f8f8f2] text-[#10201d] border border-[#e2e4d8] shadow-sm'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10.5px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full ${
                          plan.highlighted
                            ? 'bg-[#ffce44] text-[#142220]'
                            : 'bg-[#e6f3f1] text-[#0f6960]'
                        } ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}
                      >
                        {plan.tag}
                      </span>
                      {plan.highlighted && <Clock3 className="w-4 h-4 text-[#ffce44]" />}
                    </div>

                    <div>
                      <h3 className={`text-lg font-extrabold ${isUr ? 'font-urdu' : ''}`}>
                        {plan.name}
                      </h3>
                      <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                        <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
                        <span
                          className={`text-xs font-semibold ${
                            plan.highlighted ? 'text-white/85' : 'text-[#5b6f6b]'
                          } ${isUr ? 'font-urdu' : ''}`}
                        >
                          {plan.period}
                        </span>
                      </div>
                      <p
                        className={`text-sm mt-2 leading-relaxed ${
                          plan.highlighted ? 'text-white/90' : 'text-[#4d605c]'
                        } ${isUr ? 'font-urdu' : ''}`}
                      >
                        {plan.desc}
                      </p>
                    </div>

                    <ul
                      className={`space-y-2.5 pt-3 border-t text-sm ${
                        plan.highlighted ? 'border-white/20' : 'border-[#e0e2d6]'
                      }`}
                    >
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              plan.highlighted ? 'text-[#ffce44]' : 'text-[#0f6960]'
                            }`}
                          />
                          <span className={isUr ? 'font-urdu' : ''}>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={registerHref}
                    className={`w-full py-3.5 px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                      plan.highlighted
                        ? 'bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] shadow-md'
                        : 'bg-[#10201d] hover:bg-[#1d3530] text-white'
                    } ${isUr ? 'font-urdu text-base' : ''}`}
                  >
                    <span>{plan.cta}</span>
                    <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                  </Link>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-[#4d605c]">
              <span className={`font-bold ${isUr ? 'font-urdu text-sm' : ''}`}>
                {t.pricing.paymentsLabel}
              </span>
              {t.pricing.payments.map((pm) => (
                <span
                  key={pm}
                  className="px-3 py-1 rounded-full bg-[#f5f5ee] border border-[#dfe2d5] font-extrabold text-[#10201d]"
                >
                  {pm}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* SECURITY & TRUST */}
        <section id="security" className="bg-[#0c3f3a] text-white py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="landing-reveal text-center space-y-2.5 max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/20 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#ffce44]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                  {t.security.badge}
                </span>
              </span>
              <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight ${isUr ? 'font-urdu leading-[1.35]' : ''}`}>
                {t.security.heading}
              </h2>
              <p className={`text-sm sm:text-base text-white/85 ${isUr ? 'font-urdu' : ''}`}>
                {t.security.sub}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {t.security.pillars.map((p, i) => (
                <div
                  key={p.title}
                  className={`landing-reveal landing-delay-${i} rounded-3xl bg-[#082f2b] border border-[#185952] p-6 space-y-2.5`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#ffce44] text-[#10201d] flex items-center justify-center">
                    <BadgeCheck className="w-5 h-5" />
                  </div>
                  <h3 className={`text-base font-extrabold text-white ${isUr ? 'font-urdu' : ''}`}>
                    {p.title}
                  </h3>
                  <p className={`text-xs sm:text-[13px] leading-relaxed text-white/80 ${isUr ? 'font-urdu' : ''}`}>
                    {p.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-9">
          <div className="landing-reveal text-center space-y-2 max-w-2xl mx-auto">
            <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
              {t.faq.heading}
            </h2>
            <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
              {t.faq.sub}
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-3">
            {faqItems.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl bg-white border border-[#e2e4d8] px-5 py-4 shadow-xs transition open:border-[#0f6960]/50"
              >
                <summary
                  className={`list-none cursor-pointer flex items-center justify-between gap-3 font-extrabold text-sm sm:text-[15px] text-[#10201d] ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  <span>{item.q}</span>
                  <ChevronDown className="w-4 h-4 shrink-0 text-[#0f6960] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className={`mt-3 text-sm leading-relaxed text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
          <div className="landing-reveal rounded-[34px] bg-[#0f6960] px-6 py-12 sm:py-16 text-center space-y-5 text-white shadow-[0_28px_60px_-24px_rgba(15,105,96,0.6)]">
            <div className="flex justify-center">
              <HisabLogo size="lg" tone="light" />
            </div>
            <h2 className={`text-2xl sm:text-4xl lg:text-5xl font-extrabold max-w-3xl mx-auto leading-[1.12] ${isUr ? 'font-urdu leading-[1.4]' : 'tracking-[-0.03em]'}`}>
              {t.finalCta.title}
            </h2>
            <p className={`text-sm sm:text-base text-white/90 max-w-xl mx-auto ${isUr ? 'font-urdu' : ''}`}>
              {t.finalCta.sub}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link
                href={registerHref}
                className={`px-8 py-4 rounded-2xl bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] text-sm sm:text-base font-extrabold shadow-lg transition inline-flex items-center gap-2 ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>{t.finalCta.btn}</span>
                <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </Link>
              <Link
                href="/login"
                className={`text-sm font-bold text-white underline underline-offset-4 hover:text-[#ffce44] transition ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                {t.finalCta.loginLink}
              </Link>
            </div>
            <div className="pt-4 border-t border-white/15 max-w-xl mx-auto flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm">
              <a
                href={CONTACT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5a] text-white font-extrabold shadow-md transition"
                dir="ltr"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp: {CONTACT_PHONE_DISPLAY}</span>
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold transition"
                dir="ltr"
              >
                <Mail className="w-4 h-4 shrink-0 text-[#ffce44]" />
                <span>{CONTACT_EMAIL}</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-[#e4e6dc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <HisabLogo size="md" tone="dark" />
            <p className={`text-xs sm:text-[13px] text-[#536764] leading-relaxed max-w-xs ${isUr ? 'font-urdu' : ''}`}>
              {t.footer.tagline}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className={`font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>{t.footer.colProduct}</div>
            <ul className={`space-y-2 text-[#4d605c] font-medium ${isUr ? 'font-urdu' : ''}`}>
              <li><a href="#businesses" className="hover:text-[#0f6960]">{t.nav.shops}</a></li>
              <li><a href="#demo" className="hover:text-[#0f6960]">{t.nav.demo}</a></li>
              <li><a href="#features" className="hover:text-[#0f6960]">{t.nav.features}</a></li>
              <li><a href="#pricing" className="hover:text-[#0f6960]">{t.nav.pricing}</a></li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className={`font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>{t.footer.colAccount}</div>
            <ul className={`space-y-2 text-[#4d605c] font-medium ${isUr ? 'font-urdu' : ''}`}>
              <li><Link href="/register" className="hover:text-[#0f6960]">{t.nav.startFree}</Link></li>
              <li><Link href="/login" className="hover:text-[#0f6960]">{t.nav.signIn}</Link></li>
              <li><a href="#faq" className="hover:text-[#0f6960]">{t.nav.faq}</a></li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className={`font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>{isUr ? 'رابطہ کریں' : 'Contact & Help'}</div>
            <ul className="space-y-2.5 text-[#4d605c] font-medium" dir="ltr">
              <li>
                <a
                  href={CONTACT_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#0f6960] hover:text-[#1ebe5a] font-bold transition"
                >
                  <MessageCircle className="w-4 h-4 shrink-0 text-[#25D366]" />
                  <span>{CONTACT_PHONE_DISPLAY}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 hover:text-[#0f6960] break-all transition"
                >
                  <Mail className="w-4 h-4 shrink-0 text-[#0f6960]" />
                  <span>{CONTACT_EMAIL}</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className={`font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>{t.footer.colResources}</div>
            <ul className="space-y-2 text-[#4d605c] font-medium">
              <li><a href="/sitemap.xml" className="hover:text-[#0f6960]">Sitemap (XML)</a></li>
              <li><a href="/robots.txt" className="hover:text-[#0f6960]">Robots.txt</a></li>
              <li><a href="/llms.txt" className="hover:text-[#0f6960]">LLMs Guide</a></li>
              <li><a href="/manifest.webmanifest" className="hover:text-[#0f6960]">Web Manifest</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#eceee6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5b6f6b]">
            <span>© {currentYear} onlinekhataapp. {t.footer.rights}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0f6960]">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile, Tablet &amp; Desktop Ready</span>
            </span>
          </div>
        </div>
      </footer>

      {/* FLOATING WHATSAPP SUPPORT BUTTON (Bottom-Right) */}
      <a
        href={CONTACT_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat on WhatsApp ${CONTACT_PHONE_DISPLAY}`}
        title={`WhatsApp: ${CONTACT_PHONE_DISPLAY}`}
        dir="ltr"
        className="fixed bottom-5 right-5 z-50 group inline-flex items-center gap-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5a] text-white p-3.5 sm:px-4 sm:py-3 shadow-[0_14px_34px_-8px_rgba(37,211,102,0.75)] transition-all duration-200 hover:scale-105 active:scale-95"
      >
        <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3" aria-hidden="true">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-[#ffce44] border border-white" />
        </span>
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 shrink-0" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.14.11-1.84-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.07.12.07.72-.17 1.4Z" />
        </svg>
        <span className="hidden sm:inline text-xs font-extrabold tracking-tight pr-0.5">
          {isUr ? 'واٹس ایپ رابطہ' : 'WhatsApp Us'}
        </span>
      </a>
    </div>
  );
}
