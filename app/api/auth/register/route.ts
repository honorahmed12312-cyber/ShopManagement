import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/password';
import { seedDefaultProductsForShop } from '@/lib/starter-products';

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'shop';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body?.fullName ?? '').trim();
    const email = String(body?.email ?? '').trim().toLowerCase();
    const phone = String(body?.phone ?? body?.username ?? '').trim();
    const password = String(body?.password ?? '');
    const newShopName = String(body?.newShopName ?? body?.shopName ?? '').trim();
    const city = body?.city ? String(body.city).trim() : null;
    const category = body?.category ? String(body.category).trim() : 'Tuck Shop';

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { error: 'Full name is required.' },
        { status: 400 }
      );
    }

    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (!phone || phone.length < 3) {
      return NextResponse.json(
        { error: 'Phone number / username must be at least 3 characters.' },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    if (!newShopName || newShopName.length < 2) {
      return NextResponse.json(
        { error: 'Shop name is required.' },
        { status: 400 }
      );
    }

    const [existingEmail, existingUsername] = await Promise.all([
      prisma.user.findFirst({
        where: { email: { equals: email, mode: 'insensitive' } },
        select: { id: true },
      }),
      prisma.user.findUnique({
        where: { username: phone },
        select: { id: true },
      }),
    ]);

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Yeh email pehle se registered hai.' },
        { status: 409 }
      );
    }

    if (existingUsername) {
      return NextResponse.json(
        { error: 'Yeh phone number / username pehle se registered hai.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Find default trial plan if available
    const trialPlan = await prisma.plan.findFirst({
      where: { isActive: true },
      orderBy: { price: 'asc' },
      select: { id: true, durationDays: true },
    });

    const durationDays = trialPlan?.durationDays ?? 7;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    const uniqueSlug = `${slugify(newShopName)}-${Date.now().toString(36).slice(-4)}`;

    const created = await prisma.$transaction(async (tx) => {
      const shop = await tx.shop.create({
        data: {
          name: newShopName,
          subtitle: 'Daily Hisab - Stock & Sales Register',
          slug: uniqueSlug,
          ownerName: fullName,
          phone,
          city,
          category,
          status: 'ACTIVE',
          planId: trialPlan?.id ?? null,
          planExpiresAt: expiresAt,
          bilingualMode: true,
          lowStockThreshold: 5,
        },
        select: { id: true, name: true },
      });

      const user = await tx.user.create({
        data: {
          username: phone,
          email,
          passwordHash,
          fullName,
          phone,
          role: 'SHOP_OWNER',
          isActive: false, // Pending Super Admin activation
          shopId: shop.id,
        },
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          isActive: true,
        },
      });

      const seededCount = await seedDefaultProductsForShop(tx, shop.id);

      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          shopId: shop.id,
          action: 'REGISTER_USER',
          details: `Self-registered "${fullName}" (${email}) for shop "${shop.name}" with ${seededCount} default products — pending activation`,
        },
      });

      return { user, shop, seededCount };
    }, { timeout: 20000 });

    return NextResponse.json(
      {
        ok: true,
        message:
          'Registration complete! Aapka account abhi inactive hai. Admin ke active karne ke baad aap apni email se login kar sakein ge.',
        user: {
          email: created.user.email,
          fullName: created.user.fullName,
          shopName: created.shop.name,
          isActive: created.user.isActive,
          defaultProductsAdded: created.seededCount,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: 'Registration failed. Please try again.' },
      { status: 500 }
    );
  }
}
