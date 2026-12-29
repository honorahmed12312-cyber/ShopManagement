export const TXN_TAG_REGEX = /^\[(TXN-[A-Z0-9-]+)\]\s*/i;
export const REQ_TAG_REGEX = /^\[(REQ-[A-Z0-9-]+)\]\s*/i;

export function generateTxnId(dateIso?: string): string {
  const cleanDate = (dateIso || '').replace(/[^0-9]/g, '').slice(0, 8);
  const now = new Date();
  const pkt = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const datePart =
    cleanDate.length === 8
      ? cleanDate
      : `${pkt.getUTCFullYear()}${String(pkt.getUTCMonth() + 1).padStart(2, '0')}${String(
          pkt.getUTCDate()
        ).padStart(2, '0')}`;

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(4);
    crypto.getRandomValues(arr);
    for (let i = 0; i < 4; i++) rand += chars[arr[i] % chars.length];
  } else {
    for (let i = 0; i < 4; i++) rand += chars[Math.floor(Math.random() * chars.length)];
  }

  return `TXN-${datePart}-${rand}`;
}

export function sanitizeTxnId(raw?: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (/^TXN-[A-Z0-9]{4,12}-[A-Z0-9]{3,8}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

export function attachTxnTag(notes: string | null | undefined, txnId: string): string {
  const { cleanNotes } = extractTxnTag(notes);
  return cleanNotes ? `[${txnId}] ${cleanNotes}` : `[${txnId}]`;
}

export function extractTxnTag(notes: string | null | undefined): {
  txnId: string | null;
  cleanNotes: string | null;
} {
  if (!notes) return { txnId: null, cleanNotes: null };
  let working = notes.trim();
  let txnId: string | null = null;
  const match = working.match(TXN_TAG_REGEX);
  if (match) {
    txnId = match[1].toUpperCase();
    working = working.slice(match[0].length).trim();
  }
  const reqMatch = working.match(REQ_TAG_REGEX);
  if (reqMatch) {
    working = working.slice(reqMatch[0].length).trim();
  }
  return {
    txnId,
    cleanNotes: working || null,
  };
}

export function fallbackTxnId(
  prefix: 'SL' | 'PR' | 'EX' | 'KH' | 'VD',
  dateIso: string,
  recordId: string
): string {
  const datePart = dateIso.replace(/[^0-9]/g, '').slice(0, 8) || '00000000';
  const tail = recordId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || '0000';
  return `${prefix}-${datePart}-${tail}`;
}
