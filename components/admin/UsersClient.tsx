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
  Clock3,
  Mail,
  Sparkles,
} from 'lucide-react';
import {
  SHOP_CATEGORY_PRESETS,
  getShopCategoryPreset,
} from '@/lib/shop-category-presets';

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
  const [roleFilter, setRoleFilter] = useState<
    'ALL' | 'PENDING' | 'SHOP_OWNER' | 'SUPER_ADMIN'
  >('ALL');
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

  const pendingCount = users.filter((u) => !u.isActive).length;

  const filtered = users.filter((u) => {
    const matchesRole =
      roleFilter === 'ALL'
        ? true
        : roleFilter === 'PENDING'
        ? !u.isActive
        : u.role === roleFilter;
    const q = search.toLowerCase();
    const matchesSearch =
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      (u.email?.toLowerCase().includes(q) ?? false) ||
      (u.shop?.name.toLowerCase().includes(q) ?? false);
    return matchesRole && matchesSearch;
  });

  function copyCredentials() {
    if (!createdCredentials) return;
    const text = [
      `Portal Login Details:`,
      createdCredentials.shopName
        ? `Shop: ${createdCredentials.shopName}`
        : `Role: Super Admin`,
      `Username: ${createdCredentials.username}`,
      `Password: ${createdCredentials.password}`,
      `URL: ${window.location.origin}/login`,
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="admin-hero rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-16 right-8 w-56 h-56 rounded-full admin-hero-glow blur-3xl" />
        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] admin-hero-accent">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Access &amp; Tenants</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Users &amp; Tenants
          </h1>
          <p className="text-xs sm:text-sm admin-hero-muted">
            Approve new registrations, manage Super Admins, and isolate every shopkeeper&apos;s data
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="relative z-10 admin-cta inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-extrabold cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New User / Shop</span>
        </button>
      </div>

      {/* Created Credential Copy Banner */}
      {createdCredentials && (
        <div className="rounded-2xl admin-chip-success p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-sm space-y-0.5">
            <div className="font-extrabold">
              User Created Successfully!{' '}
              <span className="opacity-85">
                {createdCredentials.shopName
                  ? `(Shop: ${createdCredentials.shopName})`
                  : '(Super Admin)'}
              </span>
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
              className="admin-cta inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied!' : 'Copy for WhatsApp'}</span>
            </button>
            <button
              type="button"
              onClick={() => setCreatedCredentials(null)}
              className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="admin-card rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 admin-text-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, username, or shop..."
            className="admin-input w-full pl-10 pr-4 py-2 rounded-xl text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRoleFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'ALL' ? 'admin-filter-active' : 'admin-btn-sec'
            }`}
          >
            All ({users.length})
          </button>

          <button
            type="button"
            onClick={() => setRoleFilter('PENDING')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'PENDING'
                ? 'admin-filter-active'
                : pendingCount > 0
                ? 'admin-chip-warning'
                : 'admin-btn-sec'
            }`}
          >
            <Clock3 className="w-3.5 h-3.5" />
            <span>Inactive ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setRoleFilter('SHOP_OWNER')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'SHOP_OWNER' ? 'admin-filter-active' : 'admin-btn-sec'
            }`}
          >
            Dokandars
          </button>

          <button
            type="button"
            onClick={() => setRoleFilter('SUPER_ADMIN')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              roleFilter === 'SUPER_ADMIN' ? 'admin-filter-active' : 'admin-btn-sec'
            }`}
          >
            Super Admins
          </button>
        </div>
      </div>

      {/* Users — desktop table (md+) */}
      <div className="admin-card rounded-3xl overflow-hidden hidden md:block">
        <table className="w-full text-sm table-fixed">
          <colgroup>
            <col className="w-[35%]" />
            <col className="w-[13%]" />
            <col className="w-[22%]" />
            <col className="w-[10%]" />
            <col className="w-[12%] hidden lg:table-column" />
            <col className="w-[8%]" />
          </colgroup>
          <thead>
            <tr className="admin-table-head text-[11px] font-bold uppercase tracking-wider">
              <th className="px-4 py-3 text-left">User &amp; Login</th>
              <th className="px-3 py-3 text-left">Role</th>
              <th className="px-3 py-3 text-left">Assigned Shop</th>
              <th className="px-3 py-3 text-center">Status</th>
              <th className="px-3 py-3 text-left hidden lg:table-cell">Last Login</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="admin-divide">
            {filtered.map((u) => (
              <tr key={u.id} className="admin-table-row">
                {/* User & Login */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        u.role === 'SUPER_ADMIN'
                          ? 'admin-avatar-admin'
                          : 'admin-avatar-owner'
                      }`}
                    >
                      {u.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold admin-text-heading truncate text-xs">
                        {u.fullName}
                      </div>
                      {u.email && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-semibold admin-accent-text truncate max-w-full">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{u.email}</span>
                        </div>
                      )}
                      <div className="text-[10.5px] font-mono admin-text-muted truncate">
                        {u.username}
                      </div>
                    </div>
                  </div>
                </td>
                {/* Role */}
                <td className="px-3 py-3">
                  {u.role === 'SUPER_ADMIN' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold admin-chip-accent whitespace-nowrap">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold admin-chip-info whitespace-nowrap">
                      <Store className="w-3 h-3 shrink-0" />
                      Owner
                    </span>
                  )}
                </td>
                {/* Shop */}
                <td className="px-3 py-3">
                  {u.role === 'SUPER_ADMIN' ? (
                    <span className="text-[11px] admin-text-muted italic">
                      Full Access
                    </span>
                  ) : u.shop ? (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="min-w-0">
                        <div className="font-bold admin-text-heading text-xs truncate">
                          {u.shop.name}
                        </div>
                        <div className="text-[10px] admin-text-muted">
                          {u.shop.city || '—'}
                        </div>
                      </div>
                      <Link
                        href={`/shop?tenantId=${u.shop.id}`}
                        title="Open as Shop"
                        className="p-1.5 admin-btn-link rounded-lg shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  ) : (
                    <span className="text-[11px] admin-val-danger font-bold">
                      Unassigned
                    </span>
                  )}
                </td>
                {/* Status */}
                <td className="px-3 py-3 text-center">
                  <button
                    type="button"
                    disabled={u.id === currentUserId}
                    onClick={() => handleToggleActive(u)}
                    title={
                      u.id === currentUserId
                        ? 'Cannot disable your own active admin account'
                        : 'Click to toggle Active / Inactive'
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap ${
                      u.isActive ? 'admin-chip-success' : 'admin-chip-warning'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        u.isActive ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                      }`}
                    />
                    {u.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                {/* Last Login */}
                <td
                  className="px-3 py-3 text-[11px] admin-text-muted font-mono hidden lg:table-cell"
                  suppressHydrationWarning
                >
                  {u.lastLoginAt
                    ? new Date(u.lastLoginAt).toLocaleString('en-PK', {
                        timeZone: 'Asia/Karachi',
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                    : 'Never'}
                </td>
                {/* Actions */}
                <td className="px-3 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingUser(u)}
                      title="Edit / Reset Password"
                      className="p-1.5 rounded-xl admin-btn-sec cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {u.id !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        title="Delete User"
                        className="p-1.5 rounded-xl admin-chip-danger cursor-pointer hover:opacity-85 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center admin-text-muted">
                  No matching users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Users — mobile cards (< md) */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 && (
          <div className="admin-card rounded-2xl px-4 py-10 text-center admin-text-muted text-sm">
            No matching users found.
          </div>
        )}
        {filtered.map((u) => (
          <div key={u.id} className="admin-card rounded-2xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                  u.role === 'SUPER_ADMIN'
                    ? 'admin-avatar-admin'
                    : 'admin-avatar-owner'
                }`}
              >
                {u.fullName.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold admin-text-heading truncate">
                  {u.fullName}
                </div>
                {u.email && (
                  <div className="inline-flex items-center gap-1 text-xs font-semibold admin-accent-text">
                    <Mail className="w-3 h-3" />
                    <span className="truncate">{u.email}</span>
                  </div>
                )}
                <div className="text-[11px] font-mono admin-text-muted mt-0.5">
                  ID: {u.username}
                  {u.phone && u.phone !== u.username ? ` • ${u.phone}` : ''}
                </div>
              </div>
              {u.role === 'SUPER_ADMIN' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold admin-chip-accent shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  Admin
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold admin-chip-info shrink-0">
                  <Store className="w-3 h-3" />
                  Owner
                </span>
              )}
            </div>

            <div className="flex items-start gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider admin-text-subtle w-20 shrink-0 pt-0.5">
                Shop
              </span>
              {u.role === 'SUPER_ADMIN' ? (
                <span className="text-xs admin-text-muted italic">
                  Full Platform Access
                </span>
              ) : u.shop ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="min-w-0">
                    <span className="font-bold admin-text-heading text-xs">
                      {u.shop.name}
                    </span>
                    <span className="text-[11px] admin-text-muted font-mono ml-1.5">
                      {u.shop.city || 'Shop'}
                    </span>
                  </div>
                  <Link
                    href={`/shop?tenantId=${u.shop.id}`}
                    title="Open as Shop"
                    className="p-1.5 admin-btn-link rounded-lg shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <span className="text-xs admin-val-danger font-bold">
                  Unassigned
                </span>
              )}
            </div>

            <div className="flex items-center gap-2" suppressHydrationWarning>
              <span className="text-[11px] font-bold uppercase tracking-wider admin-text-subtle w-20 shrink-0">
                Last Login
              </span>
              <span className="text-xs admin-text-muted font-mono">
                {u.lastLoginAt
                  ? new Date(u.lastLoginAt).toLocaleString('en-PK', {
                      timeZone: 'Asia/Karachi',
                    })
                  : 'Never'}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t admin-border">
              <button
                type="button"
                disabled={u.id === currentUserId}
                onClick={() => handleToggleActive(u)}
                title={
                  u.id === currentUserId
                    ? 'Cannot disable your own active admin account'
                    : 'Click to toggle Active / Inactive'
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed ${
                  u.isActive ? 'admin-chip-success' : 'admin-chip-warning'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    u.isActive ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                  }`}
                />
                <span>{u.isActive ? 'Active' : 'Inactive'}</span>
              </button>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingUser(u)}
                  title="Edit / Reset Password"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl admin-btn-sec text-xs font-bold cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {u.id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => handleDelete(u)}
                    title="Delete User"
                    className="p-1.5 rounded-xl admin-chip-danger cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <CreateUserModal
          shops={shops}
          plans={plans}
          templates={templates}
          onClose={() => setShowCreateModal(false)}
          onCreated={(creds) => {
            setShowCreateModal(false);
            setCreatedCredentials(creds);
            refreshUsers();
          }}
        />
      )}

      {/* Edit User Modal */}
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
  const [category, setCategory] = useState('General Store');
  const [customCategory, setCustomCategory] = useState('');
  const [planId, setPlanId] = useState(plans[0]?.id ?? '');
  const resolvedCategory =
    category === 'Other' ? customCategory.trim() || 'Other' : category;
  const categoryPreset = getShopCategoryPreset(resolvedCategory);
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
          category: resolvedCategory,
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
    <div className="fixed inset-0 z-50 admin-modal-overlay backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl admin-modal rounded-3xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 admin-modal-head flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-lg admin-text-heading">
              Create User / Tenant Account
            </h3>
            <p className="text-xs admin-text-muted">
              Assign a Super Admin or an isolated Shopkeeper register
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl admin-btn-sec cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="admin-chip-danger text-sm px-3.5 py-2.5 rounded-xl font-medium">
              {error}
            </div>
          )}

          {/* Role Toggle */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider admin-text-muted mb-1.5">
              User Role *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole('SHOP_OWNER')}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  role === 'SHOP_OWNER' ? 'admin-chip-info ring-2 ring-current/20' : 'admin-btn-sec'
                }`}
              >
                <div className="font-bold text-sm flex items-center gap-2">
                  <Store className="w-4 h-4" />
                  <span>Dokandar (Tenant)</span>
                </div>
                <div className="text-[11px] opacity-75 mt-0.5">
                  Isolated /shop register only
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('SUPER_ADMIN')}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                  role === 'SUPER_ADMIN'
                    ? 'admin-chip-accent ring-2 ring-current/20'
                    : 'admin-btn-sec'
                }`}
              >
                <div className="font-bold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Super Admin</span>
                </div>
                <div className="text-[11px] opacity-75 mt-0.5">
                  Full /admin SaaS panel
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold admin-text-muted mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Bilal Ahmed"
                className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold admin-text-muted mb-1">
                Phone / Login Username *
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. 03211234567"
                className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold admin-text-muted mb-1">
                Email Address (Login Email)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold admin-text-muted mb-1">
                Login Password * (min 6 chars)
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm font-mono"
              />
            </div>
          </div>

          {/* Shop Setup for SHOP_OWNER */}
          {role === 'SHOP_OWNER' && (
            <div className="admin-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider admin-accent-text">
                  Tenant Shop Isolation
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShopMode('new')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                      shopMode === 'new' ? 'admin-filter-active' : 'admin-btn-sec'
                    }`}
                  >
                    + Create New Shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopMode('existing')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                      shopMode === 'existing' ? 'admin-filter-active' : 'admin-btn-sec'
                    }`}
                  >
                    Existing Shop
                  </button>
                </div>
              </div>

              {shopMode === 'new' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold admin-text-muted mb-1">
                      New Shop Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newShopName}
                      onChange={(e) => setNewShopName(e.target.value)}
                      placeholder={categoryPreset.shopNamePlaceholder}
                      className="admin-input w-full px-3 py-2 rounded-xl text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold admin-text-muted mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Islamabad"
                        className="admin-input w-full px-3 py-2 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold admin-text-muted mb-1">
                        Shop Type *
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="admin-input w-full px-3 py-2 rounded-xl text-sm"
                      >
                        {SHOP_CATEGORY_PRESETS.map((preset) => (
                          <option key={preset.value} value={preset.value}>
                            {preset.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {category === 'Other' && (
                    <div>
                      <label className="block text-xs font-bold admin-text-muted mb-1">
                        Custom Shop Type *
                      </label>
                      <input
                        type="text"
                        required
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="e.g. Furniture / Optical / Salon"
                        className="admin-input w-full px-3 py-2 rounded-xl text-sm"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold admin-text-muted mb-1">
                        Subscription Plan
                      </label>
                      <select
                        value={planId}
                        onChange={(e) => setPlanId(e.target.value)}
                        className="admin-input w-full px-3 py-2 rounded-xl text-sm"
                      >
                        {plans.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Rs. {p.price.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold admin-text-muted mb-1">
                        Starter Product Pack (Optional)
                      </label>
                      <select
                        value={templateId}
                        onChange={(e) => setTemplateId(e.target.value)}
                        className="admin-input w-full px-3 py-2 rounded-xl text-sm"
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
                  <label className="block text-xs font-bold admin-text-muted mb-1">
                    Select Existing Shop
                  </label>
                  <select
                    value={existingShopId}
                    onChange={(e) => setExistingShopId(e.target.value)}
                    className="admin-input w-full px-3 py-2 rounded-xl text-sm"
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

          <div className="flex justify-end gap-2.5 pt-3 border-t admin-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl admin-btn-sec text-sm font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="admin-cta px-5 py-2 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-60"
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
    <div className="fixed inset-0 z-50 admin-modal-overlay backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md admin-modal rounded-3xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 admin-modal-head flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-lg admin-text-heading">
              Edit User ({user.username})
            </h3>
            <p className="text-xs admin-text-muted">
              Update email, status, role, or reset password
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl admin-btn-sec cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
          {error && (
            <div className="admin-chip-danger text-sm px-3 py-2 rounded-xl font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold admin-text-muted mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold admin-text-muted mb-1">
              Email Address (Login)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold admin-text-muted mb-1">
              Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold admin-text-muted mb-1">
                Role
              </label>
              <select
                value={role}
                disabled={isSelf}
                onChange={(e) =>
                  setRole(e.target.value as 'SUPER_ADMIN' | 'SHOP_OWNER')
                }
                className="admin-input w-full px-3 py-2.5 rounded-xl text-sm disabled:opacity-60"
              >
                <option value="SHOP_OWNER">SHOP_OWNER</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold admin-text-muted mb-1">
                Status
              </label>
              <select
                value={isActive ? 'active' : 'inactive'}
                disabled={isSelf}
                onChange={(e) => setIsActive(e.target.value === 'active')}
                className="admin-input w-full px-3 py-2.5 rounded-xl text-sm disabled:opacity-60"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {role === 'SHOP_OWNER' && (
            <div>
              <label className="block text-xs font-bold admin-text-muted mb-1">
                Assigned Shop
              </label>
              <select
                value={shopId}
                onChange={(e) => setShopId(e.target.value)}
                className="admin-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="border-t admin-border pt-3">
            <label className="flex items-center gap-1.5 text-xs font-bold admin-text-muted mb-1">
              <KeyRound className="w-3.5 h-3.5 admin-accent-text" />
              <span>Reset Password (Optional)</span>
            </label>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep existing password"
              className="admin-input w-full px-3.5 py-2.5 rounded-xl text-sm font-mono"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t admin-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl admin-btn-sec text-sm font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="admin-cta px-5 py-2 rounded-xl text-sm font-extrabold cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
