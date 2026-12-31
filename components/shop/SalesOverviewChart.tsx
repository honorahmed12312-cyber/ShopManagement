'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart2, ChevronDown } from 'lucide-react';
import { shopFetch } from '@/lib/shop-client-fetch';
import { OFFLINE_DATA_CHANGED_EVENT } from '@/lib/offline-sync';
import { formatNum } from '@/lib/format';
import type { Lang } from './lang';

export interface SalesPoint {
  key: string;
  label: string;
  sales: number;
  profit: number;
}

type Period = 'week' | 'month' | 'year';

function formatAxisK(val: number): string {
  if (val >= 1000) {
    const k = val / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return `${Math.round(val)}`;
}

function formatDotK(val: number): string {
  if (val <= 0) return '0';
  if (val >= 1000) {
    const k = val / 1000;
    return k >= 10 ? `${Math.round(k)}k` : `${k.toFixed(1)}k`;
  }
  return `${Math.round(val)}`;
}

// Smooth Catmull-Rom spline converted to SVG cubic Bézier path
function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function SalesOverviewChart({
  tenantId,
  selectedDate,
  initialWeekPoints,
  currency,
  lang,
}: {
  tenantId: string;
  selectedDate: string;
  initialWeekPoints: SalesPoint[];
  currency: string;
  lang: Lang;
}) {
  const isUr = lang === 'ur';
  const [period, setPeriod] = useState<Period>('week');
  const [cache, setCache] = useState<Partial<Record<Period, SalesPoint[]>>>({
    week: initialWeekPoints,
  });
  const [loading, setLoading] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const periodRef = useRef<Period>('week');
  periodRef.current = period;

  const fetchPeriod = useCallback(
    async (targetPeriod: Period) => {
      setLoading(true);
      try {
        const res = await shopFetch(
          tenantId,
          `/api/shop/sales-overview?tenantId=${encodeURIComponent(
            tenantId
          )}&date=${encodeURIComponent(selectedDate)}&period=${targetPeriod}`
        );
        if (res.ok) {
          const json = await res.json();
          setCache((prev) => ({ ...prev, [targetPeriod]: json.points || [] }));
        }
      } finally {
        setLoading(false);
      }
    },
    [tenantId, selectedDate]
  );

  // Sync week cache whenever register date/data refreshes; refresh active month/year if open
  useEffect(() => {
    setCache({ week: initialWeekPoints });
    if (periodRef.current !== 'week') {
      fetchPeriod(periodRef.current);
    }
  }, [initialWeekPoints, selectedDate, fetchPeriod]);

  // Immediately refresh active chart period on offline mutations
  useEffect(() => {
    const onChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ shopId?: string }>).detail;
      if (!detail || detail.shopId !== tenantId) return;
      setCache((prev) => ({ week: prev.week }));
      if (periodRef.current !== 'week') {
        fetchPeriod(periodRef.current);
      }
    };
    window.addEventListener(OFFLINE_DATA_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(OFFLINE_DATA_CHANGED_EVENT, onChanged);
  }, [tenantId, fetchPeriod]);

  async function selectPeriod(next: Period) {
    setPeriod(next);
    setHoveredIdx(null);
    if (next === 'week' && initialWeekPoints.length > 0) return;
    if (cache[next]) return;
    await fetchPeriod(next);
  }

  const points: SalesPoint[] = useMemo(() => {
    const raw = cache[period];
    if (raw && raw.length > 0) return raw;
    return initialWeekPoints;
  }, [cache, period, initialWeekPoints]);

  const periodTotalSales = useMemo(
    () => points.reduce((sum, p) => sum + (Number(p.sales) || 0), 0),
    [points]
  );
  const periodTotalProfit = useMemo(
    () => points.reduce((sum, p) => sum + (Number(p.profit) || 0), 0),
    [points]
  );
  const periodSaleLabel =
    period === 'week'
      ? isUr
        ? 'ہفتہ وار سیل'
        : 'Week Sale'
      : period === 'month'
        ? isUr
          ? 'ماہانہ سیل'
          : 'Month Sale'
        : isUr
          ? 'سالانہ سیل'
          : 'Year Sale';

  // SVG coordinate space
  const W = 520;
  const H = 195;
  const padL = 42;
  const padR = 18;
  const padT = 26;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const rawMax = Math.max(
    1000,
    ...points.flatMap((p) => [p.sales, p.profit])
  );
  // Nice rounded top grid value
  const stepUnit = rawMax > 50000 ? 20000 : rawMax > 15000 ? 10000 : rawMax > 3000 ? 2000 : 1000;
  const yMax = Math.ceil(rawMax / stepUnit) * stepUnit;
  const yTicks = [0, yMax / 3, (yMax * 2) / 3, yMax].map((v) => Math.round(v));

  const xAt = (idx: number) =>
    points.length <= 1
      ? padL + innerW / 2
      : padL + (idx / (points.length - 1)) * innerW;

  const yAt = (val: number) =>
    padT + innerH - Math.min(1, Math.max(0, val / yMax)) * innerH;

  const salesCoords = points.map((p, i) => ({ x: xAt(i), y: yAt(p.sales) }));
  const profitCoords = points.map((p, i) => ({ x: xAt(i), y: yAt(p.profit) }));

  const salesLine = buildSmoothPath(salesCoords);
  const profitLine = buildSmoothPath(profitCoords);
  const baselineY = padT + innerH;

  const salesArea =
    salesCoords.length > 0
      ? `${salesLine} L ${salesCoords[salesCoords.length - 1].x} ${baselineY} L ${salesCoords[0].x} ${baselineY} Z`
      : '';
  const profitArea =
    profitCoords.length > 0
      ? `${profitLine} L ${profitCoords[profitCoords.length - 1].x} ${baselineY} L ${profitCoords[0].x} ${baselineY} Z`
      : '';

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;
  const showAllLabels = points.length <= 7;

  return (
    <div className="bg-white rounded-2xl border border-[#dbe6f5] shadow-[0_12px_28px_-14px_rgba(15,64,129,0.2)] overflow-hidden flex flex-col justify-between">
      {/* Header matching uploaded Sales Overview image */}
      <div className="px-4 pt-3.5 pb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#e8f0fe] text-[#0d4bb5] flex items-center justify-center shrink-0">
            <BarChart2 className="w-4 h-4 stroke-[2.5]" />
          </div>
          <h3
            className={`text-[15px] font-extrabold text-[#0b1f4d] tracking-tight truncate ${
              isUr ? 'font-urdu text-base' : ''
            }`}
          >
            {isUr ? 'سیلز اور منافع کا جائزہ' : 'Sales Overview'}
          </h3>
        </div>

        {/* Pill Period Switcher */}
        <div className="flex items-center gap-1" dir="ltr">
          <button
            type="button"
            onClick={() => selectPeriod('week')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
              period === 'week'
                ? 'bg-[#0f62fe] text-white shadow-[0_6px_14px_-6px_rgba(15,98,254,0.8)]'
                : 'bg-[#f4f7fc] text-[#284068] border border-[#dce6f5] hover:bg-[#eaf1fb]'
            }`}
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => selectPeriod('month')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
              period === 'month'
                ? 'bg-[#0f62fe] text-white shadow-[0_6px_14px_-6px_rgba(15,98,254,0.8)]'
                : 'bg-[#f4f7fc] text-[#284068] border border-[#dce6f5] hover:bg-[#eaf1fb]'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => selectPeriod('year')}
            className={`inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
              period === 'year'
                ? 'bg-[#0f62fe] text-white shadow-[0_6px_14px_-6px_rgba(15,98,254,0.8)]'
                : 'bg-[#f4f7fc] text-[#284068] border border-[#dce6f5] hover:bg-[#eaf1fb]'
            }`}
          >
            <span>This Year</span>
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Active Period Total Sale & Profit Strip (0 extra DB queries!) */}
      <div className="px-4 pb-1.5 flex flex-wrap items-center justify-between gap-1.5" dir="ltr">
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#eff5ff] border border-[#cfe0fb] px-2.5 py-1 text-[11px]">
          <span className={`font-bold text-[#1e355e] ${isUr ? 'font-urdu' : ''}`}>
            {periodSaleLabel}:
          </span>
          <span className="font-black text-[#0f62fe]">
            {currency} {formatNum(periodTotalSales)}
          </span>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#ecfdf3] border border-[#bbf7d0] px-2.5 py-1 text-[11px]">
          <span className={`font-bold text-[#166534] ${isUr ? 'font-urdu' : ''}`}>
            {isUr ? 'کل منافع:' : 'Profit:'}
          </span>
          <span className="font-black text-[#15803d]">
            {currency} {formatNum(periodTotalProfit)}
          </span>
        </div>
      </div>

      {/* Centered Legend + Hover Live Readout */}
      <div className="px-4 flex flex-wrap items-center justify-center gap-4 text-[11.5px] font-bold text-[#1e355e]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0f62fe]" />
          <span className={isUr ? 'font-urdu' : ''}>
            {isUr ? 'فروخت (Sales)' : 'Sales'}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
          <span className={isUr ? 'font-urdu' : ''}>
            {isUr ? 'منافع (Profit)' : 'Profit'}
          </span>
        </span>
        {hovered && (
          <span className="px-2 py-0.5 rounded-full bg-[#eff5ff] border border-[#c8dcfb] text-[10.5px] text-[#0b2a5b] font-mono">
            {hovered.label}: {currency} {formatNum(hovered.sales)} /{' '}
            <span className="text-[#12803a]">+{formatNum(hovered.profit)}</span>
          </span>
        )}
      </div>

      {/* Smooth Area Dual-Line SVG Chart */}
      <div className="px-2 pb-2 pt-1 relative" dir="ltr">
        {loading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center text-xs font-bold text-[#0f62fe]">
            Loading...
          </div>
        )}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-[175px] overflow-visible"
          role="img"
          aria-label="Sales and profit trend chart"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="soSalesGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f62fe" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0f62fe" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="soProfitGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16a34a" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#16a34a" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines + Y labels */}
          {yTicks.map((tick) => {
            const y = yAt(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke={tick === 0 ? '#cbd5e1' : '#e8eef7'}
                  strokeWidth={tick === 0 ? '1.3' : '1'}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill="#475569"
                >
                  {formatAxisK(tick)}
                </text>
              </g>
            );
          })}

          {/* Vertical subtle guide lines */}
          {salesCoords.map((pt, i) => (
            <line
              key={`v-${i}`}
              x1={pt.x}
              y1={padT}
              x2={pt.x}
              y2={baselineY}
              stroke={hoveredIdx === i ? '#bfd4f8' : '#eef3fa'}
              strokeWidth={hoveredIdx === i ? '1.5' : '1'}
            />
          ))}

          {/* Left Y-axis line */}
          <line
            x1={padL}
            y1={padT}
            x2={padL}
            y2={baselineY}
            stroke="#cbd5e1"
            strokeWidth="1.2"
          />

          {/* Area fills */}
          {salesArea && <path d={salesArea} fill="url(#soSalesGrad)" />}
          {profitArea && <path d={profitArea} fill="url(#soProfitGrad)" />}

          {/* Lines */}
          {salesLine && (
            <path
              d={salesLine}
              fill="none"
              stroke="#0f62fe"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}
          {profitLine && (
            <path
              d={profitLine}
              fill="none"
              stroke="#16a34a"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Dots, value labels, X-axis labels, and hover hit targets */}
          {points.map((p, i) => {
            const sc = salesCoords[i];
            const pc = profitCoords[i];
            const isHover = hoveredIdx === i;
            return (
              <g
                key={p.key}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
              >
                <rect
                  x={sc.x - 20}
                  y={padT - 12}
                  width={40}
                  height={innerH + 34}
                  fill="transparent"
                />
                {/* Value label above Sales dot */}
                {(showAllLabels || isHover || p.sales > 0) && (
                  <text
                    x={sc.x}
                    y={Math.max(12, sc.y - 10)}
                    textAnchor="middle"
                    fontSize={points.length > 7 ? '9.5' : '11'}
                    fontWeight="700"
                    fill="#0b1f4d"
                  >
                    {formatDotK(p.sales)}
                  </text>
                )}
                <circle
                  cx={sc.x}
                  cy={sc.y}
                  r={isHover ? '5.5' : '4.2'}
                  fill="#0f62fe"
                  stroke="#ffffff"
                  strokeWidth="1.8"
                />
                <circle
                  cx={pc.x}
                  cy={pc.y}
                  r={isHover ? '5' : '3.8'}
                  fill="#16a34a"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                />
                <text
                  x={sc.x}
                  y={H - 8}
                  textAnchor="middle"
                  fontSize={points.length > 7 ? '9.5' : '11'}
                  fontWeight={isHover ? '800' : '600'}
                  fill={isHover ? '#0f62fe' : '#334155'}
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
