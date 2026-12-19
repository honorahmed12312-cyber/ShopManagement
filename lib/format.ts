export function round2(val: number): number {
  if (!Number.isFinite(val)) return 0;
  const rounded = Math.round((val + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatNum(val: number): string {
  const rounded = round2(val);
  const hasDecimals = !Number.isInteger(rounded);
  return rounded.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function formatQty(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const rounded = Math.round((val + Number.EPSILON) * 1000) / 1000;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

export function formatSubUnit(qty: number, unit: string): string {
  if (!Number.isFinite(qty) || qty <= 0) return '';
  const u = unit.toLowerCase();
  if (u === 'kg' && qty < 1) {
    return `${Math.round(qty * 1000)} g`;
  }
  if (u === 'litre' && qty < 1) {
    return `${Math.round(qty * 1000)} ml`;
  }
  return '';
}
