import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';
import { invalidateAnnouncementCache } from '@/lib/shop-register-service';

export async function POST(request: Request) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;

  try {
    const body = await request.json();
    const title = String(body?.title ?? '').trim();
    const message = String(body?.message ?? '').trim();
    const isActive = body?.isActive !== undefined ? Boolean(body.isActive) : true;
    const expiresAt = body?.expiresAt
      ? new Date(`${String(body.expiresAt).slice(0, 10)}T23:59:59.000Z`)
      : null;

    if (!title || !message) {
      return NextResponse.json(
        { error: 'Title and message are required.' },
        { status: 400 }
      );
    }

    const created = await prisma.announcement.create({
      data: {
        title,
        message,
        isActive,
        expiresAt: expiresAt && !Number.isNaN(expiresAt.getTime()) ? expiresAt : null,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorUserId: session.userId,
        action: 'CREATE_ANNOUNCEMENT',
        details: `Broadcast announcement: "${title}"`,
      },
    });

    invalidateAnnouncementCache();
    return NextResponse.json({ ok: true, announcement: created }, { status: 201 });
  } catch (error) {
    console.error('Create announcement error:', error);
    return NextResponse.json({ error: 'Failed to create announcement.' }, { status: 500 });
  }
}
