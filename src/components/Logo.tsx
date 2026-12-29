interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function WeakSpotLogo({ className = '', showWordmark = true }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer precision frame */}
        <circle
          cx="16"
          cy="16"
          r="12"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeDasharray="56 19"
          strokeDashoffset="4"
          strokeLinecap="round"
          className="text-slate-900 dark:text-white opacity-90"
        />
        {/* Highlighted blind-spot quadrant arc */}
        <path
          d="M16 4 A12 12 0 0 1 28 16"
          stroke="#22D3EE"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Inner crosshair lines */}
        <line
          x1="16"
          y1="8"
          x2="16"
          y2="12"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="text-slate-500 dark:text-slate-400"
        />
        <line
          x1="16"
          y1="20"
          x2="16"
          y2="24"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="text-slate-500 dark:text-slate-400"
        />
        <line
          x1="8"
          y1="16"
          x2="12"
          y2="16"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="text-slate-500 dark:text-slate-400"
        />
        <line
          x1="20"
          y1="16"
          x2="24"
          y2="16"
          stroke="#22D3EE"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Center focal mark */}
        <circle cx="16" cy="16" r="2.2" fill="#22D3EE" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          WeakSpot
        </span>
      )}
    </span>
  );
}
