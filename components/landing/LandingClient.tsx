'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Gift,
  Languages,
  Layers,
  Lock,
  Printer,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  X,
  Zap,
} from 'lucide-react';
import { HisabLogo } from './HisabLogo';

type Lang = 'en' | 'ur';

const COPY = {
  en: {
    nav: {
      features: 'Features',
      pricing: 'Pricing',
      how: 'How it Works',
      faq: 'FAQ',
      signIn: 'Sign In',
      startFree: 'Start 1 Month Free',
    },
    hero: {
      badge: 'Trusted Digital Hisab for Shopkeepers',
      title: 'Stop Paper Register Mistakes. Know Your Real Profit Daily.',
      sub: 'A super simple, bilingual (English & Urdu) stock, sales, and expense register built for Tuck Shops, Kiryana Stores, and Retail Businesses. Start 1 full month 100% free — then continue at a very affordable monthly price.',
      ctaPrimary: 'Start 1 Month Free',
      ctaSecondary: 'Sign In to My Shop',
      note: 'No hidden charges · Cancel anytime · Setup in 2 minutes',
      trust: [
        { label: '1st Month FREE', sub: 'Full access at Rs. 0' },
        { label: '100% Private', sub: 'Your shop data only' },
        { label: 'EN + اردو', sub: 'Switch in one tap' },
        { label: 'Mobile & PC', sub: 'Works everywhere' },
      ],
    },
    compare: {
      heading: 'Why Shopkeepers Switch to Hisab Portal',
      sub: 'See how easy daily closing becomes compared to a paper notebook.',
      oldTitle: 'Old Paper Register',
      oldItems: [
        'Wrong totals and missing daily profit calculations',
        'Hard to check remaining stock without counting shelves',
        'Pages get torn, wet, or lost permanently',
        'Takes 30–60 minutes every night to close hisab',
      ],
      newTitle: 'With Hisab Portal',
      newItems: [
        'Exact sales, cost, expenses & net profit calculated automatically',
        'Live stock updates after every purchase and sale',
        'Safe encrypted cloud database — never lose a record',
        'Close your daily hisab in minutes & print A4 sheets',
      ],
    },
    features: {
      heading: 'Simple Tools That Actually Save Money',
      sub: 'No confusing accounting words. Built so anyone can use it from day one.',
      items: [
        {
          title: 'Sell by Qty or Amount',
          desc: 'Enter 2 packs or Rs. 100 directly — rate, cost, stock, and profit update on their own.',
        },
        {
          title: 'Live Stock Alerts',
          desc: 'Always know which items are running low so you never lose a customer sale.',
        },
        {
          title: 'Daily Expenses Ledger',
          desc: 'Add tea, rent, electricity, or delivery bills in seconds to see true take-home profit.',
        },
        {
          title: 'English & Urdu Both',
          desc: 'Use the entire portal in clear English or comfortable Urdu (RTL) whenever you like.',
        },
        {
          title: '100% Isolated Data',
          desc: 'Every shop gets its own locked account. No other shopkeeper can ever see your numbers.',
        },
        {
          title: 'Printable A4 Reports',
          desc: 'Clean print-ready daily register pages with one click for filing or record keeping.',
        },
      ],
    },
    pricing: {
      badge: 'Special Launch Offer',
      heading: '1 Month Completely FREE, Then Honest Monthly Pricing',
      sub: 'Try everything inside your real shop risk-free for 30 full days. After your free month, stay only if it saves you time and money.',
      plans: [
        {
          name: '1st Month Free Trial',
          tag: 'START HERE · FREE',
          price: 'Rs. 0',
          period: 'for your first 30 days',
          desc: 'Experience the full shop register risk-free with zero payment today.',
          features: [
            'Full daily sales, purchase & expense register',
            'Live stock deduction & low-stock alerts',
            'Bilingual English & Urdu interface',
            'Automatic daily net profit reports',
            'A4 printable register sheets',
            'Admin approval & onboarding help',
          ],
          cta: 'Claim 1 Month Free',
          highlighted: true,
        },
        {
          name: 'Monthly Standard',
          tag: 'MOST POPULAR',
          price: 'Rs. 1,500',
          period: 'per month (after free month)',
          desc: 'Less than Rs. 50/day for complete peace of mind and accurate profit tracking.',
          features: [
            'Everything included in the Free Month',
            'Unlimited daily sales, purchases & products',
            'Private isolated PostgreSQL cloud storage',
            'Works on phone, tablet & laptop',
            'Priority Super Admin support',
          ],
          cta: 'Start Free, Pay Later',
          highlighted: false,
        },
        {
          name: 'Yearly Pro',
          tag: 'SAVE 2 MONTHS',
          price: 'Rs. 15,000',
          period: 'per year (Rs. 1,250 / mo)',
          desc: 'Best value for established stores — get 2 full months free every year.',
          features: [
            'Everything in Monthly Standard',
            '2 months completely free (save Rs. 3,000)',
            'Dedicated shop support & setup assistance',
            'Price locked for the entire year',
            'Easy Easypaisa, JazzCash, Bank or Cash billing',
          ],
          cta: 'Start 1 Month Free',
          highlighted: false,
        },
      ],
    },
    steps: {
      heading: 'Start in 3 Easy Steps',
      sub: 'No software installation, no complicated setup.',
      items: [
        {
          num: '01',
          title: 'Register Your Shop',
          desc: 'Tap "Start 1 Month Free", enter your name, email, phone, and shop name.',
        },
        {
          num: '02',
          title: 'Quick Verification',
          desc: 'Our Admin verifies and activates your account so only trusted shops get access.',
        },
        {
          num: '03',
          title: 'Run Daily Hisab',
          desc: 'Sign in from your phone or PC, add items, and watch your real daily profit live.',
        },
      ],
    },
    guarantee: {
      title: 'Trusted, Verified & Built for Real Security',
      desc: 'Every shop account is reviewed before activation, protected with encrypted HTTP-only login sessions, and strictly isolated inside PostgreSQL so your rates, sales, and profits stay 100% yours.',
      points: [
        'Verified shopkeeper onboarding',
        'Encrypted password hashing (bcrypt)',
        'Strict multi-tenant isolation',
      ],
    },
    faq: {
      heading: 'Simple Answers to Common Questions',
      sub: 'Everything you want to know before starting your free month.',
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
      title: 'Give Your Shop a Smarter Register Today',
      sub: 'Try Hisab Portal 100% free for 1 month. Clear hisab, zero guesswork, very reasonable monthly price after.',
      btn: 'Start My 1 Month Free',
      loginLink: 'Already registered? Sign In',
    },
    footer: {
      tagline: 'Trusted Bilingual Daily Hisab & Shop Management System',
    },
  },
  ur: {
    nav: {
      features: 'خصوصیات',
      pricing: 'قیمت اور آفر',
      how: 'طریقہ کار',
      faq: 'سوالات',
      signIn: 'لاگ ان',
      startFree: '1 مہینہ فری شروع کریں',
    },
    hero: {
      badge: 'دکانداروں کا قابلِ اعتماد ڈیجیٹل حساب',
      title: 'کاغذی رجسٹر کی غلطیاں ختم کریں۔ روزانہ کا اصل منافع فوراً جانیں۔',
      sub: 'ٹک شاپ، کریانہ اسٹور اور ہر ریٹیل دکان کے لیے نہایت آسان، اردو اور انگریزی اسٹاک، سیل اور خرچ رجسٹر۔ پورا 1 مہینہ بالکل فری استعمال کریں — اس کے بعد انتہائی مناسب ماہانہ قیمت۔',
      ctaPrimary: '1 مہینہ بالکل فری شروع کریں',
      ctaSecondary: 'اپنی دکان لاگ ان کریں',
      note: 'کوئی چھپی ہوئی فیس نہیں · جب چاہیں بند کریں · صرف 2 منٹ میں سیٹ اپ',
      trust: [
        { label: 'پہلا مہینہ فری', sub: 'Rs. 0 میں مکمل استعمال' },
        { label: '100% پرائیویٹ', sub: 'صرف آپ کا دکان ڈیٹا' },
        { label: 'اردو + EN', sub: 'ایک کلک میں زبان بدلیں' },
        { label: 'موبائل اور پی سی', sub: 'ہر جگہ چلتا ہے' },
      ],
    },
    compare: {
      heading: 'دکاندار حساب پورٹل کیوں منتخب کرتے ہیں؟',
      sub: 'خود دیکھیں پرانے کاغذی رجسٹر اور آسان ڈیجیٹل سسٹم میں کتنا فرق ہے۔',
      oldTitle: 'پرانا کاغذی رجسٹر',
      oldItems: [
        'جمع تفریق کی غلطیاں اور غلط منافع کا حساب',
        'دکان میں بچا ہوا اسٹاک معلوم کرنا مشکل',
        'صفحے پھٹنے، گیلے ہونے یا گم ہونے کا خطرہ',
        'رات کو حساب بند کرنے میں 30 سے 60 منٹ لگ جاتے ہیں',
      ],
      newTitle: 'حساب پورٹل کے ساتھ',
      newItems: [
        'سیل، لاگت، اخراجات اور خالص منافع خودکار حساب',
        'ہر خریداری اور فروخت کے بعد اسٹاک لائیو اپ ڈیٹ',
        'محفوظ کلاؤڈ ڈیٹا بیس — ریکارڈ کبھی ضائع نہیں ہوتا',
        'چند منٹ میں حساب مکمل اور A4 پرنٹ تیار',
      ],
    },
    features: {
      heading: 'آسان ٹولز جو وقت اور پیسہ دونوں بچائیں',
      sub: 'کوئی مشکل اکاؤنٹنگ نہیں — پہلے ہی دن کوئی بھی آسانی سے چلا سکتا ہے۔',
      items: [
        {
          title: 'مقدار یا رقم سے فروخت',
          desc: 'چاہے 2 پیک لکھیں یا سیدھا Rs. 100 — ریٹ، لاگت، اسٹاک اور منافع خود بخود نکل آئے گا۔',
        },
        {
          title: 'کم اسٹاک کا الرٹ',
          desc: 'کون سی چیز ختم ہونے والی ہے پہلے سے جانیں تاکہ کوئی گاہک خالی ہاتھ نہ جائے۔',
        },
        {
          title: 'روزانہ اخراجات کا کھاتہ',
          desc: 'چائے، کرایہ، بجلی یا کرایہ گاڑی کے اخراجات درج کر کے اصل بچت دیکھیں۔',
        },
        {
          title: 'اردو اور انگریزی دونوں',
          desc: 'پورا پورٹل صاف اردو (RTL) یا انگریزی میں اپنی سہولت سے استعمال کریں۔',
        },
        {
          title: '100% محفوظ اور الگ ڈیٹا',
          desc: 'ہر دکان کا اکاؤنٹ الگ ہوتا ہے۔ کوئی دوسرا دکاندار آپ کا ریکارڈ نہیں دیکھ سکتا۔',
        },
        {
          title: 'A4 پرنٹ ایبل رپورٹس',
          desc: 'ایک کلک میں صاف ستھرا روزانہ حساب رجسٹر پرنٹ کریں اور ریکارڈ محفوظ رکھیں۔',
        },
      ],
    },
    pricing: {
      badge: 'خصوصی لانچ آفر',
      heading: 'پہلا پورا مہینہ بالکل فری، پھر انتہائی مناسب ماہانہ قیمت',
      sub: 'پہلے پورے 30 دن اپنی اصل دکان پر بغیر کسی خرچ کے آزمائیں۔ پسند آئے تو انتہائی مناسب فیس پر جاری رکھیں۔',
      plans: [
        {
          name: 'پہلا مہینہ فری ٹرائل',
          tag: 'یہاں سے شروع کریں · فری',
          price: 'Rs. 0',
          period: 'پہلے 30 دن کے لیے',
          desc: 'بغیر کسی ادائیگی کے پورا شاپ رجسٹر مکمل طور پر آزمائیں۔',
          features: [
            'مکمل روزانہ سیل، خریداری اور اخراجات رجسٹر',
            'لائیو اسٹاک اور کم اسٹاک الرٹ',
            'اردو اور انگریزی دونوں زبانیں',
            'خودکار روزانہ خالص منافع رپورٹس',
            'A4 پرنٹ ایبل رجسٹر شیٹس',
            'ایڈمن کی تصدیق اور سیٹ اپ مدد',
          ],
          cta: '1 مہینہ فری حاصل کریں',
          highlighted: true,
        },
        {
          name: 'ماہانہ اسٹینڈرڈ',
          tag: 'سب سے زیادہ مقبول',
          price: 'Rs. 1,500',
          period: 'ماہانہ (فری مہینے کے بعد)',
          desc: 'روزانہ صرف Rs. 50 سے بھی کم میں پورا سکون اور درست منافع کا حساب۔',
          features: [
            'فری مہینے کی تمام خصوصیات شامل',
            'لامحدود روزانہ سیل، خریداری اور آئٹمز',
            'محفوظ اور الگ کلاؤڈ اسٹوریج',
            'موبائل، ٹیبلیٹ اور لیپ ٹاپ پر چلتا ہے',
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
          desc: 'بڑی دکانوں کے لیے بہترین بچت — ہر سال پورے 2 مہینے بالکل فری۔',
          features: [
            'ماہانہ پلان کی تمام خصوصیات شامل',
            '2 مہینے بالکل فری (Rs. 3,000 کی بچت)',
            'مکمل سیٹ اپ اور دکان سپورٹ',
            'پورے سال کے لیے فکس قیمت',
            'EasyPaisa، JazzCash، بینک یا کیش ادائیگی',
          ],
          cta: '1 مہینہ فری شروع کریں',
          highlighted: false,
        },
      ],
    },
    steps: {
      heading: 'صرف 3 آسان مراحل میں شروع کریں',
      sub: 'نہ کوئی سافٹ ویئر انسٹال کرنا ہے، نہ مشکل سیٹ اپ۔',
      items: [
        {
          num: '01',
          title: 'دکان رجسٹر کریں',
          desc: 'اوپر بٹن دبائیں، اپنا نام، ای میل، فون اور دکان کا نام درج کریں۔',
        },
        {
          num: '02',
          title: 'فوری تصدیق',
          desc: 'ہمارا ایڈمن آپ کا اکاؤنٹ چیک کر کے محفوظ ایکسیس آن کر دیتا ہے۔',
        },
        {
          num: '03',
          title: 'روزانہ حساب چلائیں',
          desc: 'موبائل یا کمپیوٹر سے لاگ ان کریں، آئٹمز شامل کریں اور لائیو منافع دیکھیں۔',
        },
      ],
    },
    guarantee: {
      title: 'قابلِ اعتماد، تصدیق شدہ اور مکمل محفوظ',
      desc: 'ہر نئی دکان تصدیق کے بعد ایکٹیو ہوتی ہے۔ آپ کا پاسورڈ انکرپٹڈ رہتا ہے اور ہر دکان کا ڈیٹا الگ محفوظ رکھا جاتا ہے تاکہ آپ کی خریداری، ریٹ اور منافع صرف آپ تک رہے۔',
      points: [
        'تصدیق شدہ دکاندار اکاؤنٹس',
        'انکرپٹڈ پاسورڈ اور محفوظ سیشن',
        'ہر دکان کا مکمل الگ ڈیٹا بیس',
      ],
    },
    faq: {
      heading: 'عام سوالات کے آسان جوابات',
      sub: 'فری مہینہ شروع کرنے سے پہلے سب کچھ صاف جان لیں۔',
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
      title: 'آج ہی اپنی دکان کو جدید اور آسان بنائیں',
      sub: 'پورا 1 مہینہ بالکل فری آزمائیں۔ صاف حساب، کوئی غلطی نہیں، اور بعد میں انتہائی مناسب ماہانہ قیمت۔',
      btn: 'میرا 1 مہینہ فری شروع کریں',
      loginLink: 'پہلے سے اکاؤنٹ موجود ہے؟ لاگ ان کریں',
    },
    footer: {
      tagline: 'قابلِ اعتماد اردو اور انگریزی روزانہ حساب اور شاپ مینجمنٹ سسٹم',
    },
  },
} as const;

const FEATURE_ICONS = [Zap, Layers, BarChart3, Languages, ShieldCheck, Printer];
const TRUST_ICONS = [Gift, Lock, Languages, Smartphone];

export function LandingClient() {
  const [lang, setLang] = useState<Lang>('en');

  useEffect(() => {
    const saved = window.localStorage.getItem('shop_lang');
    if (saved === 'en' || saved === 'ur') {
      setLang(saved);
    }
  }, []);

  function switchLang(next: Lang) {
    setLang(next);
    window.localStorage.setItem('shop_lang', next);
  }

  const isUr = lang === 'ur';
  const t = COPY[lang];

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#1d2026] text-white"
      dir={isUr ? 'rtl' : 'ltr'}
    >
      {/* Fixed Modern Smart Retail Shop Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src="/landing-shop-bg.jpg"
          alt="Modern smart retail store checkout counter with tablet daily hisab POS and stocked grocery shelves at evening dusk"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#062420]/55 via-[#072622]/42 to-[#041614]/72" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-3.5 sm:py-6 space-y-6 sm:space-y-8">
        {/* STICKY LIQUID-GLASS NAVBAR */}
        <header className="sticky top-3 z-40 liquid-glass-shell rounded-2xl sm:rounded-full px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2.5">
          <Link href="/" className="shrink-0" aria-label="Hisab Portal Home">
            <HisabLogo size="sm" tone="light" />
          </Link>

          <nav
            aria-label="Primary"
            className={`hidden lg:flex items-center gap-5 text-[13px] font-bold text-white/90 ${
              isUr ? 'font-urdu text-sm' : ''
            }`}
          >
            <a href="#features" className="hover:text-white transition">
              {t.nav.features}
            </a>
            <a href="#pricing" className="hover:text-white transition">
              {t.nav.pricing}
            </a>
            <a href="#how-it-works" className="hover:text-white transition">
              {t.nav.how}
            </a>
            <a href="#faq" className="hover:text-white transition">
              {t.nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Language Switcher */}
            <div className="inline-flex items-center rounded-full liquid-glass-pill p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => switchLang('en')}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold cursor-pointer transition ${
                  lang === 'en'
                    ? 'bg-white text-[#111318] shadow-xs'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchLang('ur')}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold font-urdu cursor-pointer transition ${
                  lang === 'ur'
                    ? 'bg-white text-[#111318] shadow-xs'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                اردو
              </button>
            </div>

            <Link
              href="/login"
              className={`hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full liquid-glass-pill text-xs font-bold text-white hover:bg-white/30 transition ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              {t.nav.signIn}
            </Link>

            <Link
              href="/register"
              className={`inline-flex items-center gap-1 px-3 sm:px-4 py-1.5 rounded-full bg-[#ffce44] hover:bg-[#f4be26] text-[#111318] text-[11.5px] sm:text-xs font-extrabold shadow-[0_8px_20px_-8px_rgba(255,206,68,0.75)] transition ${
                isUr ? 'font-urdu' : ''
              }`}
            >
              <span className="hidden min-[430px]:inline">{t.nav.startFree}</span>
              <span className="min-[430px]:hidden">{isUr ? 'فری' : 'Free'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
            </Link>
          </div>
        </header>

        <main className="space-y-6 sm:space-y-8">
          {/* HERO SECTION */}
          <section className="liquid-glass-shell rounded-[28px] sm:rounded-[34px] p-1.5 sm:p-2.5">
            <div className="liquid-glass-left rounded-[22px] sm:rounded-[26px] px-5 py-9 sm:px-10 sm:py-12 lg:py-14 text-center space-y-6">
              {/* Trust Badge */}
              <div className="inline-flex items-center gap-2 rounded-full liquid-glass-pill px-4 py-1.5 text-[11.5px] sm:text-xs font-bold text-white shadow-sm">
                <BadgeCheck className="w-4 h-4 text-[#ffce44] shrink-0" />
                <span className={isUr ? 'font-urdu' : ''}>{t.hero.badge}</span>
              </div>

              {/* Headline */}
              <div className="space-y-4 max-w-4xl mx-auto">
                <h1
                  className={`font-extrabold text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.34)] ${
                    isUr
                      ? 'font-urdu text-3xl sm:text-5xl leading-[1.4]'
                      : 'text-[1.95rem] sm:text-5xl lg:text-[3.4rem] leading-[1.08] tracking-[-0.028em]'
                  }`}
                >
                  {t.hero.title}
                </h1>
                <p
                  className={`text-white/90 max-w-2xl mx-auto leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.28)] ${
                    isUr ? 'font-urdu text-sm sm:text-lg' : 'text-sm sm:text-base lg:text-[17px]'
                  }`}
                >
                  {t.hero.sub}
                </p>
              </div>

              {/* Primary CTAs */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/register"
                    className={`px-7 py-3.5 rounded-2xl bg-[#ffce44] hover:bg-[#f5bf25] active:scale-[0.99] text-[#111318] text-sm sm:text-[15px] font-extrabold shadow-[0_14px_30px_-10px_rgba(255,206,68,0.65)] transition inline-flex items-center gap-2 ${
                      isUr ? 'font-urdu text-base' : ''
                    }`}
                  >
                    <Gift className="w-4 h-4 shrink-0" />
                    <span>{t.hero.ctaPrimary}</span>
                    <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                  </Link>

                  <Link
                    href="/login"
                    className={`px-7 py-3.5 rounded-2xl bg-white/88 hover:bg-white text-[#111318] text-sm sm:text-[15px] font-bold shadow-lg transition inline-flex items-center gap-2 ${
                      isUr ? 'font-urdu text-base' : ''
                    }`}
                  >
                    <Store className="w-4 h-4 shrink-0" />
                    <span>{t.hero.ctaSecondary}</span>
                  </Link>
                </div>

                <p className={`text-[11.5px] sm:text-xs font-semibold text-white/85 ${isUr ? 'font-urdu' : ''}`}>
                  {t.hero.note}
                </p>
              </div>

              {/* 4 Trust Proof Badges */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 max-w-4xl mx-auto pt-3">
                {t.hero.trust.map((item, idx) => {
                  const Icon = TRUST_ICONS[idx];
                  return (
                    <div
                      key={item.label}
                      className="liquid-glass-mini rounded-2xl p-3.5 flex flex-col items-center text-center gap-1"
                    >
                      <div className="w-8 h-8 rounded-xl bg-white/92 text-[#0f6960] flex items-center justify-center mb-0.5 shadow-xs">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className={`text-sm font-extrabold text-white ${isUr ? 'font-urdu' : ''}`}>
                        {item.label}
                      </div>
                      <div className={`text-[11px] text-white/80 ${isUr ? 'font-urdu' : ''}`}>
                        {item.sub}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* BEFORE vs AFTER COMPARISON */}
          <section className="liquid-glass-shell rounded-[28px] p-5 sm:p-8 space-y-5">
            <div className="text-center space-y-1.5">
              <h2
                className={`text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318] ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                {t.compare.heading}
              </h2>
              <p className={`text-xs sm:text-sm text-[#272b35] max-w-xl mx-auto ${isUr ? 'font-urdu' : ''}`}>
                {t.compare.sub}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Old Paper Way */}
              <div className="rounded-2xl bg-rose-50/75 border border-rose-200/85 p-5 sm:p-6 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-rose-800 font-extrabold text-sm">
                  <span className="w-7 h-7 rounded-lg bg-rose-600/15 flex items-center justify-center">
                    <X className="w-4 h-4" />
                  </span>
                  <span className={isUr ? 'font-urdu text-base' : ''}>{t.compare.oldTitle}</span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-rose-950/90">
                  {t.compare.oldItems.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <X className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span className={isUr ? 'font-urdu' : ''}>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* With Hisab Portal */}
              <div className="rounded-2xl bg-gradient-to-br from-[#0f6960] to-[#0a4b44] border border-emerald-300/35 p-5 sm:p-6 space-y-3.5 text-white shadow-lg">
                <div className="inline-flex items-center gap-2 font-extrabold text-sm">
                  <span className="w-7 h-7 rounded-lg bg-[#ffce44] text-[#111318] flex items-center justify-center">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </span>
                  <span className={isUr ? 'font-urdu text-base' : ''}>{t.compare.newTitle}</span>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-white/92">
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

          {/* FEATURES GRID */}
          <section id="features" className="liquid-glass-shell rounded-[28px] p-5 sm:p-8 space-y-5">
            <div className="text-center space-y-1.5">
              <h2
                className={`text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318] ${
                  isUr ? 'font-urdu' : ''
                }`}
              >
                {t.features.heading}
              </h2>
              <p className={`text-xs sm:text-sm text-[#272b35] max-w-xl mx-auto ${isUr ? 'font-urdu' : ''}`}>
                {t.features.sub}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              {t.features.items.map((item, idx) => {
                const Icon = FEATURE_ICONS[idx];
                return (
                  <article
                    key={item.title}
                    className="rounded-2xl bg-white/68 border border-white/85 p-5 shadow-xs space-y-2"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#0f6960] text-[#ffce44] flex items-center justify-center shadow-sm">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className={`text-base font-extrabold text-[#111318] ${isUr ? 'font-urdu' : ''}`}>
                      {item.title}
                    </h3>
                    <p className={`text-xs sm:text-[13px] leading-relaxed text-[#2c313c] ${isUr ? 'font-urdu' : ''}`}>
                      {item.desc}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* PRICING & 1-MONTH FREE OFFER */}
          <section id="pricing" className="liquid-glass-shell rounded-[28px] p-5 sm:p-8 space-y-6">
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f6960] text-[#ffce44] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                <span className={isUr ? 'font-urdu normal-case tracking-normal text-xs' : ''}>
                  {t.pricing.badge}
                </span>
              </span>
              <h2
                className={`text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318] ${
                  isUr ? 'font-urdu leading-[1.35]' : ''
                }`}
              >
                {t.pricing.heading}
              </h2>
              <p className={`text-xs sm:text-sm text-[#272b35] ${isUr ? 'font-urdu' : ''}`}>
                {t.pricing.sub}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              {t.pricing.plans.map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-3xl p-6 flex flex-col justify-between gap-5 transition ${
                    plan.highlighted
                      ? 'bg-gradient-to-br from-[#0f6960] via-[#0c564f] to-[#083c36] text-white border-2 border-[#ffce44] shadow-[0_24px_50px_-18px_rgba(15,105,96,0.65)]'
                      : 'bg-white/75 text-[#111318] border border-white/90 shadow-sm'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10.5px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                          plan.highlighted
                            ? 'bg-[#ffce44] text-[#111318]'
                            : 'bg-[#0f6960]/12 text-[#0f6960]'
                        } ${isUr ? 'font-urdu normal-case tracking-normal text-[11px]' : ''}`}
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
                        <span className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                          {plan.price}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            plan.highlighted ? 'text-white/80' : 'text-[#4c5260]'
                          } ${isUr ? 'font-urdu' : ''}`}
                        >
                          {plan.period}
                        </span>
                      </div>
                      <p
                        className={`text-xs mt-2 leading-relaxed ${
                          plan.highlighted ? 'text-white/85' : 'text-[#313641]'
                        } ${isUr ? 'font-urdu' : ''}`}
                      >
                        {plan.desc}
                      </p>
                    </div>

                    <ul className="space-y-2 pt-2 border-t border-current/12 text-xs sm:text-[13px]">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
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
                    className={`w-full py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                      plan.highlighted
                        ? 'bg-[#ffce44] hover:bg-[#f4be26] text-[#111318] shadow-md'
                        : 'bg-[#111318] hover:bg-[#232730] text-white'
                    } ${isUr ? 'font-urdu text-base' : ''}`}
                  >
                    <span>{plan.cta}</span>
                    <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* 3 STEPS + TRUST GUARANTEE */}
          <section id="how-it-works" className="liquid-glass-shell rounded-[28px] p-1.5 sm:p-2.5">
            <div className="liquid-glass-left rounded-[22px] p-5 sm:p-8 space-y-6">
              <div className="text-center space-y-1.5">
                <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight text-white ${isUr ? 'font-urdu' : ''}`}>
                  {t.steps.heading}
                </h2>
                <p className={`text-xs sm:text-sm text-white/85 max-w-xl mx-auto ${isUr ? 'font-urdu' : ''}`}>
                  {t.steps.sub}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                {t.steps.items.map((step) => (
                  <article key={step.num} className="liquid-glass-mini rounded-2xl p-5 space-y-2">
                    <span className="inline-block text-xs font-extrabold tracking-widest text-[#111318] bg-[#ffce44] px-2.5 py-0.5 rounded-full">
                      {isUr ? `مرحلہ ${step.num}` : `STEP ${step.num}`}
                    </span>
                    <h3 className={`text-base font-extrabold text-white ${isUr ? 'font-urdu' : ''}`}>
                      {step.title}
                    </h3>
                    <p className={`text-xs sm:text-[13px] leading-relaxed text-white/85 ${isUr ? 'font-urdu' : ''}`}>
                      {step.desc}
                    </p>
                  </article>
                ))}
              </div>

              {/* Trusted Security Strip */}
              <div className="rounded-2xl bg-white/14 border border-white/30 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex items-start gap-3.5 max-w-2xl">
                  <div className="w-11 h-11 rounded-2xl bg-white text-[#0f6960] flex items-center justify-center shrink-0 shadow-md">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className={`text-base font-extrabold text-white ${isUr ? 'font-urdu' : ''}`}>
                      {t.guarantee.title}
                    </h3>
                    <p className={`text-xs sm:text-[13px] text-white/85 mt-1 leading-relaxed ${isUr ? 'font-urdu' : ''}`}>
                      {t.guarantee.desc}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap lg:flex-col gap-2 shrink-0">
                  {t.guarantee.points.map((pt) => (
                    <span
                      key={pt}
                      className={`inline-flex items-center gap-1.5 text-[11.5px] font-bold text-white bg-white/15 border border-white/25 px-3 py-1 rounded-full ${
                        isUr ? 'font-urdu' : ''
                      }`}
                    >
                      <BadgeCheck className="w-3.5 h-3.5 text-[#ffce44] shrink-0" />
                      <span>{pt}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* VISIBLE FAQ ACCORDION */}
          <section id="faq" className="liquid-glass-shell rounded-[28px] p-5 sm:p-8 space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318] ${isUr ? 'font-urdu' : ''}`}>
                {t.faq.heading}
              </h2>
              <p className={`text-xs sm:text-sm text-[#272b35] max-w-xl mx-auto ${isUr ? 'font-urdu' : ''}`}>
                {t.faq.sub}
              </p>
            </div>

            <div className="max-w-3xl mx-auto space-y-2.5">
              {t.faq.items.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl bg-white/68 border border-white/85 px-5 py-4 transition open:bg-white/85"
                >
                  <summary
                    className={`list-none cursor-pointer flex items-center justify-between gap-3 font-extrabold text-sm sm:text-[15px] text-[#111318] ${
                      isUr ? 'font-urdu' : ''
                    }`}
                  >
                    <span>{item.q}</span>
                    <ChevronDown className="w-4 h-4 shrink-0 text-[#2c313c] transition-transform group-open:rotate-180" />
                  </summary>
                  <p className={`mt-2.5 text-xs sm:text-[13.5px] leading-relaxed text-[#2c313c] ${isUr ? 'font-urdu' : ''}`}>
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </section>

          {/* FINAL STRONG CTA BANNER */}
          <section className="liquid-glass-shell rounded-[28px] p-1.5 sm:p-2.5">
            <div className="rounded-[22px] bg-gradient-to-r from-[#0c5d55] via-[#0f6960] to-[#0a4b44] px-6 py-10 sm:py-12 text-center space-y-4 border border-white/25 shadow-xl">
              <div className="flex justify-center">
                <HisabLogo size="lg" tone="light" />
              </div>
              <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white max-w-2xl mx-auto ${isUr ? 'font-urdu leading-[1.35]' : 'tracking-tight'}`}>
                {t.finalCta.title}
              </h2>
              <p className={`text-xs sm:text-sm text-white/90 max-w-xl mx-auto ${isUr ? 'font-urdu' : ''}`}>
                {t.finalCta.sub}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  href="/register"
                  className={`px-7 py-3.5 rounded-2xl bg-[#ffce44] hover:bg-[#f4be26] text-[#111318] text-sm sm:text-base font-extrabold shadow-lg transition inline-flex items-center gap-2 ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>{t.finalCta.btn}</span>
                  <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
                </Link>
                <Link
                  href="/login"
                  className={`text-xs sm:text-sm font-bold text-white underline underline-offset-4 hover:text-[#ffce44] transition ${
                    isUr ? 'font-urdu' : ''
                  }`}
                >
                  {t.finalCta.loginLink}
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* FOOTER */}
        <footer className="liquid-glass-shell rounded-2xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#1c2028]">
          <div className="flex items-center gap-3">
            <HisabLogo size="sm" tone="dark" />
            <span className={`hidden md:inline text-[#3b414e] font-medium ${isUr ? 'font-urdu' : ''}`}>
              · {t.footer.tagline}
            </span>
          </div>
          <div className={`flex flex-wrap items-center justify-center gap-4 font-bold ${isUr ? 'font-urdu' : ''}`}>
            <Link href="/login" className="hover:underline">
              {t.nav.signIn}
            </Link>
            <Link href="/register" className="hover:underline">
              {isUr ? 'رجسٹر کریں' : 'Register Shop'}
            </Link>
            <a href="/sitemap.xml" className="hover:underline">
              Sitemap
            </a>
            <a href="/llms.txt" className="hover:underline">
              LLMs
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
