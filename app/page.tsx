import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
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

async function ActiveSessionStrip() {
  const session = await getSession();
  if (!session) return null;

  const dashboardHref = session.role === 'SUPER_ADMIN' ? '/admin' : '/shop';
  const label =
    session.role === 'SUPER_ADMIN' ? 'Admin Panel' : 'My Shop Register';

  return (
    <div className="bg-[#10201d] text-white border-b border-[#1c3833]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-white/90">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#ffce44] shrink-0" />
          <span>
            Signed in as <strong className="text-white">{session.fullName}</strong>
          </span>
        </span>
        <Link
          href={dashboardHref}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffce44] hover:bg-[#f4be26] text-[#142220] font-extrabold transition"
        >
          <span>Go to {label}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <ActiveSessionStrip />
      </Suspense>
      <LandingClient />
    </>
  );
}
