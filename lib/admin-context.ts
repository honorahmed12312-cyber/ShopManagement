import { NextResponse } from 'next/server';
import { getSession, type SessionPayload } from '@/lib/auth';

export async function requireSuperAdmin(): Promise<{
  session?: SessionPayload;
  errorResponse?: NextResponse;
}> {
  const session = await getSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (session.role !== 'SUPER_ADMIN') {
    return {
      errorResponse: NextResponse.json(
        { error: 'Forbidden: Super Admin access required.' },
        { status: 403 }
      ),
    };
  }
  return { session };
}
