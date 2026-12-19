import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/password';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawIdentifier = String(
      body?.email ?? body?.username ?? body?.identifier ?? ''
    ).trim();
    const password = String(body?.password ?? '');

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: 'Email aur Password dono zaroori hain.' },
        { status: 400 }
      );
    }

    const userInclude = {
      shop: {
        select: {
          id: true,
          name: true,
          status: true,
          planExpiresAt: true,
        },
      },
    };

    // Prefer email lookup (case-insensitive), fallback to username so existing accounts without email stay accessible
    let user = await prisma.user.findFirst({
      where: {
        email: {
          equals: rawIdentifier.toLowerCase(),
          mode: 'insensitive',
        },
      },
      include: userInclude,
    });

    if (!user) {
      user = await prisma.user.findUnique({
        where: { username: rawIdentifier },
        include: userInclude,
      });
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email ya password.' },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid email ya password.' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        {
          error:
            'Aapka account abhi inactive hai. Admin ki approval/activation ke baad login karein.',
          code: 'ACCOUNT_INACTIVE',
        },
        { status: 403 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: user.id,
        shopId: user.shopId,
        action: 'LOGIN',
        details: `${user.role} logged in (${user.email || user.username})`,
      },
    });

    const token = await signSessionToken({
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      shopId: user.shopId,
      shopName: user.shop?.name ?? null,
    });

    let redirectTo = '/admin';
    if (user.role === 'SHOP_OWNER') {
      const isExpired =
        user.shop?.planExpiresAt && user.shop.planExpiresAt.getTime() < Date.now();
      if (!user.shop || user.shop.status === 'SUSPENDED' || isExpired) {
        redirectTo = '/suspended';
      } else {
        redirectTo = '/shop';
      }
    }

    const response = NextResponse.json({
      ok: true,
      role: user.role,
      redirectTo,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        shopId: user.shopId,
        shopName: user.shop?.name ?? null,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Login failed. Please check database connection.' },
      { status: 500 }
    );
  }
}
