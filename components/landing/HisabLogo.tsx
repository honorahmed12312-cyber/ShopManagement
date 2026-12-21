export function HisabLogo({
  size = 'md',
  tone = 'light',
}: {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
}) {
  const iconBox =
    size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : 'w-9 h-9 rounded-xl';

  const svgSize =
    size === 'lg' ? 'w-7 h-7' : size === 'sm' ? 'w-4.5 h-4.5' : 'w-5 h-5';

  const titleClass =
    size === 'lg'
      ? 'text-xl font-extrabold tracking-tight'
      : size === 'sm'
      ? 'text-sm font-extrabold tracking-tight'
      : 'text-[15.5px] font-extrabold tracking-tight';

  const textColor = tone === 'dark' ? 'text-[#111318]' : 'text-white';
  const subColor = tone === 'dark' ? 'text-[#3b414e]' : 'text-white/80';

  return (
    <span className="inline-flex items-center gap-2.5 min-w-0 select-none">
      <span
        className={`${iconBox} relative flex items-center justify-center shrink-0 bg-gradient-to-br from-[#0f6960] via-[#0c564f] to-[#083b36] shadow-[0_8px_22px_-6px_rgba(15,105,96,0.65)] ring-1 ring-white/40`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={svgSize}
        >
          {/* Trusted Shield Frame */}
          <path
            d="M16 3.5L26 7.5V15.5C26 21.6 21.7 26.8 16 28.5C10.3 26.8 6 21.6 6 15.5V7.5L16 3.5Z"
            fill="rgba(255,255,255,0.12)"
            stroke="#ffce44"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Rising Profit Ledger Bars */}
          <rect x="10.5" y="16.5" width="2.6" height="5" rx="1" fill="#ffffff" />
          <rect x="14.7" y="13.5" width="2.6" height="8" rx="1" fill="#ffffff" />
          <rect x="18.9" y="10.5" width="2.6" height="11" rx="1" fill="#ffce44" />
          {/* Check / Trust Spark */}
          <path
            d="M10.5 11.8L13.5 10.2L17 11L21.5 8"
            stroke="#ffce44"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none min-w-0">
        <span className={`${titleClass} ${textColor} truncate`}>
          Hisab Portal
        </span>
        <span
          className={`text-[10px] font-bold uppercase tracking-[0.14em] ${subColor} mt-0.5 truncate`}
        >
          Trusted Shop SaaS
        </span>
      </span>
    </span>
  );
}
