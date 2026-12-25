import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, getSession } from '@/lib/auth';
import { prisma, withDbRetry } from '@/lib/prisma';

function clearCookieResponse(body: Record<string, unknown>, status: number) {
  const res = NextResponse.json(body, { status });
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { authenticated: false, code: 'UNAUTHENTICATED' },
      { status: 401 }
    );
  }

  try {
    const dbUser = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.userId },
        select: {
          id: true,
          role: true,
          isActive: true,
          shopId: true,
          shop: {
            select: {
              id: true,
              status: true,
              planExpiresAt: true,
            },
          },
        },
      })
    );

    if (!dbUser || !dbUser.isActive) {
      return clearCookieResponse(
        {
          authenticated: false,
          blocked: true,
          code: 'ACCOUNT_BLOCKED',
          error: 'Your account has been deactivated by Admin.',
        },
        403
      );
    }

    if (dbUser.role === 'SHOP_OWNER') {
      const expired =
        dbUser.shop?.planExpiresAt &&
        dbUser.shop.planExpiresAt.getTime() < Date.now();
      if (!dbUser.shop || dbUser.shop.status === 'SUSPENDED' || expired) {
        return NextResponse.json(
          {
            authenticated: true,
            blocked: true,
            code: 'SHOP_SUSPENDED',
            error: 'Subscription expired or shop suspended.',
          },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({
      authenticated: true,
      blocked: false,
      user: session,
    });
  } catch {
    // Transient DB error should NOT falsely log out an active shopkeeper
    return NextResponse.json(
      { authenticated: true, blocked: false, transient: true, user: session },
      { status: 200 }
    );
  }
}
