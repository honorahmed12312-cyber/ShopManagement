export function formatPakistanWhatsAppPhone(raw?: string | null): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0092')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = `92${digits}`;
  }
  return digits.length >= 10 ? digits : '';
}

/**
 * Builds a 100% FREE 1-click WhatsApp link (`wa.me`).
 * Opens the user's own WhatsApp / WhatsApp Web with the message pre-filled;
 * zero API fees, zero approval, works on desktop and mobile.
 */
export function buildWhatsAppUrl(message: string, rawPhone?: string | null): string {
  const phone = formatPakistanWhatsAppPhone(rawPhone);
  const encoded = encodeURIComponent(message);
  return phone
    ? `https://wa.me/${phone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
