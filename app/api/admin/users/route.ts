import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';
import { hashPassword } from '@/lib/password';
import { getShopCategoryPreset } from '@/lib/shop-category-presets';

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'shop';
}

export async function GET() {
  const { errorResponse } = await requireSuperAdmin();
  if (errorResponse) return errorResponse;

  const [users, shops, plans, templates] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
        shopId: true,
        lastLoginAt: true,
        createdAt: true,
        shop: {
          select: {
            id: true,
            name: true,
            status: true,
            city: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.shop.findMany({
      select: {
        id: true,
        name: true,
        city: true,
        status: true,
      },
      orderBy: { name: 'asc' },
    }),
    prisma.plan.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        durationDays: true,
        price: true,
      },
      orderBy: { price: 'asc' },
    }),
    prisma.starterTemplate.findMany({
      select: {
        id: true,
        name: true,
        category: true,
        _count: { select: { items: true } },
      },
      orderBy: { name: 'asc' },
    }),
  ]);

  return NextResponse.json({
    users,
    shops,
    plans: plans.map((p) => ({ ...p, price: Number(p.price) })),
    templates,
  });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;

  try {
    const body = await request.json();
    const username = String(body?.username ?? '').trim();
    const password = String(body?.password ?? '');
    const fullName = String(body?.fullName ?? '').trim();
    const phone = body?.phone ? String(body.phone).trim() : null;
    const email = body?.email ? String(body.email).trim() : null;
    const role = body?.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'SHOP_OWNER';

    if (!username || username.length < 3) {
      return NextResponse.json(
        { error: 'Username/Phone must be at least 3 characters.' },
        { status: 400 }
      );
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }
    if (!fullName) {
      return NextResponse.json(
        { error: 'Full name is required.' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { username } });
    if (existingUser) {
      return NextResponse.json(
        { error: `Username "${username}" is already taken.` },
        { status: 409 }
      );
    }

    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        return NextResponse.json(
          { error: `Email "${email}" is already in use.` },
          { status: 409 }
        );
      }
    }

    const passwordHash = await hashPassword(password);

    const created = await prisma.$transaction(async (tx) => {
      let targetShopId: string | null = null;
      let createdShopName: string | null = null;

      if (role === 'SHOP_OWNER') {
        const shopMode = body?.shopMode === 'existing' ? 'existing' : 'new';

        if (shopMode === 'existing') {
          const requestedShopId = String(body?.shopId ?? '').trim();
          const shop = await tx.shop.findUnique({
            where: { id: requestedShopId },
          });
          if (!shop) {
            throw new Error('SHOP_NOT_FOUND');
          }
          targetShopId = shop.id;
          createdShopName = shop.name;
        } else {
          const newShopName = String(body?.newShopName ?? '').trim();
          if (!newShopName) {
            throw new Error('SHOP_NAME_REQUIRED');
          }
          const city = body?.city ? String(body.city).trim() : null;
          const rawCat = body?.category ? String(body.category).trim() : '';
          const detected = getShopCategoryPreset(rawCat || null, newShopName).value;
          const category = rawCat || (detected !== 'Other' ? detected : 'General Store');
          const planId = body?.planId ? String(body.planId).trim() : null;
          const templateId = body?.templateId ? String(body.templateId).trim() : null;

          let durationDays = 30;
          let validPlanId: string | null = null;
          if (planId) {
            const plan = await tx.plan.findUnique({ where: { id: planId } });
            if (plan) {
              durationDays = plan.durationDays;
              validPlanId = plan.id;
            }
          }

          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + durationDays);

          const uniqueSlug = `${slugify(newShopName)}-${Date.now().toString(36).slice(-4)}`;

          const newShop = await tx.shop.create({
            data: {
              name: newShopName,
              subtitle: 'Daily Hisab - Stock & Sales Register',
              slug: uniqueSlug,
              ownerName: fullName,
              phone: phone || username,
              city,
              category,
              status: 'ACTIVE',
              planId: validPlanId,
              planExpiresAt: expiresAt,
              bilingualMode: true,
              lowStockThreshold: 5,
            },
          });

          targetShopId = newShop.id;
          createdShopName = newShop.name;

          if (templateId && templateId !== 'none') {
            const templateItems = await tx.starterTemplateItem.findMany({
              where: { templateId },
            });
            if (templateItems.length > 0) {
              await tx.product.createMany({
                data: templateItems.map((item) => ({
                  shopId: newShop.id,
                  nameEn: item.nameEn,
                  nameUr: item.nameUr,
                  unit: item.unit,
                  purchaseRate: item.purchaseRate,
                  sellingRate: item.sellingRate,
                  currentStock: item.defaultStock,
                })),
                skipDuplicates: true,
              });
            }
          }
        }
      }

      const user = await tx.user.create({
        data: {
          username,
          email,
          passwordHash,
          fullName,
          phone: phone || username,
          role,
          isActive: true,
          shopId: targetShopId,
        },
        select: {
          id: true,
          username: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          isActive: true,
          shopId: true,
          createdAt: true,
          shop: {
            select: { id: true, name: true, status: true, city: true },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: session.userId,
          shopId: targetShopId,
          action: 'CREATE_USER',
          details: `Created ${role} user "${username}"${
            createdShopName ? ` for shop "${createdShopName}"` : ''
          }`,
        },
      });

      return user;
    });

    return NextResponse.json({ ok: true, user: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'SHOP_NOT_FOUND') {
        return NextResponse.json({ error: 'Selected shop not found.' }, { status: 404 });
      }
      if (error.message === 'SHOP_NAME_REQUIRED') {
        return NextResponse.json(
          { error: 'New Shop Name is required for a Shopkeeper account.' },
          { status: 400 }
        );
      }
    }
    console.error('Create user error:', error);
    return NextResponse.json({ error: 'Failed to create user.' }, { status: 500 });
  }
}
