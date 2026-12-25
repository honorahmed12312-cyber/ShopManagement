export function BrandMark({
  className = 'w-9 h-9',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="okMarkBg" x1="40" y1="24" x2="472" y2="488" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#179386" />
          <stop offset="48%" stopColor="#0f6960" />
          <stop offset="100%" stopColor="#073934" />
        </linearGradient>
        <linearGradient id="okMarkGold" x1="256" y1="112" x2="404" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe175" />
          <stop offset="55%" stopColor="#ffce44" />
          <stop offset="100%" stopColor="#e8a40d" />
        </linearGradient>
        <linearGradient id="okMarkLeft" x1="108" y1="168" x2="256" y2="386" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e6f2ef" />
        </linearGradient>
        <linearGradient id="okMarkRight" x1="256" y1="168" x2="404" y2="386" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f6fbfa" />
          <stop offset="100%" stopColor="#d4e7e3" />
        </linearGradient>
      </defs>

      <rect x="16" y="16" width="480" height="480" rx="112" fill="url(#okMarkBg)" />
      <rect x="24" y="24" width="464" height="464" rx="104" stroke="#ffce44" strokeOpacity="0.42" strokeWidth="8" />

      {/* Gold Cover Edge */}
      <path
        d="M104 202C104 185 117 172 134 172H232C244 172 252 180 256 190C260 180 268 172 280 172H378C395 172 408 185 408 202V362C408 378 395 391 378 391H280C268 391 260 398 256 408C252 398 244 391 232 391H134C117 391 104 378 104 362V202Z"
        fill="#e5a710"
        fillOpacity="0.95"
      />

      {/* Left Ledger Page */}
      <path
        d="M118 184C118 172 128 162 140 162H224C240 162 254 174 256 190V376C247 368 235 364 222 364H140C128 364 118 354 118 342V184Z"
        fill="url(#okMarkLeft)"
      />

      {/* Right Ledger Page */}
      <path
        d="M394 184C394 172 384 162 372 162H288C272 162 258 174 256 190V376C265 368 277 364 290 364H372C384 364 394 354 394 342V184Z"
        fill="url(#okMarkRight)"
      />

      {/* Spine */}
      <path d="M256 188V377" stroke="#0f6960" strokeOpacity="0.28" strokeWidth="6" strokeLinecap="round" />

      {/* Left Ledger Bars */}
      <rect x="144" y="204" width="84" height="18" rx="9" fill="#0f6960" />
      <rect x="144" y="242" width="66" height="16" rx="8" fill="#179386" fillOpacity="0.78" />
      <rect x="144" y="279" width="82" height="16" rx="8" fill="#0a4640" fillOpacity="0.9" />
      <rect x="144" y="316" width="54" height="16" rx="8" fill="#ffce44" />

      {/* Right Profit Growth Bars */}
      <rect x="284" y="294" width="24" height="40" rx="8" fill="#179386" fillOpacity="0.6" />
      <rect x="317" y="264" width="24" height="70" rx="8" fill="#0f6960" fillOpacity="0.9" />
      <rect x="350" y="226" width="24" height="108" rx="8" fill="url(#okMarkGold)" />

      {/* Verified Gold Check Seal */}
      <circle cx="378" cy="148" r="52" fill="#093f39" />
      <circle cx="378" cy="148" r="42" fill="url(#okMarkGold)" />
      <path
        d="M358 149L372 163L400 133"
        stroke="#083a35"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HisabLogo({
  size = 'md',
  tone = 'light',
  showSub = true,
}: {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'light' | 'dark';
  showSub?: boolean;
}) {
  const iconSize =
    size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : size === 'sm'
        ? 'w-8.5 h-8.5 rounded-xl'
        : 'w-10 h-10 rounded-xl';

  const titleClass =
    size === 'lg'
      ? 'text-[1.4rem] tracking-[-0.03em]'
      : size === 'sm'
        ? 'text-[15px] tracking-[-0.025em]'
        : 'text-[17px] tracking-[-0.03em]';

  const primaryText = tone === 'dark' ? 'text-[#0e1f1c]' : 'text-white';
  const accentText = tone === 'dark' ? 'text-[#0f6960]' : 'text-[#ffce44]';
  const suffixText = tone === 'dark' ? 'text-[#526561]' : 'text-white/80';
  const subColor = tone === 'dark' ? 'text-[#586b67]' : 'text-white/75';

  return (
    <span className="inline-flex items-center gap-2.5 min-w-0 select-none">
      <BrandMark className={`${iconSize} shrink-0 shadow-[0_8px_20px_-8px_rgba(10,60,54,0.55)]`} />
      <span className="flex flex-col leading-none min-w-0">
        <span className={`${titleClass} font-extrabold truncate`} dir="ltr">
          <span className={primaryText}>online</span>
          <span className={accentText}>khata</span>
          <span className={`${suffixText} font-bold`}>app</span>
        </span>
        {showSub && (
          <span
            className={`text-[9.5px] font-extrabold uppercase tracking-[0.14em] ${subColor} mt-1 truncate`}
          >
            Smart Khata • Offline
          </span>
        )}
      </span>
    </span>
  );
}
