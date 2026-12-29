import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AnnouncementsClient } from '@/components/admin/AnnouncementsClient';
import { AdminPageSkeleton } from '@/components/shop/ShopSkeleton';

async function AnnouncementsContent() {
  const session = await getSession();
  if (!session) redirect('/login');
  if (session.role !== 'SUPER_ADMIN') redirect('/shop');

  const items = await prisma.announcement.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return (
    <AnnouncementsClient
      adminName={session.fullName}
      initialItems={items.map((x) => ({
        id: x.id,
        title: x.title,
        message: x.message,
        isActive: x.isActive,
        expiresAt: x.expiresAt ? x.expiresAt.toISOString() : null,
        createdAt: x.createdAt.toISOString(),
      }))}
    />
  );
}

export default function AdminAnnouncementsPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  );
}
