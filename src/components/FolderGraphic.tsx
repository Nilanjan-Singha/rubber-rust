import type { FolderColor, FolderType } from '../types/rubber';
import { getFolderPalette } from './folderMeta';

interface FolderGraphicProps {
  color?: FolderColor;
  folderType?: FolderType;
  badgeText?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function FolderGraphic({
  color = 'blue',
  folderType = 'general',
  badgeText,
  size = 'md',
}: FolderGraphicProps) {
  const pal = getFolderPalette(color);
  const uid = `${color}-${folderType}-${size}`;
  const dims =
    size === 'lg' ? 'w-44 h-36' : size === 'sm' ? 'w-28 h-24' : 'w-36 h-28';

  return (
    <svg
      viewBox="0 0 180 144"
      className={`${dims} select-none drop-shadow-[0_12px_20px_rgba(15,23,42,0.16)]`}
      fill="none"
    >
      <defs>
        <linearGradient id={`back-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.backTop} />
          <stop offset="100%" stopColor={pal.backBottom} />
        </linearGradient>
        <linearGradient id={`front-${uid}`} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0%" stopColor={pal.frontTop} stopOpacity="0.96" />
          <stop offset="100%" stopColor={pal.frontBottom} stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id={`shine-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.08" />
        </linearGradient>
      </defs>

      {/* Back folder shell with tab */}
      <path
        d="M16 32C16 23.1634 23.1634 16 32 16H68C74.5 16 78 19 82 24L86 29C88.5 32 91.5 33 96 33H148C156.837 33 164 40.1634 164 49V118C164 126.837 156.837 134 148 134H32C23.1634 134 16 126.837 16 118V32Z"
        fill={`url(#back-${uid})`}
      />

      {/* Inner peeking items based on folderType */}
      {folderType === 'design' ? (
        <g>
          {/* Tilted color swatch card left */}
          <g transform="rotate(-12 46 66)">
            <rect x="26" y="34" width="46" height="58" rx="8" fill="#ffffff" />
            <rect x="30" y="38" width="38" height="40" rx="5" fill="#4f46e5" />
          </g>
          {/* Tilted amber card right */}
          <g transform="rotate(14 132 62)">
            <rect x="112" y="32" width="42" height="54" rx="8" fill="#facc15" stroke="#ffffff" strokeWidth="2.5" />
          </g>
          {/* Center Aa typography card */}
          <g transform="rotate(-2 90 56)">
            <rect x="64" y="20" width="54" height="64" rx="10" fill="#ffffff" stroke="rgba(15,23,42,0.08)" />
            <text
              x="91"
              y="54"
              textAnchor="middle"
              fill="#334155"
              fontSize="26"
              fontWeight="600"
              fontFamily="Inter, system-ui, sans-serif"
            >
              Aa
            </text>
          </g>
        </g>
      ) : folderType === 'architecture' ? (
        <g>
          <g transform="rotate(-6 64 60)">
            <rect x="32" y="24" width="66" height="72" rx="7" fill="#ffffff" />
            <rect x="44" y="36" width="18" height="12" rx="3" fill="#dbeafe" stroke="#3b82f6" strokeWidth="1.2" />
            <rect x="68" y="36" width="18" height="12" rx="3" fill="#e0e7ff" stroke="#6366f1" strokeWidth="1.2" />
            <line x1="62" y1="42" x2="68" y2="42" stroke="#64748b" strokeWidth="1.4" />
            <rect x="52" y="56" width="26" height="10" rx="3" fill="#d1fae5" stroke="#10b981" strokeWidth="1.2" />
          </g>
          <g transform="rotate(8 118 62)">
            <rect x="86" y="26" width="62" height="68" rx="7" fill="#f8fafc" stroke="rgba(15,23,42,0.06)" />
            <rect x="96" y="38" width="42" height="5" rx="2.5" fill="#cbd5e1" />
            <rect x="96" y="48" width="32" height="5" rx="2.5" fill="#cbd5e1" />
            <rect x="96" y="58" width="38" height="5" rx="2.5" fill="#e2e8f0" />
          </g>
        </g>
      ) : folderType === 'code' ? (
        <g>
          <g transform="rotate(-5 86 58)">
            <rect x="38" y="22" width="98" height="74" rx="8" fill="#18181b" />
            <circle cx="50" cy="33" r="2.5" fill="#f87171" />
            <circle cx="58" cy="33" r="2.5" fill="#fbbf24" />
            <circle cx="66" cy="33" r="2.5" fill="#34d399" />
            <text
              x="50"
              y="55"
              fill="#a78bfa"
              fontSize="16"
              fontWeight="700"
              fontFamily="ui-monospace, monospace"
            >
              {'</>'}
            </text>
            <rect x="88" y="45" width="32" height="4" rx="2" fill="#3f3f46" />
            <rect x="50" y="63" width="48" height="4" rx="2" fill="#38bdf8" opacity="0.65" />
          </g>
        </g>
      ) : folderType === 'media' ? (
        <g>
          <g transform="rotate(-10 66 58)">
            <rect x="30" y="26" width="66" height="62" rx="8" fill="#ffffff" />
            <rect x="36" y="32" width="54" height="42" rx="5" fill="#bae6fd" />
            <circle cx="52" cy="46" r="6" fill="#fef08a" />
            <path d="M36 74 L56 56 L70 68 L80 58 L90 74 Z" fill="#0ea5e9" />
          </g>
          <g transform="rotate(9 116 62)">
            <rect x="86" y="28" width="60" height="58" rx="8" fill="#ffffff" stroke="rgba(15,23,42,0.06)" />
            <rect x="92" y="34" width="48" height="38" rx="5" fill="#ddd6fe" />
            <polygon points="111,44 125,53 111,62" fill="#7c3aed" />
          </g>
        </g>
      ) : (
        /* documents & general */
        <g>
          <g transform="rotate(-7 64 58)">
            <rect x="30" y="22" width="68" height="76" rx="7" fill="#ffffff" />
            <rect x="40" y="34" width="34" height="4.5" rx="2.2" fill="#cbd5e1" />
            <rect x="40" y="44" width="48" height="3.5" rx="1.7" fill="#e2e8f0" />
            <rect x="40" y="52" width="42" height="3.5" rx="1.7" fill="#e2e8f0" />
            <rect x="40" y="60" width="30" height="3.5" rx="1.7" fill="#e2e8f0" />
          </g>
          <g transform="rotate(8 116 62)">
            <rect x="86" y="24" width="64" height="74" rx="7" fill="#f8fafc" stroke="rgba(15,23,42,0.06)" />
            <rect x="96" y="36" width="32" height="4.5" rx="2.2" fill="#cbd5e1" />
            <rect x="96" y="46" width="42" height="3.5" rx="1.7" fill="#e2e8f0" />
            <rect x="96" y="54" width="38" height="3.5" rx="1.7" fill="#e2e8f0" />
          </g>
        </g>
      )}

      {/* Front translucent/gradient pocket */}
      <rect
        x="14"
        y="56"
        width="152"
        height="78"
        rx="16"
        fill={`url(#front-${uid})`}
      />
      {/* Specular shine overlay */}
      <rect
        x="14"
        y="56"
        width="152"
        height="78"
        rx="16"
        fill={`url(#shine-${uid})`}
      />
      {/* Subtle top rim highlight */}
      <path
        d="M28 57H152"
        stroke={pal.rim}
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Subtle watermark glyph for Design folder */}
      {folderType === 'design' && (
        <text
          x="90"
          y="108"
          textAnchor="middle"
          fill="rgba(255,255,255,0.45)"
          fontSize="44"
          fontWeight="600"
          fontFamily="Inter, system-ui, sans-serif"
        >
          a
        </text>
      )}

      {/* Bottom pill badge */}
      {badgeText && (
        <g>
          <rect
            x="92"
            y="104"
            width="62"
            height="21"
            rx="10.5"
            fill={pal.badgeBg}
          />
          <text
            x="123"
            y="115"
            textAnchor="middle"
            dominantBaseline="middle"
            fill={pal.badgeText}
            fontSize="10"
            fontWeight="600"
            fontFamily="Inter, system-ui, sans-serif"
          >
            {badgeText}
          </text>
        </g>
      )}
    </svg>
  );
}
