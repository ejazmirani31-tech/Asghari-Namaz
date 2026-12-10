export default function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} aria-label="Asghari Namaz" role="img">
      <rect x="2" y="2" width="92" height="92" rx="24" fill="#1A2250" stroke="#E8C98F" strokeWidth="3" />
      <path d="M28 76V48C28 35 40 28 48 16C56 28 68 35 68 48V76Z" fill="none" stroke="#E8C98F" strokeWidth="4" />
      <circle cx="48" cy="56" r="11" fill="#E8C98F" />
      <circle cx="52" cy="53" r="9.5" fill="#1A2250" />
    </svg>
  );
}