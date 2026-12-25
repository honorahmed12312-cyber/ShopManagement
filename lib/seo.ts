export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://shop-management-lyart-five.vercel.app'
).replace(/\/+$/, '');

export const SITE_NAME = 'onlinekhataapp';
export const SITE_TAGLINE = '1 Month Free Daily Hisab & Shop Management System';
export const SITE_TITLE =
  'onlinekhataapp — 1 Month Free Daily Hisab & Shop Software for Every Business (EN/Urdu)';
export const SITE_DESCRIPTION =
  'Start 1 month completely FREE (Rs. 0)! Easy English & Urdu daily hisab, stock, sales, digital khata & supplier ledger for Mobile Shops, Kiryana Stores, Medical Stores, Garments, Hardware, Tuck Shops & any retail business in Pakistan. Then just Rs. 1,500/month.';

// High-intent 2026 search tags across English, Roman Urdu & Urdu (SEO / GEO / AEO / AIO)
export const SITE_KEYWORDS = [
  // Multi-business & Pakistani local terms
  'onlinekhataapp',
  'online khata app Pakistan',
  'daily hisab app Pakistan',
  'digital khata app Pakistan',
  'mobile shop management software Pakistan',
  'mobile accessories POS software',
  'kiryana store software Pakistan',
  'medical store inventory software Pakistan',
  'garments shop billing software Pakistan',
  'hardware store software Pakistan',
  'electronics shop POS Pakistan',
  'tuck shop management software',
  'general store billing software',
  'dukan hisab kitab app',
  'udhaar khata alternative',
  'supplier vendor ledger app',
  'shop management system free trial',
  'retail POS software Pakistan',
  'cloud billing software Pakistan',
  'small business accounting app Pakistan',
  'stock and sales register online',
  'inventory management software Pakistan',
  'bilingual shop software Urdu English',
  'profit and loss calculator for shopkeepers',
  'mobile hisab register app',
  'thermal receipt printing POS Pakistan',
  'offline shop management app Pakistan',
  'offline POS software with cloud sync',
  'multi-tenant shop management SaaS',
  'best shop software in Pakistan 2026',
  'affordable POS system Rs 1500 month',
  'low stock alert app for shops',
  'paperless shop register Pakistan',
  // High-intent Urdu search terms
  'دکان کا حساب کتاب',
  'موبائل شاپ سافٹ ویئر',
  'ڈیجیٹل کھاتہ ایپ',
  'کریانہ اسٹور سافٹ ویئر',
  'میڈیکل اسٹور سافٹ ویئر',
  'گارمنٹس شاپ سافٹ ویئر',
  'روزانہ سیل رجسٹر',
  'اسٹاک مینجمنٹ سسٹم',
  'منافع اور نقصان حساب',
];

export const GOOGLE_SITE_VERIFICATION =
  process.env.GOOGLE_SITE_VERIFICATION?.trim() || undefined;

export function absoluteUrl(path = '/'): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}

// Synced word-for-word with visible FAQs on LandingClient.tsx (AEO / Google Rich Results)
export const SEO_FAQS = [
  {
    question: 'Is the first month really 100% free?',
    answer:
      'Yes! Your first 30 days are completely free with full access to all shop features. You only pay the affordable monthly plan (Rs. 1,500/month) if you decide to continue after the free month.',
  },
  {
    question: 'What happens to my shop data if I want to continue after 1 month?',
    answer:
      'Nothing is lost. All your products, stock, sales, purchases, and expense history stay safely stored and ready as soon as your plan is renewed.',
  },
  {
    question: 'Can I use it in Urdu on my mobile phone?',
    answer:
      'Yes! It works smoothly on Android, iPhone, tablets, and laptops, and you can switch between English and Urdu (with clean RTL text) in one click.',
  },
  {
    question: 'Can other shopkeepers see my prices or daily sales?',
    answer:
      'Never. Every shop runs inside a completely isolated database workspace. Only your login (and Super Admin support when needed) can access your register.',
  },
  {
    question: 'Can I use it offline without internet?',
    answer:
      'Yes! Install onlinekhataapp once on your phone or laptop (via the Install App button). After your first online login, your shop panel works completely offline — add, edit, or delete products, record sales, expenses, reports, and print thermal receipts with zero internet. As soon as Wi-Fi or mobile data reconnects, everything auto-syncs safely to the cloud.',
  },
  {
    question: 'How can I pay after the free month ends?',
    answer:
      'Renewal is simple and local-friendly via Cash, Easypaisa, JazzCash, or Bank Transfer.',
  },
];

export function getRootJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        email: 'uzairahmed1231@gmail.com',
        telephone: '+92-315-5063557',
        logo: {
          '@type': 'ImageObject',
          url: absoluteUrl('/opengraph-image'),
          width: 1200,
          height: 630,
        },
        description: SITE_DESCRIPTION,
        areaServed: {
          '@type': 'Country',
          name: 'Pakistan',
        },
        knowsLanguage: ['en', 'ur'],
        knowsAbout: [
          'Daily Hisab Software',
          'Mobile Shop & Accessories POS',
          'Kiryana & General Store Management',
          'Medical Store & Pharmacy Inventory',
          'Garments & Retail Stock Control',
          'Hardware & Electronics Billing',
          'Customer Udhaar Khata & Supplier Ledger',
          'Bilingual English & Urdu Retail Software',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        inLanguage: ['en-PK', 'ur-PK'],
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}/#webpage`,
        url: absoluteUrl('/'),
        name: SITE_TITLE,
        description: SITE_DESCRIPTION,
        isPartOf: {
          '@id': `${SITE_URL}/#website`,
        },
        about: {
          '@id': `${SITE_URL}/#software`,
        },
        inLanguage: ['en-PK', 'ur-PK'],
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '#pricing h2', '#faq summary'],
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${SITE_URL}/#breadcrumbs`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: absoluteUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Register Free Shop',
            item: absoluteUrl('/register'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Sign In',
            item: absoluteUrl('/login'),
          },
        ],
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#software`,
        name: SITE_NAME,
        alternateName: [
          'Online Khata App',
          'Daily Hisab Portal',
          'Multi-Tenant Shop Management System',
          'Digital Khata & Stock Register',
        ],
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Retail Inventory, Daily Hisab & Sales Register',
        operatingSystem: 'Web, Android, iOS, Windows, macOS',
        url: absoluteUrl('/'),
        screenshot: absoluteUrl('/opengraph-image'),
        description: SITE_DESCRIPTION,
        inLanguage: ['en', 'ur'],
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'PKR',
          lowPrice: '0',
          highPrice: '15000',
          offerCount: 3,
          offers: [
            {
              '@type': 'Offer',
              name: '1st Month Free Trial',
              price: '0',
              priceCurrency: 'PKR',
              description:
                'Full 30-day free trial with complete access to sales, stock, expenses, offline PWA mode, bilingual UI, and thermal receipt printing.',
            },
            {
              '@type': 'Offer',
              name: 'Monthly Standard',
              price: '1500',
              priceCurrency: 'PKR',
              description:
                'Affordable flat monthly plan after the free month (less than Rs. 50/day).',
            },
            {
              '@type': 'Offer',
              name: 'Yearly Pro',
              price: '15000',
              priceCurrency: 'PKR',
              description:
                'Save 2 months free every year (effectively Rs. 1,250/month).',
            },
          ],
        },
        featureList: [
          'Works for Mobile Shops, Kiryana, Medical, Garments, Hardware, Electronics & Tuck Shops',
          'Bilingual English & Urdu interface with RTL support',
          'Daily sales tracking by quantity, rupee amount, or khata/udhaar',
          'Live inventory stock deduction, stock profit value & low-stock alerts',
          'Customer Khata (Udhaar) & Vendor (Supplier) ledger management',
          'Daily purchases and miscellaneous expenses ledger',
          'Automatic cost, revenue, and net profit calculation',
          'Multi-tenant PostgreSQL data isolation per shop',
          'Offline-first installable PWA with automatic cloud sync',
          'Thermal receipt printing (80mm / 58mm roll support)',
          'Easypaisa, JazzCash, Bank Transfer, and Cash billing support',
        ],
        provider: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: SEO_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
      {
        '@type': 'HowTo',
        '@id': `${SITE_URL}/#howto-onboard`,
        name: 'Start Using onlinekhataapp Free for 1 Month',
        description:
          'Three easy steps to move your retail shop from paper registers to a smart bilingual daily hisab system.',
        totalTime: 'PT2M',
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Register Your Shop',
            text: 'Tap Start 1 Month Free, enter your full name, email, phone number, password, and shop name.',
            url: absoluteUrl('/register'),
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Quick Verification',
            text: 'Our Admin verifies and activates your account so only trusted shops get access.',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Run Daily Hisab',
            text: 'Sign in from your phone or PC at /login, add items, and watch your real daily profit live.',
            url: absoluteUrl('/login'),
          },
        ],
      },
    ],
  };
}
