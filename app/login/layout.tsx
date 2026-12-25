import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Sign In — Daily Hisab & Digital Khata Portal',
  description:
    'Sign in to onlinekhataapp to track daily sales, stock inventory, expenses & live net profit in English and Urdu. Fast, private & mobile-friendly.',
  alternates: {
    canonical: '/login',
    languages: {
      'en-PK': '/login',
      'ur-PK': '/login',
    },
  },
  openGraph: {
    title: `Sign In to Your Shop | ${SITE_NAME}`,
    description:
      'Access your isolated bilingual daily hisab register or Super Admin SaaS control center.',
    url: '/login',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
