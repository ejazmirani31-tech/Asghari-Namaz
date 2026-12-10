export default function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} aria-label="Asghari Namaz" role="img">
      <defs>
        <linearGradient id="logo-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5E1BC" />
          <stop offset="55%" stopColor="#E8C98F" />
          <stop offset="100%" stopColor="#D9B87A" />
        </linearGradient>
        <linearGradient id="logo-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#242D66" />
          <stop offset="100%" stopColor="#161D49" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="92" height="92" rx="26" fill="url(#logo-glass)" stroke="url(#logo-gold)" strokeWidth="2.5" />
      <path
        d="M28 76V48C28 35 40 28 48 16C56 28 68 35 68 48V76Z"
        fill="none"
        stroke="url(#logo-gold)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="56" r="11" fill="url(#logo-gold)" />
      <circle cx="52.5" cy="52.5" r="9.5" fill="#1A2250" />
      <circle cx="48" cy="88" r="1.6" fill="#E8C98F" opacity="0.75" />
    </svg>
  );
}
