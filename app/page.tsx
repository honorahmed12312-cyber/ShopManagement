import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';

async function HomeRedirect() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  redirect(session.role === 'SUPER_ADMIN' ? '/admin' : '/shop');
  return null;
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeRedirect />
    </Suspense>
  );
}
