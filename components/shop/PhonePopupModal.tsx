'use client';

import { useState } from 'react';
import { Check, Copy, MessageCircle, Phone, X } from 'lucide-react';
import type { Lang } from './lang';

function toWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export function PhonePopupModal({
  name,
  phone,
  lang = 'en',
  onClose,
}: {
  name: string;
  phone: string;
  lang?: Lang;
  onClose: () => void;
}) {
  const isUr = lang === 'ur';
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(phone);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = phone;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  const waHref = `https://wa.me/${toWhatsAppDigits(phone)}`;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/35 backdrop-blur-[2px] flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[300px] bg-white rounded-2xl border border-slate-200 shadow-[0_24px_56px_-18px_rgba(15,40,80,0.42)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={isUr ? 'فون نمبر' : 'Phone Number'}
      >
        {/* Compact Header */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#0b3564] to-[#0f62fe] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
              <Phone className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-extrabold truncate">
              {name || (isUr ? 'بغیر نام کسٹمر' : 'Unnamed Customer')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-lg hover:bg-white/20 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Number Display */}
        <div className="p-4 text-center space-y-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200 py-2.5 px-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {isUr ? 'رابطہ نمبر' : 'Contact Number'}
            </div>
            <div className="text-lg font-extrabold font-mono text-slate-900 tracking-wide mt-0.5 select-all">
              {phone}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className={`py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition border ${
                copied
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-[#0f62fe] hover:bg-[#0b4fd1] border-[#0f62fe] text-white'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (isUr ? 'کاپی ہو گیا!' : 'Copied!') : isUr ? 'کاپی' : 'Copy'}</span>
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
