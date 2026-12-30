export const TXN_TAG_REGEX = /^\[((?:BILL|TXN)-[A-Z0-9-]+)\]\s*/i;
export const REQ_TAG_REGEX = /^\[(REQ-[A-Z0-9-]+)\]\s*/i;

/**
 * Generates a short, easy-to-read numeric Bill ID (e.g. `BILL-4821`).
 * Shopkeepers can read it aloud and type just 4 digits on any keypad!
 */
export function generateTxnId(_dateIso?: string): string {
  void _dateIso;
  let num = 1000 + Math.floor(Math.random() * 9000);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    num = 1000 + (arr[0] % 9000);
  }
  return `BILL-${num}`;
}

export function sanitizeTxnId(raw?: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  // Accept new short format (BILL-4821) and legacy format (TXN-YYYYMMDD-XXXX)
  if (
    /^BILL-\d{4,6}$/.test(cleaned) ||
    /^TXN-[A-Z0-9]{4,12}-[A-Z0-9]{3,8}$/.test(cleaned)
  ) {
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
