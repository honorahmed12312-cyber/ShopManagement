import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Super Admin Control Center',
  description: 'Private Super Admin SaaS management dashboard.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
