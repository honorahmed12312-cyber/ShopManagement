import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSuperAdmin } from '@/lib/admin-context';
import { invalidateAnnouncementCache } from '@/lib/shop-register-service';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;
  const { id } = await params;

  try {
    const existing = await prisma.announcement.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Announcement not found.' }, { status: 404 });
    }
    const body = await request.json();
    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        title:
          body?.title !== undefined ? String(body.title).trim() || existing.title : existing.title,
        message:
          body?.message !== undefined
            ? String(body.message).trim() || existing.message
            : existing.message,
        isActive: body?.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
        expiresAt:
          body?.expiresAt !== undefined
            ? body.expiresAt
              ? new Date(`${String(body.expiresAt).slice(0, 10)}T23:59:59.000Z`)
              : null
            : existing.expiresAt,
      },
    });
    invalidateAnnouncementCache();
    return NextResponse.json({ ok: true, announcement: updated });
  } catch (error) {
    console.error('Update announcement error:', error);
    return NextResponse.json({ error: 'Failed to update announcement.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireSuperAdmin();
  if (errorResponse || !session) return errorResponse!;
  const { id } = await params;

  try {
    await prisma.announcement.delete({ where: { id } });
    invalidateAnnouncementCache();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete announcement error:', error);
    return NextResponse.json({ error: 'Failed to delete announcement.' }, { status: 500 });
  }
}
