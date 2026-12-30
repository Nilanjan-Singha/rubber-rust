export function RubberLogo({
  className = 'w-7 h-7',
  bare = false,
}: {
  className?: string;
  bare?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {!bare && <rect width="32" height="32" rx="8" fill="url(#rubber-bg)" />}
      {/* Isometric tilted eraser / rubber block */}
      <g transform="rotate(-35 16 16)">
        {/* Eraser sleeve */}
        <rect x="6" y="10" width="12" height="12" rx="2.5" fill="#f8fafc" />
        {/* Eraser pink/coral tip */}
        <path
          d="M17 10H23.5C24.8807 10 26 11.1193 26 12.5V19.5C26 20.8807 24.8807 22 23.5 22H17V10Z"
          fill="#fb7185"
        />
        {/* Sleeve seam */}
        <line x1="17" y1="10" x2="17" y2="22" stroke="#1e293b" strokeWidth="1.5" />
      </g>
      {!bare && (
        <defs>
          <linearGradient id="rubber-bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3b82f6" />
            <stop offset="1" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
      )}
    </svg>
  );
}
