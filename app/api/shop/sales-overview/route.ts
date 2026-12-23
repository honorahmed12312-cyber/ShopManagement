import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  formatDateIso,
  parseEntryDate,
  requireShopContext,
} from '@/lib/shop-context';
import { round2 } from '@/lib/format';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export async function GET(request: NextRequest) {
  const tenantId =
    request.nextUrl.searchParams.get('tenantId') ||
    request.nextUrl.searchParams.get('supportShopId');
  const { context, errorResponse } = await requireShopContext(
    tenantId,
    tenantId,
    true
  );
  if (errorResponse || !context) return errorResponse!;

  const { shopId } = context;
  const periodParam = request.nextUrl.searchParams.get('period') || 'week';
  const period =
    periodParam === 'month' || periodParam === 'year' ? periodParam : 'week';
  const anchor = parseEntryDate(request.nextUrl.searchParams.get('date'));

  if (period === 'week') {
    // 7 days Mon..Sun week containing anchor (or rolling 7 days)
    const dayOfWeek = anchor.getUTCDay(); // 0=Sun..6=Sat
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const start = new Date(anchor);
    start.setUTCDate(start.getUTCDate() + diffToMon);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 6);

    const [sales, khataPayments] = await Promise.all([
      prisma.dailySale.findMany({
        where: { shopId, isCredit: false, entryDate: { gte: start, lte: end } },
        select: { entryDate: true, totalSelling: true, profit: true },
      }),
      prisma.customerTransaction.findMany({
        where: { shopId, type: 'PAYMENT', entryDate: { gte: start, lte: end } },
        select: { entryDate: true, amount: true },
      }),
    ]);

    const points = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + i);
      const iso = formatDateIso(d);
      const daySales = sales.filter((s) => formatDateIso(s.entryDate) === iso);
      const dayPayments = khataPayments
        .filter((tx) => formatDateIso(tx.entryDate) === iso)
        .reduce((a, tx) => a + Number(tx.amount), 0);
      return {
        key: iso,
        label: DAY_NAMES[d.getUTCDay()],
        sales: round2(
          daySales.reduce((a, s) => a + Number(s.totalSelling), 0) + dayPayments
        ),
        profit: round2(daySales.reduce((a, s) => a + Number(s.profit), 0)),
      };
    });

    return NextResponse.json({ period, points });
  }

  if (period === 'month') {
    const year = anchor.getUTCFullYear();
    const month = anchor.getUTCMonth();
    const start = new Date(Date.UTC(year, month, 1));
    const end = new Date(Date.UTC(year, month + 1, 0));
    const daysInMonth = end.getUTCDate();

    const [sales, khataPayments] = await Promise.all([
      prisma.dailySale.findMany({
        where: { shopId, isCredit: false, entryDate: { gte: start, lte: end } },
        select: { entryDate: true, totalSelling: true, profit: true },
      }),
      prisma.customerTransaction.findMany({
        where: { shopId, type: 'PAYMENT', entryDate: { gte: start, lte: end } },
        select: { entryDate: true, amount: true },
      }),
    ]);

    // Group into clean 5 buckets: 1-6, 7-12, 13-18, 19-24, 25-end
    const buckets = [
      { from: 1, to: 6, label: '1–6' },
      { from: 7, to: 12, label: '7–12' },
      { from: 13, to: 18, label: '13–18' },
      { from: 19, to: 24, label: '19–24' },
      { from: 25, to: daysInMonth, label: `25–${daysInMonth}` },
    ];

    const points = buckets.map((b) => {
      const matching = sales.filter((s) => {
        const day = s.entryDate.getUTCDate();
        return day >= b.from && day <= b.to;
      });
      const paySum = khataPayments
        .filter((tx) => {
          const day = tx.entryDate.getUTCDate();
          return day >= b.from && day <= b.to;
        })
        .reduce((a, tx) => a + Number(tx.amount), 0);
      return {
        key: `${year}-${month + 1}-${b.label}`,
        label: b.label,
        sales: round2(
          matching.reduce((a, s) => a + Number(s.totalSelling), 0) + paySum
        ),
        profit: round2(matching.reduce((a, s) => a + Number(s.profit), 0)),
      };
    });

    return NextResponse.json({ period, points });
  }

  // period === 'year'
  const year = anchor.getUTCFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year, 11, 31));

  const [sales, khataPayments] = await Promise.all([
    prisma.dailySale.findMany({
      where: { shopId, isCredit: false, entryDate: { gte: start, lte: end } },
      select: { entryDate: true, totalSelling: true, profit: true },
    }),
    prisma.customerTransaction.findMany({
      where: { shopId, type: 'PAYMENT', entryDate: { gte: start, lte: end } },
      select: { entryDate: true, amount: true },
    }),
  ]);

  const points = MONTH_NAMES.map((label, mIdx) => {
    const matching = sales.filter((s) => s.entryDate.getUTCMonth() === mIdx);
    const paySum = khataPayments
      .filter((tx) => tx.entryDate.getUTCMonth() === mIdx)
      .reduce((a, tx) => a + Number(tx.amount), 0);
    return {
      key: `${year}-${mIdx + 1}`,
      label,
      sales: round2(
        matching.reduce((a, s) => a + Number(s.totalSelling), 0) + paySum
      ),
      profit: round2(matching.reduce((a, s) => a + Number(s.profit), 0)),
    };
  });

  return NextResponse.json({ period, points });
}
