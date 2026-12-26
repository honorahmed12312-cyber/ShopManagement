import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseEntryDate, requireShopContext } from '@/lib/shop-context';
import { formatQty, formatSubUnit, round2 } from '@/lib/format';
import { attachTxnTag, generateTxnId, sanitizeTxnId } from '@/lib/txn-id';

export async function POST(request: NextRequest) {
  const queryTenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');

  try {
    const body = await request.json();
    const { context, errorResponse } = await requireShopContext(
      queryTenantId,
      body?.tenantId || queryTenantId,
      true
    );
    if (errorResponse || !context) return errorResponse!;

    const { shopId } = context;
    const productId = String(body?.productId ?? '').trim();
    const isCredit = Boolean(body?.isCredit);
    const creditNote = String(body?.notes ?? '').trim();
    const txnId = sanitizeTxnId(body?.transactionId) || generateTxnId();
    const rawQtyInput =
      body?.quantity !== undefined && body?.quantity !== '' && body?.quantity !== null
        ? Number(body.quantity)
        : null;
    const rawAmountInput =
      body?.amount !== undefined && body?.amount !== '' && body?.amount !== null
        ? Number(body.amount)
        : null;
    const isAmountMode = rawAmountInput !== null;
    const customSellingRate =
      body?.sellingRate !== undefined && body?.sellingRate !== '' && body?.sellingRate !== null
        ? Number(body.sellingRate)
        : null;
    const entryDate = parseEntryDate(body?.date);

    if (!productId) {
      return NextResponse.json(
        { error: 'Please select a product.' },
        { status: 400 }
      );
    }

    if (isAmountMode) {
      if (Number.isNaN(rawAmountInput) || rawAmountInput <= 0) {
        return NextResponse.json(
          { error: 'Enter a valid sale amount greater than 0.' },
          { status: 400 }
        );
      }
    } else if (rawQtyInput === null || Number.isNaN(rawQtyInput) || rawQtyInput <= 0) {
      return NextResponse.json(
        { error: 'Select a product and enter a valid quantity greater than 0.' },
        { status: 400 }
      );
    }

    if (customSellingRate !== null && (Number.isNaN(customSellingRate) || customSellingRate < 0)) {
      return NextResponse.json(
        { error: 'Enter a valid selling rate.' },
        { status: 400 }
      );
    }

    // Pre-check product and stock outside transaction to fail fast with clean 400/404
    const product = await prisma.product.findFirst({
      where: { id: productId, shopId },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found in your shop.' },
        { status: 404 }
      );
    }

    const purchaseRateAtSale = Number(product.purchaseRate);
    const sellingRate =
      customSellingRate !== null ? customSellingRate : Number(product.sellingRate);

    if (isAmountMode && sellingRate <= 0) {
      return NextResponse.json(
        { error: 'Selling rate must be greater than 0 to sell by amount.' },
        { status: 400 }
      );
    }

    const exactQty = isAmountMode
      ? rawAmountInput / sellingRate
      : rawQtyInput!;
    const quantity = Math.round((exactQty + Number.EPSILON) * 1000) / 1000;

    if (quantity <= 0) {
      return NextResponse.json(
        { error: 'Amount is too small for this selling rate.' },
        { status: 400 }
      );
    }

    const currentStock = Number(product.currentStock);
    if (currentStock < quantity) {
      const sub = formatSubUnit(quantity, product.unit);
      const reqLabel = sub
        ? `${formatQty(quantity)} ${product.unit} (${sub})`
        : `${formatQty(quantity)} ${product.unit}`;
      return NextResponse.json(
        {
          error: `Not enough stock! Available: ${formatQty(currentStock)} ${product.unit}, Requested: ${reqLabel}.`,
        },
        { status: 400 }
      );
    }

    const totalCost = round2(exactQty * purchaseRateAtSale);
    const totalSelling = isAmountMode
      ? round2(rawAmountInput)
      : round2(exactQty * sellingRate);
    const profit = round2(totalSelling - totalCost);

    const result = await prisma.$transaction(
      async (tx) => {
        // Atomic decrement guarded by currentStock >= quantity
        const updated = await tx.product.updateMany({
          where: {
            id: product.id,
            shopId,
            currentStock: { gte: quantity },
          },
          data: {
            currentStock: { decrement: quantity },
            sellingRate,
          },
        });

        if (updated.count === 0) {
          throw new Error('INSUFFICIENT_STOCK');
        }

        const rawSaleNote = isCredit
          ? creditNote || `Udhaar sale (${formatQty(quantity)} ${product.unit})`
          : creditNote || null;
        const saleNote = attachTxnTag(rawSaleNote, txnId);

        const sale = await tx.dailySale.create({
          data: {
            shopId,
            productId: product.id,
            entryDate,
            quantity,
            purchaseRateAtSale,
            sellingRate,
            totalCost,
            totalSelling,
            profit,
            isCredit,
            notes: saleNote,
          },
        });

        let customerId: string | null = null;
        if (isCredit) {
          // Create an unnamed customer entry in Customers Directory so the shopkeeper
          // can edit and fill in the customer's name later from /shop/khata.
          const customer = await tx.customer.create({
            data: {
              shopId,
              name: '',
              openingBalance: 0,
              notes: creditNote || `Auto-created from Udhaar sale (${product.nameEn})`,
            },
          });
          customerId = customer.id;

          await tx.customerTransaction.create({
            data: {
              shopId,
              customerId: customer.id,
              type: 'CREDIT',
              amount: totalSelling,
              entryDate,
              notes: attachTxnTag(
                creditNote
                  ? `${formatQty(quantity)} ${product.unit} ${product.nameEn} — ${creditNote}`
                  : `${formatQty(quantity)} ${product.unit} ${product.nameEn} (Udhaar Sale)`,
                txnId
              ),
            },
          });
        }

        return { sale, customerId };
      },
      { maxWait: 10000, timeout: 15000 }
    );

    return NextResponse.json(
      {
        ok: true,
        tenantId: shopId,
        isCredit,
        transactionId: txnId,
        customerId: result.customerId,
        sale: result.sale,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') {
      return NextResponse.json(
        { error: 'Not enough stock available for this sale.' },
        { status: 400 }
      );
    }
    console.error('Record sale error:', error);
    const message =
      error instanceof Error && error.message
        ? error.message.slice(0, 140)
        : 'Failed to record sale.';
    return NextResponse.json(
      { error: `Failed to record sale. (${message})` },
      { status: 500 }
    );
  }
}
