'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Coffee,
  Gift,
  Languages,
  Layers,
  Lock,
  Menu,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { HisabLogo } from './HisabLogo';

type Lang = 'en' | 'ur';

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

const INITIAL_DEMO_ITEMS: DemoItem[] = [
  { id: 'sugar', nameEn: 'Sugar', nameUr: 'چینی', unit: 'kg', cost: 150, sell: 170, stock: 24, sold: 6 },
  { id: 'milk', nameEn: 'Milk Pack', nameUr: 'ملک پیک', unit: 'Pack', cost: 60, sell: 75, stock: 30, sold: 14 },
  { id: 'tea', nameEn: 'Tea Pack', nameUr: 'چائے پتی', unit: 'Pack', cost: 400, sell: 480, stock: 12, sold: 3 },
  { id: 'oil', nameEn: 'Cooking Oil', nameUr: 'کوکنگ آئل', unit: '1L', cost: 450, sell: 520, stock: 9, sold: 5 },
  { id: 'lays', nameEn: 'Lays Classic', nameUr: 'لیز', unit: 'Pack', cost: 30, sell: 40, stock: 42, sold: 18 },
];

const COPY = {
  en: {
    nav: {
      demo: 'Live Demo',
      features: 'Features',
      pricing: 'Pricing',
      security: 'Security',
      faq: 'FAQ',
      signIn: 'Sign In',
      startFree: 'Start 1 Month Free',
    },
    hero: {
      badge: '1st Month 100% Free · Trusted Shop SaaS',
      titleStart: 'Stop Register Mistakes.',
      titleAccent: 'Know Your Real Profit',
      titleEnd: 'Every Single Day.',
      sub: 'A realistic, ultra-simple bilingual (English & Urdu) stock, sales, and expense register crafted for Tuck Shops, Kiryana Stores, and Retail Businesses. Start 30 full days free — then pay a very honest monthly price.',
      ctaPrimary: 'Start 1 Month Free',
      ctaSecondary: 'Try Live Demo',
      note: 'Rs. 0 today · Cancel anytime · 2-minute setup',
      floatProfitLabel: "Today's Net Profit",
      floatProfitSub: '+18.4% vs yesterday · 46 items sold',
      floatAlertTitle: 'Low Stock Alert',
      floatAlertSub: 'Sugar · 4 kg left',
      metrics: [
        { value: 'Rs. 0', label: 'First 30 days completely free' },
        { value: '< 3 min', label: 'To close your daily hisab' },
        { value: 'EN + اردو', label: 'One-tap bilingual switch' },
        { value: '100%', label: 'Private isolated shop data' },
      ],
    },
    marquee: [
      'Daily Sales Register',
      '1st Month 100% Free',
      'Live Stock Alerts',
      'Auto Net Profit Calc',
      'English & Urdu RTL',
      'Sell by Qty or Amount',
      'A4 Print Ready',
      'Private Cloud Vault',
      'Cash · Easypaisa · JazzCash',
    ],
    demo: {
      badge: 'Interactive Preview',
      heading: 'Try a Real Daily Hisab Register — Right Here',
      sub: 'Tap "+ Sell 1" or "+ Expense" below and watch stock, sales, and net profit update automatically — just like inside your real shop.',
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
      addExpense: '+ Add Tea Expense (Rs. 150)',
      reset: 'Reset Demo',
      outOfStock: 'Out',
      ctaNote: 'Imagine this running live on your phone every day — free for your first month.',
      ctaBtn: 'Get My Free Shop Register',
    },
    bento: {
      badge: 'Inside Hisab Portal',
      heading: 'Every Tool Built for Real Shop Speed',
      sub: 'Inspired by clean modern ledgers — zero accounting jargon, zero clutter, total clarity.',
      card1Tag: 'Smart Entry',
      card1Title: 'Sell by Unit Quantity OR Direct Rupees',
      card1Desc: 'Whether a customer asks for 2 packs or Rs. 500 worth of sugar, enter either one — rate, stock deduction, cost, and profit calculate instantly.',
      card1ModeQty: 'By Quantity',
      card1ModeAmt: 'By Amount',
      card2Tag: 'Inventory Control',
      card2Title: 'Live Low-Stock Alerts',
      card2Desc: 'Never tell a customer an item is finished unexpectedly. Low items highlight automatically.',
      card3Tag: 'Bilingual UI',
      card3Title: 'Switch English ↔ Urdu Anytime',
      card3Desc: 'Natural right-to-left Urdu labels and fonts built in for owners and counter staff.',
      card4Tag: 'Daily Closing',
      card4Title: 'True Take-Home Profit',
      card4Desc: 'Sales minus Cost minus Tea, Electricity, & Rent expenses = Your real profit.',
      card5Tag: 'Zero Leakage',
      card5Title: 'Isolated Multi-Tenant Vaults',
      card5Desc: 'Shop A can never see Shop B. Every business stays locked inside its own PostgreSQL space.',
      card6Tag: 'Paper Backup Anytime',
      card6Title: 'Clean A4 Print-Ready Daily Register',
      card6Desc: 'Need a signed physical copy for filing? Print your complete daily sales, purchase, expense & profit summary in one crisp A4 sheet — buttons and menus hide automatically.',
    },
    compare: {
      heading: 'Old Paper Notebook vs. Hisab Portal',
      sub: 'Stop spending an hour every night re-adding numbers with a pen.',
      oldTitle: 'Old Paper Register',
      oldItems: [
        'Calculation mistakes and missing daily profit',
        'No idea which item is running low until the shelf is empty',
        'Pages get torn, stained, wet, or permanently lost',
        'Takes 30–60 minutes every single night to close hisab',
      ],
      newTitle: 'With Hisab Portal',
      newItems: [
        'Exact sales, cost, expenses & net profit calculated automatically',
        'Live stock deduction and color alerts after every sale',
        'Encrypted cloud database — safe across any phone or PC',
        'Close your entire day in under 3 minutes & print A4 sheets',
      ],
    },
    steps: {
      badge: 'Effortless Setup',
      heading: 'Up & Running in 3 Simple Steps',
      sub: 'No software downloads, no heavy computers, no technical training needed.',
      items: [
        {
          num: '01',
          title: 'Claim 1 Month Free',
          desc: 'Tap "Start 1 Month Free" and fill in your name, email, phone, and shop name in under 2 minutes.',
        },
        {
          num: '02',
          title: 'Verified Activation',
          desc: 'Our Admin reviews and activates your shop so only trusted, verified store owners access the platform.',
        },
        {
          num: '03',
          title: 'Track Profit Live',
          desc: 'Open from your phone or laptop, add your products, log sales & expenses, and know your exact daily savings.',
        },
      ],
    },
    pricing: {
      badge: 'Honest Launch Pricing',
      heading: '1st Month Completely FREE, Then Very Affordable',
      sub: 'Use the full portal in your real shop for 30 days at Rs. 0. Continue only when you see how much time and money it saves you.',
      plans: [
        {
          name: '1st Month Free Trial',
          tag: 'START HERE · FREE',
          price: 'Rs. 0',
          period: 'first 30 days',
          desc: 'Zero payment today. Full access to test everything inside your own real shop.',
          features: [
            'Full daily sales, purchase & expense register',
            'Sell by quantity OR rupee amount',
            'Live stock deduction & low-stock alerts',
            'Bilingual English & Urdu (RTL) interface',
            'Automatic daily net profit calculation',
            'A4 printable register reports',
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
      sub: 'No ads. No data selling. Built with enterprise-grade multi-tenant security tailored for real shopkeepers.',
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
          desc: 'Clean, focused workspace built solely to help you manage and grow your shop.',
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
          q: 'How can I pay after the free month ends?',
          a: 'Renewal is simple and local-friendly via Cash, Easypaisa, JazzCash, or Bank Transfer.',
        },
      ],
    },
    finalCta: {
      title: 'Ready to Upgrade Your Shop From Paper to Smart Profit?',
      sub: 'Start your 1st full month at Rs. 0 today. Simple English & Urdu, crystal-clear daily profit, honest monthly price afterwards.',
      btn: 'Start My 1 Month Free',
      loginLink: 'Already have an account? Sign In',
    },
    footer: {
      tagline: 'Trusted Bilingual Daily Hisab & Multi-Tenant Shop Management System built for modern retail shopkeepers.',
      colProduct: 'Product',
      colAccount: 'Account',
      colResources: 'Discovery',
      rights: 'All rights reserved.',
    },
  },
  ur: {
    nav: {
      demo: 'لائیو ڈیمو',
      features: 'خصوصیات',
      pricing: 'قیمت اور آفر',
      security: 'سیکیورٹی',
      faq: 'سوالات',
      signIn: 'لاگ ان',
      startFree: '1 مہینہ فری شروع کریں',
    },
    hero: {
      badge: 'پہلا مہینہ 100% فری · قابلِ اعتماد شاپ سسٹم',
      titleStart: 'رجسٹر کی غلطیاں بند کریں۔',
      titleAccent: 'اصل روزانہ منافع',
      titleEnd: 'فوراً اپنی آنکھوں سے دیکھیں۔',
      sub: 'ٹک شاپ، کریانہ اسٹور اور ہر ریٹیل دکان کے لیے نہایت آسان اور پریمیم اردو اور انگریزی اسٹاک، سیل اور خرچ رجسٹر۔ پورا 1 مہینہ بالکل فری چلائیں — اس کے بعد انتہائی مناسب ماہانہ قیمت۔',
      ctaPrimary: '1 مہینہ بالکل فری شروع کریں',
      ctaSecondary: 'لائیو ڈیمو آزمائیں',
      note: 'آج Rs. 0 · جب چاہیں بند کریں · صرف 2 منٹ میں سیٹ اپ',
      floatProfitLabel: 'آج کا خالص منافع',
      floatProfitSub: 'کل سے 18.4%+ زیادہ · 46 آئٹمز فروخت',
      floatAlertTitle: 'کم اسٹاک الرٹ',
      floatAlertSub: 'چینی · صرف 4 کلو باقی',
      metrics: [
        { value: 'Rs. 0', label: 'پہلے 30 دن بالکل فری' },
        { value: '3 منٹ', label: 'روزانہ حساب بند کرنے میں' },
        { value: 'اردو + EN', label: 'ایک کلک میں زبان بدلیں' },
        { value: '100%', label: 'محفوظ اور الگ دکان ڈیٹا' },
      ],
    },
    marquee: [
      'روزانہ سیل رجسٹر',
      'پہلا مہینہ 100% فری',
      'لائیو کم اسٹاک الرٹ',
      'خودکار خالص منافع',
      'اردو اور انگریزی RTL',
      'مقدار یا رقم سے فروخت',
      'A4 پرنٹ تیار',
      'محفوظ کلاؤڈ ڈیٹا',
      'کیش · EasyPaisa · JazzCash',
    ],
    demo: {
      badge: 'لائیو انٹرایکٹو ڈیمو',
      heading: 'اصل ڈیلی حساب رجسٹر یہیں خود چلا کر دیکھیں',
      sub: 'نیچے "+ فروخت 1" یا "+ خرچ" دبائیں اور خود دیکھیں کہ اسٹاک، سیل اور خالص منافع کیسے فوراً اپ ڈیٹ ہوتا ہے۔',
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
      addExpense: '+ چائے کا خرچ شامل کریں (Rs. 150)',
      reset: 'ڈیمو ری سیٹ',
      outOfStock: 'ختم',
      ctaNote: 'سوچیں یہی سسٹم روزانہ آپ کے موبائل پر چلے — پہلا پورا مہینہ بالکل فری۔',
      ctaBtn: 'میرا فری شاپ رجسٹر بنائیں',
    },
    bento: {
      badge: 'حساب پورٹل کے اندر',
      heading: 'ہر فیچر تیز رفتار دکانداری کے لیے بنایا گیا ہے',
      sub: 'کوئی مشکل اکاؤنٹنگ نہیں — صاف، تیز اور پہلے ہی دن سمجھ آنے والا سسٹم۔',
      card1Tag: 'اسمارٹ انٹری',
      card1Title: 'مقدار یا سیدھی رقم سے فروخت کریں',
      card1Desc: 'گاہک 2 پیک مانگے یا Rs. 500 کی چینی — جو بھی لکھیں، ریٹ، اسٹاک اور منافع فوراً نکل آئے گا۔',
      card1ModeQty: 'مقدار سے',
      card1ModeAmt: 'رقم سے',
      card2Tag: 'اسٹاک کنٹرول',
      card2Title: 'لائیو کم اسٹاک الرٹ',
      card2Desc: 'کوئی بھی چیز ختم ہونے سے پہلے الرٹ مل جاتا ہے تاکہ گاہک خالی ہاتھ نہ جائے۔',
      card3Tag: 'دو زبانیں',
      card3Title: 'ایک کلک میں اردو ↔ انگریزی',
      card3Desc: 'مالک اور عملے دونوں کے لیے صاف اردو RTL فونٹ اور انگریزی موڈ۔',
      card4Tag: 'روزانہ حساب',
      card4Title: 'اصل جیب کا منافع',
      card4Desc: 'سیل منفی لاگت منفی چائے، بجلی اور کرایہ = آپ کی اصل بچت۔',
      card5Tag: 'مکمل پرائیویسی',
      card5Title: 'ہر دکان کا الگ محفوظ کھاتہ',
      card5Desc: 'کوئی دوسری دکان آپ کے ریٹ یا سیل نہیں دیکھ سکتی۔ ڈیٹا مکمل الگ محفوظ رہتا ہے۔',
      card6Tag: 'کاغذی پرنٹ بیک اپ',
      card6Title: 'ایک کلک میں A4 پرنٹ ایبل حساب شیٹ',
      card6Desc: 'فائلنگ کے لیے کاغذی پرنٹ چاہیے؟ صرف ایک کلک میں پورے دن کی سیل، خریداری، اخراجات اور منافع کی صاف A4 شیٹ نکالیں۔',
    },
    compare: {
      heading: 'پرانا کاغذی رجسٹر بمقابلہ حساب پورٹل',
      sub: 'رات کو پین اور کیلکولیٹر لے کر گھنٹوں حساب کرنے سے جان چھڑائیں۔',
      oldTitle: 'پرانا کاغذی رجسٹر',
      oldItems: [
        'جمع تفریق کی غلطیاں اور غلط منافع کا حساب',
        'مال ختم ہونے تک اسٹاک کا صحیح اندازہ نہیں ہوتا',
        'صفحے پھٹنے، گیلے ہونے یا گم ہونے کا خطرہ',
        'ہر رات حساب بند کرنے میں 30 سے 60 منٹ ضائع',
      ],
      newTitle: 'حساب پورٹل کے ساتھ',
      newItems: [
        'سیل، لاگت، اخراجات اور خالص منافع خودکار درست حساب',
        'ہر سیل کے بعد اسٹاک خود کم اور لو اسٹاک الرٹ',
        'محفوظ کلاؤڈ ڈیٹا بیس — موبائل یا لیپ ٹاپ ہر جگہ محفوظ',
        'صرف 3 منٹ میں دن کا حساب بند اور A4 پرنٹ تیار',
      ],
    },
    steps: {
      badge: 'نہایت آسان آغاز',
      heading: 'صرف 3 آسان مراحل میں شروع کریں',
      sub: 'نہ کوئی سافٹ ویئر ڈاؤن لوڈ کرنا ہے، نہ بھاری کمپیوٹر کی ضرورت۔',
      items: [
        {
          num: '01',
          title: '1 مہینہ فری کلیم کریں',
          desc: 'اوپر بٹن دبائیں اور صرف 2 منٹ میں نام، ای میل، فون اور دکان کا نام درج کریں۔',
        },
        {
          num: '02',
          title: 'تصدیق شدہ ایکٹیویشن',
          desc: 'ہمارا ایڈمن اکاؤنٹ کی تصدیق کر کے آپ کا محفوظ شاپ پورٹل آن کر دیتا ہے۔',
        },
        {
          num: '03',
          title: 'لائیو منافع دیکھیں',
          desc: 'موبائل یا لیپ ٹاپ سے لاگ ان کریں، آئٹمز ڈالیں اور روزانہ کی اصل بچت دیکھیں۔',
        },
      ],
    },
    pricing: {
      badge: 'شفاف لانچ قیمت',
      heading: 'پہلا مہینہ بالکل فری، پھر انتہائی مناسب ماہانہ قیمت',
      sub: 'پہلے پورے 30 دن اپنی اصل دکان میں Rs. 0 پر آزمائیں۔ فائدہ نظر آئے تو ہی جاری رکھیں۔',
      plans: [
        {
          name: 'پہلا مہینہ فری ٹرائل',
          tag: 'یہاں سے شروع کریں · فری',
          price: 'Rs. 0',
          period: 'پہلے 30 دن',
          desc: 'آج کوئی ادائیگی نہیں۔ اپنی اصل دکان پر تمام فیچرز مکمل طور پر آزمائیں۔',
          features: [
            'مکمل روزانہ سیل، خریداری اور اخراجات رجسٹر',
            'مقدار یا سیدھی رقم سے فروخت',
            'لائیو اسٹاک اور کم اسٹاک الرٹ',
            'اردو اور انگریزی (RTL) دونوں زبانیں',
            'خودکار روزانہ خالص منافع حساب',
            'A4 پرنٹ ایبل رپورٹس',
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
      sub: 'نہ کوئی اشتہار، نہ ڈیٹا فروخت — حقیقی دکانداروں کے لیے محفوظ ملٹی شاپ سسٹم۔',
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
          q: 'فری مہینے کے بعد ادائیگی کیسے ہوگی؟',
          a: 'ادائیگی بہت آسان ہے: کیش، EasyPaisa، JazzCash یا بینک ٹرانسفر کے ذریعے۔',
        },
      ],
    },
    finalCta: {
      title: 'کاغذی رجسٹر سے جدید منافع کے سفر کے لیے تیار ہیں؟',
      sub: 'آج ہی پورا 1 مہینہ Rs. 0 میں شروع کریں۔ آسان اردو اور انگریزی، صاف روزانہ حساب اور بعد میں انتہائی مناسب ماہانہ قیمت۔',
      btn: 'میرا 1 مہینہ فری شروع کریں',
      loginLink: 'پہلے سے اکاؤنٹ موجود ہے؟ لاگ ان کریں',
    },
    footer: {
      tagline: 'جدید دکانداروں کے لیے قابلِ اعتماد اردو اور انگریزی روزانہ حساب اور شاپ مینجمنٹ سسٹم۔',
      colProduct: 'پروڈکٹ',
      colAccount: 'اکاؤنٹ',
      colResources: 'لنکس',
      rights: 'تمام حقوق محفوظ ہیں۔',
    },
  },
} as const;

export function LandingClient() {
  const [lang, setLang] = useState<Lang>('en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [demoItems, setDemoItems] = useState<DemoItem[]>(INITIAL_DEMO_ITEMS);
  const [demoExpenses, setDemoExpenses] = useState(150);
  const [pulseKey, setPulseKey] = useState(0);
  const [entryMode, setEntryMode] = useState<'qty' | 'amt'>('qty');
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') {
      setLang(saved);
    }
    setCurrentYear(new Date().getFullYear());
  }, []);

  // Scroll progress hairline bar
  useEffect(() => {
    const onScroll = () => {
      const total =
        document.documentElement.scrollHeight - window.innerHeight;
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

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Smooth IntersectionObserver scroll reveals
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
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [lang]);

  function switchLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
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

  function addTeaExpense() {
    setDemoExpenses((e) => e + 150);
    setPulseKey((k) => k + 1);
  }

  function resetDemo() {
    setDemoItems(INITIAL_DEMO_ITEMS);
    setDemoExpenses(150);
    setPulseKey((k) => k + 1);
  }

  const demoSales = demoItems.reduce((sum, i) => sum + i.sold * i.sell, 0);
  const demoCost = demoItems.reduce((sum, i) => sum + i.sold * i.cost, 0);
  const demoNetProfit = demoSales - demoCost - demoExpenses;

  const isUr = lang === 'ur';
  const t = COPY[lang];

  const navLinks = [
    { href: '#demo', label: t.nav.demo },
    { href: '#features', label: t.nav.features },
    { href: '#pricing', label: t.nav.pricing },
    { href: '#security', label: t.nav.security },
    { href: '#faq', label: t.nav.faq },
  ];

  return (
    <div
      ref={containerRef}
      className="min-h-[100dvh] w-full overflow-x-clip bg-[#f5f5ee] text-[#10201d]"
      dir={isUr ? 'rtl' : 'ltr'}
    >
      {/* ROCK-SOLID RESPONSIVE NAVBAR WITH MOBILE DRAWER */}
      <header className="sticky top-0 z-50 bg-white border-b border-[#e4e6dc] shadow-[0_4px_20px_-14px_rgba(16,42,38,0.2)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          {/* Brand Logo */}
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="shrink-0"
            aria-label="Hisab Portal Home"
          >
            <HisabLogo size="sm" tone="dark" />
          </Link>

          {/* Desktop Center Nav Pill */}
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

          {/* Desktop Right Actions */}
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
              href="/register"
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] text-xs font-extrabold shadow-[0_8px_18px_-8px_rgba(230,165,12,0.8)] transition ${
                isUr ? 'font-urdu text-[13px]' : ''
              }`}
            >
              <span>{t.nav.startFree}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
            </Link>
          </div>

          {/* Mobile / Tablet Compact Controls */}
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
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Scroll Progress Hairline */}
        <div className="h-[2px] w-full bg-transparent">
          <div
            className="h-full bg-gradient-to-r from-[#0f6960] via-[#159386] to-[#ffce44] transition-[width] duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* Mobile Slide-Down Drawer */}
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
                  <ArrowRight
                    className={`w-4 h-4 text-[#0f6960] ${isUr ? 'rotate-180' : ''}`}
                  />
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
                  href="/register"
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
        {/* HERO — PINTEREST × AWWWARDS EDITORIAL TRUST STAGE */}
        <section className="relative bg-[#fbfbf7] landing-grid-bg border-b border-[#e4e6dc] overflow-hidden">
          {/* Subtle warm sunlit editorial depth (solid-friendly, crisp readability) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[360px] rounded-full bg-[#ffce44]/14 blur-[90px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-[440px] h-[340px] rounded-full bg-[#0f6960]/10 blur-[100px]"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14 lg:pt-11 lg:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            {/* LEFT: HIGH-CONVICTION EDITORIAL COPY */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6 text-center lg:text-start">
              {/* Authority Eyebrow Pill */}
              <div className="hero-enter inline-flex items-center gap-2 rounded-full bg-white border border-[#d6e4e0] px-3.5 py-1.5 shadow-[0_6px_20px_-12px_rgba(15,105,96,0.3)]">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#0f6960] text-[#ffce44]">
                  <BadgeCheck className="w-3.5 h-3.5" />
                </span>
                <span className={`text-[11.5px] sm:text-xs font-extrabold text-[#0f2420] ${isUr ? 'font-urdu text-[13px]' : ''}`}>
                  {t.hero.badge}
                </span>
              </div>

              {/* Monumental Headline */}
              <h1
                className={`hero-enter hero-enter-1 font-extrabold text-[#0d1f1c] ${
                  isUr
                    ? 'font-urdu text-3xl sm:text-[2.65rem] lg:text-[3rem] leading-[1.42]'
                    : 'text-[2.2rem] sm:text-[3.1rem] lg:text-[3.45rem] xl:text-[3.75rem] leading-[1.02] tracking-[-0.04em]'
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

              {/* Plain, crystal-clear subhead */}
              <p
                className={`hero-enter hero-enter-2 text-[#465955] max-w-xl mx-auto lg:mx-0 leading-relaxed ${
                  isUr ? 'font-urdu text-sm sm:text-[17px]' : 'text-sm sm:text-[16px] lg:text-[16.5px]'
                }`}
              >
                {t.hero.sub}
              </p>

              {/* Magnetic Dual CTAs */}
              <div className="hero-enter hero-enter-3 space-y-3 pt-1">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                  <Link
                    href="/register"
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

                {/* Inline Checkmark Micro-Guarantee */}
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
                    <span>{isUr ? 'بعد میں صرف Rs. 1,500/ماہ' : 'Rs. 1,500/mo after'}</span>
                  </span>
                </div>
              </div>

              {/* Real Shopkeeper Trust Proof Row */}
              <div className="hero-enter hero-enter-4 pt-4 border-t border-[#e5e7dc] flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                <div className="flex items-center -space-x-2.5" dir="ltr" aria-hidden="true">
                  {[
                    { initials: 'AT', bg: 'bg-[#0f6960] text-[#ffce44]' },
                    { initials: 'MK', bg: 'bg-[#10201d] text-white' },
                    { initials: 'HT', bg: 'bg-[#ffce44] text-[#10201d]' },
                    { initials: 'BS', bg: 'bg-[#197d72] text-white' },
                  ].map((av) => (
                    <span
                      key={av.initials}
                      className={`w-9 h-9 rounded-full ${av.bg} border-2 border-[#fbfbf7] text-[10.5px] font-extrabold flex items-center justify-center shadow-xs`}
                    >
                      {av.initials}
                    </span>
                  ))}
                </div>
                <div className={`text-xs sm:text-[12.5px] leading-snug text-center sm:text-start ${isUr ? 'font-urdu' : ''}`}>
                  <div className="font-extrabold text-[#10201d]">
                    {isUr
                      ? 'ٹک شاپ، کریانہ اور جنرل اسٹورز کے لیے بنایا گیا'
                      : 'Built for Tuck Shops, Kiryana & Retail Stores'}
                  </div>
                  <div className="text-[#5a6d69] font-semibold">
                    {isUr
                      ? '100% محفوظ الگ ڈیٹا · کوئی اشتہار نہیں'
                      : '100% isolated shop data · Zero ads · Verified access'}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: ARCHITECTURAL BENTO HERO STAGE (Shop Photo + Live Closing Card + Sale Toast + Seal) */}
            <div className="hero-enter hero-enter-2 lg:col-span-6 relative pb-10 sm:pb-8 lg:pl-4">
              {/* Soft Architectural Backdrop Frame */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -inset-2.5 lg:left-2 lg:right-2 lg:-top-2 lg:bottom-4 rounded-[36px] bg-gradient-to-br from-[#e7efe9] via-[#f2f1e4] to-[#e2ebe7] border border-[#dce4de]"
              />

              {/* Primary Framed Daylight Retail Shop Photo */}
              <div className="relative rounded-[28px] overflow-hidden border-2 border-white shadow-[0_32px_70px_-28px_rgba(15,45,40,0.36)] bg-[#eef0e6]">
                <img
                  src="/landing-shop-bg.jpg"
                  alt="Bright modern retail shop interior with oak counter and smart Hisab Portal POS tablet"
                  className="w-full h-[270px] sm:h-[360px] lg:h-[420px] object-cover object-center"
                />
                {/* Crisp Top-Left Live Status Pill */}
                <div className="absolute top-3.5 left-3.5 bg-white/95 border border-[#e3e5da] rounded-full px-3 py-1.5 shadow-md flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                  </span>
                  <span className="text-[11px] font-extrabold text-[#10201d]">
                    {isUr ? 'شاپ لائیو · آٹو سیو' : 'Shop Live · Auto-Saved'}
                  </span>
                </div>
              </div>

              {/* Floating Top-Right Instant Sale Toast */}
              <div className="landing-float-b hidden sm:flex absolute -top-4 right-2 lg:-right-2 z-20 bg-white border border-[#dfe4d9] rounded-2xl px-3.5 py-2.5 shadow-[0_18px_40px_-14px_rgba(15,45,40,0.28)] items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="leading-tight" dir="ltr">
                  <div className="text-xs font-extrabold text-[#10201d]">
                    Sold: 2 kg Sugar <span className="font-urdu text-[#4f625e]">(چینی)</span>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                    +Rs. 40 profit · Just now
                  </div>
                </div>
              </div>

              {/* Floating Bottom-Left Deep Teal Closing Profit Card */}
              <div className="landing-float-a absolute -bottom-1 left-2 sm:-left-3 lg:-left-1 z-20 bg-[#0f6960] text-white border border-[#ffce44]/65 rounded-2xl p-4 shadow-[0_26px_54px_-16px_rgba(12,68,62,0.58)] w-[250px] sm:w-[290px]">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10.5px] font-bold uppercase tracking-wider text-[#ffce44] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                    {t.hero.floatProfitLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold text-white">
                    <TrendingUp className="w-3 h-3 text-[#ffce44]" />
                    +18.4%
                  </span>
                </div>
                <div className="text-2xl sm:text-[1.7rem] font-extrabold tracking-tight mt-1" dir="ltr">
                  +Rs. 14,820
                </div>

                {/* Smooth Rising Curve */}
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

                {/* Real Daily Breakdown Strip */}
                <div className="grid grid-cols-3 gap-1.5 pt-2.5 mt-1 border-t border-white/15 text-center" dir="ltr">
                  <div>
                    <div className="text-[9.5px] text-white/70 font-semibold">Sales</div>
                    <div className="text-[11px] font-extrabold text-white font-mono">48,600</div>
                  </div>
                  <div className="border-x border-white/15">
                    <div className="text-[9.5px] text-white/70 font-semibold">Cost</div>
                    <div className="text-[11px] font-extrabold text-white font-mono">32,430</div>
                  </div>
                  <div>
                    <div className="text-[9.5px] text-white/70 font-semibold">Exp</div>
                    <div className="text-[11px] font-extrabold text-[#ffce44] font-mono">1,350</div>
                  </div>
                </div>
              </div>

              {/* Rotating Awwwards Trust Seal Badge (Bottom-Right) */}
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
                  <text
                    fill="#10201d"
                    fontSize="10.2"
                    fontWeight="800"
                    letterSpacing="2.2"
                  >
                    <textPath href="#sealCircle">
                      30 DAYS FREE • TRUSTED •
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

          {/* Compact 4-Pillar Trust Bar */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {t.hero.metrics.map((m, i) => (
                <div
                  key={m.label}
                  className={`landing-reveal landing-delay-${i} rounded-2xl bg-white border border-[#e3e5da] px-4 py-4 sm:px-5 shadow-[0_8px_22px_-16px_rgba(15,45,40,0.18)] text-center sm:text-start`}
                >
                  <div className="text-2xl sm:text-[1.85rem] font-extrabold text-[#0f6960] tracking-tight">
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

        {/* INFINITE KINETIC MARQUEE RIBBON */}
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

        {/* INTERACTIVE LIVE DAILY HISAB SIMULATOR */}
        <section id="demo" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8">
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
          </div>

          {/* Realistic Register Frame */}
          <div className="landing-reveal rounded-[30px] bg-white border border-[#dfe2d6] shadow-[0_30px_70px_-30px_rgba(15,45,40,0.28)] overflow-hidden">
            {/* Simulated Window Top Bar */}
            <div className="bg-[#0f6960] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ffce44]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-300" />
                </div>
                <span className="text-xs sm:text-sm font-extrabold tracking-tight">
                  {isUr ? 'عباسی ٹک شاپ — لائیو رجسٹر' : 'Sample Shop — Daily Hisab Register'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addTeaExpense}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold cursor-pointer transition ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5 text-[#ffce44]" />
                  <span>{t.demo.addExpense}</span>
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

            {/* Live KPI Strip */}
            <div key={pulseKey} className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 sm:p-6 bg-[#f6f6f0] border-b border-[#e5e7dc]">
              <div className="rounded-2xl bg-white border border-[#e3e5da] p-4">
                <div className={`text-[11px] font-bold uppercase tracking-wider text-[#5b6f6b] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                  {t.demo.sales}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#10201d] mt-1 landing-pop">
                  Rs. {demoSales.toLocaleString('en-PK')}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-[#e3e5da] p-4">
                <div className={`text-[11px] font-bold uppercase tracking-wider text-[#5b6f6b] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                  {t.demo.cost}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#475b57] mt-1">
                  Rs. {demoCost.toLocaleString('en-PK')}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-[#e3e5da] p-4">
                <div className={`text-[11px] font-bold uppercase tracking-wider text-rose-700 ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                  {t.demo.expenses}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold text-rose-700 mt-1 landing-pop">
                  Rs. {demoExpenses.toLocaleString('en-PK')}
                </div>
              </div>
              <div className="rounded-2xl bg-[#0f6960] text-white p-4 shadow-md">
                <div className={`text-[11px] font-bold uppercase tracking-wider text-[#ffce44] ${isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}`}>
                  {t.demo.netProfit}
                </div>
                <div className="text-xl sm:text-2xl font-extrabold mt-1 landing-pop">
                  Rs. {demoNetProfit.toLocaleString('en-PK')}
                </div>
              </div>
            </div>

            {/* Interactive Table */}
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
                        <td className="px-4 py-3.5 text-center font-mono text-xs text-[#475b57]">
                          <span>Rs. {item.cost}</span>
                          <span className="mx-1 text-[#95a4a0]">/</span>
                          <strong className="text-[#0f6960]">Rs. {item.sell}</strong>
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

            {/* Bottom Prompt */}
            <div className="bg-[#fafaf5] border-t border-[#e5e7dc] px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className={`text-xs sm:text-sm font-semibold text-[#475b57] text-center sm:text-start ${isUr ? 'font-urdu' : ''}`}>
                {t.demo.ctaNote}
              </p>
              <Link
                href="/register"
                className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0f6960] hover:bg-[#0a514a] text-white text-xs sm:text-sm font-extrabold transition shrink-0 ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                <span>{t.demo.ctaBtn}</span>
                <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </Link>
            </div>
          </div>
        </section>

        {/* BENTO GRID SHOWCASE (Awwwards Asymmetric Layout) */}
        <section id="features" className="bg-white border-y border-[#e4e6dc] py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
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
              {/* Wide Card 1: Qty vs Amount */}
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
                  <div className="inline-flex rounded-xl bg-black/20 p-1 gap-1">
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
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs sm:text-sm" dir="ltr">
                    <div className="rounded-xl bg-white/10 p-2.5">
                      <div className="text-[10px] text-white/70 font-sans">Input</div>
                      <div className="font-extrabold text-[#ffce44] mt-0.5">
                        {entryMode === 'qty' ? '3 kg' : 'Rs. 500'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/10 p-2.5">
                      <div className="text-[10px] text-white/70 font-sans">Rate</div>
                      <div className="font-extrabold mt-0.5">Rs. 170</div>
                    </div>
                    <div className="rounded-xl bg-white/15 p-2.5">
                      <div className="text-[10px] text-white/70 font-sans">Result</div>
                      <div className="font-extrabold text-emerald-300 mt-0.5">
                        {entryMode === 'qty' ? 'Rs. 510' : '2.94 kg'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Live Stock Bars */}
              <div className="landing-reveal landing-delay-1 md:col-span-5 rounded-[28px] bg-[#f5f5ee] border border-[#e3e5da] p-6 sm:p-7 flex flex-col justify-between gap-5">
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
                    { name: 'Milk Pack', pct: 82, label: '32 pack', color: 'bg-emerald-600' },
                    { name: 'Sugar (چینی)', pct: 24, label: '4 kg LOW', color: 'bg-amber-500' },
                    { name: 'Bread', pct: 12, label: '2 pack ALERT', color: 'bg-rose-500' },
                  ].map((bar) => (
                    <div key={bar.name} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{bar.name}</span>
                        <span className="text-[#475b57]">{bar.label}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white border border-[#e2e4d8] overflow-hidden">
                        <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 3: Bilingual Flip */}
              <div className="landing-reveal md:col-span-4 rounded-[28px] bg-[#fff5d6] border border-[#f2dc96] p-6 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[#10201d] text-[#ffce44] flex items-center justify-center">
                  <Languages className="w-5 h-5" />
                </div>
                <h3 className={`text-lg font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card3Title}
                </h3>
                <p className={`text-sm text-[#4f4320] ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card3Desc}
                </p>
                <div className="rounded-xl bg-white border border-[#eed790] px-3.5 py-2.5 flex items-center justify-between text-sm font-extrabold">
                  <span>Sugar</span>
                  <span className="text-[#0f6960]">↔</span>
                  <span className="font-urdu">چینی</span>
                </div>
              </div>

              {/* Card 4: Profit Waterfall */}
              <div className="landing-reveal landing-delay-1 md:col-span-4 rounded-[28px] bg-[#f5f5ee] border border-[#e3e5da] p-6 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[#0f6960] text-[#ffce44] flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <h3 className={`text-lg font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card4Title}
                </h3>
                <p className={`text-sm text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card4Desc}
                </p>
                <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold font-mono pt-1" dir="ltr">
                  <span className="px-2 py-1 rounded-lg bg-white border border-[#dfe2d5]">Sales</span>
                  <span>−</span>
                  <span className="px-2 py-1 rounded-lg bg-white border border-[#dfe2d5]">Cost</span>
                  <span>−</span>
                  <span className="px-2 py-1 rounded-lg bg-rose-100 text-rose-700">Exp</span>
                  <span>=</span>
                  <span className="px-2 py-1 rounded-lg bg-[#0f6960] text-[#ffce44]">Profit</span>
                </div>
              </div>

              {/* Card 5: Isolated Vaults */}
              <div className="landing-reveal landing-delay-2 md:col-span-4 rounded-[28px] bg-[#10201d] text-white p-6 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[#ffce44] text-[#10201d] flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className={`text-lg font-extrabold ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card5Title}
                </h3>
                <p className={`text-sm text-white/80 ${isUr ? 'font-urdu' : ''}`}>
                  {t.bento.card5Desc}
                </p>
                <div className="flex items-center gap-2 pt-1 text-xs font-bold">
                  <span className="px-3 py-1 rounded-lg bg-white/10 border border-white/15">Shop A</span>
                  <span className="text-[#ffce44] font-extrabold">✕</span>
                  <span className="px-3 py-1 rounded-lg bg-white/10 border border-white/15">Shop B</span>
                </div>
              </div>

              {/* Full-Width Card 6: A4 Printable Preview */}
              <div className="landing-reveal md:col-span-12 rounded-[28px] bg-[#f5f5ee] border border-[#e3e5da] p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
                <div className="space-y-3 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#dfe2d5] text-[#0f6960] text-[10.5px] font-extrabold uppercase tracking-wider">
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t.bento.card6Tag}</span>
                  </span>
                  <h3 className={`text-xl sm:text-2xl font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
                    {t.bento.card6Title}
                  </h3>
                  <p className={`text-sm text-[#4d605c] leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                    {t.bento.card6Desc}
                  </p>
                </div>

                {/* Mini Realistic A4 Sheet */}
                <div className="w-full max-w-md rounded-2xl bg-white border border-[#d6d8cb] shadow-[0_18px_40px_-20px_rgba(16,42,38,0.22)] p-4 sm:p-5 space-y-2.5 shrink-0" dir="ltr">
                  <div className="flex items-center justify-between border-b border-[#e5e7dc] pb-2">
                    <div className="text-xs font-extrabold text-[#0f6960]">DAILY HISAB — A4 SHEET</div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      PRINT READY
                    </span>
                  </div>
                  {[
                    ['Sugar (چینی)', '6 kg', 'Rs. 1,020', '+Rs. 120'],
                    ['Milk Pack (ملک پیک)', '14 pack', 'Rs. 1,050', '+Rs. 210'],
                    ['Cooking Oil', '5 L', 'Rs. 2,600', '+Rs. 350'],
                  ].map(([name, qty, total, profit]) => (
                    <div key={name} className="grid grid-cols-4 text-[11px] py-1 border-b border-dashed border-[#e8eae0] items-center">
                      <span className="font-bold text-[#10201d] col-span-1 truncate">{name}</span>
                      <span className="text-center text-[#5b6f6b]">{qty}</span>
                      <span className="text-center font-mono text-[#10201d]">{total}</span>
                      <span className="text-right font-mono font-extrabold text-emerald-700">{profit}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-1 text-xs font-extrabold text-[#0f6960]">
                    <span>Net Profit (After Expenses)</span>
                    <span className="font-mono">Rs. 14,820</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* BEFORE vs AFTER */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-9">
          <div className="landing-reveal text-center space-y-2 max-w-2xl mx-auto">
            <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>
              {t.compare.heading}
            </h2>
            <p className={`text-sm sm:text-base text-[#4d605c] ${isUr ? 'font-urdu' : ''}`}>
              {t.compare.sub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="landing-reveal rounded-[28px] bg-white border border-rose-200 p-6 sm:p-8 space-y-4 shadow-xs">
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
        </section>

        {/* 3-STEP SMOOTH ONBOARDING */}
        <section className="bg-white border-y border-[#e4e6dc] py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 relative">
              {t.steps.items.map((step, i) => (
                <article
                  key={step.num}
                  className={`landing-reveal landing-delay-${i} rounded-[26px] bg-[#f5f5ee] border border-[#e3e5da] p-6 sm:p-7 space-y-3`}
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
          </div>
        </section>

        {/* PRICING — 1ST MONTH FREE + HONEST MONTHLY */}
        <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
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
                    : 'bg-white text-[#10201d] border border-[#e2e4d8] shadow-sm'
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
                      <span className="text-4xl font-extrabold tracking-tight">
                        {plan.price}
                      </span>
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
                      plan.highlighted ? 'border-white/20' : 'border-[#eaebe2]'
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
                  href="/register"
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
                className="px-3 py-1 rounded-full bg-white border border-[#dfe2d5] font-extrabold text-[#10201d]"
              >
                {pm}
              </span>
            ))}
          </div>
        </section>

        {/* SECURITY & TRUST PILLARS (DailyHisab-inspired Privacy Section) */}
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

        {/* FAQ ACCORDION */}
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
            {t.faq.items.map((item) => (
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

        {/* MONUMENTAL FINAL CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
          <div className="landing-reveal rounded-[34px] bg-[#0f6960] px-6 py-12 sm:py-16 text-center space-y-5 text-white shadow-[0_28px_60px_-24px_rgba(15,105,96,0.6)] relative overflow-hidden">
            <div className="flex justify-center">
              <HisabLogo size="lg" tone="light" />
            </div>
            <h2 className={`text-2xl sm:text-4xl lg:text-5xl font-extrabold max-w-3xl mx-auto leading-[1.1] ${isUr ? 'font-urdu leading-[1.38]' : 'tracking-[-0.03em]'}`}>
              {t.finalCta.title}
            </h2>
            <p className={`text-sm sm:text-base text-white/90 max-w-xl mx-auto ${isUr ? 'font-urdu' : ''}`}>
              {t.finalCta.sub}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link
                href="/register"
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
          </div>
        </section>
      </main>

      {/* REFINED MULTI-COLUMN FOOTER */}
      <footer className="bg-white border-t border-[#e4e6dc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <HisabLogo size="md" tone="dark" />
            <p className={`text-xs sm:text-[13px] text-[#536764] leading-relaxed max-w-xs ${isUr ? 'font-urdu' : ''}`}>
              {t.footer.tagline}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className={`font-extrabold text-[#10201d] ${isUr ? 'font-urdu' : ''}`}>{t.footer.colProduct}</div>
            <ul className={`space-y-2 text-[#4d605c] font-medium ${isUr ? 'font-urdu' : ''}`}>
              <li><a href="#demo" className="hover:text-[#0f6960]">{t.nav.demo}</a></li>
              <li><a href="#features" className="hover:text-[#0f6960]">{t.nav.features}</a></li>
              <li><a href="#pricing" className="hover:text-[#0f6960]">{t.nav.pricing}</a></li>
              <li><a href="#security" className="hover:text-[#0f6960]">{t.nav.security}</a></li>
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
            <span>© {currentYear} Hisab Portal. {t.footer.rights}</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0f6960]">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile, Tablet &amp; Desktop Ready</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
