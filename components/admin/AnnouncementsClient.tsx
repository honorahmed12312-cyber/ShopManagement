'use client';

import { useState } from 'react';
import { Megaphone, Plus, Power, Trash2 } from 'lucide-react';
import { AdminSidebarLayout } from './AdminSidebarLayout';

export interface AnnouncementRow {
  id: string;
  title: string;
  message: string;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export function AnnouncementsClient({
  adminName,
  initialItems,
}: {
  adminName: string;
  initialItems: AnnouncementRow[];
}) {
  const [items, setItems] = useState<AnnouncementRow[]>(initialItems);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);

  function showToast(msg: string, error = false) {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          message,
          isActive: true,
          expiresAt: expiresAt || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Failed to publish announcement', true);
        return;
      }
      setItems((prev) => [
        {
          id: json.announcement.id,
          title: json.announcement.title,
          message: json.announcement.message,
          isActive: json.announcement.isActive,
          expiresAt: json.announcement.expiresAt,
          createdAt: json.announcement.createdAt,
        },
        ...prev,
      ]);
      setTitle('');
      setMessage('');
      setExpiresAt('');
      showToast('Announcement published to all shops.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: AnnouncementRow) {
    const res = await fetch(`/api/admin/announcements/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, isActive: !x.isActive } : x))
      );
      showToast(!item.isActive ? 'Announcement activated.' : 'Announcement paused.');
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
      showToast('Announcement deleted.');
    }
  }

  return (
    <AdminSidebarLayout activePath="/admin/announcements" adminName={adminName}>
      <div className="max-w-5xl mx-auto space-y-6">
        {toast && (
          <div
            className={`fixed top-5 right-5 z-[120] px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-2xl ${
              toast.error ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {toast.msg}
          </div>
        )}

        <div className="admin-hero rounded-3xl p-5 sm:p-6">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] admin-hero-accent">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Broadcast Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
            Announcements
          </h1>
          <p className="text-xs sm:text-sm admin-hero-muted mt-1">
            Publish a live banner inside every shopkeeper&apos;s dashboard (maintenance, offers, reminders)
          </p>
        </div>

        <form onSubmit={handleCreate} className="admin-card rounded-3xl p-5 space-y-3.5">
          <h2 className="text-base font-extrabold admin-text-heading flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Broadcast Message
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <input
              type="text"
              required
              placeholder="Title (e.g. Eid Offer / Notice)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-slate-300 px-3.5 py-2 bg-white font-semibold"
            />
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              title="Optional expiry date"
              className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
            />
            <textarea
              required
              rows={2}
              placeholder="Message shown to all shopkeepers..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="sm:col-span-3 rounded-xl border border-slate-300 px-3.5 py-2 bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="admin-cta px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Publishing...' : 'Publish Announcement'}
          </button>
        </form>

        <div className="admin-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b admin-border flex items-center justify-between">
            <h2 className="text-base font-extrabold admin-text-heading">All Announcements</h2>
            <span className="admin-chip-neutral px-3 py-1 rounded-full text-xs font-bold">
              {items.length} Total
            </span>
          </div>
          <div className="admin-divide">
            {items.map((item) => (
              <div
                key={item.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 admin-table-row"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold admin-text-heading">{item.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.isActive ? 'admin-chip-success' : 'admin-chip-neutral'
                      }`}
                    >
                      {item.isActive ? 'ACTIVE' : 'PAUSED'}
                    </span>
                    {item.expiresAt && (
                      <span className="text-[11px] font-mono admin-text-muted">
                        Expires: {item.expiresAt.slice(0, 10)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm admin-text break-words">{item.message}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    title={item.isActive ? 'Pause' : 'Activate'}
                    className={`p-2 rounded-xl cursor-pointer transition ${
                      item.isActive
                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    title="Delete"
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {items.length === 0 && (
              <div className="px-6 py-10 text-center admin-text-muted text-sm">
                No announcements created yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminSidebarLayout>
  );
}
