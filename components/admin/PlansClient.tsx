'use client';

import { useState } from 'react';
import { CreditCard, Plus, Trash2, Wallet } from 'lucide-react';
import { AdminSidebarLayout } from './AdminSidebarLayout';

export interface PlanRow {
  id: string;
  name: string;
  billingCycle: 'TRIAL' | 'MONTHLY' | 'YEARLY';
  price: number;
  durationDays: number;
  description: string | null;
  isActive: boolean;
  shopCount: number;
}

export interface PaymentRow {
  id: string;
  shopId: string;
  shopName: string;
  planName: string | null;
  amount: number;
  method: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  referenceNo: string | null;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
}

export function PlansClient({
  adminName,
  initialPlans,
  initialPayments,
  shops,
}: {
  adminName: string;
  initialPlans: PlanRow[];
  initialPayments: PaymentRow[];
  shops: Array<{ id: string; name: string }>;
}) {
  const [plans, setPlans] = useState<PlanRow[]>(initialPlans);
  const [payments, setPayments] = useState<PaymentRow[]>(initialPayments);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);

  // Plan form
  const [pName, setPName] = useState('');
  const [pCycle, setPCycle] = useState<'TRIAL' | 'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [pPrice, setPPrice] = useState('1500');
  const [pDays, setPDays] = useState('30');
  const [pDesc, setPDesc] = useState('');
  const [savingPlan, setSavingPlan] = useState(false);

  // Payment form
  const [payShopId, setPayShopId] = useState(shops[0]?.id || '');
  const [payPlanId, setPayPlanId] = useState(initialPlans[0]?.id || '');
  const [payAmount, setPayAmount] = useState('1500');
  const [payMethod, setPayMethod] = useState('EASYPAISA');
  const [payStatus, setPayStatus] = useState<'PAID' | 'PENDING' | 'OVERDUE'>('PAID');
  const [payRef, setPayRef] = useState('');
  const [savingPay, setSavingPay] = useState(false);

  function showToast(msg: string, error = false) {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    setSavingPlan(true);
    try {
      const res = await fetch('/api/admin/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'plan',
          name: pName,
          billingCycle: pCycle,
          price: Number(pPrice || 0),
          durationDays: Number(pDays || 30),
          description: pDesc || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to create plan', true);
        return;
      }
      setPlans((prev) => [
        ...prev,
        {
          id: json.plan.id,
          name: json.plan.name,
          billingCycle: json.plan.billingCycle,
          price: Number(json.plan.price),
          durationDays: json.plan.durationDays,
          description: json.plan.description,
          isActive: json.plan.isActive,
          shopCount: 0,
        },
      ]);
      setPName('');
      setPDesc('');
      showToast('Plan created successfully.');
    } finally {
      setSavingPlan(false);
    }
  }

  async function handleDeletePlan(id: string) {
    const res = await fetch(`/api/admin/plans/${id}`, { method: 'DELETE' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(json.error || 'Cannot delete plan', true);
      return;
    }
    setPlans((prev) => prev.filter((p) => p.id !== id));
    showToast('Plan deleted.');
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    setSavingPay(true);
    try {
      const res = await fetch('/api/admin/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'payment',
          shopId: payShopId,
          planId: payPlanId || null,
          amount: Number(payAmount || 0),
          method: payMethod,
          status: payStatus,
          referenceNo: payRef || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to record payment', true);
        return;
      }
      setPayments((prev) => [
        {
          id: json.payment.id,
          shopId: json.payment.shopId,
          shopName: json.payment.shop?.name || '',
          planName: json.payment.plan?.name || null,
          amount: Number(json.payment.amount),
          method: json.payment.method,
          status: json.payment.status,
          referenceNo: json.payment.referenceNo,
          paidAt: json.payment.paidAt,
          notes: json.payment.notes,
          createdAt: json.payment.createdAt,
        },
        ...prev,
      ]);
      setPayRef('');
      showToast('Payment recorded.');
    } finally {
      setSavingPay(false);
    }
  }

  async function handleDeletePayment(id: string) {
    const res = await fetch(`/api/admin/payments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPayments((prev) => prev.filter((p) => p.id !== id));
      showToast('Payment removed.');
    }
  }

  const paidSum = payments
    .filter((p) => p.status === 'PAID')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <AdminSidebarLayout activePath="/admin/plans" adminName={adminName}>
      <div className="max-w-7xl mx-auto space-y-6">
        {toast && (
          <div
            className={`fixed top-5 right-5 z-[120] px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-2xl ${
              toast.error ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {toast.msg}
          </div>
        )}

        <div className="admin-hero rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] admin-hero-accent">
              <CreditCard className="w-3.5 h-3.5" />
              <span>Revenue &amp; Pricing</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Plans &amp; Payments
            </h1>
            <p className="text-xs sm:text-sm admin-hero-muted">
              Create subscription plans and record EasyPaisa / JazzCash / Bank / Cash payments
            </p>
          </div>
          <div className="admin-kpi-rev rounded-2xl px-5 py-3 text-right">
            <div className="text-[10.5px] font-bold uppercase admin-kpi-rev-muted">Paid Revenue</div>
            <div className="text-2xl font-extrabold">Rs. {paidSum.toLocaleString('en-PK')}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Create Plan Card */}
          <form onSubmit={handleCreatePlan} className="admin-card rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-extrabold admin-text-heading flex items-center gap-2">
              <Plus className="w-4 h-4" /> Create Subscription Plan
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <input
                type="text"
                required
                placeholder="Plan Name (e.g. Monthly Pro)"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="col-span-2 rounded-xl border border-slate-300 px-3 py-2 bg-white"
              />
              <select
                value={pCycle}
                onChange={(e) => setPCycle(e.target.value as 'TRIAL' | 'MONTHLY' | 'YEARLY')}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
              >
                <option value="TRIAL">TRIAL</option>
                <option value="MONTHLY">MONTHLY</option>
                <option value="YEARLY">YEARLY</option>
              </select>
              <input
                type="number"
                min="0"
                required
                placeholder="Price (Rs.)"
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-bold"
              />
              <input
                type="number"
                min="1"
                required
                placeholder="Duration Days"
                value={pDays}
                onChange={(e) => setPDays(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
              />
              <input
                type="text"
                placeholder="Short description"
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={savingPlan}
              className="admin-cta px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
            >
              {savingPlan ? 'Saving...' : 'Add Plan'}
            </button>

            <div className="pt-2 space-y-2">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border admin-border px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-extrabold admin-text-heading">{p.name}</span>{' '}
                    <span className="admin-chip-neutral px-2 py-0.5 rounded-full text-[10px] font-bold">
                      {p.billingCycle} • {p.durationDays}d
                    </span>
                    <div className="admin-text-muted mt-0.5">
                      Rs. {p.price.toLocaleString('en-PK')} • {p.shopCount} shop(s)
                    </div>
                  </div>
                  {p.shopCount === 0 && (
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(p.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </form>

          {/* Record Payment Card */}
          <form onSubmit={handleRecordPayment} className="admin-card rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-extrabold admin-text-heading flex items-center gap-2">
              <Wallet className="w-4 h-4" /> Record Payment
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <select
                required
                value={payShopId}
                onChange={(e) => setPayShopId(e.target.value)}
                className="col-span-2 rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={payPlanId}
                onChange={(e) => {
                  setPayPlanId(e.target.value);
                  const found = plans.find((p) => p.id === e.target.value);
                  if (found) setPayAmount(String(found.price));
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
              >
                <option value="">Custom</option>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                required
                placeholder="Amount (Rs.)"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-bold"
              />
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
              >
                <option value="EASYPAISA">EasyPaisa</option>
                <option value="JAZZCASH">JazzCash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH">Cash</option>
              </select>
              <select
                value={payStatus}
                onChange={(e) => setPayStatus(e.target.value as 'PAID' | 'PENDING' | 'OVERDUE')}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
              >
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
                <option value="OVERDUE">OVERDUE</option>
              </select>
              <input
                type="text"
                placeholder="Transaction / Ref # (optional)"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                className="col-span-2 rounded-xl border border-slate-300 px-3 py-2 bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={savingPay || shops.length === 0}
              className="admin-cta px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
            >
              {savingPay ? 'Recording...' : 'Record Payment'}
            </button>
          </form>
        </div>

        {/* Payments History */}
        <div className="admin-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b admin-border flex items-center justify-between">
            <h2 className="text-base font-extrabold admin-text-heading">Payment History</h2>
            <span className="admin-chip-neutral px-3 py-1 rounded-full text-xs font-bold">
              {payments.length} Records
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[650px]">
              <thead>
                <tr className="admin-table-head text-[11px] font-bold uppercase">
                  <th className="px-5 py-3 text-left">Shop</th>
                  <th className="px-4 py-3 text-left">Method / Ref</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Date</th>
                  <th className="px-5 py-3 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="admin-divide">
                {payments.map((p) => (
                  <tr key={p.id} className="admin-table-row">
                    <td className="px-5 py-3 font-bold admin-text-heading">
                      {p.shopName}
                      {p.planName && (
                        <div className="text-[11px] admin-text-muted font-medium">{p.planName}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-bold">{p.method}</span>
                      {p.referenceNo && (
                        <div className="font-mono admin-text-muted">{p.referenceNo}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                          p.status === 'PAID'
                            ? 'admin-chip-success'
                            : p.status === 'PENDING'
                              ? 'admin-chip-warning'
                              : 'admin-chip-danger'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold admin-text-heading">
                      Rs. {p.amount.toLocaleString('en-PK')}
                    </td>
                    <td className="px-4 py-3 text-center text-xs font-mono admin-text-muted">
                      {p.createdAt.slice(0, 10)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeletePayment(p.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center admin-text-muted">
                      No payments recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminSidebarLayout>
  );
}
