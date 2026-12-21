import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Start 1 Month Free — Register Your Shop Online',
  description:
    'Claim your 1st month 100% FREE (Rs. 0)! Register your tuck shop, kiryana store, or general store for smart English & Urdu daily hisab, stock alerts & profit reports.',
  alternates: {
    canonical: '/register',
    languages: {
      'en-PK': '/register',
      'ur-PK': '/register',
    },
  },
  openGraph: {
    title: `Start 1 Month Free | ${SITE_NAME}`,
    description:
      'Register in 2 minutes. Full bilingual daily hisab & stock register free for 30 days, then just Rs. 1,500/month.',
    url: '/register',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
