import type { Prisma } from '@prisma/client';

export const DEFAULT_STARTER_TEMPLATE_NAME = 'Tuck Shop Starter Pack';

/**
 * Copies starter template products into a newly created shop.
 * Defaults to "Tuck Shop Starter Pack" when templateId is omitted.
 * Uses skipDuplicates so it is always safe against the [shopId, nameEn] unique constraint.
 * Returns the number of products inserted.
 */
export async function seedDefaultProductsForShop(
  tx: Prisma.TransactionClient,
  shopId: string,
  templateId?: string | null
): Promise<number> {
  if (templateId === 'none') {
    return 0;
  }

  let targetTemplateId = templateId || null;

  if (!targetTemplateId) {
    const defaultTemplate = await tx.starterTemplate.findUnique({
      where: { name: DEFAULT_STARTER_TEMPLATE_NAME },
      select: { id: true },
    });
    targetTemplateId = defaultTemplate?.id ?? null;
  }

  if (!targetTemplateId) {
    return 0;
  }

  const templateItems = await tx.starterTemplateItem.findMany({
    where: { templateId: targetTemplateId },
    select: {
      nameEn: true,
      nameUr: true,
      unit: true,
      purchaseRate: true,
      sellingRate: true,
      defaultStock: true,
    },
    orderBy: { id: 'asc' },
  });

  if (templateItems.length === 0) {
    return 0;
  }

  const result = await tx.product.createMany({
    data: templateItems.map((item) => ({
      shopId,
      nameEn: item.nameEn,
      nameUr: item.nameUr,
      unit: item.unit,
      purchaseRate: item.purchaseRate,
      sellingRate: item.sellingRate,
      currentStock: item.defaultStock,
      isActive: true,
    })),
    skipDuplicates: true,
  });

  return result.count;
}
