'use client';

import { useEffect, useRef, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Pencil,
  Download,
  PackagePlus,
  ShoppingBag,
  Receipt,
  Settings as SettingsIcon,
  BarChart3,
  Search,
} from 'lucide-react';
import type { ProductItem, RegisterResponse, ReportResponse } from './types';
import { shopFetch } from '@/lib/shop-client-fetch';

function ModalShell({
  title,
  subtitle,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="bg-gradient-to-r from-[#0C2D48] to-[#144272] text-white px-5 py-3.5 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base sm:text-lg leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-sky-100 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function AddItemModal({
  shopId,
  date,
  currency,
  supportQuery,
  onClose,
  onSaved,
}: {
  shopId: string;
  date: string;
  currency: string;
  supportQuery: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nameEn, setNameEn] = useState('');
  const [nameUr, setNameUr] = useState('');
  const [unit, setUnit] = useState('Pcs');
  const [purchaseRate, setPurchaseRate] = useState('');
  const [sellingRate, setSellingRate] = useState('');
  const [purchaseQty, setPurchaseQty] = useState('');
  const [lowStockAlert, setLowStockAlert] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await shopFetch(shopId, `/api/shop/items${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: shopId,
          nameEn,
          nameUr: nameUr || null,
          unit,
          purchaseRate: Number(purchaseRate || 0),
          sellingRate: Number(sellingRate || 0),
          purchaseQty: Number(purchaseQty || 0),
          soldQty: 0,
          openingStock: 0,
          lowStockAlert: lowStockAlert === '' ? null : Number(lowStockAlert),
          date,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save item');
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError('Network error while saving item.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Add Item • نیا سامان شامل کریں"
      subtitle={`Date: ${date}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Product Name (English) *
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Sugar"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Urdu Name (اردو نام)
            </label>
            <input
              type="text"
              value={nameUr}
              onChange={(e) => setNameUr(e.target.value)}
              placeholder="مثال: چینی"
              dir="rtl"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-urdu"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Unit (اکائی)</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="Pcs">Pcs</option>
              <option value="Pack">Pack</option>
              <option value="kg">kg</option>
              <option value="Bottle">Bottle</option>
              <option value="Box">Box</option>
              <option value="Litre">Litre</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Purchase Rate ({currency}) *
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={purchaseRate}
              onChange={(e) => setPurchaseRate(e.target.value)}
              placeholder="150"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Selling Rate ({currency}) *
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={sellingRate}
              onChange={(e) => setSellingRate(e.target.value)}
              placeholder="170"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Purchased Qty *
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={purchaseQty}
              onChange={(e) => setPurchaseQty(e.target.value)}
              placeholder="50"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Low Stock Alert (Optional)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={lowStockAlert}
              onChange={(e) => setLowStockAlert(e.target.value)}
              placeholder="Default"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Item'}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function EditProductModal({
  shopId,
  product,
  currency,
  supportQuery,
  onClose,
  onSaved,
}: {
  shopId: string;
  product: {
    id: string;
    nameEn: string;
    nameUr: string | null;
    unit: string;
    purchaseRate: number;
    sellingRate: number;
    currentStock: number;
    lowStockAlert: number | null;
  };
  currency: string;
  supportQuery: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nameEn, setNameEn] = useState(product.nameEn);
  const [nameUr, setNameUr] = useState(product.nameUr || '');
  const [unit, setUnit] = useState(product.unit);
  const [purchaseRate, setPurchaseRate] = useState(String(product.purchaseRate));
  const [sellingRate, setSellingRate] = useState(String(product.sellingRate));
  const [currentStock, setCurrentStock] = useState(String(product.currentStock));
  const [lowStockAlert, setLowStockAlert] = useState(
    product.lowStockAlert !== null ? String(product.lowStockAlert) : ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await shopFetch(shopId, `/api/shop/items/${product.id}${supportQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: shopId,
          nameEn,
          nameUr: nameUr || null,
          unit,
          purchaseRate: Number(purchaseRate),
          sellingRate: Number(sellingRate),
          currentStock: Number(currentStock),
          lowStockAlert: lowStockAlert === '' ? null : Number(lowStockAlert),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update product');
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError('Network error while updating.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Edit Product • سامان میں ترمیم" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2 rounded-lg">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Product Name</label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Urdu Name</label>
            <input
              type="text"
              value={nameUr}
              onChange={(e) => setNameUr(e.target.value)}
              dir="rtl"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-urdu"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
            <input
              type="text"
              required
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Purchase ({currency})
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={purchaseRate}
              onChange={(e) => setPurchaseRate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Selling ({currency})
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={sellingRate}
              onChange={(e) => setSellingRate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Current Stock</label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={currentStock}
              onChange={(e) => setCurrentStock(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Custom Low Stock Alert (optional)
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={lowStockAlert}
            onChange={(e) => setLowStockAlert(e.target.value)}
            placeholder="Leave empty for shop default"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Updating...' : 'Update Product'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function QuickSaleModal({
  shopId,
  products,
  todayProductIds,
  date,
  currency,
  supportQuery,
  preSelectedId,
  onClose,
  onSaved,
}: {
  shopId: string;
  products: ProductItem[];
  todayProductIds: string[];
  date: string;
  currency: string;
  supportQuery: string;
  preSelectedId?: string | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const availableProducts = products.filter((p) => p.currentStock > 0);
  const todaySet = new Set(todayProductIds);
  const orderedProducts = [
    ...availableProducts.filter((p) => todaySet.has(p.id)),
    ...availableProducts.filter((p) => !todaySet.has(p.id)),
  ];

  const preSelected = preSelectedId ? products.find((p) => p.id === preSelectedId) : null;

  const [productId, setProductId] = useState(preSelected?.id ?? '');
  const selected = availableProducts.find((p) => p.id === productId);
  const [quantity, setQuantity] = useState('');
  const [sellingRate, setSellingRate] = useState(preSelected ? String(preSelected.sellingRate) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [searchQ, setSearchQ] = useState(
    preSelected ? preSelected.nameEn + (preSelected.nameUr ? ` (${preSelected.nameUr})` : '') : ''
  );
  const [dropOpen, setDropOpen] = useState(false);
  const qtyRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (preSelectedId) qtyRef.current?.focus();
  }, [preSelectedId]);

  const filteredForDrop = orderedProducts.filter(
    (p) =>
      p.nameEn.toLowerCase().includes(searchQ.toLowerCase()) ||
      (p.nameUr && p.nameUr.includes(searchQ))
  );

  function selectProduct(p: ProductItem) {
    setProductId(p.id);
    setSearchQ(p.nameEn + (p.nameUr ? ` (${p.nameUr})` : ''));
    setDropOpen(false);
  }

  useEffect(() => {
    if (selected) {
      setSellingRate(String(selected.sellingRate));
    } else {
      setSellingRate('');
    }
  }, [productId, selected]);

  const qtyNum = Number(quantity || 0);
  const rateNum = Number(sellingRate || 0);
  const totalSale = qtyNum * rateNum;
  const estProfit = selected ? qtyNum * (rateNum - selected.purchaseRate) : 0;
  const remainingAfterSale = selected ? selected.currentStock - qtyNum : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) {
      setError('Please select a product first.');
      return;
    }
    if (qtyNum <= 0 || qtyNum > selected.currentStock) {
      setError(`Quantity must be between 0.01 and ${selected.currentStock} ${selected.unit}.`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      const res = await shopFetch(shopId, `/api/shop/sales${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: shopId,
          productId,
          quantity: qtyNum,
          sellingRate: rateNum,
          date,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to record sale');
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setError('Network error while saving sale.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      title="Record Sale • آج کی فروخت درج کریں"
      subtitle={`Date: ${date}`}
      onClose={onClose}
    >
      {availableProducts.length === 0 ? (
        <p className="text-sm text-slate-600">
          Koi stock available nahi hai. Pehle &ldquo;+ Add Item&rdquo; se item aur stock add karein.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2 rounded-lg">
              {error}
            </div>
          )}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Product (سامان منتخب کریں) *
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => { setSearchQ(e.target.value); setProductId(''); setDropOpen(true); }}
                onFocus={() => setDropOpen(true)}
                onBlur={() => setTimeout(() => setDropOpen(false), 150)}
                placeholder="Search or select product..."
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-sm"
                autoComplete="off"
              />
            </div>
            {dropOpen && filteredForDrop.length > 0 && (
              <ul className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                {filteredForDrop.map((p) => (
                  <li
                    key={p.id}
                    onMouseDown={() => selectProduct(p)}
                    className="px-3 py-2 text-sm cursor-pointer hover:bg-sky-50 flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-slate-900">
                      {p.nameEn}{p.nameUr && <span className="font-urdu text-slate-500 ml-1">({p.nameUr})</span>}
                    </span>
                    <span className="text-xs text-slate-500 shrink-0">Stock: {p.currentStock} {p.unit}</span>
                  </li>
                ))}
              </ul>
            )}
            {dropOpen && searchQ && filteredForDrop.length === 0 && (
              <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg px-3 py-3 text-sm text-slate-500">
                No product found.
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Quantity Sold ({selected?.unit || 'Unit'})
              </label>
              <input
                ref={qtyRef}
                type="number"
                min="0.01"
                max={selected ? selected.currentStock : undefined}
                step="any"
                required
                disabled={!selected}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSubmit(e as unknown as React.FormEvent); } }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Selling Rate ({currency})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                disabled={!selected}
                value={sellingRate}
                onChange={(e) => setSellingRate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-100"
              />
            </div>
          </div>

          {selected && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-slate-600">Total Bill: </span>
                  <span className="font-bold text-slate-900">
                    {currency} {totalSale.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-600">Profit: </span>
                  <span className="font-bold text-emerald-700">
                    {currency} {estProfit.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs border-t border-emerald-200 pt-1.5">
                <span className="text-slate-600">
                  Current Stock: <strong>{selected.currentStock} {selected.unit}</strong>
                </span>
                <span
                  className={
                    remainingAfterSale < 0
                      ? 'text-rose-600 font-bold'
                      : 'text-emerald-800 font-bold'
                  }
                >
                  Remaining After Sale: {remainingAfterSale} {selected.unit}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !selected}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Sale'}</span>
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

export function ProductsInventoryModal({
  shopId,
  products,
  date,
  currency,
  supportQuery,
  onClose,
  onRefresh,
  onEditProduct,
}: {
  shopId: string;
  products: ProductItem[];
  date: string;
  currency: string;
  supportQuery: string;
  onClose: () => void;
  onRefresh: () => void;
  onEditProduct: (p: ProductItem) => void;
}) {
  const [search, setSearch] = useState('');
  const [restockId, setRestockId] = useState<string | null>(null);
  const [restockQty, setRestockQty] = useState('10');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = products.filter(
    (p) =>
      p.nameEn.toLowerCase().includes(search.toLowerCase()) ||
      (p.nameUr && p.nameUr.includes(search))
  );

  async function handleRestock(p: ProductItem) {
    setBusyId(p.id);
    try {
      const res = await shopFetch(shopId, `/api/shop/purchases${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: p.id,
          quantity: Number(restockQty || 0),
          date,
        }),
      });
      if (res.ok) {
        setRestockId(null);
        onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteProduct(p: ProductItem) {
    if (!confirm(`Delete "${p.nameEn}" and its history from your shop?`)) return;
    setBusyId(p.id);
    try {
      const sep = supportQuery ? '&' : '?';
      const res = await shopFetch(
        shopId,
        `/api/shop/items/${p.id}${supportQuery}${sep}scope=product`,
        { method: 'DELETE' }
      );
      if (res.ok) onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ModalShell
      title="All Products • مکمل سامان کی فہرست"
      subtitle={`Total ${products.length} products in this shop`}
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product..."
          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
        />

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-[#0F4C81] text-white text-xs">
              <tr>
                <th className="px-3 py-2 text-left">Product</th>
                <th className="px-3 py-2 text-right">Purchase</th>
                <th className="px-3 py-2 text-right">Selling</th>
                <th className="px-3 py-2 text-right">Stock</th>
                <th className="px-3 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {p.nameEn}{' '}
                    {p.nameUr && <span className="text-slate-600 font-urdu">({p.nameUr})</span>}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {currency} {p.purchaseRate.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {currency} {p.sellingRate.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {p.currentStock} {p.unit}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-center gap-1.5">
                      {restockId === p.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            value={restockQty}
                            onChange={(e) => setRestockQty(e.target.value)}
                            className="w-16 px-2 py-1 border border-slate-300 rounded text-xs"
                          />
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleRestock(p)}
                            className="px-2 py-1 bg-emerald-600 text-white rounded text-xs font-semibold cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRestockId(p.id)}
                          title="Restock Purchase"
                          className="px-2 py-1 bg-sky-100 hover:bg-sky-200 text-sky-800 rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          <span>Stock</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onEditProduct(p);
                        }}
                        className="p-1.5 text-sky-600 hover:bg-sky-50 rounded cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleDeleteProduct(p)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                        title="Delete Product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ModalShell>
  );
}

export function ExpensesModal({
  shopId,
  date,
  currency,
  expenses,
  supportQuery,
  onClose,
  onSaved,
}: {
  shopId: string;
  date: string;
  currency: string;
  expenses: RegisterResponse['todayDetails']['expenses'];
  supportQuery: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await shopFetch(shopId, `/api/shop/expenses${supportQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: shopId, title, amount: Number(amount), date }),
      });
      if (res.ok) {
        setTitle('');
        setAmount('');
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await shopFetch(shopId, `/api/shop/expenses/${id}${supportQuery}`, {
      method: 'DELETE',
    });
    if (res.ok) onSaved();
  }

  return (
    <ModalShell
      title="Other Expenses • دیگر اخراجات"
      subtitle={`Date: ${date}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Electricity / Tea"
            className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              step="any"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-3 py-2 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </form>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
          {expenses.map((ex) => (
            <div key={ex.id} className="px-3 py-2.5 flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-slate-400" />
                <span className="font-medium text-slate-800">{ex.title}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-900">
                  {currency} {ex.amount.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(ex.id)}
                  className="text-rose-600 hover:bg-rose-50 p-1 rounded cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {expenses.length === 0 && (
            <div className="px-3 py-5 text-center text-sm text-slate-500">
              No expenses recorded for this date.
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

export function ReportsModal({
  shopId,
  defaultDate,
  currency,
  supportQuery,
  onClose,
}: {
  shopId: string;
  defaultDate: string;
  currency: string;
  supportQuery: string;
  onClose: () => void;
}) {
  const [from, setFrom] = useState(() => {
    const d = new Date(`${defaultDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 29);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(defaultDate);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const sep = supportQuery ? '&' : '?';
      const res = await shopFetch(
        shopId,
        `/api/shop/reports${supportQuery}${sep}from=${from}&to=${to}&tenantId=${encodeURIComponent(shopId)}`
      );
      if (res.ok && !cancelled) {
        setReport(await res.json());
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [shopId, from, to, supportQuery]);

  function exportCsv() {
    if (!report) return;
    const header = 'Date,Purchase,Sale,Gross Profit,Expenses,Net Profit';
    const lines = report.dailyRows.map(
      (r) => `${r.date},${r.purchase},${r.sale},${r.grossProfit},${r.expenses},${r.netProfit}`
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shop-report-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <ModalShell
      title="Reports • رپورٹس اور خلاصہ"
      subtitle="Select date range for purchase, sales, and net profit"
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">From</label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">To</label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!report}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <BarChart3 className="w-4 h-4 animate-pulse" /> Loading report...
          </div>
        ) : (
          report && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-3">
                  <div className="text-xs text-sky-800 font-semibold">Total Purchase</div>
                  <div className="text-lg font-bold text-sky-950">
                    {currency} {report.totals.purchase.toLocaleString()}
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                  <div className="text-xs text-emerald-800 font-semibold">Total Sale</div>
                  <div className="text-lg font-bold text-emerald-950">
                    {currency} {report.totals.sale.toLocaleString()}
                  </div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <div className="text-xs text-amber-800 font-semibold">Expenses</div>
                  <div className="text-lg font-bold text-amber-950">
                    {currency} {report.totals.expenses.toLocaleString()}
                  </div>
                </div>
                <div className="bg-green-100 border border-green-300 rounded-xl p-3">
                  <div className="text-xs text-green-800 font-semibold">Net Profit</div>
                  <div className="text-lg font-bold text-green-950">
                    {currency} {report.totals.netProfit.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-[#0F4C81] text-white text-xs">
                    <tr>
                      <th className="px-3 py-2 text-left">Date</th>
                      <th className="px-3 py-2 text-right">Purchase</th>
                      <th className="px-3 py-2 text-right">Sale</th>
                      <th className="px-3 py-2 text-right">Gross Profit</th>
                      <th className="px-3 py-2 text-right">Expenses</th>
                      <th className="px-3 py-2 text-right">Net Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.dailyRows.map((r) => (
                      <tr key={r.date}>
                        <td className="px-3 py-2 font-medium">{r.date}</td>
                        <td className="px-3 py-2 text-right">{currency} {r.purchase.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right">{currency} {r.sale.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right text-emerald-700 font-semibold">
                          {currency} {r.grossProfit.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right">{currency} {r.expenses.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right font-bold text-green-800">
                          {currency} {r.netProfit.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    {report.dailyRows.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                          No entries found in this date range.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )
        )}
      </div>
    </ModalShell>
  );
}

export function ShopSettingsModal({
  shop,
  supportQuery,
  onClose,
  onSaved,
}: {
  shop: RegisterResponse['shop'];
  supportQuery: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [subtitle, setSubtitle] = useState(shop.subtitle);
  const [lowStockThreshold, setLowStockThreshold] = useState(String(shop.lowStockThreshold));
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    setSaving(true);
    try {
      const res = await shopFetch(shop.id, `/api/shop/settings${supportQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subtitle,
          lowStockThreshold: Number(lowStockThreshold),
          ...(currentPassword && newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save settings');
        return;
      }
      setMsg('Settings updated!');
      setCurrentPassword('');
      setNewPassword('');
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell title="Shop Settings • دکان کی سیٹنگز" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-4">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2 rounded-lg">
            {error}
          </div>
        )}
        {msg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-3 py-2 rounded-lg">
            {msg}
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Register Subtitle
          </label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Default Low Stock Alert Threshold
          </label>
          <input
            type="number"
            min="0"
            value={lowStockThreshold}
            onChange={(e) => setLowStockThreshold(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div className="border-t border-slate-200 pt-3 space-y-2.5">
          <div className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Change Password (Optional)</span>
          </div>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current Password"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password (min 6 chars)"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
