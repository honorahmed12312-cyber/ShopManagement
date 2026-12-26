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
      <div className="text-center border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="text-[14px] font-bold uppercase tracking-wide leading-tight">
          {data.shop.name}
        </div>
        <div className="text-[9px] leading-tight mt-0.5">
          {data.shop.subtitle}
        </div>
        <div className="text-[9px] font-semibold mt-1">
          DAILY CLOSING RECEIPT • {dateLabel}
        </div>
      </div>

      {/* Sold / Active Items */}
      <div className="border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between text-[9px] font-bold border-b border-black pb-0.5 mb-1">
          <span className="flex-1">ITEM</span>
          <span className="w-10 text-center">QTY</span>
          <span className="w-14 text-right">AMOUNT</span>
        </div>

        {rowsToPrint.length === 0 ? (
          <div className="text-center text-[9px] py-1">
            No sales/purchases recorded today.
          </div>
        ) : (
          rowsToPrint.map((row) => (
            <div key={row.productId} className="mb-1 text-[9.5px] leading-tight">
              <div className="font-bold truncate">{row.nameEn}</div>
              <div className="flex justify-between text-[8.5px]">
                <span className="flex-1">
                  {row.soldQty > 0
                    ? `Sale @ ${formatNum(row.sellingRate)}`
                    : `Buy @ ${formatNum(row.purchaseRate)}`}
                  {(row.udhaarQty ?? 0) > 0 ? ' (Khata)' : ''}
                </span>
                <span className="w-10 text-center">
                  {formatQty(row.soldQty > 0 ? row.soldQty : row.purchasedQty)}
                </span>
                <span className="w-14 text-right font-semibold">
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
      <div className="space-y-0.5 text-[9.5px] border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between">
          <span>Today Purchase</span>
          <span className="font-semibold">{currency} {formatNum(data.kpis.todayPurchase)}</span>
        </div>
        <div className="flex justify-between">
          <span>Product Sales</span>
          <span className="font-semibold">{currency} {formatNum(data.kpis.todayProductSale)}</span>
        </div>
        {data.kpis.todayKhataPayments > 0 && (
          <div className="flex justify-between">
            <span>Khata Recovery</span>
            <span className="font-semibold">{currency} {formatNum(data.kpis.todayKhataPayments)}</span>
          </div>
        )}
        {data.kpis.todayUdhaarSales > 0 && (
          <div className="flex justify-between">
            <span>Udhaar (In Khata)</span>
            <span className="font-semibold">{currency} {formatNum(data.kpis.todayUdhaarSales)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-[10.5px] pt-0.5 border-t border-black">
          <span>TOTAL SALE</span>
          <span>{currency} {formatNum(data.kpis.todaySale)}</span>
        </div>
        <div className="flex justify-between">
          <span>Gross Profit</span>
          <span>{currency} {formatNum(data.kpis.todayProfit)}</span>
        </div>
        <div className="flex justify-between">
          <span>Expenses</span>
          <span>- {currency} {formatNum(data.todayDetails.otherExpenses)}</span>
        </div>
        <div className="flex justify-between font-bold text-[11px] pt-0.5 border-t border-black">
          <span>NET PROFIT</span>
          <span>{currency} {formatNum(data.todayDetails.netProfit)}</span>
        </div>
      </div>

      {/* Expenses Breakdown */}
      {data.todayDetails.expenses.length > 0 && (
        <div className="border-b border-dashed border-black pb-1.5 mb-1.5 text-[9px]">
          <div className="font-bold mb-0.5">EXPENSES</div>
          {data.todayDetails.expenses.map((ex) => (
            <div key={ex.id} className="flex justify-between">
              <span className="truncate pr-2">{ex.title}</span>
              <span>{formatNum(ex.amount)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Stock Snapshot */}
      <div className="space-y-0.5 text-[9px] border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between">
          <span>Remaining Stock Val</span>
          <span>{currency} {formatNum(data.kpis.totalStockValue)}</span>
        </div>
        <div className="flex justify-between">
          <span>Stock Cost Value</span>
          <span>{currency} {formatNum(data.kpis.totalStockPurchaseValue)}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Potential Stock Profit</span>
          <span>{currency} {formatNum(data.kpis.potentialStockProfit)}</span>
        </div>
      </div>

      <div className="text-center text-[8.5px] pt-1 space-y-0.5">
        <div>*** THANK YOU ***</div>
        <div>Powered by onlinekhataapp</div>
        <div className="font-semibold">Made by 03155063557</div>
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
      <div className="text-center border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="text-[15px] font-bold uppercase tracking-wide leading-tight">
          {receipt.shopName}
        </div>
        {receipt.shopSubtitle && (
          <div className="text-[8.5px] leading-tight mt-0.5">
            {receipt.shopSubtitle}
          </div>
        )}
        <div className="text-[9px] font-bold mt-1">
          {receipt.isCredit ? 'KHATA / UDHAAR SLIP' : 'CASH SALE RECEIPT'}
        </div>
        <div className="text-[8.5px]">
          #{receipt.receiptNo} • {receipt.dateTimeLabel}
        </div>
      </div>

      <div className="border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between text-[9px] font-bold border-b border-black pb-0.5 mb-1">
          <span className="flex-1">ITEM</span>
          <span className="w-10 text-center">QTY</span>
          <span className="w-14 text-right">TOTAL</span>
        </div>

        {receipt.items.map((item, idx) => (
          <div key={`${item.nameEn}-${idx}`} className="mb-1 text-[9.5px] leading-tight">
            <div className="font-bold truncate">
              {item.nameEn}
              {item.nameUr ? ` (${item.nameUr})` : ''}
            </div>
            <div className="flex justify-between text-[8.5px]">
              <span className="flex-1">
                {receipt.currency} {formatNum(item.sellingRate)} / {item.unit}
              </span>
              <span className="w-10 text-center">{formatQty(item.quantity)}</span>
              <span className="w-14 text-right font-semibold">
                {formatNum(item.lineTotal)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between text-[9px]">
          <span>Total Items</span>
          <span>{receipt.items.length}</span>
        </div>
        <div className="flex justify-between font-bold text-[12px] pt-0.5 border-t border-black">
          <span>TOTAL</span>
          <span>{receipt.currency} {formatNum(receipt.grandTotal)}</span>
        </div>
        <div className="flex justify-between text-[8.5px]">
          <span>Payment Mode</span>
          <span className="font-bold">{receipt.isCredit ? 'KHATA / UDHAAR' : 'CASH PAID'}</span>
        </div>
        {receipt.note && (
          <div className="text-[8.5px] pt-0.5">
            Note: {receipt.note}
          </div>
        )}
      </div>

      <div className="text-center text-[8.5px] pt-1 space-y-0.5">
        <div className="font-bold">*** THANK YOU FOR SHOPPING ***</div>
        <div>Powered by onlinekhataapp</div>
        <div className="font-semibold">Made by 03155063557</div>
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
      <div className="text-center border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="text-[14px] font-bold uppercase leading-tight">{shopName}</div>
        <div className="text-[9.5px] font-bold mt-0.5">SUMMARY REPORT</div>
        <div className="text-[8.5px]">{from} to {to}</div>
      </div>

      <div className="space-y-0.5 text-[9.5px] border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between">
          <span>Total Purchase</span>
          <span className="font-semibold">{currency} {formatNum(totals.purchase)}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Total Sales</span>
          <span>{currency} {formatNum(totals.sale)}</span>
        </div>
        <div className="flex justify-between">
          <span>Gross Profit</span>
          <span>{currency} {formatNum(totals.grossProfit)}</span>
        </div>
        <div className="flex justify-between">
          <span>Expenses</span>
          <span>- {currency} {formatNum(totals.expenses)}</span>
        </div>
        <div className="flex justify-between font-bold text-[11px] pt-0.5 border-t border-black">
          <span>NET PROFIT</span>
          <span>{currency} {formatNum(totals.netProfit)}</span>
        </div>
      </div>

      {snapshot && (
        <div className="space-y-0.5 text-[9px] border-b border-dashed border-black pb-1.5 mb-1.5">
          <div className="font-bold">LIVE SNAPSHOT ({snapshot.productCount} items)</div>
          <div className="flex justify-between">
            <span>Stock Sale Val</span>
            <span>{currency} {formatNum(snapshot.stockSellingValue)}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>Stock Profit</span>
            <span>{currency} {formatNum(snapshot.potentialStockProfit)}</span>
          </div>
          <div className="flex justify-between">
            <span>Khata Receivable</span>
            <span>{currency} {formatNum(snapshot.totalCustomerReceivable)}</span>
          </div>
          <div className="flex justify-between">
            <span>Vendor Payable</span>
            <span>{currency} {formatNum(snapshot.totalVendorPayable)}</span>
          </div>
        </div>
      )}

      <div className="border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between text-[8.5px] font-bold border-b border-black pb-0.5 mb-1">
          <span>DATE</span>
          <span>SALE</span>
          <span>PROFIT</span>
        </div>
        {dailyRows.slice(0, 31).map((r) => (
          <div key={r.date} className="flex justify-between text-[8.5px] leading-tight">
            <span>{r.date.slice(5)}</span>
            <span>{formatNum(r.sale)}</span>
            <span className="font-semibold">{formatNum(r.netProfit)}</span>
          </div>
        ))}
      </div>

      <div className="text-center text-[8.5px] pt-1 space-y-0.5">
        <div>Powered by onlinekhataapp</div>
        <div className="font-semibold">Made by 03155063557</div>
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
      <div className="text-center border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="text-[15px] font-bold uppercase tracking-wide leading-tight">
          {receipt.shopName}
        </div>
        {receipt.shopSubtitle && (
          <div className="text-[8.5px] leading-tight mt-0.5">
            {receipt.shopSubtitle}
          </div>
        )}
        <div className="text-[9.5px] font-bold mt-1 uppercase">
          {receipt.typeLabel}
        </div>
        <div className="text-[9px] font-bold font-mono mt-0.5">
          {receipt.txnId}
        </div>
        <div className="text-[8.5px]">{receipt.dateTimeLabel}</div>
      </div>

      {(receipt.partyLabel || receipt.referenceNo) && (
        <div className="border-b border-dashed border-black pb-1 mb-1.5 text-[8.5px] space-y-0.5">
          {receipt.partyLabel && (
            <div className="flex justify-between gap-2">
              <span className="font-semibold">Account:</span>
              <span className="font-bold truncate">{receipt.partyLabel}</span>
            </div>
          )}
          {receipt.referenceNo && (
            <div className="flex justify-between gap-2">
              <span className="font-semibold">Ref #:</span>
              <span className="font-mono">{receipt.referenceNo}</span>
            </div>
          )}
        </div>
      )}

      <div className="border-b border-dashed border-black pb-1.5 mb-1.5">
        <div className="flex justify-between text-[9px] font-bold border-b border-black pb-0.5 mb-1">
          <span className="flex-1">DETAILS</span>
          <span className="w-12 text-center">QTY</span>
          <span className="w-14 text-right">AMOUNT</span>
        </div>
        {receipt.items.map((item, idx) => (
          <div key={`${item.name}-${idx}`} className="mb-1 text-[9.5px] leading-tight">
            <div className="font-bold truncate">{item.name}</div>
            <div className="flex justify-between text-[8.5px]">
              <span className="flex-1">{item.rateLabel || ''}</span>
              <span className="w-12 text-center">{item.qtyLabel}</span>
              <span className="w-14 text-right font-semibold">
                {formatNum(item.amount)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-1.5 mb-1.5">
        {receipt.items.length > 1 && (
          <div className="flex justify-between text-[9px]">
            <span>Total Items</span>
            <span>{receipt.items.length}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-[12px] pt-0.5 border-t border-black">
          <span>TOTAL</span>
          <span>
            {receipt.currency} {formatNum(receipt.totalAmount)}
          </span>
        </div>
        <div className="flex justify-between text-[8.5px]">
          <span>Mode</span>
          <span className="font-bold">{receipt.paymentMode}</span>
        </div>
        {receipt.note && (
          <div className="text-[8.5px] pt-0.5">Note: {receipt.note}</div>
        )}
      </div>

      <div className="text-center text-[8.5px] pt-1 space-y-0.5">
        <div className="font-bold">*** THANK YOU ***</div>
        <div>Powered by onlinekhataapp</div>
        <div className="font-semibold">Made by 03155063557</div>
      </div>
    </div>
  );
}
