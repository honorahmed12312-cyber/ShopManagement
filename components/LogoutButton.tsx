'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';

export function LogoutButton({ className = '' }: { className?: string }) {
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      // Full page navigation wipes all client router cache & previous user state
      window.location.assign('/login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition cursor-pointer disabled:opacity-60 ${className}`}
    >
      <LogOut size={16} />
      <span>{loading ? 'Exiting...' : 'Logout'}</span>
    </button>
  );
}
