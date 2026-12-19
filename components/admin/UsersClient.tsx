'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  UserPlus,
  Search,
  ShieldCheck,
  Store,
  KeyRound,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  X,
  Pencil,
} from 'lucide-react';

export interface AdminUserRow {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  role: 'SUPER_ADMIN' | 'SHOP_OWNER';
  isActive: boolean;
  shopId: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  shop: {
    id: string;
    name: string;
    status: 'TRIAL' | 'ACTIVE' | 'SUSPENDED';
    city: string | null;
  } | null;
}

export interface ShopOption {
  id: string;
  name: string;
  city: string | null;
  status: string;
}

export interface PlanOption {
  id: string;
  name: string;
  durationDays: number;
  price: number;
}

export interface TemplateOption {
  id: string;
  name: string;
  category: string;
  _count: { items: number };
}

export function UsersClient({
  currentUserId,
  initialUsers,
  initialShops,
  plans,
  templates,
}: {
  currentUserId: string;
  initialUsers: AdminUserRow[];
  initialShops: ShopOption[];
  plans: PlanOption[];
  templates: TemplateOption[];
}) {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [shops, setShops] = useState<ShopOption[]>(initialShops);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'SHOP_OWNER' | 'SUPER_ADMIN'>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<{
    username: string;
    password: string;
    role: string;
    shopName: string | null;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function refreshUsers() {
    const res = await fetch('/api/admin/users', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      setUsers(json.users);
      setShops(json.shops);
    }
  }

  async function handleToggleActive(u: AdminUserRow) {
    if (u.id === currentUserId) return;
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    if (res.ok) {
      refreshUsers();
    }
  }

  async function handleDelete(u: AdminUserRow) {
    if (u.id === currentUserId) return;
    if (!confirm(`Delete user "${u.username}" (${u.fullName})?`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
    if (res.ok) {
      refreshUsers();
    }
  }

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      (u.shop?.name.toLowerCase().includes(q) ?? false);
    return matchesRole && matchesSearch;
  });

  function copyCredentials() {
    if (!createdCredentials) return;
    const text = [
      `Portal Login Details:`,
      createdCredentials.shopName ? `Shop: ${createdCredentials.shopName}` : `Role: Super Admin`,
      `Username: ${createdCredentials.username}`,
      `Password: ${createdCredentials.password}`,
      `URL: ${window.location.origin}/login`,
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users &amp; Tenants</h1>
          <p className="text-sm text-slate-600">
            Create Super Admins or Isolated Shopkeepers (Dokandars) — each tenant only sees their own shop data.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm cursor-pointer transition"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New User / Shop</span>
        </button>
      </div>

      {/* Created Credential Copy Banner */}
      {createdCredentials && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-sm text-emerald-950 space-y-0.5">
            <div className="font-bold">
              User Created Successfully!{' '}
              {createdCredentials.shopName
                ? `(Isolated Shop: ${createdCredentials.shopName})`
                : '(Super Admin)'}
            </div>
            <div className="font-mono text-xs sm:text-sm">
              Username: <strong>{createdCredentials.username}</strong> | Password:{' '}
              <strong>{createdCredentials.password}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyCredentials}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy for WhatsApp'}</span>
            </button>
            <button
              type="button"
              onClick={() => setCreatedCredentials(null)}
              className="p-1.5 text-emerald-800 hover:bg-emerald-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username, name, or shop..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {(['ALL', 'SHOP_OWNER', 'SUPER_ADMIN'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setRoleFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                roleFilter === tab
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab === 'ALL'
                ? `All (${users.length})`
                : tab === 'SHOP_OWNER'
                ? 'Dokandars (Tenants)'
                : 'Super Admins'}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left">User &amp; Login ID</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Assigned Isolated Shop</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-left">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{u.fullName}</div>
                    {u.email && (
                      <div className="text-xs font-medium text-[#0F4C81]">{u.email}</div>
                    )}
                    <div className="text-xs font-mono text-slate-500">
                      ID: {u.username}
                      {u.phone && u.phone !== u.username ? ` • ${u.phone}` : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {u.role === 'SUPER_ADMIN' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>SUPER_ADMIN</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800">
                        <Store className="w-3.5 h-3.5" />
                        <span>SHOP_OWNER</span>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {u.role === 'SUPER_ADMIN' ? (
                      <span className="text-xs text-slate-500 italic">
                        Full Platform Access
                      </span>
                    ) : u.shop ? (
                      <div className="flex items-center gap-2">
                        <div>
                          <div className="font-semibold text-slate-900">{u.shop.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            Tenant: {u.shop.id.slice(0, 10)}...
                          </div>
                        </div>
                        <Link
                          href={`/shop?tenantId=${u.shop.id}`}
                          title="Open as Shop"
                          className="p-1 text-[#0F4C81] hover:bg-sky-50 rounded"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ) : (
                      <span className="text-xs text-rose-600 font-semibold">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      disabled={u.id === currentUserId}
                      onClick={() => handleToggleActive(u)}
                      title={
                        u.id === currentUserId
                          ? 'Cannot disable your own active admin account'
                          : 'Click to toggle Active / Blocked'
                      }
                      className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer disabled:cursor-not-allowed ${
                        u.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500" suppressHydrationWarning>
                    {u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleString('en-PK', {
                          timeZone: 'Asia/Karachi',
                        })
                      : 'Never'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingUser(u)}
                        title="Edit / Reset Password"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {u.id !== currentUserId && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          title="Delete User"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No matching users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User / Tenant Modal */}
      {showCreateModal && (
        <CreateUserModal
          shops={shops}
          plans={plans}
          templates={templates}
          onClose={() => setShowCreateModal(false)}
          onCreated={(creds) => {
            setCreatedCredentials(creds);
            setShowCreateModal(false);
            refreshUsers();
          }}
        />
      )}

      {/* Edit / Reset Password Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          shops={shops}
          isSelf={editingUser.id === currentUserId}
          onClose={() => setEditingUser(null)}
          onSaved={() => {
            setEditingUser(null);
            refreshUsers();
          }}
        />
      )}
    </div>
  );
}

function CreateUserModal({
  shops,
  plans,
  templates,
  onClose,
  onCreated,
}: {
  shops: ShopOption[];
  plans: PlanOption[];
  templates: TemplateOption[];
  onClose: () => void;
  onCreated: (creds: {
    username: string;
    password: string;
    role: string;
    shopName: string | null;
  }) => void;
}) {
  const [role, setRole] = useState<'SHOP_OWNER' | 'SUPER_ADMIN'>('SHOP_OWNER');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('Shop@12345');
  const [shopMode, setShopMode] = useState<'new' | 'existing'>('new');
  const [newShopName, setNewShopName] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('Tuck Shop');
  const [planId, setPlanId] = useState(plans[0]?.id ?? '');
  const [templateId, setTemplateId] = useState('');
  const [existingShopId, setExistingShopId] = useState(shops[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          fullName,
          email: email.trim() || null,
          username,
          phone: username,
          password,
          shopMode,
          newShopName,
          city,
          category,
          planId: planId || null,
          templateId: templateId || null,
          shopId: existingShopId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create user');
        return;
      }
      onCreated({
        username,
        password,
        role,
        shopName: data.user?.shop?.name ?? null,
      });
    } catch {
      setError('Network error while creating user.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg">Add New User / Tenant</h3>
            <p className="text-xs text-slate-300">
              Dokandar gets an isolated /shop register; Super Admin gets full /admin access.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3.5 py-2.5 rounded-xl">
              {error}
            </div>
          )}

          {/* Role Toggle */}
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
              User Role *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('SHOP_OWNER')}
                className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  role === 'SHOP_OWNER'
                    ? 'border-teal-600 bg-teal-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Store className="w-4 h-4 text-teal-600" />
                  <span>Dokandar (Tenant)</span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Isolated /shop register only
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('SUPER_ADMIN')}
                className={`p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  role === 'SUPER_ADMIN'
                    ? 'border-purple-600 bg-purple-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  <span>Super Admin</span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Full /admin SaaS panel
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Bilal Ahmed"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Phone / Login Username *
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. 03211234567"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address (Login Email)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Login Password * (min 6 characters)
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
          </div>

          {/* Shop Setup for SHOP_OWNER */}
          {role === 'SHOP_OWNER' && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-slate-700">
                  Tenant Shop Isolation
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShopMode('new')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      shopMode === 'new'
                        ? 'bg-teal-600 text-white'
                        : 'bg-white border border-slate-300 text-slate-600'
                    }`}
                  >
                    + Create New Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopMode('existing')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      shopMode === 'existing'
                        ? 'bg-teal-600 text-white'
                        : 'bg-white border border-slate-300 text-slate-600'
                    }`}
                  >
                    Existing Shop
                  </button>
                </div>
              </div>

              {shopMode === 'new' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      New Shop Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newShopName}
                      onChange={(e) => setNewShopName(e.target.value)}
                      placeholder="e.g. Bilal Tuck Shop"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Islamabad"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Category
                      </label>
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Subscription Plan
                      </label>
                      <select
                        value={planId}
                        onChange={(e) => setPlanId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        {plans.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Rs. {p.price.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Starter Product Pack (Optional)
                      </label>
                      <select
                        value={templateId}
                        onChange={(e) => setTemplateId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        <option value="">Empty Shop (0 items)</option>
                        {templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t._count.items} items)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Existing Shop
                  </label>
                  <select
                    value={existingShopId}
                    onChange={(e) => setExistingShopId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {shops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.city || s.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditUserModal({
  user,
  shops,
  isSelf,
  onClose,
  onSaved,
}: {
  user: AdminUserRow;
  shops: ShopOption[];
  isSelf: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [role, setRole] = useState<'SUPER_ADMIN' | 'SHOP_OWNER'>(user.role);
  const [shopId, setShopId] = useState(user.shopId || shops[0]?.id || '');
  const [isActive, setIsActive] = useState(user.isActive);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email: email.trim() || null,
          phone,
          role,
          shopId: role === 'SHOP_OWNER' ? shopId : null,
          isActive,
          ...(newPassword.trim() ? { newPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update user');
        return;
      }
      onSaved();
    } catch {
      setError('Network error while updating user.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg">Edit User ({user.username})</h3>
            <p className="text-xs text-slate-300">Update role, shop assignment, or reset password</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-3 py-2 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address (Login)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
              <select
                value={role}
                disabled={isSelf}
                onChange={(e) => setRole(e.target.value as 'SUPER_ADMIN' | 'SHOP_OWNER')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100"
              >
                <option value="SHOP_OWNER">SHOP_OWNER (Dokandar)</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
              <select
                value={isActive ? 'active' : 'blocked'}
                disabled={isSelf}
                onChange={(e) => setIsActive(e.target.value === 'active')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100"
              >
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
          </div>

          {role === 'SHOP_OWNER' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assigned Isolated Shop
              </label>
              <select
                value={shopId}
                onChange={(e) => setShopId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="border-t border-slate-200 pt-3">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Password (Optional)</span>
            </label>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep existing password"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#0F4C81] hover:bg-[#0B3A63] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
