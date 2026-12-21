import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { SITE_DESCRIPTION, SITE_TITLE } from '@/lib/seo';
import { LandingClient } from '@/components/landing/LandingClient';

export const metadata: Metadata = {
  title: {
    absolute: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: '/',
    languages: {
      'en-PK': '/',
      'ur-PK': '/',
    },
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

async function AuthenticatedRedirect() {
  const session = await getSession();
  if (session) {
    redirect(session.role === 'SUPER_ADMIN' ? '/admin' : '/shop');
  }
  return null;
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <AuthenticatedRedirect />
      </Suspense>
      <LandingClient />
    </>
  );
}
