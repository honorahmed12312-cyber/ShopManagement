'use client';

import { formatNum, formatQty } from '@/lib/format';
import type { RegisterResponse } from './types';

export type ThermalWidth = 'THERMAL_80' | 'THERMAL_58';

export function normalizeThermalWidth(format?: string | null): ThermalWidth {
  if (format === 'THERMAL_58') return 'THERMAL_58';
  return 'THERMAL_80';
}

export function applyThermalWidthAttr(format?: string | null) {
  if (typeof document === 'undefined') return;
  const w = normalizeThermalWidth(format);
  document.documentElement.setAttribute('data-thermal-width', w === 'THERMAL_58' ? '58' : '80');
}

export function triggerThermalPrint(format?: string | null) {
  applyThermalWidthAttr(format);
  window.print();
}

export function ThermalRegisterReceipt({
  data,
  dateLabel,
}: {
  data: RegisterResponse;
  dateLabel: string;
}) {
  const currency = data.shop.currencySymbol || 'Rs.';
  const activeRows = data.rows.filter((r) => r.soldQty > 0 || r.purchasedQty > 0 || (r.udhaarQty ?? 0) > 0);
  const rowsToPrint = activeRows.length > 0 ? activeRows : [];

  return (
    <div className="thermal-only print-receipt" dir="ltr">
      {/* Header */}
      <div className="text-center border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="text-[23px] font-black uppercase tracking-wide leading-tight break-words">
          {data.shop.name}
        </div>
        <div className="text-[13.5px] font-semibold leading-tight mt-0.5">
          {data.shop.subtitle}
        </div>
        <div className="text-[14px] font-extrabold mt-1">
          DAILY CLOSING RECEIPT
        </div>
        <div className="text-[13px] font-bold">
          {dateLabel}
        </div>
      </div>

      {/* Sold / Active Items */}
      <div className="border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between text-[13px] font-black border-b-2 border-black pb-1 mb-1.5">
          <span className="flex-1 min-w-0 pr-1">ITEM</span>
          <span className="w-[50px] shrink-0 text-center">QTY</span>
          <span className="w-[74px] shrink-0 text-right">AMOUNT</span>
        </div>

        {rowsToPrint.length === 0 ? (
          <div className="text-center text-[13.5px] font-semibold py-1">
            No sales/purchases recorded today.
          </div>
        ) : (
          rowsToPrint.map((row) => (
            <div key={row.productId} className="mb-2 text-[14px] leading-snug">
              <div className="font-extrabold text-[15.5px] leading-tight break-words">{row.nameEn}</div>
              <div className="flex justify-between items-baseline text-[13.5px] font-semibold">
                <span className="flex-1 min-w-0 pr-1">
                  {row.soldQty > 0
                    ? `Sale @ ${formatNum(row.sellingRate)}`
                    : `Buy @ ${formatNum(row.purchaseRate)}`}
                  {(row.udhaarQty ?? 0) > 0 ? ' (Khata)' : ''}
                </span>
                <span className="w-[50px] shrink-0 text-center font-bold whitespace-nowrap">
                  {formatQty(row.soldQty > 0 ? row.soldQty : row.purchasedQty)}
                </span>
                <span className="w-[74px] shrink-0 text-right font-extrabold whitespace-nowrap">
                  {formatNum(
                    row.soldQty > 0
                      ? row.totalSelling > 0
                        ? row.totalSelling
                        : row.udhaarAmount ?? 0
                      : row.totalCost
                  )}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Totals */}
      <div className="space-y-1 text-[14px] font-semibold border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between gap-2">
          <span>Today Purchase</span>
          <span className="font-extrabold whitespace-nowrap">{currency} {formatNum(data.kpis.todayPurchase)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Product Sales</span>
          <span className="font-extrabold whitespace-nowrap">{currency} {formatNum(data.kpis.todayProductSale)}</span>
        </div>
        {data.kpis.todayKhataPayments > 0 && (
          <div className="flex justify-between gap-2">
            <span>Khata Recovery</span>
            <span className="font-extrabold whitespace-nowrap">{currency} {formatNum(data.kpis.todayKhataPayments)}</span>
          </div>
        )}
        {data.kpis.todayUdhaarSales > 0 && (
          <div className="flex justify-between gap-2">
            <span>Udhaar (In Khata)</span>
            <span className="font-extrabold whitespace-nowrap">{currency} {formatNum(data.kpis.todayUdhaarSales)}</span>
          </div>
        )}
        <div className="flex justify-between gap-2 font-black text-[16.5px] pt-1 border-t-2 border-black">
          <span>TOTAL SALE</span>
          <span className="whitespace-nowrap">{currency} {formatNum(data.kpis.todaySale)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Gross Profit</span>
          <span className="font-extrabold whitespace-nowrap">{currency} {formatNum(data.kpis.todayProfit)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Expenses</span>
          <span className="font-extrabold whitespace-nowrap">- {currency} {formatNum(data.todayDetails.otherExpenses)}</span>
        </div>
        <div className="flex justify-between gap-2 font-black text-[18.5px] pt-1 border-t-2 border-black">
          <span>NET PROFIT</span>
          <span className="whitespace-nowrap">{currency} {formatNum(data.todayDetails.netProfit)}</span>
        </div>
      </div>

      {/* Expenses Breakdown */}
      {data.todayDetails.expenses.length > 0 && (
        <div className="border-b-2 border-dashed border-black pb-2 mb-2 text-[13.5px] font-semibold">
          <div className="font-black mb-1">EXPENSES</div>
          {data.todayDetails.expenses.map((ex) => (
            <div key={ex.id} className="flex justify-between gap-2">
              <span className="break-words min-w-0 pr-1">{ex.title}</span>
              <span className="font-extrabold shrink-0 whitespace-nowrap">{formatNum(ex.amount)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Stock Snapshot */}
      <div className="space-y-1 text-[13.5px] font-semibold border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between gap-2">
          <span>Stock Sale Val</span>
          <span className="font-bold whitespace-nowrap">{currency} {formatNum(data.kpis.totalStockValue)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Stock Cost Val</span>
          <span className="font-bold whitespace-nowrap">{currency} {formatNum(data.kpis.totalStockPurchaseValue)}</span>
        </div>
        <div className="flex justify-between gap-2 font-black">
          <span>Stock Profit</span>
          <span className="whitespace-nowrap">{currency} {formatNum(data.kpis.potentialStockProfit)}</span>
        </div>
      </div>

      <div className="text-center text-[13.5px] font-bold pt-1 space-y-0.5">
        <div className="font-black">*** THANK YOU ***</div>
        <div>Powered by onlinekhataapp</div>
        <div className="font-extrabold">Made by 03155063557</div>
      </div>
    </div>
  );
}

export interface CustomerReceiptData {
  receiptNo: string;
  shopName: string;
  shopSubtitle: string;
  currency: string;
  dateTimeLabel: string;
  isCredit: boolean;
  note?: string;
  items: Array<{
    nameEn: string;
    nameUr?: string | null;
    unit: string;
    quantity: number;
    sellingRate: number;
    lineTotal: number;
  }>;
  grandTotal: number;
}

/**
 * Customer-facing thermal sale receipt (80mm / 58mm).
 * Strictly hides purchaseRate, cost, and profit.
 */
export function ThermalCustomerSaleReceipt({
  receipt,
}: {
  receipt: CustomerReceiptData;
}) {
  return (
    <div className="thermal-only print-receipt" dir="ltr">
      <div className="text-center border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="text-[23px] font-black uppercase tracking-wide leading-tight break-words">
          {receipt.shopName}
        </div>
        {receipt.shopSubtitle && (
          <div className="text-[13.5px] font-semibold leading-tight mt-0.5">
            {receipt.shopSubtitle}
          </div>
        )}
        <div className="text-[14px] font-black mt-1">
          {receipt.isCredit ? 'KHATA / UDHAAR SLIP' : 'CASH SALE RECEIPT'}
        </div>
        <div className="text-[14px] font-extrabold font-mono mt-0.5">
          #{receipt.receiptNo}
        </div>
        <div className="text-[12.5px] font-bold">
          {receipt.dateTimeLabel}
        </div>
      </div>

      <div className="border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between text-[13px] font-black border-b-2 border-black pb-1 mb-1.5">
          <span className="flex-1 min-w-0 pr-1">ITEM</span>
          <span className="w-[50px] shrink-0 text-center">QTY</span>
          <span className="w-[74px] shrink-0 text-right">TOTAL</span>
        </div>

        {receipt.items.map((item, idx) => (
          <div key={`${item.nameEn}-${idx}`} className="mb-2 text-[14px] leading-snug">
            <div className="font-extrabold text-[15.5px] leading-tight break-words">
              {item.nameEn}
              {item.nameUr ? ` (${item.nameUr})` : ''}
            </div>
            <div className="flex justify-between items-baseline text-[13.5px] font-semibold">
              <span className="flex-1 min-w-0 pr-1">
                {receipt.currency} {formatNum(item.sellingRate)} / {item.unit}
              </span>
              <span className="w-[50px] shrink-0 text-center font-bold whitespace-nowrap">{formatQty(item.quantity)}</span>
              <span className="w-[74px] shrink-0 text-right font-extrabold whitespace-nowrap">
                {formatNum(item.lineTotal)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-1 text-[14px] font-semibold border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between gap-2 text-[13.5px]">
          <span>Total Items</span>
          <span className="font-extrabold">{receipt.items.length}</span>
        </div>
        <div className="flex justify-between gap-2 font-black text-[18.5px] pt-1 border-t-2 border-black">
          <span>TOTAL</span>
          <span className="whitespace-nowrap">{receipt.currency} {formatNum(receipt.grandTotal)}</span>
        </div>
        <div className="flex justify-between gap-2 text-[13px]">
          <span>Payment Mode</span>
          <span className="font-black whitespace-nowrap">{receipt.isCredit ? 'KHATA / UDHAAR' : 'CASH PAID'}</span>
        </div>
        {receipt.note && (
          <div className="text-[13px] pt-0.5 break-words">
            Note: {receipt.note}
          </div>
        )}
      </div>

      <div className="text-center text-[13.5px] font-bold pt-1 space-y-0.5">
        <div className="font-black">*** THANK YOU ***</div>
        <div>Powered by onlinekhataapp</div>
        <div className="font-extrabold">Made by 03155063557</div>
      </div>
    </div>
  );
}

export function ThermalReportReceipt({
  shopName,
  currency,
  from,
  to,
  totals,
  snapshot,
  dailyRows,
}: {
  shopName: string;
  currency: string;
  from: string;
  to: string;
  totals: {
    purchase: number;
    sale: number;
    grossProfit: number;
    expenses: number;
    netProfit: number;
  };
  snapshot?: {
    productCount: number;
    stockCostValue: number;
    stockSellingValue: number;
    potentialStockProfit: number;
    totalCustomerReceivable: number;
    totalVendorPayable: number;
  };
  dailyRows: Array<{
    date: string;
    purchase: number;
    sale: number;
    netProfit: number;
  }>;
}) {
  return (
    <div className="thermal-only print-receipt" dir="ltr">
      <div className="text-center border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="text-[23px] font-black uppercase leading-tight break-words">{shopName}</div>
        <div className="text-[14px] font-extrabold mt-0.5">SUMMARY REPORT</div>
        <div className="text-[13px] font-semibold">{from} to {to}</div>
      </div>

      <div className="space-y-1 text-[14px] font-semibold border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between gap-2">
          <span>Total Purchase</span>
          <span className="font-extrabold whitespace-nowrap">{currency} {formatNum(totals.purchase)}</span>
        </div>
        <div className="flex justify-between gap-2 font-black">
          <span>Total Sales</span>
          <span className="whitespace-nowrap">{currency} {formatNum(totals.sale)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Gross Profit</span>
          <span className="font-extrabold whitespace-nowrap">{currency} {formatNum(totals.grossProfit)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Expenses</span>
          <span className="font-extrabold whitespace-nowrap">- {currency} {formatNum(totals.expenses)}</span>
        </div>
        <div className="flex justify-between gap-2 font-black text-[18.5px] pt-1 border-t-2 border-black">
          <span>NET PROFIT</span>
          <span className="whitespace-nowrap">{currency} {formatNum(totals.netProfit)}</span>
        </div>
      </div>

      {snapshot && (
        <div className="space-y-1 text-[13.5px] font-semibold border-b-2 border-dashed border-black pb-2 mb-2">
          <div className="font-black">LIVE SNAPSHOT ({snapshot.productCount} items)</div>
          <div className="flex justify-between gap-2">
            <span>Stock Sale Val</span>
            <span className="font-bold whitespace-nowrap">{currency} {formatNum(snapshot.stockSellingValue)}</span>
          </div>
          <div className="flex justify-between gap-2 font-black">
            <span>Stock Profit</span>
            <span className="whitespace-nowrap">{currency} {formatNum(snapshot.potentialStockProfit)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Khata Receivable</span>
            <span className="font-bold whitespace-nowrap">{currency} {formatNum(snapshot.totalCustomerReceivable)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Vendor Payable</span>
            <span className="font-bold whitespace-nowrap">{currency} {formatNum(snapshot.totalVendorPayable)}</span>
          </div>
        </div>
      )}

      <div className="border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between text-[13px] font-black border-b-2 border-black pb-1 mb-1">
          <span>DATE</span>
          <span>SALE</span>
          <span>PROFIT</span>
        </div>
        {dailyRows.slice(0, 31).map((r) => (
          <div key={r.date} className="flex justify-between text-[13px] font-semibold leading-snug">
            <span>{r.date.slice(5)}</span>
            <span className="font-bold">{formatNum(r.sale)}</span>
            <span className="font-extrabold">{formatNum(r.netProfit)}</span>
          </div>
        ))}
      </div>

      <div className="text-center text-[13.5px] font-bold pt-1 space-y-0.5">
        <div>Powered by onlinekhataapp</div>
        <div className="font-extrabold">Made by 03155063557</div>
      </div>
    </div>
  );
}

export interface HistoryReceiptData {
  txnId: string;
  shopName: string;
  shopSubtitle: string;
  currency: string;
  typeLabel: string;
  dateTimeLabel: string;
  partyLabel?: string | null;
  referenceNo?: string | null;
  note?: string | null;
  paymentMode: string;
  items: Array<{
    name: string;
    qtyLabel: string;
    rateLabel?: string;
    amount: number;
  }>;
  totalAmount: number;
}

/**
 * Thermal receipt for reprinting any ledger entry from /shop/history.
 * Customer-facing sale entries strictly exclude purchaseRate, cost, and profit.
 */
export function ThermalTransactionReceipt({
  receipt,
}: {
  receipt: HistoryReceiptData;
}) {
  return (
    <div className="thermal-only print-receipt" dir="ltr">
      <div className="text-center border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="text-[23px] font-black uppercase tracking-wide leading-tight break-words">
          {receipt.shopName}
        </div>
        {receipt.shopSubtitle && (
          <div className="text-[13.5px] font-semibold leading-tight mt-0.5">
            {receipt.shopSubtitle}
          </div>
        )}
        <div className="text-[14px] font-black mt-1 uppercase">
          {receipt.typeLabel}
        </div>
        <div className="text-[14.5px] font-black font-mono mt-0.5">
          {receipt.txnId}
        </div>
        <div className="text-[12.5px] font-bold">{receipt.dateTimeLabel}</div>
      </div>

      {(receipt.partyLabel || receipt.referenceNo) && (
        <div className="border-b-2 border-dashed border-black pb-1.5 mb-2 text-[13px] space-y-0.5">
          {receipt.partyLabel && (
            <div className="flex justify-between gap-2">
              <span className="font-semibold shrink-0">Account:</span>
              <span className="font-extrabold break-words text-right">{receipt.partyLabel}</span>
            </div>
          )}
          {receipt.referenceNo && (
            <div className="flex justify-between gap-2">
              <span className="font-semibold shrink-0">Ref #:</span>
              <span className="font-mono font-extrabold break-words text-right">{receipt.referenceNo}</span>
            </div>
          )}
        </div>
      )}

      <div className="border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between text-[13px] font-black border-b-2 border-black pb-1 mb-1.5">
          <span className="flex-1 min-w-0 pr-1">DETAILS</span>
          <span className="w-[62px] shrink-0 text-center">QTY</span>
          <span className="w-[74px] shrink-0 text-right">AMOUNT</span>
        </div>
        {receipt.items.map((item, idx) => (
          <div key={`${item.name}-${idx}`} className="mb-2 text-[14px] leading-snug">
            <div className="font-extrabold text-[15.5px] leading-tight break-words">{item.name}</div>
            <div className="flex justify-between items-baseline text-[13.5px] font-semibold">
              <span className="flex-1 min-w-0 pr-1">{item.rateLabel || ''}</span>
              <span className="w-[62px] shrink-0 text-center font-bold whitespace-nowrap">{item.qtyLabel}</span>
              <span className="w-[74px] shrink-0 text-right font-extrabold whitespace-nowrap">
                {formatNum(item.amount)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-1 text-[14px] font-semibold border-b-2 border-dashed border-black pb-2 mb-2">
        {receipt.items.length > 1 && (
          <div className="flex justify-between gap-2 text-[13.5px]">
            <span>Total Items</span>
            <span className="font-extrabold">{receipt.items.length}</span>
          </div>
        )}
        <div className="flex justify-between gap-2 font-black text-[18.5px] pt-1 border-t-2 border-black">
          <span>TOTAL</span>
          <span className="whitespace-nowrap">
            {receipt.currency} {formatNum(receipt.totalAmount)}
          </span>
        </div>
        <div className="flex justify-between gap-2 text-[13px]">
          <span>Mode</span>
          <span className="font-black whitespace-nowrap">{receipt.paymentMode}</span>
        </div>
        {receipt.note && (
          <div className="text-[13px] pt-0.5 break-words">Note: {receipt.note}</div>
        )}
      </div>

      <div className="text-center text-[13.5px] font-bold pt-1 space-y-0.5">
        <div className="font-black">*** THANK YOU ***</div>
        <div>Powered by onlinekhataapp</div>
        <div className="font-extrabold">Made by 03155063557</div>
      </div>
    </div>
  );
}
