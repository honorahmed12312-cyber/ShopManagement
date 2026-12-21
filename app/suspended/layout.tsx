import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account Suspended',
  description: 'Temporary subscription hold notice.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function SuspendedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
