interface LayoutPreviewProps {
  blockId: string;
  variant: string;
  isDark: boolean;
}

/** Distinct mini wireframe SVG thumbnail for each block layout variant (viewBox 0 0 88 52). */
export function LayoutPreview({ blockId, variant, isDark }: LayoutPreviewProps) {
  const s = isDark ? '#52525b' : '#cbd5e1';
  const s2 = isDark ? '#3f3f46' : '#e2e8f0';
  const card = isDark ? '#1e1e22' : '#f1f5f9';
  const acc = isDark ? '#60a5fa' : '#2563eb';
  const txt = isDark ? '#d4d4d8' : '#334155';

  const key = `${blockId}:${variant}`;

  let content: React.ReactNode = null;

  switch (key) {
    // ── Hero (6) ──
    case 'kit-hero:centered':
      content = (
        <>
          <rect x="28" y="6" width="32" height="3.5" rx="1.7" fill={s} />
          <rect x="14" y="13" width="60" height="5" rx="2.5" fill={txt} />
          <rect x="22" y="21" width="44" height="3" rx="1.5" fill={s} />
          <rect x="28" y="28" width="15" height="6" rx="2" fill={acc} />
          <rect x="46" y="28" width="14" height="6" rx="2" fill={s2} stroke={s} strokeWidth="0.6" />
          <rect x="14" y="38" width="60" height="10" rx="2" fill={card} stroke={s2} strokeWidth="0.7" />
        </>
      );
      break;
    case 'kit-hero:split':
      content = (
        <>
          <rect x="6" y="10" width="22" height="3" rx="1.5" fill={s} />
          <rect x="6" y="16" width="34" height="5" rx="2" fill={txt} />
          <rect x="6" y="24" width="28" height="3" rx="1.5" fill={s} />
          <rect x="6" y="30" width="22" height="3" rx="1.5" fill={s2} />
          <rect x="6" y="37" width="16" height="6" rx="2" fill={acc} />
          <rect x="46" y="9" width="36" height="34" rx="3" fill={card} stroke={s2} strokeWidth="0.7" />
          <circle cx="64" cy="26" r="5" fill={s} opacity="0.5" />
        </>
      );
      break;
    case 'kit-hero:split-reverse':
      content = (
        <>
          <rect x="6" y="9" width="36" height="34" rx="3" fill={card} stroke={s2} strokeWidth="0.7" />
          <circle cx="24" cy="26" r="5" fill={s} opacity="0.5" />
          <rect x="48" y="10" width="22" height="3" rx="1.5" fill={s} />
          <rect x="48" y="16" width="34" height="5" rx="2" fill={txt} />
          <rect x="48" y="24" width="28" height="3" rx="1.5" fill={s} />
          <rect x="48" y="30" width="22" height="3" rx="1.5" fill={s2} />
          <rect x="48" y="37" width="16" height="6" rx="2" fill={acc} />
        </>
      );
      break;
    case 'kit-hero:minimal':
      content = (
        <>
          <rect x="31" y="10" width="26" height="3.5" rx="1.7" fill={acc} opacity="0.5" />
          <rect x="12" y="18" width="64" height="6" rx="2.5" fill={txt} />
          <rect x="20" y="27" width="48" height="3" rx="1.5" fill={s} />
          <rect x="34" y="35" width="20" height="7" rx="3.5" fill={acc} />
        </>
      );
      break;
    case 'kit-hero:gradient-card':
      content = (
        <>
          <rect x="6" y="6" width="76" height="40" rx="5" fill={acc} opacity="0.16" stroke={acc} strokeWidth="0.7" strokeOpacity="0.45" />
          <rect x="20" y="14" width="48" height="5.5" rx="2.5" fill={txt} />
          <rect x="26" y="23" width="36" height="3" rx="1.5" fill={s} />
          <rect x="30" y="31" width="14" height="6" rx="2" fill={acc} />
          <rect x="47" y="31" width="12" height="6" rx="2" fill={card} stroke={s} strokeWidth="0.5" />
        </>
      );
      break;
    case 'kit-hero:video-hero':
      content = (
        <>
          <rect x="18" y="5" width="52" height="4.5" rx="2" fill={txt} />
          <rect x="26" y="12" width="36" height="2.5" rx="1.2" fill={s} />
          <rect x="12" y="18" width="64" height="29" rx="3" fill={card} stroke={s} strokeWidth="0.7" />
          <circle cx="44" cy="32.5" r="7" fill={acc} />
          <polygon points="42,29 48,32.5 42,36" fill="#fff" />
        </>
      );
      break;

    // ── Features / Bento (4) ──
    case 'kit-bento:bento-2x2':
      content = (
        <>
          <rect x="6" y="6" width="44" height="19" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="53" y="6" width="29" height="19" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="6" y="28" width="29" height="18" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="38" y="28" width="44" height="18" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="11" y="11" width="18" height="3" rx="1.5" fill={txt} opacity="0.7" />
          <rect x="43" y="33" width="20" height="3" rx="1.5" fill={acc} opacity="0.8" />
        </>
      );
      break;
    case 'kit-bento:grid-3x2':
      content = (
        <>
          {[0, 1, 2].map((c) =>
            [0, 1].map((r) => (
              <rect
                key={`${c}-${r}`}
                x={6 + c * 26}
                y={7 + r * 20}
                width="22"
                height="16"
                rx="2"
                fill={card}
                stroke={s2}
                strokeWidth="0.7"
              />
            ))
          )}
        </>
      );
      break;
    case 'kit-bento:showcase-3col':
      content = (
        <>
          {[0, 1, 2].map((c) => (
            <g key={c}>
              <rect x={6 + c * 26} y="6" width="22" height="24" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
              <rect x={6 + c * 26} y="34" width="16" height="3" rx="1.5" fill={txt} opacity="0.75" />
              <rect x={6 + c * 26} y="40" width="21" height="2.5" rx="1.2" fill={s} />
            </g>
          ))}
        </>
      );
      break;
    case 'kit-bento:icon-list-3x2':
      content = (
        <>
          {[0, 1, 2].map((c) =>
            [0, 1].map((r) => (
              <g key={`${c}-${r}`}>
                <circle cx={10 + c * 26} cy={14 + r * 22} r="3.2" fill={acc} opacity="0.7" />
                <rect x={16 + c * 26} y={11 + r * 22} width="12" height="2.5" rx="1.2" fill={txt} opacity="0.7" />
                <rect x={16 + c * 26} y={16 + r * 22} width="10" height="2" rx="1" fill={s} />
              </g>
            ))
          )}
        </>
      );
      break;

    // ── Pricing (2) ──
    case 'kit-pricing:pricing-contrast':
      content = (
        <>
          <rect x="8" y="8" width="22" height="36" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="33" y="4" width="22" height="44" rx="2.5" fill={acc} opacity="0.2" stroke={acc} strokeWidth="0.9" />
          <rect x="58" y="8" width="22" height="36" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="37" y="39" width="14" height="5" rx="1.5" fill={acc} />
        </>
      );
      break;
    case 'kit-pricing:pricing-toggle':
      content = (
        <>
          <rect x="30" y="5" width="28" height="6" rx="3" fill={card} stroke={s} strokeWidth="0.6" />
          <rect x="32" y="6.5" width="12" height="3" rx="1.5" fill={acc} />
          <rect x="8" y="15" width="22" height="31" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="33" y="15" width="22" height="31" rx="2.5" fill={card} stroke={acc} strokeWidth="0.8" />
          <rect x="58" y="15" width="22" height="31" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
        </>
      );
      break;

    // ── Navbar (4) ──
    case 'kit-navbar:classic':
      content = (
        <>
          <rect x="5" y="18" width="78" height="16" rx="2.5" fill={card} stroke={s2} strokeWidth="0.8" />
          <circle cx="13" cy="26" r="3" fill={acc} />
          <rect x="30" y="24.5" width="8" height="3" rx="1.5" fill={s} />
          <rect x="41" y="24.5" width="8" height="3" rx="1.5" fill={s} />
          <rect x="52" y="24.5" width="8" height="3" rx="1.5" fill={s} />
          <rect x="67" y="23" width="12" height="6" rx="2" fill={acc} />
        </>
      );
      break;
    case 'kit-navbar:theme-split':
      content = (
        <>
          <rect x="5" y="18" width="78" height="16" rx="2.5" fill={card} stroke={s2} strokeWidth="0.8" />
          <circle cx="13" cy="26" r="3" fill={acc} />
          <rect x="20" y="24.5" width="8" height="3" rx="1.5" fill={s} />
          <rect x="31" y="24.5" width="8" height="3" rx="1.5" fill={s} />
          <circle cx="62" cy="26" r="3" fill={s2} stroke={s} strokeWidth="0.6" />
          <rect x="68" y="23" width="12" height="6" rx="2" fill={acc} />
        </>
      );
      break;
    case 'kit-navbar:floating-pill':
      content = (
        <>
          <rect x="12" y="18" width="64" height="16" rx="8" fill={card} stroke={s} strokeWidth="0.8" />
          <circle cx="21" cy="26" r="2.8" fill={acc} />
          <rect x="30" y="24.5" width="8" height="3" rx="1.5" fill={s} />
          <rect x="41" y="24.5" width="8" height="3" rx="1.5" fill={s} />
          <rect x="59" y="22.5" width="12" height="7" rx="3.5" fill={acc} />
        </>
      );
      break;
    case 'kit-navbar:search-bar':
      content = (
        <>
          <rect x="5" y="18" width="78" height="16" rx="2.5" fill={card} stroke={s2} strokeWidth="0.8" />
          <circle cx="12" cy="26" r="2.8" fill={acc} />
          <rect x="20" y="22.5" width="32" height="7" rx="2" fill={isDark ? '#141416' : '#fff'} stroke={s} strokeWidth="0.6" />
          <circle cx="59" cy="26" r="2.5" fill={s2} stroke={s} strokeWidth="0.6" />
          <rect x="65" y="23" width="14" height="6" rx="2" fill={acc} />
        </>
      );
      break;

    // ── Auth (4) ──
    case 'kit-auth:centered':
      content = (
        <>
          <rect x="24" y="6" width="40" height="40" rx="3.5" fill={card} stroke={s2} strokeWidth="0.8" />
          <rect x="34" y="12" width="20" height="3.5" rx="1.5" fill={txt} />
          <rect x="29" y="19" width="30" height="5" rx="1.5" fill={s2} stroke={s} strokeWidth="0.5" />
          <rect x="29" y="27" width="30" height="5" rx="1.5" fill={s2} stroke={s} strokeWidth="0.5" />
          <rect x="29" y="36" width="30" height="5.5" rx="2" fill={acc} />
        </>
      );
      break;
    case 'kit-auth:split':
      content = (
        <>
          <rect x="8" y="8" width="32" height="36" rx="2.5" fill={card} stroke={s2} strokeWidth="0.6" />
          <rect x="13" y="15" width="22" height="4.5" rx="1.5" fill={s2} stroke={s} strokeWidth="0.5" />
          <rect x="13" y="22" width="22" height="4.5" rx="1.5" fill={s2} stroke={s} strokeWidth="0.5" />
          <rect x="13" y="31" width="22" height="5.5" rx="2" fill={acc} />
          <rect x="46" y="6" width="34" height="40" rx="3" fill={acc} opacity="0.18" stroke={s2} strokeWidth="0.7" />
        </>
      );
      break;
    case 'kit-auth:split-card':
      content = (
        <>
          <rect x="6" y="6" width="76" height="40" rx="3.5" fill={card} stroke={s2} strokeWidth="0.8" />
          <rect x="12" y="12" width="28" height="28" rx="2" fill={isDark ? '#141416' : '#fff'} stroke={s2} strokeWidth="0.6" />
          <rect x="16" y="28" width="20" height="5" rx="1.5" fill={acc} />
          <rect x="46" y="12" width="30" height="28" rx="2" fill={acc} opacity="0.2" />
        </>
      );
      break;
    case 'kit-auth:split-social':
      content = (
        <>
          <rect x="8" y="7" width="32" height="38" rx="2.5" fill={card} stroke={s2} strokeWidth="0.6" />
          <rect x="13" y="12" width="22" height="4" rx="1.5" fill={s} />
          <rect x="13" y="19" width="22" height="4" rx="1.5" fill={s} />
          <rect x="13" y="27" width="22" height="4.5" rx="1.5" fill={s2} stroke={s} strokeWidth="0.5" />
          <rect x="13" y="35" width="22" height="5" rx="2" fill={acc} />
          <rect x="46" y="7" width="34" height="38" rx="3" fill={card} stroke={s2} strokeWidth="0.7" />
        </>
      );
      break;

    // ── Footer (4) ──
    case 'kit-footer:centered':
      content = (
        <>
          <circle cx="44" cy="14" r="3.5" fill={acc} />
          <rect x="20" y="23" width="48" height="2.5" rx="1.2" fill={s} />
          <rect x="28" y="30" width="32" height="2.5" rx="1.2" fill={s2} />
          <line x1="8" y1="38" x2="80" y2="38" stroke={s2} strokeWidth="0.7" />
          <rect x="33" y="42" width="22" height="2" rx="1" fill={s2} />
        </>
      );
      break;
    case 'kit-footer:wordmark':
      content = (
        <>
          <rect x="8" y="8" width="14" height="3" rx="1.5" fill={txt} opacity="0.6" />
          <rect x="34" y="8" width="14" height="3" rx="1.5" fill={s} />
          <rect x="54" y="8" width="14" height="3" rx="1.5" fill={s} />
          <rect x="10" y="22" width="68" height="18" rx="3" fill={txt} opacity="0.16" />
          <rect x="16" y="27" width="56" height="8" rx="2" fill={txt} opacity="0.45" />
        </>
      );
      break;
    case 'kit-footer:columns':
      content = (
        <>
          <circle cx="12" cy="12" r="3" fill={acc} />
          {[0, 1, 2].map((c) => (
            <g key={c}>
              <rect x={32 + c * 17} y="9" width="12" height="3" rx="1.2" fill={txt} opacity="0.7" />
              <rect x={32 + c * 17} y="15" width="11" height="2" rx="1" fill={s} />
              <rect x={32 + c * 17} y="20" width="9" height="2" rx="1" fill={s2} />
              <rect x={32 + c * 17} y="25" width="12" height="2" rx="1" fill={s2} />
            </g>
          ))}
          <line x1="6" y1="36" x2="82" y2="36" stroke={s2} strokeWidth="0.7" />
          <rect x="6" y="40" width="24" height="2.5" rx="1" fill={s2} />
        </>
      );
      break;
    case 'kit-footer:newsletter':
      content = (
        <>
          <rect x="8" y="10" width="26" height="3.5" rx="1.5" fill={txt} opacity="0.7" />
          <rect x="8" y="17" width="20" height="2.5" rx="1" fill={s} />
          <rect x="44" y="11" width="24" height="7" rx="2" fill={card} stroke={s} strokeWidth="0.6" />
          <rect x="70" y="11" width="12" height="7" rx="2" fill={acc} />
          <line x1="6" y1="32" x2="82" y2="32" stroke={s2} strokeWidth="0.7" />
          <rect x="8" y="38" width="28" height="2.5" rx="1" fill={s2} />
        </>
      );
      break;

    // ── Sidebar (4) ──
    case 'kit-sidebar:workspace':
      content = (
        <>
          <rect x="26" y="5" width="36" height="42" rx="3" fill={card} stroke={s2} strokeWidth="0.8" />
          <rect x="30" y="9" width="28" height="5" rx="1.5" fill={s2} />
          <rect x="30" y="18" width="28" height="3.5" rx="1.2" fill={acc} opacity="0.7" />
          <rect x="30" y="24" width="24" height="3" rx="1.2" fill={s} />
          <rect x="30" y="30" width="20" height="3" rx="1.2" fill={s} />
          <rect x="30" y="38" width="28" height="6" rx="1.5" fill={s2} />
        </>
      );
      break;
    case 'kit-sidebar:collapsible':
      content = (
        <>
          <rect x="28" y="5" width="32" height="42" rx="3" fill={card} stroke={s2} strokeWidth="0.8" />
          <circle cx="34" cy="11" r="2.2" fill={acc} />
          <rect x="52" y="9.5" width="4" height="3" rx="0.8" fill={s} />
          {[0, 1, 2, 3].map((r) => (
            <rect key={r} x="32" y={18 + r * 6} width={r === 1 ? 24 : 18} height="3" rx="1.2" fill={r === 1 ? acc : s} opacity={r === 1 ? 0.8 : 0.6} />
          ))}
        </>
      );
      break;
    case 'kit-sidebar:dual-rail':
      content = (
        <>
          <rect x="24" y="5" width="10" height="42" rx="2" fill={isDark ? '#101012' : '#e2e8f0'} stroke={s2} strokeWidth="0.7" />
          <circle cx="29" cy="11" r="2" fill={acc} />
          <circle cx="29" cy="19" r="2" fill={s} />
          <circle cx="29" cy="27" r="2" fill={s} />
          <rect x="36" y="5" width="28" height="42" rx="2" fill={card} stroke={s2} strokeWidth="0.7" />
          <rect x="40" y="10" width="20" height="3" rx="1.2" fill={txt} opacity="0.7" />
          <rect x="40" y="17" width="18" height="2.8" rx="1.2" fill={s} />
          <rect x="40" y="23" width="15" height="2.8" rx="1.2" fill={s} />
        </>
      );
      break;
    case 'kit-sidebar:compact-rail':
      content = (
        <>
          <rect x="37" y="5" width="14" height="42" rx="3" fill={card} stroke={s2} strokeWidth="0.8" />
          <circle cx="44" cy="11" r="2.8" fill={acc} />
          <circle cx="44" cy="20" r="2.4" fill={s} />
          <circle cx="44" cy="28" r="2.4" fill={s} />
          <circle cx="44" cy="39" r="2.8" fill={s2} stroke={s} strokeWidth="0.6" />
        </>
      );
      break;

    // ── Generic smart variants for remaining blocks ──
    default: {
      if (variant === 'split' || variant === 'split-media' || variant === 'split-map' || variant === 'device' || variant === 'versus') {
        content = (
          <>
            <rect x="6" y="8" width="35" height="36" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
            <rect x="11" y="14" width="24" height="3.5" rx="1.5" fill={txt} opacity="0.7" />
            <rect x="11" y="21" width="20" height="2.5" rx="1.2" fill={s} />
            <rect x="11" y="32" width="16" height="5.5" rx="2" fill={acc} />
            <rect x="46" y="8" width="36" height="36" rx="2.5" fill={card} stroke={s} strokeWidth="0.7" strokeDasharray={variant === 'split-map' ? '2 2' : undefined} />
          </>
        );
      } else if (variant === 'centered' || variant === 'single' || variant === 'minimal' || variant === 'empty' || variant === '404' || variant === 'maintenance' || variant === 'search') {
        content = (
          <>
            <circle cx="44" cy="14" r="4" fill={acc} opacity="0.55" />
            <rect x="18" y="22" width="52" height="4.5" rx="2" fill={txt} opacity="0.75" />
            <rect x="24" y="30" width="40" height="2.8" rx="1.4" fill={s} />
            <rect x="33" y="37" width="22" height="6" rx="2" fill={acc} />
          </>
        );
      } else if (variant === 'banner' || variant === 'pill' || variant === 'countdown' || variant === 'strip' || variant === 'single-row') {
        const isPill = variant === 'pill';
        content = (
          <>
            <rect x={isPill ? 12 : 5} y="16" width={isPill ? 64 : 78} height="20" rx={isPill ? 10 : 3} fill={card} stroke={acc} strokeWidth="0.7" strokeOpacity="0.6" />
            <rect x={isPill ? 20 : 12} y="24" width="38" height="4" rx="2" fill={txt} opacity="0.65" />
            <rect x={isPill ? 62 : 62} y="22.5" width="14" height="7" rx="2" fill={acc} />
          </>
        );
      } else if (variant === 'list' || variant === 'accordion' || variant === 'vertical' || variant === 'spec') {
        content = (
          <>
            {[0, 1, 2, 3].map((r) => (
              <g key={r}>
                <rect x="8" y={7 + r * 10} width="72" height="7.5" rx="1.8" fill={card} stroke={s2} strokeWidth="0.6" />
                <rect x="12" y={9.5 + r * 10} width={r % 2 === 0 ? 38 : 28} height="2.5" rx="1.2" fill={s} />
              </g>
            ))}
          </>
        );
      } else if (variant === 'double-row') {
        content = (
          <>
            {[0, 1, 2, 3, 4].map((c) => (
              <rect key={`t${c}`} x={6 + c * 15.5} y="14" width="12" height="8" rx="1.5" fill={card} stroke={s2} strokeWidth="0.6" />
            ))}
            {[0, 1, 2, 3, 4].map((c) => (
              <rect key={`b${c}`} x={9 + c * 15.5} y="28" width="12" height="8" rx="1.5" fill={card} stroke={s2} strokeWidth="0.6" />
            ))}
          </>
        );
      } else if (variant === 'masonry' || variant === 'bento' || variant === 'featured') {
        content = (
          <>
            <rect x="6" y="6" width="36" height="40" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
            <rect x="45" y="6" width="37" height="19" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
            <rect x="45" y="28" width="17" height="18" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
            <rect x="65" y="28" width="17" height="18" rx="2.5" fill={acc} opacity="0.22" stroke={acc} strokeWidth="0.6" />
          </>
        );
      } else if (variant === 'kanban') {
        content = (
          <>
            {[0, 1, 2].map((c) => (
              <g key={c}>
                <rect x={6 + c * 26} y="6" width="22" height="40" rx="2" fill={card} stroke={s2} strokeWidth="0.6" />
                <rect x={9 + c * 26} y="10" width="16" height="8" rx="1.5" fill={s2} />
                <rect x={9 + c * 26} y="21" width="16" height="8" rx="1.5" fill={s2} />
                {c === 1 && <rect x={9 + c * 26} y="32" width="16" height="8" rx="1.5" fill={acc} opacity="0.45" />}
              </g>
            ))}
          </>
        );
      } else if (variant === 'orbit') {
        content = (
          <>
            <circle cx="44" cy="26" r="19" fill="none" stroke={s2} strokeWidth="0.7" strokeDasharray="2 2" />
            <circle cx="44" cy="26" r="10" fill="none" stroke={s} strokeWidth="0.7" />
            <circle cx="44" cy="26" r="4.5" fill={acc} />
            <circle cx="44" cy="7" r="2.8" fill={s} />
            <circle cx="63" cy="26" r="2.8" fill={s} />
            <circle cx="44" cy="45" r="2.8" fill={s} />
            <circle cx="25" cy="26" r="2.8" fill={s} />
          </>
        );
      } else if (variant === 'sparklines' || variant === 'dot-matrix') {
        content = (
          <>
            {[0, 1, 2].map((c) => (
              <g key={c}>
                <rect x={6 + c * 26} y="8" width="22" height="36" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
                <rect x={9 + c * 26} y="13" width="12" height="3.5" rx="1" fill={txt} opacity="0.7" />
                <polyline
                  points={`${9 + c * 26},36 ${14 + c * 26},30 ${19 + c * 26},33 ${25 + c * 26},22`}
                  fill="none"
                  stroke={acc}
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </>
        );
      } else if (variant === 'sidebar' || variant === 'thread' || variant === 'analytics' || variant === 'executive') {
        content = (
          <>
            <rect x="6" y="6" width="18" height="40" rx="2" fill={isDark ? '#101012' : '#e2e8f0'} stroke={s2} strokeWidth="0.7" />
            <rect x="27" y="6" width="55" height="12" rx="2" fill={card} stroke={s2} strokeWidth="0.7" />
            <rect x="27" y="21" width="26" height="25" rx="2" fill={card} stroke={s2} strokeWidth="0.7" />
            <rect x="56" y="21" width="26" height="25" rx="2" fill={card} stroke={acc} strokeWidth="0.6" strokeOpacity="0.6" />
          </>
        );
      } else if (variant === 'widget') {
        content = (
          <>
            <rect x="26" y="6" width="36" height="40" rx="4" fill={card} stroke={acc} strokeWidth="0.8" />
            <rect x="30" y="11" width="20" height="5" rx="2" fill={s2} />
            <rect x="38" y="19" width="20" height="5" rx="2" fill={acc} opacity="0.5" />
            <rect x="30" y="37" width="28" height="5.5" rx="2" fill={isDark ? '#141416' : '#fff'} stroke={s} strokeWidth="0.6" />
          </>
        );
      } else if (variant === 'grid' || variant === 'grid-2col' || variant === 'cards' || variant === 'carded' || variant === 'pricing' || variant === 'checkgrid' || variant === 'table' || variant === 'tabs' || variant === 'horizontal' || variant === 'marquee' || variant === 'welcome') {
        const cols = variant === 'grid-2col' ? 2 : 3;
        const w = cols === 2 ? 36 : 23;
        const gap = cols === 2 ? 4 : 3.5;
        content = (
          <>
            {Array.from({ length: cols }).map((_, c) => (
              <g key={c}>
                <rect x={6 + c * (w + gap)} y="8" width={w} height="36" rx="2.5" fill={card} stroke={s2} strokeWidth="0.7" />
                <rect x={10 + c * (w + gap)} y="14" width={w - 8} height="3.5" rx="1.2" fill={txt} opacity="0.6" />
                <rect x={10 + c * (w + gap)} y="21" width={w - 11} height="2.5" rx="1" fill={s} />
                <rect x={10 + c * (w + gap)} y="27" width={w - 10} height="2.5" rx="1" fill={s2} />
                {c === 1 && <rect x={10 + c * (w + gap)} y="35" width={w - 8} height="5" rx="1.5" fill={acc} opacity="0.8" />}
              </g>
            ))}
          </>
        );
      } else {
        content = (
          <>
            <rect x="6" y="7" width="76" height="38" rx="3" fill={card} stroke={s2} strokeWidth="0.7" />
            <rect x="14" y="15" width="44" height="4" rx="2" fill={txt} opacity="0.65" />
            <rect x="14" y="24" width="60" height="3" rx="1.5" fill={s} />
            <rect x="14" y="32" width="20" height="6" rx="2" fill={acc} />
          </>
        );
      }
      break;
    }
  }

  return (
    <svg viewBox="0 0 88 52" className="w-full h-11 block">
      {content}
    </svg>
  );
}
