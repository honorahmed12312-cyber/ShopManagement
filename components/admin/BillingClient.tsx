'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock3,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Store,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { AdminSidebarLayout } from './AdminSidebarLayout';

export interface BillingShopRow {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  city: string | null;
  category: string;
  status: 'TRIAL' | 'ACTIVE' | 'SUSPENDED';
  planId: string | null;
  planName: string | null;
  planPrice: number | null;
  planExpiresAt: string | null;
  totalPaid: number;
  lastPaidAt: string | null;
}

export interface BillingPlanOption {
  id: string;
  name: string;
  price: number;
  durationDays: number;
}

function getExpiryState(expIso: string | null): {
  label: string;
  kind: 'expired' | 'due_soon' | 'ok' | 'none';
  daysLeft: number | null;
} {
  if (!expIso) return { label: 'No expiry', kind: 'none', daysLeft: null };
  const diffMs = new Date(expIso).getTime() - Date.now();
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  if (daysLeft <= 0) {
    return { label: `Expired (${Math.abs(daysLeft)}d ago)`, kind: 'expired', daysLeft };
  }
  if (daysLeft <= 3) {
    return { label: `Due in ${daysLeft}d`, kind: 'due_soon', daysLeft };
  }
  return { label: `${daysLeft}d left`, kind: 'ok', daysLeft };
}

export function BillingClient({
  adminName,
  initialShops,
  plans,
}: {
  adminName: string;
  initialShops: BillingShopRow[];
  plans: BillingPlanOption[];
}) {
  const [shops, setShops] = useState<BillingShopRow[]>(initialShops);
  const [modalShop, setModalShop] = useState<BillingShopRow | null>(null);
  const [status, setStatus] = useState<'TRIAL' | 'ACTIVE' | 'SUSPENDED'>('ACTIVE');
  const [planId, setPlanId] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [extendDays, setExtendDays] = useState<number>(0);
  const [recordPayment, setRecordPayment] = useState(true);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'EASYPAISA' | 'JAZZCASH' | 'BANK_TRANSFER'>('EASYPAISA');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);

  function showToast(msg: string, error = false) {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 3500);
  }

  function openRenew(shop: BillingShopRow) {
    setModalShop(shop);
    setStatus('ACTIVE');
    setPlanId(shop.planId || plans[0]?.id || '');
    setExpiryDate(shop.planExpiresAt ? shop.planExpiresAt.slice(0, 10) : '');
    setExtendDays(30);
    setRecordPayment(true);
    const defaultPrice =
      shop.planPrice ?? plans.find((p) => p.id === (shop.planId || plans[0]?.id))?.price ?? 1500;
    setPaymentAmount(String(defaultPrice));
    setPaymentMethod('EASYPAISA');
    setReferenceNo('');
    setNotes('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!modalShop) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/billing/${modalShop.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          planId: planId || null,
          ...(extendDays > 0 ? { extendDays } : { planExpiresAt: expiryDate || null }),
          recordPayment,
          paymentAmount: recordPayment ? Number(paymentAmount || 0) : 0,
          paymentMethod,
          referenceNo: referenceNo || null,
          notes: notes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to update billing', true);
        return;
      }
      setShops((prev) =>
        prev.map((s) =>
          s.id === modalShop.id
            ? {
                ...s,
                status: json.shop.status,
                planId: json.shop.planId,
                planName: json.shop.planName,
                planPrice: json.shop.planPrice,
                planExpiresAt: json.shop.planExpiresAt,
                totalPaid: recordPayment ? s.totalPaid + Number(paymentAmount || 0) : s.totalPaid,
                lastPaidAt: recordPayment ? new Date().toISOString() : s.lastPaidAt,
              }
            : s
        )
      );
      showToast(`Updated billing for "${modalShop.name}"`);
      setModalShop(null);
    } catch {
      showToast('Network error while saving billing.', true);
    } finally {
      setSaving(false);
    }
  }

  const dueSoonCount = shops.filter((s) => getExpiryState(s.planExpiresAt).kind === 'due_soon').length;
  const expiredCount = shops.filter((s) => getExpiryState(s.planExpiresAt).kind === 'expired').length;
  const totalRevenue = shops.reduce((sum, s) => sum + s.totalPaid, 0);

  return (
    <AdminSidebarLayout activePath="/admin/billing" adminName={adminName}>
      <div className="max-w-7xl mx-auto space-y-5">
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
              <Store className="w-3.5 h-3.5" />
              <span>Subscription Management</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Shops / Billing
            </h1>
            <p className="text-xs sm:text-sm admin-hero-muted">
              Track monthly due dates, 3-day expiry warnings, renewals &amp; tenant status
            </p>
          </div>
          <Link
            href="/admin/plans"
            className="admin-cta inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold"
          >
            Manage Plans &amp; Payments
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="admin-card rounded-3xl p-4">
            <div className="text-[11px] font-bold uppercase admin-text-muted">Total Shops</div>
            <div className="text-3xl font-extrabold admin-text-heading mt-1">{shops.length}</div>
          </div>
          <div className="admin-card rounded-3xl p-4">
            <div className="text-[11px] font-bold uppercase admin-text-muted flex items-center gap-1">
              <Clock3 className="w-3.5 h-3.5 text-amber-500" /> Due in 3 Days
            </div>
            <div className="text-3xl font-extrabold text-amber-600 mt-1">{dueSoonCount}</div>
          </div>
          <div className="admin-card rounded-3xl p-4">
            <div className="text-[11px] font-bold uppercase admin-text-muted flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> Expired
            </div>
            <div className="text-3xl font-extrabold text-rose-600 mt-1">{expiredCount}</div>
          </div>
          <div className="admin-kpi-rev rounded-3xl p-4">
            <div className="text-[11px] font-bold uppercase admin-kpi-rev-muted">Total Collected</div>
            <div className="text-2xl font-extrabold mt-1">
              Rs. {totalRevenue.toLocaleString('en-PK')}
            </div>
          </div>
        </div>

        <div className="admin-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="admin-table-head text-[11px] font-bold uppercase tracking-wider">
                  <th className="px-5 py-3 text-left">Shop / Owner</th>
                  <th className="px-4 py-3 text-left">Plan</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Expiry / Due</th>
                  <th className="px-4 py-3 text-right">Collected</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="admin-divide">
                {shops.map((shop) => {
                  const exp = getExpiryState(shop.planExpiresAt);
                  const waPhone = shop.phone.replace(/\D/g, '').replace(/^0/, '92');
                  const waMsg = encodeURIComponent(
                    `Assalam-o-Alaikum ${shop.ownerName}, onlinekhataapp reminder: "${shop.name}" ki monthly fee due hai. Barah-e-karam renew karwa lein. Shukriya!`
                  );
                  return (
                    <tr key={shop.id} className="admin-table-row">
                      <td className="px-5 py-3.5">
                        <div className="font-bold admin-text-heading">{shop.name}</div>
                        <div className="text-xs admin-text-muted">
                          {shop.ownerName} • <span className="font-mono">{shop.phone}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold admin-text">{shop.planName || 'Custom'}</div>
                        {shop.planPrice !== null && (
                          <div className="text-xs admin-text-muted">
                            Rs. {shop.planPrice.toLocaleString('en-PK')}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            shop.status === 'ACTIVE'
                              ? 'admin-chip-success'
                              : shop.status === 'TRIAL'
                                ? 'admin-chip-info'
                                : 'admin-chip-danger'
                          }`}
                        >
                          {shop.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="text-xs font-mono font-bold admin-text">
                          {shop.planExpiresAt ? shop.planExpiresAt.slice(0, 10) : '—'}
                        </div>
                        <span
                          className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            exp.kind === 'expired'
                              ? 'admin-chip-danger'
                              : exp.kind === 'due_soon'
                                ? 'admin-chip-warning'
                                : exp.kind === 'ok'
                                  ? 'admin-chip-success'
                                  : 'admin-chip-neutral'
                          }`}
                        >
                          {exp.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold admin-text-heading">
                        Rs. {shop.totalPaid.toLocaleString('en-PK')}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`https://wa.me/${waPhone}?text=${waMsg}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Send WhatsApp fee reminder"
                            className="p-1.5 rounded-xl bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => openRenew(shop)}
                            className="admin-btn-link inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Renew / Edit</span>
                          </button>
                          <Link
                            href={`/shop?tenantId=${shop.id}`}
                            title="Open Shop"
                            className="p-1.5 rounded-xl admin-chip-neutral"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {shops.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center admin-text-muted">
                      No shops found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Renew / Edit Billing Modal */}
        {modalShop && (
          <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
              <div className="px-5 py-4 bg-[#0f2942] text-white flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base">Renew / Edit Billing</h3>
                  <p className="text-xs text-sky-100/80">{modalShop.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalShop(null)}
                  className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSave} className="p-5 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as 'TRIAL' | 'ACTIVE' | 'SUSPENDED')}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="TRIAL">TRIAL</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Plan</label>
                    <select
                      value={planId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setPlanId(nextId);
                        const found = plans.find((p) => p.id === nextId);
                        if (found) {
                          setPaymentAmount(String(found.price));
                          setExtendDays(found.durationDays);
                        }
                      }}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                    >
                      <option value="">Custom</option>
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (Rs. {p.price})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-600">
                    Quick Extend Expiry
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: '+15 Days', days: 15 },
                      { label: '+1 Month (30d)', days: 30 },
                      { label: '+3 Months (90d)', days: 90 },
                      { label: '+1 Year (365d)', days: 365 },
                      { label: 'Custom Date', days: 0 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setExtendDays(opt.days)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          extendDays === opt.days
                            ? 'bg-[#0f4c81] text-white border-[#0f4c81]'
                            : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {extendDays === 0 && (
                    <div className="flex items-center gap-2 pt-1">
                      <Calendar className="w-4 h-4 text-slate-500" />
                      <input
                        type="date"
                        value={expiryDate}
                        onChange={(e) => setExpiryDate(e.target.value)}
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recordPayment}
                      onChange={(e) => setRecordPayment(e.target.checked)}
                      className="rounded"
                    />
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Also record subscription payment (PAID)</span>
                  </label>
                  {recordPayment && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Amount (Rs.)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-1.5 bg-white font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Method
                        </label>
                        <select
                          value={paymentMethod}
                          onChange={(e) =>
                            setPaymentMethod(
                              e.target.value as 'CASH' | 'EASYPAISA' | 'JAZZCASH' | 'BANK_TRANSFER'
                            )
                          }
                          className="w-full rounded-xl border border-slate-300 px-3 py-1.5 bg-white font-semibold"
                        >
                          <option value="EASYPAISA">EasyPaisa</option>
                          <option value="JAZZCASH">JazzCash</option>
                          <option value="BANK_TRANSFER">Bank Transfer</option>
                          <option value="CASH">Cash</option>
                        </select>
                      </div>
                      <input
                        type="text"
                        placeholder="Ref / TID (optional)"
                        value={referenceNo}
                        onChange={(e) => setReferenceNo(e.target.value)}
                        className="rounded-xl border border-slate-300 px-3 py-1.5 bg-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Notes (optional)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="rounded-xl border border-slate-300 px-3 py-1.5 bg-white text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalShop(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Billing'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminSidebarLayout>
  );
}
