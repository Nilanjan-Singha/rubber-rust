import type { CanvasElement } from '../types/rubber';
import { findIcon } from '../icons/catalog';
import { EXTRA_UI_WIDGET_TYPES, renderExtraUiWidget } from './renderExtraUiWidgets';

export const UI_WIDGET_TYPES = new Set<string>([
  'ui-dropdown',
  'ui-badge',
  'ui-badge-group',
  'ui-store',
  'ui-progress',
  'ui-qr',
  'ui-radio',
  'ui-social',
  'ui-editor',
  'ui-textarea',
  'ui-toggle',
  'ui-otp',
  'ui-video',
  'ui-alert',
  'ui-hero',
  'ui-bento',
  'ui-pricing',
  'ui-navbar',
  'ui-auth',
  'ui-footer',
  'ui-sidebar',
  'ui-faq',
  'ui-logos',
  'ui-cta',
  'ui-testimonials',
  'ui-contact',
  'ui-waitlist',
  'ui-stats',
  'ui-team',
  'ui-blog',
  'ui-integrations',
  'ui-compare',
  'ui-announcement',
  'ui-settings',
  'ui-chatbot',
  'ui-steps',
  'ui-dashboard',
  'ui-empty',
  ...EXTRA_UI_WIDGET_TYPES,
]);

function drawQrMatrix(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  seedText: string,
  fg: string,
  bracketColor: string
) {
  const pad = Math.round(size * 0.14);
  const inner = size - pad * 2;
  const cells = 21;
  const cell = inner / cells;

  // Deterministic pseudo-hash from seed text
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  // Corner finder brackets
  const bLen = Math.round(size * 0.12);
  ctx.strokeStyle = bracketColor;
  ctx.lineWidth = Math.max(2, size * 0.018);
  ctx.lineCap = 'round';
  const corners = [
    [x, y + bLen, x, y, x + bLen, y],
    [x + size - bLen, y, x + size, y, x + size, y + bLen],
    [x, y + size - bLen, x, y + size, x + bLen, y + size],
    [x + size - bLen, y + size, x + size, y + size, x + size, y + size - bLen],
  ];
  corners.forEach(([x1, y1, x2, y2, x3, y3]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  });

  // Draw QR finder squares + hashed data modules
  ctx.fillStyle = fg;
  const drawFinder = (gx: number, gy: number) => {
    ctx.fillRect(x + pad + gx * cell, y + pad + gy * cell, cell * 7, cell * 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + pad + (gx + 1) * cell, y + pad + (gy + 1) * cell, cell * 5, cell * 5);
    ctx.fillStyle = fg;
    ctx.fillRect(x + pad + (gx + 2) * cell, y + pad + (gy + 2) * cell, cell * 3, cell * 3);
  };

  drawFinder(0, 0);
  drawFinder(14, 0);
  drawFinder(0, 14);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inTL = r < 8 && c < 8;
      const inTR = r < 8 && c >= 13;
      const inBL = r >= 13 && c < 8;
      if (inTL || inTR || inBL) continue;
      h ^= (r * 31 + c * 17) | 0;
      h = Math.imul(h, 16777619);
      if ((h >>> 0) % 2 === 0) {
        ctx.fillRect(
          x + pad + c * cell,
          y + pad + r * cell,
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }
}

const NEUTRAL_STROKES = new Set([
  '#3f3f46',
  '#52525b',
  '#71717a',
  '#a1a1aa',
  '#d4d4d8',
  '#cbd5e1',
  '#94a3b8',
  '#27272a',
]);

function contrastText(hex: string): string {
  if (!hex || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) {
    return '#ffffff';
  }
  const full =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#09090b' : '#ffffff';
}

export function renderUiWidget(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  isDark: boolean,
  getCachedImg: (url: string) => HTMLImageElement | null
): boolean {
  if (
    el.baseWidth &&
    el.baseHeight &&
    el.baseWidth > 0 &&
    el.baseHeight > 0 &&
    (Math.abs(el.width - el.baseWidth) > 0.5 || Math.abs(el.height - el.baseHeight) > 0.5)
  ) {
    const sx = el.width / el.baseWidth;
    const sy = el.height / el.baseHeight;
    ctx.save();
    ctx.translate(el.x, el.y);
    ctx.scale(sx, sy);
    ctx.translate(-el.x, -el.y);
    const ok = renderUiWidget(
      ctx,
      { ...el, width: el.baseWidth, height: el.baseHeight, baseWidth: undefined, baseHeight: undefined },
      isDark,
      getCachedImg
    );
    ctx.restore();
    return ok;
  }

  const { x, y, width: w, height: h } = el;
  const surface = isDark ? '#18181b' : '#ffffff';
  const border = isDark ? '#3f3f46' : '#d4d4d8';
  const fg = isDark ? '#f4f4f5' : '#18181b';
  const muted = isDark ? '#a1a1aa' : '#64748b';
  const hasCustomAccent = Boolean(el.stroke) && !NEUTRAL_STROKES.has(el.stroke.toLowerCase());
  const accent = hasCustomAccent ? el.stroke : '#7c3aed';
  const themedBorder = hasCustomAccent ? el.stroke : border;

  // Render an icon picked from the unified Rubber Icon Shelf as a cached SVG image
  const drawShelfIcon = (
    ix: number,
    iy: number,
    size: number,
    colorOverride?: string
  ): boolean => {
    if (!el.iconName) return false;
    const entry = findIcon(el.iconName);
    if (!entry) return false;
    const vb = entry.viewBox || '0 0 24 24';
    const col = colorOverride || (entry.category === 'iconoir' ? fg : entry.color);
    let svg = '';
    if (entry.svgBody) {
      svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" style="color:${col}">${entry.svgBody}</svg>`;
    } else if (entry.svgPath) {
      svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="${col}"><path d="${entry.svgPath}"/></svg>`;
    } else {
      return false;
    }
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    const img = getCachedImg(url);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, ix, iy, size, size);
    }
    return true;
  };

  if (EXTRA_UI_WIDGET_TYPES.has(el.type)) {
    return renderExtraUiWidget(ctx, el, isDark, drawShelfIcon);
  }

  if (el.type === 'ui-dropdown') {
    const r = el.borderRadius ?? 8;
    const isNeutralFill =
      !el.fill ||
      el.fill === 'transparent' ||
      el.fill === '#18181b' ||
      el.fill === '#ffffff';
    ctx.fillStyle = isNeutralFill ? surface : el.fill;
    ctx.strokeStyle = themedBorder;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    const hasIcon = drawShelfIcon(x + 12, y + h / 2 - 8, 16, fg);
    ctx.fillStyle = fg;
    ctx.font = `500 ${el.fontSize || 13}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(el.text || 'Account', x + (hasIcon ? 34 : 14), y + h / 2);

    // Chevron down
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + w - 22, y + h / 2 - 2);
    ctx.lineTo(x + w - 17, y + h / 2 + 3);
    ctx.lineTo(x + w - 12, y + h / 2 - 2);
    ctx.stroke();
    return true;
  }

  if (el.type === 'ui-badge') {
    const variant = el.uiVariant || 'pill';
    const r = variant === 'pill' ? h / 2 : el.borderRadius ?? 6;
    ctx.fillStyle = variant === 'outline' ? surface : `${accent}18`;
    ctx.strokeStyle = variant === 'outline' ? border : `${accent}55`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    // Icon from shelf if selected, otherwise colored status dot
    if (!drawShelfIcon(x + 9, y + h / 2 - 6, 12, variant === 'outline' ? fg : accent)) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x + 14, y + h / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = variant === 'outline' ? fg : accent;
    ctx.font = `500 ${el.fontSize || 12}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(el.text || 'Label', x + 24, y + h / 2);
    return true;
  }

  if (el.type === 'ui-badge-group') {
    const r = h / 2;
    ctx.fillStyle = surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    const pillText = el.uiBadgeText || 'New feature';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    const pillW = Math.max(76, ctx.measureText(pillText).width + 28);
    ctx.fillStyle = isDark ? '#27272a' : '#ffffff';
    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 5, pillW, h - 10, (h - 10) / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + 16, y + h / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, x + 25, y + h / 2);

    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.fillText(el.text || "We've just released a new feature →", x + pillW + 16, y + h / 2);
    return true;
  }

  if (el.type === 'ui-store') {
    const store = el.uiStore || 'app-store';
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, el.borderRadius ?? 8);
    ctx.fill();
    ctx.stroke();

    const sub =
      store === 'google-play'
        ? 'GET IT ON'
        : store === 'galaxy-store'
        ? 'Available on'
        : 'Download on the';
    const main =
      store === 'google-play'
        ? 'Google Play'
        : store === 'galaxy-store'
        ? 'Galaxy Store'
        : 'App Store';

    // Store emblem
    ctx.fillStyle =
      store === 'google-play' ? '#34d399' : store === 'galaxy-store' ? '#fb7185' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 22, y + h / 2, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '500 9px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(sub, x + 40, y + h * 0.34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillText(el.text || main, x + 40, y + h * 0.66);
    return true;
  }

  if (el.type === 'ui-progress') {
    const pct = Math.max(0, Math.min(100, el.uiProgress ?? 65));
    const barH = Math.min(10, Math.max(6, h * 0.35));
    const showLabel = el.text !== 'hide';
    const barW = showLabel ? Math.max(40, w - 44) : w;
    const by = y + (h - barH) / 2;

    ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
    ctx.beginPath();
    ctx.roundRect(x, by, barW, barH, barH / 2);
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(x, by, Math.max(barH, (barW * pct) / 100), barH, barH / 2);
    ctx.fill();

    if (showLabel) {
      ctx.fillStyle = fg;
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(pct)}%`, x + w, y + h / 2);
    }
    return true;
  }

  if (el.type === 'ui-qr') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    drawQrMatrix(
      ctx,
      x + 6,
      y + 6,
      Math.min(w, h) - 12,
      el.text || 'https://rubber.app',
      '#09090b',
      accent
    );
    return true;
  }

  if (el.type === 'ui-radio') {
    const opts = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: 'Basic plan', description: 'Up to 10 users and 20 GB data.' },
          { label: 'Business plan', description: 'Up to 20 users and 40 GB data.' },
          { label: 'Enterprise plan', description: 'Unlimited users and unlimited data.' },
        ];
    const activeIdx = el.uiSelectedIndex ?? 0;
    const rowH = Math.max(40, h / opts.length);

    opts.forEach((opt, i) => {
      const ry = y + i * rowH + 14;
      const isSelected = i === activeIdx;
      ctx.beginPath();
      ctx.arc(x + 12, ry, 8, 0, Math.PI * 2);
      if (isSelected) {
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x + 12, ry, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.fillStyle = fg;
      ctx.font = '600 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(opt.label, x + 28, ry);

      ctx.fillStyle = muted;
      ctx.font = '12px Inter, system-ui, sans-serif';
      ctx.fillText(opt.description, x + 28, ry + 18);
    });
    return true;
  }

  if (el.type === 'ui-social') {
    const social = el.uiSocial || 'google';
    const isGoogle = social === 'google';
    const bg = isGoogle ? (isDark ? '#18181b' : '#ffffff') : social === 'facebook' ? '#1877f2' : '#000000';
    const txtColor = isGoogle ? fg : '#ffffff';
    ctx.fillStyle = bg;
    ctx.strokeStyle = isGoogle ? border : bg;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, el.borderRadius ?? 8);
    ctx.fill();
    ctx.stroke();

    const defaultLabel =
      social === 'google'
        ? 'Sign in with Google'
        : social === 'facebook'
        ? 'Sign in with Facebook'
        : 'Sign in with Apple';
    const badge = social === 'google' ? 'G' : social === 'facebook' ? 'f' : '';
    ctx.fillStyle = txtColor;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${badge ? badge + '   ' : ''}${el.text || defaultLabel}`, x + w / 2, y + h / 2);
    return true;
  }

  if (el.type === 'ui-editor') {
    // Mini toolbar row
    ctx.fillStyle = muted;
    ctx.font = '600 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('B    I    U   |   ●   |   ≡   •≡', x + 4, y + 14);

    // Editor box
    const boxY = y + 32;
    const boxH = Math.max(40, h - 32);
    ctx.fillStyle = surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, boxY, w, boxH, el.borderRadius ?? 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = el.text ? fg : muted;
    ctx.font = '13px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(el.text || 'Write something...', x + 12, boxY + 12);
    return true;
  }

  if (el.type === 'ui-textarea') {
    ctx.fillStyle = fg;
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const lbl = el.uiLabel || 'Description';
    ctx.fillText(lbl, x, y);
    if (el.uiRequired) {
      const lw = ctx.measureText(lbl).width;
      ctx.fillStyle = accent;
      ctx.fillText(' *', x + lw, y);
    }

    const boxY = y + 20;
    const hintH = el.uiHint ? 20 : 0;
    const boxH = Math.max(44, h - 20 - hintH);
    ctx.fillStyle = surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, boxY, w, boxH, el.borderRadius ?? 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.font = '12px Inter, system-ui, sans-serif';
    ctx.fillText(el.text || 'This is a placeholder.', x + 12, boxY + 12);

    if (el.uiHint) {
      ctx.fillStyle = muted;
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.fillText(el.uiHint, x, boxY + boxH + 6);
    }
    return true;
  }

  if (el.type === 'ui-toggle') {
    const on = Boolean(el.uiChecked);
    const swW = 36;
    const swH = 20;
    const sy = y + 2;
    ctx.fillStyle = on ? accent : isDark ? '#27272a' : '#e4e4e7';
    ctx.beginPath();
    ctx.roundRect(x, sy, swW, swH, swH / 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(on ? x + swW - 10 : x + 10, sy + swH / 2, 7.5, 0, Math.PI * 2);
    ctx.fill();

    if (el.uiLabel || el.text) {
      ctx.fillStyle = fg;
      ctx.font = '600 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(el.uiLabel || el.text || '', x + swW + 10, y);
    }
    if (el.uiHint) {
      ctx.fillStyle = muted;
      ctx.font = '12px Inter, system-ui, sans-serif';
      ctx.fillText(el.uiHint, x + swW + 10, y + 18);
    }
    return true;
  }

  if (el.type === 'ui-otp') {
    const digits = Math.max(4, Math.min(8, el.uiCodeDigits ?? 6));
    const lbl = el.uiLabel || 'Secure code';
    ctx.fillStyle = fg;
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(lbl, x, y);

    const boxY = y + 20;
    const hintH = el.uiHint ? 20 : 0;
    const boxH = Math.max(38, h - 20 - hintH);
    const gap = 8;
    const dashSpace = digits === 6 ? 18 : 0;
    const bw = (w - gap * (digits - 1) - dashSpace) / digits;
    const value = el.text || '';

    let cx = x;
    for (let i = 0; i < digits; i++) {
      if (digits === 6 && i === 3) {
        ctx.fillStyle = muted;
        ctx.fillRect(cx + 3, boxY + boxH / 2 - 1.5, 10, 3);
        cx += dashSpace;
      }
      ctx.fillStyle = surface;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(cx, boxY, bw, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = value[i] ? fg : isDark ? '#52525b' : '#cbd5e1';
      ctx.font = `600 ${Math.min(26, Math.round(boxH * 0.52))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value[i] || '0', cx + bw / 2, boxY + boxH / 2);
      cx += bw + gap;
    }

    if (el.uiHint) {
      ctx.fillStyle = muted;
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(el.uiHint, x, boxY + boxH + 6);
    }
    return true;
  }

  if (el.type === 'ui-video') {
    const r = el.borderRadius ?? 12;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();
    const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x, y, w, h);
    } else {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, isDark ? '#27272a' : '#cbd5e1');
      grad.addColorStop(1, isDark ? '#18181b' : '#94a3b8');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    }
    // Centered play circle
    const pr = Math.min(34, Math.min(w, h) * 0.2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - pr * 0.24, y + h / 2 - pr * 0.34);
    ctx.lineTo(x + w / 2 - pr * 0.24, y + h / 2 + pr * 0.34);
    ctx.lineTo(x + w / 2 + pr * 0.4, y + h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return true;
  }

  if (el.type === 'ui-alert') {
    const detailed = (el.uiVariant || 'detailed') === 'detailed';
    ctx.fillStyle = surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, el.borderRadius ?? 10);
    ctx.fill();
    ctx.stroke();

    // Alert icon from shelf if picked, otherwise info circle
    if (!drawShelfIcon(x + 13, y + 15, 22, accent)) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + 24, y + 26, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('i', x + 24, y + 26);
    }

    // Title
    ctx.fillStyle = fg;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(el.text || "We've just released a new feature", x + 46, y + 18);

    if (detailed) {
      ctx.fillStyle = muted;
      ctx.font = '12px Inter, system-ui, sans-serif';
      ctx.fillText(
        el.body || 'Lorem ipsum dolor sit amet consectetur adipisicing elit.',
        x + 46,
        y + 40
      );

      if (el.uiSecondaryAction !== '') {
        ctx.fillStyle = muted;
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.fillText(el.uiSecondaryAction || 'Dismiss', x + 46, y + h - 26);
      }
      if (el.buttonText !== '') {
        ctx.fillStyle = accent;
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.fillText(el.buttonText || 'View changes', x + 106, y + h - 26);
      }
    }

    // Close ×
    ctx.fillStyle = muted;
    ctx.font = '16px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('×', x + w - 14, y + 16);
    return true;
  }

  if (el.type === 'ui-hero') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'centered';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1f1f23' : '#f4f4f5';

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const cx = x + w / 2;
    const maxTextW = Math.max(180, w - 96);
    const wrapLines = (str: string, maxW: number): string[] => {
      const out: string[] = [];
      str.split('\n').forEach((para) => {
        const words = para.split(/\s+/).filter(Boolean);
        let line = '';
        words.forEach((word) => {
          const test = line ? `${line} ${word}` : word;
          if (ctx.measureText(test).width > maxW && line) {
            out.push(line);
            line = word;
          } else {
            line = test;
          }
        });
        if (line) out.push(line);
      });
      return out;
    };

    const drawMediaBox = (mx: number, my: number, mw: number, mh: number, withPlay = false) => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 14);
      ctx.clip();
      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(mw / img.naturalWidth, mh / img.naturalHeight);
        ctx.drawImage(
          img,
          mx + (mw - img.naturalWidth * scale) / 2,
          my + (mh - img.naturalHeight * scale) / 2,
          img.naturalWidth * scale,
          img.naturalHeight * scale
        );
      } else {
        ctx.fillStyle = skelSoft;
        ctx.fillRect(mx, my, mw, mh);
        ctx.fillStyle = skel;
        ctx.fillRect(mx, my, mw, 24);
        for (let d = 0; d < 3; d++) {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.arc(mx + 14 + d * 12, my + 12, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (withPlay) {
        const pmx = mx + mw / 2;
        const pmy = my + mh / 2;
        const pr = Math.min(30, Math.min(mw, mh) * 0.18);
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.arc(pmx, pmy, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pmx - pr * 0.24, pmy - pr * 0.34);
        ctx.lineTo(pmx - pr * 0.24, pmy + pr * 0.34);
        ctx.lineTo(pmx + pr * 0.4, pmy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 14);
      ctx.stroke();
      ctx.restore();
    };

    const drawCtaPair = (bx: number, by: number, centered = false, onGrad = false) => {
      const pLbl = el.buttonText || '';
      const sLbl = el.uiSecondaryAction || '';
      const btnH = 38;
      const gap = 12;
      ctx.font = '600 13px Inter, system-ui, sans-serif';
      const pW = pLbl ? Math.max(108, ctx.measureText(pLbl).width + 32) : 126;
      const sW = sLbl ? Math.max(96, ctx.measureText(sLbl).width + 28) : 104;
      let startX = centered ? bx - (pW + sW + gap) / 2 : bx;

      const pBg = onGrad ? contrastText(accent) : accent;
      const pFg = onGrad ? (pBg === '#ffffff' ? '#09090b' : '#ffffff') : contrastText(accent);
      ctx.fillStyle = pBg;
      ctx.beginPath();
      ctx.roundRect(startX, by, pW, btnH, btnH / 2);
      ctx.fill();
      if (pLbl) {
        ctx.fillStyle = pFg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pLbl, startX + pW / 2, by + btnH / 2);
      }
      startX += pW + gap;

      ctx.fillStyle = onGrad ? 'rgba(255,255,255,0.16)' : skelSoft;
      ctx.strokeStyle = onGrad ? 'rgba(255,255,255,0.4)' : border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(startX, by, sW, btnH, btnH / 2);
      ctx.fill();
      ctx.stroke();
      if (sLbl) {
        ctx.fillStyle = onGrad ? contrastText(accent) : fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sLbl, startX + sW / 2, by + btnH / 2);
      }
    };

    if (variant === 'gradient-card') {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, isDark ? '#1e1b4b' : '#4f46e5');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Soft top ambient glow orb
      const orb = ctx.createRadialGradient(cx, y + h * 0.25, 10, cx, y + h * 0.25, w * 0.42);
      orb.addColorStop(0, 'rgba(255,255,255,0.22)');
      orb.addColorStop(1, 'transparent');
      ctx.fillStyle = orb;
      ctx.fillRect(x, y, w, h);

      const bFg = contrastText(accent);
      let cy = y + h * 0.22;
      if (el.uiLabel) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        const pw = ctx.measureText(el.uiLabel).width + 26;
        ctx.beginPath();
        ctx.roundRect(cx - pw / 2, cy, pw, 24, 12);
        ctx.fill();
        ctx.fillStyle = bFg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, cx, cy + 12);
      }
      cy += 42;

      if (el.text) {
        const hs = Math.max(24, Math.min(44, Math.round(w * 0.052)));
        ctx.fillStyle = bFg;
        ctx.font = `700 ${hs}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        wrapLines(el.text, maxTextW).slice(0, 2).forEach((ln) => {
          ctx.fillText(ln, cx, cy);
          cy += hs * 1.15;
        });
        cy += 16;
      } else {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.roundRect(cx - w * 0.28, cy, w * 0.56, 26, 13);
        ctx.fill();
        cy += 38;
        ctx.beginPath();
        ctx.roundRect(cx - w * 0.2, cy, w * 0.4, 26, 13);
        ctx.fill();
        ctx.globalAlpha = 1;
        cy += 46;
      }

      if (el.body) {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.84;
        ctx.font = '400 14px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, cx, cy);
        ctx.globalAlpha = 1;
        cy += 36;
      } else {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.roundRect(cx - w * 0.22, cy, w * 0.44, 9, 4.5);
        ctx.fill();
        ctx.globalAlpha = 1;
        cy += 34;
      }

      drawCtaPair(cx, cy, true, true);
      ctx.restore();
      return true;
    }

    // Card surface for all other hero variants
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    if (variant === 'minimal') {
      const pad = Math.max(36, Math.round(w * 0.08));
      let cy = y + Math.max(48, h * 0.22);
      if (el.uiLabel) {
        ctx.fillStyle = `${accent}1e`;
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        const pw = ctx.measureText(el.uiLabel).width + 24;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, pw, 24, 12);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, x + pad + 12, cy + 12);
      } else {
        ctx.fillStyle = skelSoft;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, 98, 22, 11);
        ctx.fill();
      }
      cy += 42;

      if (el.text) {
        const hs = Math.max(28, Math.min(54, Math.round(w * 0.064)));
        ctx.fillStyle = fg;
        ctx.font = `800 ${hs}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        wrapLines(el.text, w - pad * 2).slice(0, 3).forEach((ln) => {
          ctx.fillText(ln, x + pad, cy);
          cy += hs * 1.1;
        });
        cy += 20;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, (w - pad * 2) * 0.78, 34, 17);
        ctx.fill();
        cy += 46;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, (w - pad * 2) * 0.56, 34, 17);
        ctx.fill();
        cy += 58;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 15px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, x + pad, cy);
        cy += 38;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, (w - pad * 2) * 0.5, 10, 5);
        ctx.fill();
        cy += 34;
      }

      drawCtaPair(x + pad, cy, false, false);
      ctx.restore();
      return true;
    }

    if (variant === 'split' || variant === 'split-reverse') {
      const pad = Math.max(28, Math.round(w * 0.05));
      const gap = 28;
      const mediaW = Math.round((w - pad * 2 - gap) * 0.48);
      const textW = w - pad * 2 - gap - mediaW;
      const isRev = variant === 'split-reverse';
      const tx = isRev ? x + pad + mediaW + gap : x + pad;
      const mx = isRev ? x + pad : x + pad + textW + gap;

      let cy = y + Math.max(46, h * 0.18);
      if (el.uiLabel) {
        ctx.fillStyle = `${accent}1e`;
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        const pw = ctx.measureText(el.uiLabel).width + 20;
        ctx.beginPath();
        ctx.roundRect(tx, cy, pw, 22, 11);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, tx + 10, cy + 11);
        cy += 36;
      }

      if (el.text) {
        const hs = Math.max(22, Math.min(36, Math.round(w * 0.044)));
        ctx.fillStyle = fg;
        ctx.font = `700 ${hs}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        wrapLines(el.text, textW).slice(0, 3).forEach((ln) => {
          ctx.fillText(ln, tx, cy);
          cy += hs * 1.15;
        });
        cy += 16;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(tx, cy, textW * 0.88, 24, 12);
        ctx.fill();
        cy += 34;
        ctx.beginPath();
        ctx.roundRect(tx, cy, textW * 0.68, 24, 12);
        ctx.fill();
        cy += 42;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        wrapLines(el.body, textW).slice(0, 3).forEach((ln) => {
          ctx.fillText(ln, tx, cy);
          cy += 19;
        });
        cy += 20;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(tx, cy, textW * 0.9, 8.5, 4.25);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(tx, cy + 15, textW * 0.7, 8.5, 4.25);
        ctx.fill();
        cy += 40;
      }

      drawCtaPair(tx, cy, false, false);

      // Avatar proof row below CTAs
      const ay = cy + 56;
      if (ay + 24 < y + h - 20) {
        for (let a = 0; a < 4; a++) {
          ctx.fillStyle = a % 2 === 0 ? skelStrong : skel;
          ctx.beginPath();
          ctx.arc(tx + 9 + a * 12, ay + 9, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = surface;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(tx + 62, ay + 5.5, 84, 7, 3.5);
        ctx.fill();
      }

      drawMediaBox(mx, y + pad, mediaW, h - pad * 2, false);
      ctx.restore();
      return true;
    }

    if (variant === 'video-hero') {
      let cy = y + Math.max(28, h * 0.08);
      if (el.text) {
        const hs = Math.max(22, Math.min(36, Math.round(w * 0.044)));
        ctx.fillStyle = fg;
        ctx.font = `700 ${hs}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, cx, cy);
        cy += hs * 1.25;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - w * 0.24, cy, w * 0.48, 24, 12);
        ctx.fill();
        cy += 36;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, cx, cy);
        cy += 28;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(cx - w * 0.18, cy, w * 0.36, 8, 4);
        ctx.fill();
        cy += 24;
      }

      drawCtaPair(cx, cy, true, false);
      cy += 56;
      const vw = Math.min(w - 56, 580);
      const vh = Math.max(96, y + h - cy - 26);
      drawMediaBox(cx - vw / 2, cy, vw, vh, true);
      ctx.restore();
      return true;
    }

    // Clip inner content cleanly to the hero card bounds (default centered variant)
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    let cy = y + Math.max(24, h * 0.055);

    // Top nav skeleton row (brand pill left, nav links center, CTA pill right)
    if (el.uiLabel) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x + 28, cy - 2, 18, 18, 5);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.uiLabel, x + 54, cy + 7);
    } else {
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(x + 28, cy, 20, 20, 5);
      ctx.fill();
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(x + 56, cy + 5, 58, 10, 5);
      ctx.fill();
      // Nav link skeletons
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(cx - 120 + i * 64, cy + 6, 42, 8, 4);
        ctx.fill();
      }
      // Top-right button skeleton
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(x + w - 124, cy - 2, 96, 24, 12);
      ctx.fill();
    }
    cy += Math.max(52, h * 0.11);

    // Heading (real text if provided, otherwise skeleton bars)
    if (el.text) {
      const headingSize = Math.max(22, Math.min(44, Math.round(w * 0.048)));
      ctx.fillStyle = fg;
      ctx.font = `700 ${headingSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const headingLines = wrapLines(el.text, maxTextW);
      const headingLH = headingSize * 1.15;
      headingLines.forEach((line, i) => {
        ctx.fillText(line, cx, cy + i * headingLH);
      });
      cy += headingLines.length * headingLH + 18;
    } else {
      const hBar = Math.max(20, Math.min(30, Math.round(w * 0.036)));
      const w1 = Math.min(maxTextW, Math.round(w * 0.6));
      const w2 = Math.min(maxTextW, Math.round(w * 0.44));
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx - w1 / 2, cy, w1, hBar, hBar / 2);
      ctx.fill();
      cy += hBar + 12;
      ctx.beginPath();
      ctx.roundRect(cx - w2 / 2, cy, w2, hBar, hBar / 2);
      ctx.fill();
      cy += hBar + 24;
    }

    // Subheading (real text if provided, otherwise skeleton lines)
    if (el.body) {
      const subSize = Math.max(12, Math.min(16, Math.round(w * 0.017)));
      ctx.fillStyle = muted;
      ctx.font = `400 ${subSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const subLines = wrapLines(el.body, Math.min(maxTextW, Math.round(w * 0.62)));
      const subLH = subSize * 1.5;
      subLines.forEach((line, i) => {
        ctx.fillText(line, cx, cy + i * subLH);
      });
      cy += subLines.length * subLH + 24;
    } else {
      const sw1 = Math.min(maxTextW, Math.round(w * 0.48));
      const sw2 = Math.min(maxTextW, Math.round(w * 0.36));
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - sw1 / 2, cy, sw1, 10, 5);
      ctx.fill();
      cy += 18;
      ctx.beginPath();
      ctx.roundRect(cx - sw2 / 2, cy, sw2, 10, 5);
      ctx.fill();
      cy += 28;
    }

    // Action Buttons (Primary + Secondary — skeleton pills if empty)
    const primaryLabel = el.buttonText || '';
    const secondaryLabel = el.uiSecondaryAction || '';
    const btnH = 38;
    const btnGap = 12;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    const pW = primaryLabel ? Math.max(112, ctx.measureText(primaryLabel).width + 38) : 138;
    const sW = secondaryLabel ? Math.max(96, ctx.measureText(secondaryLabel).width + 34) : 112;
    const totalBtnW = pW + sW + btnGap;
    let bx = cx - totalBtnW / 2;

    if (primaryLabel) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(bx, cy, pW, btnH, btnH / 2);
      ctx.fill();
      ctx.fillStyle = contrastText(accent);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(primaryLabel, bx + pW / 2, cy + btnH / 2);
    } else {
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(bx, cy, pW, btnH, btnH / 2);
      ctx.fill();
    }
    bx += pW + btnGap;

    if (secondaryLabel) {
      ctx.fillStyle = isDark ? '#27272a' : '#ffffff';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(bx, cy, sW, btnH, btnH / 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(secondaryLabel, bx + sW / 2, cy + btnH / 2);
    } else {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(bx, cy, sW, btnH, btnH / 2);
      ctx.fill();
      ctx.stroke();
    }
    cy += btnH + 14;

    // Caption skeleton / text
    if (el.uiHint) {
      ctx.fillStyle = muted;
      ctx.font = '400 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.uiHint, cx, cy);
      cy += 24;
    } else {
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - 84, cy, 168, 7, 3.5);
      ctx.fill();
      cy += 26;
    }

    // Bottom hero preview image / skeleton window
    const imgX = x + Math.max(24, w * 0.08);
    const imgW = w - Math.max(24, w * 0.08) * 2;
    const imgH = y + h - cy;
    if (imgH > 40) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, cy, imgW, imgH + 16, [12, 12, 0, 0]);
      ctx.clip();

      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(imgW / img.naturalWidth, imgH / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, imgX + (imgW - dw) / 2, cy, dw, dh);
      } else {
        ctx.fillStyle = skelSoft;
        ctx.fillRect(imgX, cy, imgW, imgH + 16);

        // Minimal window chrome header bar
        ctx.fillStyle = skel;
        ctx.fillRect(imgX, cy, imgW, 26);
        for (let idx = 0; idx < 3; idx++) {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.arc(imgX + 16 + idx * 14, cy + 13, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Centered minimal media/image skeleton icon
        const midY = cy + 26 + Math.max(20, (imgH - 26) / 2);
        const iw = 44;
        const ih = 32;
        ctx.strokeStyle = skelStrong;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - iw / 2, midY - ih / 2, iw, ih, 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx - 10, midY - 5, 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - iw / 2 + 6, midY + ih / 2 - 6);
        ctx.lineTo(cx - 4, midY + 2);
        ctx.lineTo(cx + 6, midY + 9);
        ctx.lineTo(cx + 12, midY + 3);
        ctx.lineTo(cx + iw / 2 - 6, midY + ih / 2 - 6);
        ctx.stroke();
      }

      ctx.strokeStyle = border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(imgX, cy, imgW, imgH + 16, [12, 12, 0, 0]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-bento') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'bento-2x2';
    const isAsym = variant === 'bento-2x2';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const cx = x + w / 2;
    let cy = y + Math.max(24, h * 0.055);
    const opts = el.uiOptions || [];

    // Variant: 3x2 Clean Icon Feature List (minimal dividers, no outer card boxes)
    if (variant === 'icon-list-3x2') {
      const cols = 3;
      const rows = 2;
      const padX = Math.max(24, Math.round(w * 0.04));
      const padY = Math.max(24, Math.round(h * 0.1));
      const cw = (w - padX * 2) / cols;
      const ch = (h - padY * 2) / rows;

      // Subtle hairline grid dividers
      ctx.strokeStyle = isDark ? '#27272a' : '#f1f5f9';
      ctx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        ctx.beginPath();
        ctx.moveTo(x + padX + c * cw, y + padY);
        ctx.lineTo(x + padX + c * cw, y + h - padY);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x + padX, y + padY + ch);
      ctx.lineTo(x + w - padX, y + padY + ch);
      ctx.stroke();

      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          const idx = rr * cols + cc;
          const opt = opts[idx];
          const tx = x + padX + cc * cw + 18;
          const ty = y + padY + rr * ch + 22;
          const maxW = Math.max(60, cw - 58);

          // Small rounded icon skeleton
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(tx, ty + 1, 14, 14, 4);
          ctx.fill();

          if (opt?.label || opt?.description) {
            ctx.fillStyle = fg;
            ctx.font = '600 12px Inter, system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(opt.label || `Feature ${idx + 1}`, tx + 24, ty);
            if (opt.description) {
              ctx.fillStyle = muted;
              ctx.font = '400 11px Inter, system-ui, sans-serif';
              ctx.fillText(opt.description, tx + 24, ty + 18);
            }
          } else {
            ctx.fillStyle = skelStrong;
            ctx.beginPath();
            ctx.roundRect(tx + 24, ty + 2, Math.min(110, maxW * 0.6), 9, 4.5);
            ctx.fill();
            ctx.fillStyle = skel;
            ctx.beginPath();
            ctx.roundRect(tx + 24, ty + 18, maxW * 0.92, 6.5, 3.25);
            ctx.fill();
            ctx.beginPath();
            ctx.roundRect(tx + 24, ty + 30, maxW * 0.72, 6.5, 3.25);
            ctx.fill();
          }
        }
      }
      ctx.restore();
      return true;
    }

    // Centered Heading (text or skeleton bar)
    if (el.text) {
      const hSize = Math.max(20, Math.min(34, Math.round(w * 0.038)));
      ctx.fillStyle = fg;
      ctx.font = `700 ${hSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.text, cx, cy);
      cy += hSize * 1.25;
    } else {
      const hBar = Math.max(18, Math.min(26, Math.round(w * 0.03)));
      const hw = Math.min(w - 80, Math.round(w * 0.44));
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx - hw / 2, cy, hw, hBar, hBar / 2);
      ctx.fill();
      cy += hBar + 12;
    }

    // Centered Subheading (body or skeleton bar)
    if (el.body) {
      const sSize = Math.max(11, Math.min(14, Math.round(w * 0.016)));
      ctx.fillStyle = muted;
      ctx.font = `400 ${sSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.body, cx, cy);
      cy += sSize * 2.2;
    } else {
      const sw = Math.min(w - 100, Math.round(w * 0.34));
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - sw / 2, cy, sw, 9, 4.5);
      ctx.fill();
      cy += 28;
    }

    const padX = Math.max(20, Math.round(w * 0.038));
    const padB = Math.max(20, Math.round(h * 0.045));
    const gap = Math.max(12, Math.round(w * 0.018));
    const gridW = w - padX * 2;
    const gridH = Math.max(120, y + h - cy - padB);

    const drawCardSkeleton = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      mediaTop: boolean,
      opt?: { label: string; description: string }
    ) => {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      const ip = 14;
      const textZoneH = 44;
      const mY = mediaTop ? by + ip : by + ip + textZoneH + 8;
      const mH = Math.max(36, bh - ip * 2 - textZoneH - 8);
      const tY = mediaTop ? by + bh - ip - textZoneH + 6 : by + ip;

      // Media preview skeleton box
      ctx.fillStyle = isDark ? '#141416' : '#ffffff';
      ctx.strokeStyle = isDark ? '#2e2e33' : '#e4e4e7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx + ip, mY, bw - ip * 2, mH, 8);
      ctx.fill();
      ctx.stroke();

      // Subtle inner UI skeleton inside preview area
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(bx + ip + 10, mY + 10, Math.min(80, (bw - ip * 2) * 0.4), 7, 3.5);
      ctx.fill();
      ctx.fillStyle = skelSoft;
      ctx.beginPath();
      ctx.roundRect(bx + ip + 10, mY + 24, (bw - ip * 2) - 20, Math.max(10, mH - 34), 6);
      ctx.fill();

      // Title + description (real text if provided, else skeleton bars)
      if (opt?.label) {
        ctx.fillStyle = fg;
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(opt.label, bx + ip, tY);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(bx + ip, tY, Math.min(110, (bw - ip * 2) * 0.48), 9, 4.5);
        ctx.fill();
      }

      if (opt?.description) {
        ctx.fillStyle = muted;
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(opt.description, bx + ip, tY + 17);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + ip, tY + 17, (bw - ip * 2) * 0.85, 6.5, 3.25);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(bx + ip, tY + 28, (bw - ip * 2) * 0.62, 6.5, 3.25);
        ctx.fill();
      }
    };

    const optsUnused = opts;
    void optsUnused;

    if (variant === 'showcase-3col') {
      // 3-Column Showcase (tall rounded preview cards + centered title & description below)
      const cols = 3;
      const cw = (gridW - gap * (cols - 1)) / cols;
      const captionH = 54;
      const mediaH = Math.max(80, gridH - captionH - 14);
      for (let cc = 0; cc < cols; cc++) {
        const bx = x + padX + cc * (cw + gap);
        const opt = opts[cc];

        // Rounded showcase container
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, cy, cw, mediaH, 16);
        ctx.fill();
        ctx.stroke();

        // Inner device/screen skeleton silhouette
        const innerPad = 18;
        const dw = cw - innerPad * 2;
        const dh = Math.max(40, mediaH - innerPad * 2);
        const dx = bx + innerPad;
        const dy = cy + innerPad;
        ctx.fillStyle = isDark ? '#141416' : '#ffffff';
        ctx.strokeStyle = skelStrong;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(
          cc === 1 ? dx + dw * 0.16 : dx,
          dy,
          cc === 1 ? dw * 0.68 : dw,
          cc === 0 ? dh * 0.86 : dh,
          cc === 1 ? 18 : 10
        );
        ctx.fill();
        ctx.stroke();

        // Minimal inner bar inside device frame
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(
          (cc === 1 ? dx + dw * 0.16 : dx) + 12,
          dy + 14,
          (cc === 1 ? dw * 0.68 : dw) - 24,
          8,
          4
        );
        ctx.fill();

        // Centered caption below card
        const ccx = bx + cw / 2;
        const ty = cy + mediaH + 14;
        if (opt?.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(opt.label, ccx, ty);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(ccx - 48, ty + 2, 96, 10, 5);
          ctx.fill();
        }
        if (opt?.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(opt.description, ccx, ty + 22);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(ccx - cw * 0.36, ty + 22, cw * 0.72, 6.5, 3.25);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(ccx - cw * 0.26, ty + 33, cw * 0.52, 6.5, 3.25);
          ctx.fill();
        }
      }
    } else if (isAsym) {
      // 2x2 Asymmetric Bento (Row 1: 60/40, Row 2: 40/60)
      const rowH = (gridH - gap) / 2;
      const wideW = Math.round((gridW - gap) * 0.59);
      const narrowW = gridW - gap - wideW;

      drawCardSkeleton(x + padX, cy, wideW, rowH, true, opts[0]);
      drawCardSkeleton(x + padX + wideW + gap, cy, narrowW, rowH, false, opts[1]);
      drawCardSkeleton(x + padX, cy + rowH + gap, narrowW, rowH, false, opts[2]);
      drawCardSkeleton(x + padX + narrowW + gap, cy + rowH + gap, wideW, rowH, false, opts[3]);
    } else {
      // 3x2 Equal Feature Grid
      const cols = 3;
      const rows = 2;
      const cw = (gridW - gap * (cols - 1)) / cols;
      const ch = (gridH - gap * (rows - 1)) / rows;
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          const idx = rr * cols + cc;
          drawCardSkeleton(
            x + padX + cc * (cw + gap),
            cy + rr * (ch + gap),
            cw,
            ch,
            true,
            opts[idx]
          );
        }
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-pricing') {
    const r = el.borderRadius ?? 16;
    const isToggle = (el.uiVariant || 'pricing-contrast') === 'pricing-toggle';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const cx = x + w / 2;
    let cy = y + Math.max(24, h * 0.055);

    // Centered Heading
    if (el.text) {
      const hSize = Math.max(20, Math.min(34, Math.round(w * 0.038)));
      ctx.fillStyle = fg;
      ctx.font = `700 ${hSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.text, cx, cy);
      cy += hSize * 1.25;
    } else {
      const hBar = Math.max(18, Math.min(26, Math.round(w * 0.03)));
      const hw = Math.min(w - 80, Math.round(w * 0.46));
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx - hw / 2, cy, hw, hBar, hBar / 2);
      ctx.fill();
      cy += hBar + 12;
    }

    // Centered Subheading
    if (el.body) {
      const sSize = Math.max(11, Math.min(14, Math.round(w * 0.016)));
      ctx.fillStyle = muted;
      ctx.font = `400 ${sSize}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.body, cx, cy);
      cy += sSize * 2.1;
    } else {
      const sw = Math.min(w - 100, Math.round(w * 0.34));
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - sw / 2, cy, sw, 9, 4.5);
      ctx.fill();
      cy += 24;
    }

    // Optional Monthly / Yearly toggle pill skeleton (pricing-toggle variant)
    if (isToggle) {
      const tw = 128;
      const th = 28;
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2, cy, tw, th, th / 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2 + 3, cy + 3, tw / 2 - 4, th - 6, (th - 6) / 2);
      ctx.fill();
      cy += th + 24;
    } else {
      cy += 10;
    }

    const padX = Math.max(20, Math.round(w * 0.036));
    const padB = Math.max(20, Math.round(h * 0.045));
    const gap = Math.max(12, Math.round(w * 0.018));
    const cw = (w - padX * 2 - gap * 2) / 3;
    const baseH = Math.max(180, y + h - cy - padB);
    const opts = el.uiOptions || [];

    for (let i = 0; i < 3; i++) {
      const isMid = i === 1;
      const bx = x + padX + i * (cw + gap);
      const by = isToggle && isMid ? cy - 10 : cy;
      const bh = isToggle && isMid ? baseH + 10 : baseH;
      const opt = opts[i];

      const isInverted = !isToggle && isMid;
      const cardFill = isInverted
        ? isDark
          ? '#09090b'
          : '#18181b'
        : isMid && isToggle
        ? isDark
          ? '#1f1f24'
          : '#ffffff'
        : skelSoft;
      const barCol = isInverted ? '#3f3f46' : skel;
      const barStrong = isInverted ? '#71717a' : skelStrong;
      const cardText = isInverted ? '#f4f4f5' : fg;
      const cardMuted = isInverted ? '#a1a1aa' : muted;

      ctx.fillStyle = cardFill;
      ctx.strokeStyle = isInverted ? '#27272a' : border;
      ctx.lineWidth = isMid ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, cw, bh, 14);
      ctx.fill();
      ctx.stroke();

      const ip = 16;
      let py = by + ip;

      if (!isToggle) {
        // Inner tier header box (Contrast variant)
        ctx.fillStyle = isInverted ? 'rgba(255,255,255,0.06)' : isDark ? '#141416' : '#ffffff';
        ctx.strokeStyle = isInverted ? 'rgba(255,255,255,0.1)' : border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx + 10, by + 10, cw - 20, 56, 10);
        ctx.fill();
        ctx.stroke();

        if (opt?.label) {
          ctx.fillStyle = cardText;
          ctx.font = '700 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(opt.label, bx + 20, by + 22);
        } else {
          ctx.fillStyle = barStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 20, by + 22, Math.min(72, cw * 0.42), 11, 5.5);
          ctx.fill();
        }
        ctx.fillStyle = barCol;
        ctx.beginPath();
        ctx.roundRect(bx + 20, by + 40, cw - 52, 7, 3.5);
        ctx.fill();
        py = by + 84;
      } else {
        // Open header (Toggle variant)
        if (opt?.label) {
          ctx.fillStyle = cardText;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(opt.label, bx + ip, py);
        } else {
          ctx.fillStyle = barStrong;
          ctx.beginPath();
          ctx.roundRect(bx + ip, py, Math.min(68, cw * 0.4), 9, 4.5);
          ctx.fill();
        }
        py += 20;
      }

      // Price figure (text or bold skeleton bar)
      if (opt?.description) {
        ctx.fillStyle = cardText;
        ctx.font = `700 ${Math.max(20, Math.round(cw * 0.14))}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(opt.description, bx + ip, py);
        py += 34;
      } else {
        ctx.fillStyle = barStrong;
        ctx.beginPath();
        ctx.roundRect(bx + ip, py, Math.min(92, cw * 0.5), 24, 6);
        ctx.fill();
        ctx.fillStyle = barCol;
        ctx.beginPath();
        ctx.roundRect(bx + ip + Math.min(92, cw * 0.5) + 8, py + 12, 34, 8, 4);
        ctx.fill();
        py += 38;
      }

      // CTA button inside Contrast variant (middle row)
      const btnH = 34;
      if (!isToggle) {
        ctx.fillStyle = isMid ? accent : isInverted ? '#27272a' : isDark ? '#27272a' : '#ffffff';
        ctx.strokeStyle = isMid ? accent : border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx + ip, py, cw - ip * 2, btnH, btnH / 2);
        ctx.fill();
        ctx.stroke();
        py += btnH + 16;

        // Subtle dashed divider
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = isInverted ? '#27272a' : border;
        ctx.beginPath();
        ctx.moveTo(bx + ip, py);
        ctx.lineTo(bx + cw - ip, py);
        ctx.stroke();
        ctx.restore();
        py += 14;
      } else {
        ctx.fillStyle = barCol;
        ctx.beginPath();
        ctx.roundRect(bx + ip, py, cw - ip * 2 - 16, 7, 3.5);
        ctx.fill();
        py += 22;
      }

      // Feature checklist skeletons
      const maxFeatures = isToggle ? 6 : 5;
      const bottomLimit = isToggle ? by + bh - ip - btnH - 14 : by + bh - ip - 8;
      for (let f = 0; f < maxFeatures; f++) {
        const fy = py + f * 21;
        if (fy + 10 > bottomLimit) break;
        ctx.fillStyle = barStrong;
        ctx.beginPath();
        ctx.arc(bx + ip + 5, fy + 4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = barCol;
        ctx.beginPath();
        const fw = (cw - ip * 2 - 22) * (f % 2 === 0 ? 0.88 : 0.68);
        ctx.roundRect(bx + ip + 16, fy + 1, fw, 6.5, 3.25);
        ctx.fill();
      }

      // Bottom CTA button (Toggle variant)
      if (isToggle) {
        const btY = by + bh - ip - btnH;
        ctx.fillStyle = isMid ? accent : barStrong;
        ctx.beginPath();
        ctx.roundRect(bx + ip, btY, cw - ip * 2, btnH, 8);
        ctx.fill();
      }

      void cardMuted;
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-navbar') {
    const variant = el.uiVariant || 'classic';
    const isPill = variant === 'floating-pill';
    const showThemeToggle =
      el.uiChecked !== undefined
        ? Boolean(el.uiChecked)
        : variant === 'theme-split' || variant === 'floating-pill' || variant === 'search-bar';
    const r = isPill ? h / 2 : el.borderRadius ?? 12;
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    const midY = y + h / 2;
    const padX = isPill ? 20 : 22;

    const drawLogo = (lx: number) => {
      if (!drawShelfIcon(lx, midY - 10, 20)) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(lx, midY - 10, 20, 20, isPill ? 10 : 5);
        ctx.fill();
      }
      const brand = el.uiLabel ?? 'Brand';
      ctx.fillStyle = fg;
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(brand, lx + 28, midY);
      return 28 + ctx.measureText(brand).width;
    };

    const drawThemeToggle = (rx: number) => {
      const tw = 38;
      const th = 22;
      const tx = rx - tw;
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx, midY - th / 2, tw, th, th / 2);
      ctx.fill();
      ctx.stroke();

      // Sun / Moon knob indicator
      ctx.fillStyle = isDark ? '#e4e4e7' : '#18181b';
      ctx.beginPath();
      ctx.arc(isDark ? tx + tw - 11 : tx + 11, midY, 6, 0, Math.PI * 2);
      ctx.fill();
      if (isDark) {
        ctx.fillStyle = skelSoft;
        ctx.beginPath();
        ctx.arc(tx + tw - 8.5, midY - 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return tx;
    };

    const drawCta = (rx: number) => {
      const label = el.buttonText ?? 'Get started';
      if (!label) return rx;
      const bh = 30;
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      const bw = Math.max(76, ctx.measureText(label).width + 26);
      const bx = rx - bw;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(bx, midY - bh / 2, bw, bh, isPill ? bh / 2 : 8);
      ctx.fill();
      ctx.fillStyle = contrastText(accent);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + bw / 2, midY);
      return bx;
    };

    const rawLinks = (el.uiHint ?? 'Features, Pricing, Docs, About')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const measureLinksW = (links: string[], gap = 22) => {
      ctx.font = '500 12px Inter, system-ui, sans-serif';
      return links.reduce((sum, l, i) => sum + ctx.measureText(l).width + (i > 0 ? gap : 0), 0);
    };

    const drawNavLinks = (startX: number, links: string[], gap = 22) => {
      ctx.font = '500 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      let lx = startX;
      links.forEach((link) => {
        ctx.fillText(link, lx, midY);
        lx += ctx.measureText(link).width + gap;
      });
    };

    const logoW = drawLogo(x + padX);
    let rightCursor = x + w - padX;

    if (variant === 'search-bar') {
      // Avatar circle on far right
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(rightCursor - 14, midY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('JD', rightCursor - 14, midY);
      rightCursor -= 38;

      if (showThemeToggle) {
        rightCursor = drawThemeToggle(rightCursor) - 12;
      }

      // Centered search input
      const sw = Math.min(280, Math.max(120, rightCursor - (x + padX + logoW) - 48));
      const sx = x + padX + logoW + Math.max(20, (rightCursor - (x + padX + logoW) - sw) / 2);
      if (sw > 80) {
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(sx, midY - 15, sw, 30, 8);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = muted;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sx + 15, midY - 1, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 18.5, midY + 2.5);
        ctx.lineTo(sx + 21.5, midY + 5.5);
        ctx.stroke();

        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text || 'Search...', sx + 28, midY);
      }
    } else if (variant === 'theme-split') {
      drawNavLinks(x + padX + logoW + 28, rawLinks, 20);
      rightCursor = drawCta(rightCursor) - 14;
      const secLabel = el.uiSecondaryAction ?? 'Log in';
      if (secLabel) {
        ctx.font = '500 12px Inter, system-ui, sans-serif';
        const sw = ctx.measureText(secLabel).width;
        ctx.fillStyle = fg;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(secLabel, rightCursor - sw, midY);
        rightCursor -= sw + 16;
      }
      if (showThemeToggle) {
        drawThemeToggle(rightCursor);
      }
    } else {
      // classic or floating-pill: centered nav links, optional theme toggle + CTA right
      rightCursor = drawCta(rightCursor) - 12;
      if (showThemeToggle) {
        rightCursor = drawThemeToggle(rightCursor) - 12;
      }
      const totalLinksW = measureLinksW(rawLinks, 20);
      const minX = x + padX + logoW + 18;
      const maxX = rightCursor - totalLinksW;
      const cx = x + w / 2 - totalLinksW / 2;
      drawNavLinks(Math.max(minX, Math.min(cx, maxX)), rawLinks, 20);
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-auth') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'centered';
    const isSplit = variant === 'split';
    const isInsetSplit = variant === 'split-card' || variant === 'split-social';
    const isSignup = el.uiChecked !== false; // default true = signup
    const imageRight = el.textAlign === 'right';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const drawInsetSidePanel = (px: number, py: number, pw: number, ph: number) => {
      const pr = 12;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, pr);
      ctx.clip();

      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(px, py, px + pw, py + ph);
        if (variant === 'split-social') {
          grad.addColorStop(0, isDark ? '#1e293b' : '#eef2ff');
          grad.addColorStop(0.55, isDark ? '#1e1b4b' : '#dbeafe');
          grad.addColorStop(1, isDark ? '#312e81' : '#e0e7ff');
        } else {
          grad.addColorStop(0, accent);
          grad.addColorStop(0.6, '#4f46e5');
          grad.addColorStop(1, '#1e1b4b');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, pw, ph);
      }

      const panelFg = variant === 'split-social' && !isDark ? '#0f172a' : '#ffffff';
      const panelMuted =
        variant === 'split-social' && !isDark ? 'rgba(15,23,42,0.68)' : 'rgba(255,255,255,0.78)';

      // Top brand mark + label
      ctx.fillStyle = panelFg;
      ctx.beginPath();
      ctx.roundRect(px + 20, py + 20, 16, 16, 4);
      ctx.fill();
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.uiLabel || 'Brand', px + 44, py + 28);

      // Bottom tagline / headline (text if filled, otherwise skeleton bars)
      const footTitle = el.uiHint || '';
      if (footTitle) {
        const footLines = footTitle.split('\n');
        let ly = py + ph - (variant === 'split-social' ? 104 : 36 + footLines.length * 22);
        ctx.fillStyle = panelFg;
        ctx.font = '700 18px Inter, system-ui, sans-serif';
        ctx.textBaseline = 'top';
        footLines.forEach((line) => {
          ctx.fillText(line, px + 22, ly);
          ly += 22;
        });
      } else {
        const ly = py + ph - (variant === 'split-social' ? 104 : 70);
        ctx.fillStyle = panelMuted;
        ctx.beginPath();
        ctx.roundRect(px + 22, ly - 16, Math.min(74, pw * 0.3), 7, 3.5);
        ctx.fill();
        ctx.fillStyle = panelFg;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.roundRect(px + 22, ly, Math.min(180, pw * 0.68), 14, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(px + 22, ly + 22, Math.min(140, pw * 0.52), 14, 7);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Optional compact avatar proof strip on split-social
      if (variant === 'split-social') {
        const stripY = py + ph - 54;
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)';
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(px + 18, stripY, pw - 36, 38, 10);
        ctx.fill();
        ctx.stroke();

        // 3 overlapping avatar circles
        for (let a = 0; a < 3; a++) {
          ctx.fillStyle = panelMuted;
          ctx.beginPath();
          ctx.arc(px + 36 + a * 12, stripY + 19, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = panelFg;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.fillStyle = panelMuted;
        ctx.beginPath();
        ctx.roundRect(px + 76, stripY + 15.5, Math.min(100, pw - 110), 7, 3.5);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawForm = (fx: number, fy: number, fw: number, fh: number, boxed: boolean) => {
      const cardW = Math.min(fw - 36, 330);
      const cx = fx + fw / 2;
      const heading = el.text || (isSignup ? 'Create your account' : 'Sign in');
      const sub =
        el.body ||
        (isSignup
          ? 'Get started in less than a minute.'
          : 'Welcome back! Please sign in to continue.');
      const socialLabel = el.uiSecondaryAction || (isSignup ? 'Sign up with GitHub' : 'Continue with Google');
      const ctaLabel = el.buttonText || (isSignup ? 'Create account' : 'Continue');

      // Heading & subheading (real text if provided, else skeleton bars)
      let py = fy + Math.max(28, (fh - (boxed ? 340 : 280)) / 2);
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, cx, py);
        py += 30;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - 88, py + 2, 176, 18, 9);
        ctx.fill();
        py += 30;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, cx, py);
        py += 30;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(cx - 98, py + 2, 196, 8, 4);
        ctx.fill();
        py += 26;
      }

      // Optional inner card border (Centered variant)
      const cardX = cx - cardW / 2;
      const cardTop = py;
      const fields = isSignup
        ? ['Full name', 'Email address', 'Password (8+ characters)']
        : ['Email address'];
      const cardH = 40 + 34 + fields.length * 46 + 44 + 34;

      if (boxed) {
        ctx.fillStyle = isDark ? '#141416' : '#ffffff';
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cardX, cardTop, cardW, cardH, 14);
        ctx.fill();
        ctx.stroke();
        py += 18;
      }

      const ix = boxed ? cardX + 18 : cardX;
      const iw = boxed ? cardW - 36 : cardW;

      // Social button
      ctx.fillStyle = isSignup
        ? isDark
          ? '#f4f4f5'
          : '#18181b'
        : isDark
        ? '#1f1f24'
        : '#ffffff';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(ix, py, iw, 38, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isSignup ? (isDark ? '#09090b' : '#ffffff') : fg;
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(socialLabel, cx, py + 19);
      py += 50;

      // Divider ("or")
      const divText = isSignup ? 'or with email' : 'or';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ix, py);
      ctx.lineTo(cx - 42, py);
      ctx.moveTo(cx + 42, py);
      ctx.lineTo(ix + iw, py);
      ctx.stroke();
      ctx.fillStyle = muted;
      ctx.font = '400 10.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(divText, cx, py);
      py += 18;

      // Form input field skeletons
      fields.forEach(() => {
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(ix, py, iw, 36, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(ix + 12, py + 14.5, Math.min(110, iw * 0.44), 7, 3.5);
        ctx.fill();
        py += 44;
      });

      // Primary submit button
      py += 2;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(ix, py, iw, 38, 10);
      ctx.fill();
      if (el.buttonText) {
        ctx.fillStyle = contrastText(accent);
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.buttonText, cx, py + 19);
      } else {
        ctx.fillStyle = contrastText(accent);
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.roundRect(cx - 42, py + 15.5, 84, 7, 3.5);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      py += boxed ? 56 : 52;

      // Footer switch link skeleton
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - 64, py + 2, 128, 7, 3.5);
      ctx.fill();
      void heading;
      void sub;
      void ctaLabel;
    };

    if (isInsetSplit) {
      const pad = 14;
      const leftW = Math.round(w * 0.45);
      const panelX = imageRight ? x + w - leftW : x + pad;
      const panelW = leftW - pad;
      drawInsetSidePanel(panelX, y + pad, panelW, h - pad * 2);

      const fx = imageRight ? x + pad : x + leftW + pad;
      const fw = w - leftW - pad * 2;
      const cx = fx + fw / 2;
      const iw = Math.min(fw - 28, 300);
      const ix = variant === 'split-social' ? cx - iw / 2 : fx + Math.max(14, (fw - iw) / 2);

      let py = y + Math.max(36, (h - 330) / 2);

      // Small logo dot above heading
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(variant === 'split-social' ? cx - 9 : ix, py, 18, 18, 5);
      ctx.fill();
      py += 30;

      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 21px Inter, system-ui, sans-serif';
        ctx.textAlign = variant === 'split-social' ? 'center' : 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, variant === 'split-social' ? cx : ix, py);
        py += 28;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(variant === 'split-social' ? cx - 76 : ix, py + 2, 152, 17, 8.5);
        ctx.fill();
        py += 28;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = variant === 'split-social' ? 'center' : 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, variant === 'split-social' ? cx : ix, py);
        py += 28;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(variant === 'split-social' ? cx - 92 : ix, py + 2, 184, 7.5, 3.75);
        ctx.fill();
        py += 24;
      }

      if (variant === 'split-social') {
        // 2 stacked social button skeletons
        [0, 1].forEach(() => {
          ctx.fillStyle = skelSoft;
          ctx.strokeStyle = border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(ix, py, iw, 34, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(cx - 52, py + 13.5, 104, 7, 3.5);
          ctx.fill();
          py += 42;
        });

        // Divider
        py += 6;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.moveTo(ix, py);
        ctx.lineTo(cx - 18, py);
        ctx.moveTo(cx + 18, py);
        ctx.lineTo(ix + iw, py);
        ctx.stroke();
        ctx.fillStyle = muted;
        ctx.font = '400 10.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Or', cx, py);
        py += 18;

        // Email input skeleton
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(ix, py, iw, 36, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(ix + 12, py + 14.5, 106, 7, 3.5);
        ctx.fill();
        py += 48;

        // Primary CTA button
        ctx.fillStyle = isDark ? '#f4f4f5' : '#09090b';
        ctx.beginPath();
        ctx.roundRect(ix, py, iw, 36, 8);
        ctx.fill();
        if (el.buttonText) {
          ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.buttonText, cx, py + 18);
        } else {
          ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.roundRect(cx - 42, py + 14.5, 84, 7, 3.5);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      } else {
        // split-card: label + input skeletons, Primary CTA, then 3 compact social icon buttons
        const count = isSignup ? 2 : 2;
        for (let i = 0; i < count; i++) {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(ix, py + 2, 64, 7, 3.5);
          ctx.fill();
          py += 16;

          ctx.fillStyle = skelSoft;
          ctx.strokeStyle = border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(ix, py, iw, 34, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(ix + 12, py + 13.5, 110, 7, 3.5);
          ctx.fill();
          py += 44;
        }

        // Primary CTA
        py += 4;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(ix, py, iw, 36, 8);
        ctx.fill();
        if (el.buttonText) {
          ctx.fillStyle = contrastText(accent);
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.buttonText, ix + iw / 2, py + 18);
        } else {
          ctx.fillStyle = contrastText(accent);
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.roundRect(ix + iw / 2 - 40, py + 14.5, 80, 7, 3.5);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        py += 50;

        // Divider
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.moveTo(ix, py);
        ctx.lineTo(ix + iw / 2 - 28, py);
        ctx.moveTo(ix + iw / 2 + 28, py);
        ctx.lineTo(ix + iw, py);
        ctx.stroke();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(ix + iw / 2 - 20, py - 3, 40, 6, 3);
        ctx.fill();
        py += 16;

        // 3 compact social icon buttons
        const gap = 8;
        const bw = (iw - gap * 2) / 3;
        for (let i = 0; i < 3; i++) {
          const bx = ix + i * (bw + gap);
          ctx.fillStyle = skelSoft;
          ctx.strokeStyle = border;
          ctx.beginPath();
          ctx.roundRect(bx, py, bw, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.arc(bx + bw / 2, py + 16, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (isSplit) {
      // Split panel (image left or right)
      const leftW = Math.round(w * 0.46);
      const panelX = imageRight ? x + w - leftW : x;
      const formX = imageRight ? x : x + leftW;
      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(leftW / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(panelX, y, leftW, h);
        ctx.clip();
        ctx.drawImage(img, panelX + (leftW - dw) / 2, y + (h - dh) / 2, dw, dh);
        ctx.restore();
      } else {
        const grad = ctx.createLinearGradient(panelX, y, panelX + leftW, y + h);
        grad.addColorStop(0, '#09090b');
        grad.addColorStop(1, '#18181b');
        ctx.fillStyle = grad;
        ctx.fillRect(panelX, y, leftW, h);

        // Brand mark + name centered on side panel
        const brand = el.uiLabel || 'Brand';
        ctx.font = '500 26px Inter, system-ui, sans-serif';
        const bw = ctx.measureText(brand).width;
        const lx = panelX + leftW / 2 - (36 + bw) / 2;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(lx, y + h / 2 - 15, 20, 20, 5);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(lx + 8, y + h / 2 - 5, 18, 18, 5);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(brand, lx + 36, y + h / 2);
      }

      drawForm(formX, y, w - leftW, h, false);
    } else {
      // Subtle hairline grid background for Centered variant
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
      ctx.lineWidth = 1;
      [0.33, 0.67].forEach((t) => {
        ctx.beginPath();
        ctx.moveTo(x + w * t, y);
        ctx.lineTo(x + w * t, y + h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y + h * t);
        ctx.lineTo(x + w, y + h * t);
        ctx.stroke();
      });

      drawForm(x, y, w, h, true);
    }

    void skel;
    ctx.restore();
    return true;
  }

  if (el.type === 'ui-footer') {
    const r = el.borderRadius ?? 14;
    const variant = el.uiVariant || 'centered';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const padX = Math.max(24, Math.round(w * 0.045));
    const drawBrand = (lx: number, ly: number) => {
      if (!drawShelfIcon(lx, ly - 9, 18)) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(lx, ly - 9, 18, 18, 5);
        ctx.fill();
      }
      if (el.uiLabel) {
        ctx.fillStyle = fg;
        ctx.font = '700 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, lx + 26, ly);
        return 26 + ctx.measureText(el.uiLabel).width;
      }
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(lx + 26, ly - 4.5, 62, 9, 4.5);
      ctx.fill();
      return 88;
    };

    const drawSocials = (rx: number, sy: number, count = 4) => {
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(rx - (count - 1 - i) * 24 - 8, sy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawLinkCol = (
      cx: number,
      cy: number,
      rows = 4,
      col?: { label: string; description: string }
    ) => {
      if (col?.label) {
        ctx.fillStyle = fg;
        ctx.font = '600 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(col.label, cx, cy);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx, cy, 46, 8, 4);
        ctx.fill();
      }
      const links = col?.description
        ? col.description
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      if (links.length > 0) {
        ctx.fillStyle = muted;
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        links.slice(0, 5).forEach((link, i) => {
          ctx.fillText(link, cx, cy + 20 + i * 16);
        });
      } else {
        for (let i = 0; i < rows; i++) {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(cx, cy + 20 + i * 16, i % 2 === 0 ? 58 : 44, 6, 3);
          ctx.fill();
        }
      }
    };

    const drawTagline = (tx: number, ty: number, maxW = 145) => {
      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        el.body.split('\n').slice(0, 2).forEach((line, i) => {
          ctx.fillText(line, tx, ty + i * 14);
        });
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(tx, ty, maxW, 6.5, 3.25);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(tx, ty + 12, maxW * 0.74, 6.5, 3.25);
        ctx.fill();
      }
    };

    const cols = el.uiOptions || [];

    if (variant === 'centered') {
      const cx = x + w / 2;
      const topY = y + Math.max(24, h * 0.24);
      const bw = el.uiLabel ? 26 + 64 : 88;
      drawBrand(cx - bw / 2, topY);

      // Centered nav links (real text if el.body provided, else skeleton bars)
      const navList = el.body
        ? el.body
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      if (navList.length > 0) {
        ctx.font = '500 11.5px Inter, system-ui, sans-serif';
        ctx.fillStyle = muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const lg = 20;
        const totalW = navList.reduce(
          (sum, l, i) => sum + ctx.measureText(l).width + (i > 0 ? lg : 0),
          0
        );
        let lx = cx - totalW / 2;
        navList.forEach((l) => {
          ctx.fillText(l, lx, topY + 24);
          lx += ctx.measureText(l).width + lg;
        });
      } else {
        const links = 6;
        const lw = 38;
        const lg = 18;
        const totalW = links * lw + (links - 1) * lg;
        let lx = cx - totalW / 2;
        for (let i = 0; i < links; i++) {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(lx, topY + 26, lw, 6.5, 3.25);
          ctx.fill();
          lx += lw + lg;
        }
      }

      // Dashed divider
      const dy = y + h - 46;
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(x + padX, dy);
      ctx.lineTo(x + w - padX, dy);
      ctx.stroke();
      ctx.restore();

      // Copyright left, socials right
      if (el.uiHint) {
        ctx.fillStyle = muted;
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiHint, x + padX, dy + 23);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + padX, dy + 19.5, 110, 7, 3.5);
        ctx.fill();
      }
      drawSocials(x + w - padX, dy + 23, 5);
    } else if (variant === 'wordmark') {
      const topY = y + 32;
      drawBrand(x + padX, topY);
      drawTagline(x + padX, topY + 22, 150);
      drawSocials(x + padX + 104, topY + 62, 4);

      // 4 link columns on right
      const colStart = x + Math.max(230, w * 0.44);
      const colSpan = (x + w - padX - colStart) / 4;
      for (let c = 0; c < 4; c++) {
        drawLinkCol(colStart + c * colSpan, topY - 4, 4, cols[c]);
      }

      // Optional bottom backdrop image behind giant wordmark
      const wmY = y + h * 0.56;
      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, wmY, w, h - (wmY - y));
        ctx.clip();
        const scale = Math.max(w / img.naturalWidth, (h - (wmY - y)) / img.naturalHeight);
        ctx.drawImage(img, x, wmY, img.naturalWidth * scale, img.naturalHeight * scale);
        ctx.restore();
      }

      // Giant muted wordmark at bottom
      const word = (el.uiLabel || 'BRAND').toUpperCase();
      const wmSize = Math.min(Math.round(w * 0.16), Math.round(h * 0.34));
      ctx.fillStyle = img && img.complete ? 'rgba(255,255,255,0.88)' : isDark ? '#27272a' : '#e4e4e7';
      ctx.font = `800 ${Math.max(36, wmSize)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(word, x + w / 2, y + h + Math.round(wmSize * 0.14));
    } else if (variant === 'newsletter') {
      const topY = y + 30;
      drawBrand(x + padX, topY);
      drawTagline(x + padX, topY + 22, 130);

      const colStart = x + Math.max(190, w * 0.3);
      const colSpan = (x + w - padX - colStart) / 3;
      for (let c = 0; c < 3; c++) {
        drawLinkCol(colStart + c * colSpan, topY - 4, 4, cols[c]);
      }

      // Bottom divider + Newsletter bar + socials
      const dy = y + h - 56;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + padX, dy);
      ctx.lineTo(x + w - padX, dy);
      ctx.stroke();

      // Email input skeleton + Subscribe CTA pill
      const iy = dy + 14;
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(x + padX, iy, 190, 28, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = el.text ? muted : skel;
      if (el.text) {
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text, x + padX + 10, iy + 14);
      } else {
        ctx.beginPath();
        ctx.roundRect(x + padX + 10, iy + 10.5, 86, 7, 3.5);
        ctx.fill();
      }

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x + padX + 198, iy, 82, 28, 7);
      ctx.fill();
      if (el.buttonText) {
        ctx.fillStyle = contrastText(accent);
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.buttonText, x + padX + 198 + 41, iy + 14);
      } else {
        ctx.fillStyle = contrastText(accent);
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.roundRect(x + padX + 217, iy + 10.5, 44, 7, 3.5);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      drawSocials(x + w - padX, iy + 14, 4);
    } else {
      // columns: brand + tagline + socials left, 3 link columns right, bottom copyright + links
      const topY = y + 32;
      drawBrand(x + padX, topY);
      drawTagline(x + padX, topY + 22, 140);
      drawSocials(x + padX + 104, topY + 62, 4);

      const colStart = x + Math.max(210, w * 0.42);
      const colSpan = (x + w - padX - colStart) / 3;
      for (let c = 0; c < 3; c++) {
        drawLinkCol(colStart + c * colSpan, topY - 4, 4, cols[c]);
      }

      const dy = y + h - 42;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + padX, dy);
      ctx.lineTo(x + w - padX, dy);
      ctx.stroke();

      if (el.uiHint) {
        ctx.fillStyle = muted;
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiHint, x + padX, dy + 21);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + padX, dy + 17.5, 118, 7, 3.5);
        ctx.fill();
      }
      // Small legal link bars on right
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(x + w - padX - 104, dy + 17.5, 44, 6.5, 3.25);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x + w - padX - 48, dy + 17.5, 48, 6.5, 3.25);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-sidebar') {
    const r = el.borderRadius ?? 14;
    const variant = el.uiVariant || 'workspace';
    const showPromo = el.uiChecked !== false;
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const navItems = el.uiOptions || [];
    const activeIdx = el.uiSelectedIndex ?? 1;

    const drawNavRow = (
      rx: number,
      ry: number,
      rw: number,
      active: boolean,
      lenRatio = 0.56,
      withBadge = false,
      label?: string
    ) => {
      if (active) {
        ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.beginPath();
        ctx.roundRect(rx - 6, ry - 4, rw + 12, 26, 8);
        ctx.fill();
      }
      ctx.fillStyle = active ? fg : skelStrong;
      ctx.beginPath();
      ctx.roundRect(rx + 2, ry + 2, 13, 13, 3.5);
      ctx.fill();

      if (label) {
        ctx.fillStyle = active ? fg : muted;
        ctx.font = `${active ? '600' : '500'} 12px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, rx + 24, ry + 9);
      } else {
        ctx.fillStyle = active ? (isDark ? '#e4e4e7' : '#18181b') : skel;
        ctx.beginPath();
        ctx.roundRect(rx + 24, ry + 5, Math.max(36, (rw - 48) * lenRatio), 7, 3.5);
        ctx.fill();
      }

      if (withBadge) {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(rx + rw - 24, ry + 2.5, 20, 12, 6);
        ctx.fill();
      }
    };

    if (variant === 'compact-rail') {
      const cx = x + w / 2;
      // Top logo
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx - 13, y + 16, 26, 26, 7);
      ctx.fill();

      // Icon stack
      const items = 7;
      let iy = y + 66;
      for (let i = 0; i < items && iy < y + h - 96; i++) {
        const active = i === 1;
        if (active) {
          ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
          ctx.beginPath();
          ctx.roundRect(cx - 18, iy - 6, 36, 36, 9);
          ctx.fill();
        }
        ctx.fillStyle = active ? fg : skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - 8, iy + 4, 16, 16, 4);
        ctx.fill();
        iy += 46;
      }

      // Bottom settings + avatar
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx - 8, y + h - 78, 16, 16, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, y + h - 30, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 'dual-rail') {
      const railW = Math.min(56, Math.max(44, Math.round(w * 0.22)));
      ctx.fillStyle = isDark ? '#121215' : '#f4f4f5';
      ctx.fillRect(x, y, railW, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + railW, y);
      ctx.lineTo(x + railW, y + h);
      ctx.stroke();

      // Primary icon rail
      const rcx = x + railW / 2;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(rcx - 12, y + 14, 24, 24, 7);
      ctx.fill();
      for (let i = 0; i < 6 && y + 60 + i * 40 < y + h - 56; i++) {
        ctx.fillStyle = i === 0 ? fg : skelStrong;
        ctx.beginPath();
        ctx.roundRect(rcx - 8, y + 60 + i * 40, 16, 16, 4);
        ctx.fill();
      }
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(rcx, y + h - 26, 12, 0, Math.PI * 2);
      ctx.fill();

      // Secondary list column
      const sx = x + railW + 14;
      const sw = w - railW - 28;
      if (el.uiLabel) {
        ctx.fillStyle = fg;
        ctx.font = '700 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.uiLabel, sx, y + 18);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(sx, y + 20, Math.min(90, sw * 0.65), 10, 5);
        ctx.fill();
      }

      let ny = y + 54;
      const dualCount = Math.max(9, navItems.length);
      for (let i = 0; i < dualCount && ny < y + h - 60; i++) {
        drawNavRow(sx, ny, sw, i === activeIdx, i % 2 === 0 ? 0.68 : 0.48, i === 1, navItems[i]?.label);
        ny += 30;
      }

      // User profile bar at bottom
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(sx, y + h - 46, sw, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(sx + 16, y + h - 30, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(sx + 32, y + h - 33.5, Math.min(72, sw - 46), 7, 3.5);
      ctx.fill();
    } else if (variant === 'collapsible') {
      const px = x + 16;
      const pw = w - 32;

      // Workspace switcher header
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px, y + 14, pw, 36, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(px + 9, y + 22, 20, 20, 5);
      ctx.fill();
      if (el.uiLabel) {
        ctx.fillStyle = fg;
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, px + 36, y + 32);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(px + 36, y + 28, Math.min(82, pw - 62), 8, 4);
        ctx.fill();
      }

      // Main nav group
      let ny = y + 68;
      for (let i = 0; i < 5 && ny < y + h - 120; i++) {
        drawNavRow(px, ny, pw, i === activeIdx, i % 2 === 0 ? 0.65 : 0.48, i === 2, navItems[i]?.label);
        ny += 32;
      }

      // Divider + secondary collapsible group
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.moveTo(px, ny + 6);
      ctx.lineTo(px + pw, ny + 6);
      ctx.stroke();
      ny += 22;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(px + 2, ny, 56, 6.5, 3.25);
      ctx.fill();
      ny += 18;
      for (let i = 0; i < 4 && ny < y + h - 68; i++) {
        drawNavRow(px, ny, pw, i + 5 === activeIdx, i % 2 === 0 ? 0.54 : 0.4, false, navItems[i + 5]?.label);
        ny += 30;
      }

      // Bottom user profile row
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(px, y + h - 48, pw, 34, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(px + 18, y + h - 31, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(px + 34, y + h - 34.5, Math.min(86, pw - 52), 7, 3.5);
      ctx.fill();
    } else {
      // workspace (default, matching user screenshot): Search + '/' chip, Project group, Branch selector dropdown, Services group, Promo card
      const px = x + 16;
      const pw = w - 32;

      // Search bar with '/' chip
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px, y + 16, pw, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = skelStrong;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px + 14, y + 31, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + 17.5, y + 34.5);
      ctx.lineTo(px + 20.5, y + 37.5);
      ctx.stroke();
      ctx.fillStyle = el.text ? muted : skel;
      if (el.text) {
        ctx.font = '400 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text, px + 28, y + 32);
      } else {
        ctx.beginPath();
        ctx.roundRect(px + 28, y + 28.5, 68, 7, 3.5);
        ctx.fill();
      }
      ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
      ctx.beginPath();
      ctx.roundRect(px + pw - 24, y + 23, 18, 18, 4);
      ctx.fill();

      // Section 1 label + 4 rows
      let ny = y + 62;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(px + 2, ny, 44, 6.5, 3.25);
      ctx.fill();
      ny += 18;
      for (let i = 0; i < 4 && ny < y + h - 180; i++) {
        drawNavRow(px, ny, pw, i === activeIdx, i % 2 === 0 ? 0.56 : 0.68, false, navItems[i]?.label);
        ny += 28;
      }

      // Branch dropdown selector
      ny += 8;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(px + 2, ny, 40, 6.5, 3.25);
      ctx.fill();
      ny += 16;
      ctx.fillStyle = isDark ? '#141416' : '#ffffff';
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(px, ny, pw, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(px + 10, ny + 10, 12, 12, 3);
      ctx.fill();
      ctx.fillStyle = el.uiLabel ? fg : skelStrong;
      if (el.uiLabel) {
        ctx.font = '500 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, px + 30, ny + 16);
      } else {
        ctx.beginPath();
        ctx.roundRect(px + 30, ny + 12.5, 76, 7, 3.5);
        ctx.fill();
      }
      ny += 46;

      // Section 2 rows with active highlight
      const maxBottom = showPromo ? y + h - 92 : y + h - 24;
      for (let i = 0; i < 6 && ny < maxBottom; i++) {
        drawNavRow(
          px,
          ny,
          pw,
          i + 4 === activeIdx,
          i === 1 ? 0.62 : i % 2 === 0 ? 0.52 : 0.7,
          false,
          navItems[i + 4]?.label
        );
        ny += 30;
      }

      // Bottom upgrade / promo card
      if (showPromo) {
        const cy = y + h - 78;
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(px, cy, pw, 62, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(px + 12, cy + 14, 18, 18, 5);
        ctx.fill();
        if (el.buttonText) {
          ctx.fillStyle = fg;
          ctx.font = '600 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(el.buttonText, px + 38, cy + 14);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(px + 38, cy + 16, Math.min(96, pw - 54), 8, 4);
          ctx.fill();
        }
        if (el.body) {
          ctx.fillStyle = muted;
          ctx.font = '400 10.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(el.body, px + 38, cy + 32);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(px + 38, cy + 32, Math.min(110, pw - 54), 6.5, 3.25);
          ctx.fill();
        }
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-faq') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'accordion';
    const openIdx = el.uiSelectedIndex ?? 0;
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    const items = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
        ];

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const padX = Math.max(28, Math.round(w * 0.06));
    const cx = x + w / 2;

    const drawHeader = (hx: number, hy: number, align: 'center' | 'left', maxW: number) => {
      let cy = hy;
      if (el.text) {
        const hSize = align === 'left' ? Math.max(18, Math.min(26, Math.round(w * 0.032))) : Math.max(20, Math.min(32, Math.round(w * 0.038)));
        ctx.fillStyle = fg;
        ctx.font = `700 ${hSize}px Inter, system-ui, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, cy);
        cy += hSize * 1.28;
      } else {
        const hw = Math.min(maxW, align === 'left' ? 180 : 280);
        const hBar = align === 'left' ? 20 : 24;
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, cy, hw, hBar, hBar / 2);
        ctx.fill();
        cy += hBar + 12;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12.5px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, hx, cy);
        cy += 24;
      } else {
        const sw = Math.min(maxW, align === 'left' ? 160 : 230);
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? hx - sw / 2 : hx, cy, sw, 8, 4);
        ctx.fill();
        cy += 20;
      }
      return cy;
    };

    const drawAccordionList = (lx: number, ly: number, lw: number, boxedAll: boolean) => {
      let ry = ly;
      if (el.uiLabel && variant === 'accordion') {
        ctx.fillStyle = fg;
        ctx.font = '600 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.uiLabel, lx, ry);
        ry += 26;
      }

      for (let i = 0; i < items.length && ry < y + h - 36; i++) {
        const item = items[i];
        const isOpen = i === openIdx;
        const rh = isOpen ? 86 : 44;

        if (isOpen || boxedAll) {
          ctx.fillStyle = isOpen ? (isDark ? '#1c1c21' : '#ffffff') : skelSoft;
          ctx.strokeStyle = isOpen ? border : isDark ? '#27272a' : '#e4e4e7';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(lx, ry, lw, rh, 10);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = isDark ? '#27272a' : '#f1f5f9';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(lx, ry + rh);
          ctx.lineTo(lx + lw, ry + rh);
          ctx.stroke();
        }

        // Question text or skeleton bar
        if (item.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.label, lx + 16, ry + 22);
        } else {
          ctx.fillStyle = isOpen ? skelStrong : skel;
          ctx.beginPath();
          ctx.roundRect(lx + 16, ry + 18, Math.min(lw - 64, i % 2 === 0 ? 220 : 180), 8, 4);
          ctx.fill();
        }

        // Toggle icon ('×' when open, '+' when closed)
        ctx.fillStyle = muted;
        ctx.font = '400 16px Inter, system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(isOpen ? '×' : '+', lx + lw - 16, ry + 22);

        // Answer text or skeleton lines when expanded
        if (isOpen) {
          if (item.description) {
            ctx.fillStyle = muted;
            ctx.font = '400 11.5px Inter, system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(item.description, lx + 16, ry + 42);
          } else {
            ctx.fillStyle = skel;
            ctx.beginPath();
            ctx.roundRect(lx + 16, ry + 44, Math.max(80, lw - 52), 7, 3.5);
            ctx.fill();
            ctx.beginPath();
            ctx.roundRect(lx + 16, ry + 58, Math.max(60, (lw - 52) * 0.72), 7, 3.5);
            ctx.fill();
          }
        }

        ry += rh + (boxedAll ? 10 : isOpen ? 8 : 0);
      }
    };

    if (variant === 'split') {
      const leftW = Math.round((w - padX * 2) * 0.36);
      drawHeader(x + padX, y + 36, 'left', leftW);
      drawAccordionList(x + padX + leftW + 28, y + 32, w - padX * 2 - leftW - 28, false);
    } else if (variant === 'grid-2col') {
      const topEnd = drawHeader(cx, y + 30, 'center', w - padX * 2) + 18;
      const gap = 24;
      const colW = (w - padX * 2 - gap) / 2;
      const rowH = 82;
      items.slice(0, 6).forEach((item, i) => {
        const cc = i % 2;
        const rr = Math.floor(i / 2);
        const bx = x + padX + cc * (colW + gap);
        const by = topEnd + rr * rowH;
        if (by + 40 > y + h - 16) return;

        if (item.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(item.label, bx, by);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx, by + 2, Math.min(180, colW * 0.72), 9, 4.5);
          ctx.fill();
        }
        if (item.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(item.description, bx, by + 22);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx, by + 22, colW * 0.92, 6.5, 3.25);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(bx, by + 34, colW * 0.7, 6.5, 3.25);
          ctx.fill();
        }
      });
    } else {
      const topEnd = drawHeader(cx, y + 30, 'center', w - padX * 2) + 18;
      const lw = Math.min(w - padX * 2, 580);
      drawAccordionList(cx - lw / 2, topEnd, lw, variant === 'cards');
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-logos') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'grid';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const labels = (el.uiHint || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const shelfIcons = (el.uiSecondaryAction || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const drawLogoMark = (cx: number, cy: number, idx: number, scale = 1) => {
      const slug = shelfIcons[idx];
      if (slug) {
        const entry = findIcon(slug);
        if (entry && (entry.svgBody || entry.svgPath)) {
          const sz = Math.round(28 * scale);
          const vb = entry.viewBox || '0 0 24 24';
          const col = entry.category === 'iconoir' ? fg : entry.color;
          const svg = entry.svgBody
            ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" style="color:${col}">${entry.svgBody}</svg>`
            : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="${col}"><path d="${entry.svgPath}"/></svg>`;
          const img = getCachedImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
          if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, cx - sz / 2, cy - sz / 2, sz, sz);
          }
          return;
        }
      }

      const name = labels[idx];
      if (name) {
        ctx.fillStyle = fg;
        ctx.font = `700 ${Math.round(13 * scale)}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(name, cx, cy);
        return;
      }

      const kind = idx % 4;
      ctx.fillStyle = skelStrong;
      if (kind === 0) {
        // Circle + wordmark pill
        ctx.beginPath();
        ctx.arc(cx - 24 * scale, cy, 8 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(cx - 10 * scale, cy - 4 * scale, 42 * scale, 8 * scale, 4 * scale);
        ctx.fill();
      } else if (kind === 1) {
        // Diamond mark + wordmark pill
        ctx.save();
        ctx.translate(cx - 24 * scale, cy);
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.roundRect(-6.5 * scale, -6.5 * scale, 13 * scale, 13 * scale, 2.5 * scale);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(cx - 10 * scale, cy - 4 * scale, 38 * scale, 8 * scale, 4 * scale);
        ctx.fill();
      } else if (kind === 2) {
        // Rounded square emblem centered
        ctx.beginPath();
        ctx.roundRect(cx - 11 * scale, cy - 11 * scale, 22 * scale, 22 * scale, 6 * scale);
        ctx.fill();
      } else {
        // Pure wordmark skeleton
        ctx.beginPath();
        ctx.roundRect(cx - 28 * scale, cy - 5 * scale, 56 * scale, 10 * scale, 5 * scale);
        ctx.fill();
      }
    };

    const padX = Math.max(24, Math.round(w * 0.045));
    const drawHeader = (hx: number, hy: number, align: 'left' | 'center') => {
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = `800 ${align === 'left' ? 18 : 14}px Inter, system-ui, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, hy);
        return hy + (align === 'left' ? 34 : 26);
      }
      const hw = align === 'left' ? 140 : 180;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, hy, hw, align === 'left' ? 14 : 10, 6);
      ctx.fill();
      return hy + (align === 'left' ? 30 : 24);
    };

    if (variant === 'single-row') {
      const topEnd = drawHeader(x + w / 2, y + Math.max(22, h * 0.2), 'center');
      const count = 6;
      const rowW = w - padX * 2;
      const step = rowW / count;
      const cy = topEnd + (y + h - topEnd) / 2 - 4;
      for (let i = 0; i < count; i++) {
        drawLogoMark(x + padX + step * i + step / 2, cy, i, 0.92);
      }
    } else if (variant === 'double-row') {
      const topEnd = drawHeader(x + w / 2, y + Math.max(22, h * 0.14), 'center');
      const availH = y + h - topEnd - 22;
      const row1Y = topEnd + availH * 0.3;
      const row2Y = topEnd + availH * 0.72;
      const rowW = w - padX * 2;
      const c1 = 6;
      const c2 = 5;
      for (let i = 0; i < c1; i++) {
        const step = rowW / c1;
        drawLogoMark(x + padX + step * i + step / 2, row1Y, i, 0.92);
      }
      for (let i = 0; i < c2; i++) {
        const step = (rowW * 0.88) / c2;
        const sx = x + padX + rowW * 0.06;
        drawLogoMark(sx + step * i + step / 2, row2Y, i + c1, 0.92);
      }
    } else if (variant === 'split') {
      const leftW = Math.round((w - padX * 2) * 0.36);
      const hy = y + h * 0.32;
      drawHeader(x + padX, hy, 'left');
      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, x + padX, hy + 30);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + padX, hy + 30, Math.max(60, leftW - 24), 7, 3.5);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x + padX, hy + 42, Math.max(40, leftW * 0.65), 7, 3.5);
        ctx.fill();
      }

      // Right 3x2 bordered logo grid
      const gx = x + padX + leftW + 24;
      const gy = y + 24;
      const gw = w - padX * 2 - leftW - 24;
      const gh = h - 48;
      const cols = 3;
      const rows = 2;
      const cw = gw / cols;
      const ch = gh / rows;
      ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, gw, gh);
      for (let c = 1; c < cols; c++) {
        ctx.beginPath();
        ctx.moveTo(gx + c * cw, gy);
        ctx.lineTo(gx + c * cw, gy + gh);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(gx, gy + ch);
      ctx.lineTo(gx + gw, gy + ch);
      ctx.stroke();
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          drawLogoMark(gx + cc * cw + cw / 2, gy + rr * ch + ch / 2, rr * cols + cc, 0.9);
        }
      }
    } else {
      // grid (matching uploaded screenshot: heading top-left + 6x3 hairline grid)
      const topEnd = drawHeader(x + padX, y + 24, 'left');
      const gx = x + padX;
      const gy = topEnd;
      const gw = w - padX * 2;
      const gh = y + h - gy - 24;
      const cols = 6;
      const rows = 3;
      const cw = gw / cols;
      const ch = gh / rows;

      ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, gw, gh);
      for (let c = 1; c < cols; c++) {
        ctx.beginPath();
        ctx.moveTo(gx + c * cw, gy);
        ctx.lineTo(gx + c * cw, gy + gh);
        ctx.stroke();
      }
      for (let rr = 1; rr < rows; rr++) {
        ctx.beginPath();
        ctx.moveTo(gx, gy + rr * ch);
        ctx.lineTo(gx + gw, gy + rr * ch);
        ctx.stroke();
      }
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          drawLogoMark(gx + cc * cw + cw / 2, gy + rr * ch + ch / 2, rr * cols + cc, 0.85);
        }
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-cta') {
    const r = el.borderRadius ?? 18;
    const variant = el.uiVariant || 'split-media';
    const imageRight = el.textAlign !== 'left'; // default media on right
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    const wrap = (str: string, maxW: number): string[] => {
      const out: string[] = [];
      str.split('\n').forEach((para) => {
        const words = para.split(/\s+/).filter(Boolean);
        let line = '';
        words.forEach((word) => {
          const test = line ? `${line} ${word}` : word;
          if (ctx.measureText(test).width > maxW && line) {
            out.push(line);
            line = word;
          } else {
            line = test;
          }
        });
        if (line) out.push(line);
      });
      return out;
    };

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    if (variant === 'banner') {
      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        ctx.drawImage(
          img,
          x + (w - img.naturalWidth * scale) / 2,
          y + (h - img.naturalHeight * scale) / 2,
          img.naturalWidth * scale,
          img.naturalHeight * scale
        );
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(x, y, w, h);
      } else {
        const grad = ctx.createLinearGradient(x, y, x + w, y + h);
        grad.addColorStop(0, accent);
        grad.addColorStop(1, isDark ? '#312e81' : '#6366f1');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        // Abstract translucent wave ribbons on right
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.45, y + h + 10);
        ctx.bezierCurveTo(x + w * 0.58, y + h * 0.35, x + w * 0.72, y + h * 0.72, x + w + 10, y - 10);
        ctx.lineTo(x + w + 10, y + h + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      const bFg = contrastText(accent);
      const px = x + Math.max(28, w * 0.06);
      const maxTW = Math.max(180, w * 0.54);
      let cy = y + Math.max(26, h * 0.18);

      if (el.uiLabel) {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.8;
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`—  ${el.uiLabel.toUpperCase()}`, px, cy);
        ctx.globalAlpha = 1;
        cy += 22;
      }

      if (el.text) {
        ctx.fillStyle = bFg;
        ctx.font = '700 26px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const lines = wrap(el.text, maxTW);
        lines.slice(0, 2).forEach((ln) => {
          ctx.fillText(ln, px, cy);
          cy += 31;
        });
        cy += 8;
      } else {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.roundRect(px, cy, Math.min(240, maxTW), 20, 10);
        ctx.fill();
        cy += 28;
        ctx.beginPath();
        ctx.roundRect(px, cy, Math.min(180, maxTW * 0.75), 20, 10);
        ctx.fill();
        ctx.globalAlpha = 1;
        cy += 30;
      }

      if (el.body) {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.85;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        wrap(el.body, maxTW)
          .slice(0, 2)
          .forEach((ln) => {
            ctx.fillText(ln, px, cy);
            cy += 17;
          });
        ctx.globalAlpha = 1;
        cy += 14;
      } else {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.roundRect(px, cy, Math.min(220, maxTW), 7, 3.5);
        ctx.fill();
        cy += 24;
        ctx.globalAlpha = 1;
      }

      const btnLabel = el.buttonText || '';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      const bw = btnLabel ? Math.max(104, ctx.measureText(btnLabel).width + 32) : 112;
      ctx.fillStyle = bFg;
      ctx.beginPath();
      ctx.roundRect(px, cy, bw, 34, 17);
      ctx.fill();
      if (btnLabel) {
        ctx.fillStyle = bFg === '#ffffff' ? '#09090b' : '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btnLabel, px + bw / 2, cy + 17);
      }

      ctx.restore();
      return true;
    }

    // Card surface for split-media, device, centered
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    const drawTextCol = (
      tx: number,
      ty: number,
      tw: number,
      align: 'left' | 'center'
    ) => {
      let cy = ty;
      const anchorX = align === 'center' ? tx + tw / 2 : tx;

      if (el.uiLabel) {
        ctx.fillStyle = muted;
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.uiLabel.toUpperCase(), anchorX, cy);
        cy += 22;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? anchorX - 38 : tx, cy, 76, 7, 3.5);
        ctx.fill();
        cy += 20;
      }

      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 26px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        wrap(el.text, tw)
          .slice(0, 2)
          .forEach((ln) => {
            ctx.fillText(ln, anchorX, cy);
            cy += 32;
          });
        cy += 8;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? anchorX - 110 : tx, cy, Math.min(220, tw * 0.85), 20, 10);
        ctx.fill();
        cy += 28;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? anchorX - 80 : tx, cy, Math.min(160, tw * 0.65), 20, 10);
        ctx.fill();
        cy += 32;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        wrap(el.body, tw)
          .slice(0, 3)
          .forEach((ln) => {
            ctx.fillText(ln, anchorX, cy);
            cy += 17;
          });
        cy += 16;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? anchorX - 105 : tx, cy, Math.min(210, tw * 0.88), 7, 3.5);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? anchorX - 75 : tx, cy + 12, Math.min(150, tw * 0.65), 7, 3.5);
        ctx.fill();
        cy += 34;
      }

      // Buttons row
      if (variant === 'device') {
        const bw = 112;
        const bh = 36;
        let bx = align === 'center' ? anchorX - bw - 5 : tx;
        [el.buttonText || 'App Store', el.uiSecondaryAction || 'Google Play'].forEach((lbl) => {
          ctx.fillStyle = isDark ? '#f4f4f5' : '#09090b';
          ctx.beginPath();
          ctx.roundRect(bx, cy, bw, bh, 8);
          ctx.fill();
          ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
          ctx.font = '600 10.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, bx + bw / 2, cy + bh / 2);
          bx += bw + 10;
        });
      } else {
        const pLbl = el.buttonText || '';
        const sLbl = el.uiSecondaryAction || '';
        const pW = pLbl ? Math.max(96, ctx.measureText(pLbl).width + 28) : 104;
        const sW = sLbl ? Math.max(92, ctx.measureText(sLbl).width + 28) : 96;
        let bx = align === 'center' ? anchorX - (pW + sW + 10) / 2 : tx;

        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, cy, sW, 34, 17);
        ctx.fill();
        ctx.stroke();
        if (sLbl) {
          ctx.fillStyle = fg;
          ctx.font = '600 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sLbl, bx + sW / 2, cy + 17);
        }
        bx += sW + 10;

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(bx, cy, pW, 34, 17);
        ctx.fill();
        if (pLbl) {
          ctx.fillStyle = contrastText(accent);
          ctx.font = '600 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pLbl, bx + pW / 2, cy + 17);
        }
      }
    };

    if (variant === 'centered') {
      drawTextCol(x + Math.max(36, w * 0.14), y + Math.max(32, h * 0.2), w - Math.max(72, w * 0.28), 'center');
    } else {
      const pad = 28;
      const mediaW = Math.round((w - pad * 3) * 0.44);
      const textW = w - pad * 3 - mediaW;
      const mx = imageRight ? x + w - pad - mediaW : x + pad;
      const tx = imageRight ? x + pad : x + pad * 2 + mediaW;
      drawTextCol(tx, y + Math.max(36, h * 0.19), textW, 'left');

      // Right/Left Media card
      if (variant === 'device') {
        const phW = Math.min(mediaW - 18, 210);
        const phX = mx + (mediaW - phW) / 2;
        const phY = y + 26;
        ctx.fillStyle = isDark ? '#111113' : '#ffffff';
        ctx.strokeStyle = isDark ? '#3f3f46' : '#18181b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(phX, phY, phW, h, [28, 28, 0, 0]);
        ctx.fill();
        ctx.stroke();

        // Phone inner dynamic island + skeleton UI
        ctx.fillStyle = isDark ? '#27272a' : '#18181b';
        ctx.beginPath();
        ctx.roundRect(phX + phW / 2 - 22, phY + 10, 44, 10, 5);
        ctx.fill();

        const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(phX + 10, phY + 28, phW - 20, h - 38, 14);
          ctx.clip();
          ctx.drawImage(img, phX + 10, phY + 28, phW - 20, h - 38);
          ctx.restore();
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(phX + 16, phY + 34, phW * 0.56, 12, 6);
          ctx.fill();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(phX + 16, phY + 56, phW - 32, 74, 12);
          ctx.fill();
          ctx.fillStyle = skelSoft;
          ctx.beginPath();
          ctx.roundRect(phX + 16, phY + 142, phW - 32, 46, 10);
          ctx.fill();
        }
      } else {
        // split-media: rounded card with uploaded image OR orbiting icon ring skeleton
        const my = y + 24;
        const mh = h - 48;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(mx, my, mediaW, mh, 14);
        ctx.clip();

        const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
        if (img && img.complete && img.naturalWidth > 0) {
          const scale = Math.max(mediaW / img.naturalWidth, mh / img.naturalHeight);
          ctx.drawImage(
            img,
            mx + (mediaW - img.naturalWidth * scale) / 2,
            my + (mh - img.naturalHeight * scale) / 2,
            img.naturalWidth * scale,
            img.naturalHeight * scale
          );
        } else {
          const grad = ctx.createLinearGradient(mx, my, mx + mediaW, my + mh);
          grad.addColorStop(0, isDark ? '#1e1b4b' : '#eff6ff');
          grad.addColorStop(1, isDark ? '#18181b' : '#f5f3ff');
          ctx.fillStyle = grad;
          ctx.fillRect(mx, my, mediaW, mh);

          // Orbit dashed ring + 8 rounded icon nodes + center avatars
          const ocx = mx + mediaW / 2;
          const ocy = my + mh / 2;
          const rad = Math.min(mediaW, mh) * 0.34;
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = isDark ? '#3f3f46' : '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(ocx, ocy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          for (let i = 0; i < 8; i++) {
            const ang = (Math.PI * 2 * i) / 8 - Math.PI / 2;
            const nx = ocx + Math.cos(ang) * rad;
            const ny = ocy + Math.sin(ang) * rad;
            ctx.fillStyle = isDark ? '#27272a' : '#ffffff';
            ctx.strokeStyle = border;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(nx - 12, ny - 12, 24, 24, 7);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = skelStrong;
            ctx.beginPath();
            ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Center overlapping avatar skeleton circles
          [-14, 14, 0].forEach((dx, i) => {
            ctx.fillStyle = i === 2 ? skelStrong : skel;
            ctx.beginPath();
            ctx.arc(ocx + dx, ocy, i === 2 ? 15 : 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = surface;
            ctx.lineWidth = 2;
            ctx.stroke();
          });
        }
        ctx.restore();
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-testimonials') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'cards';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const items = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
        ];

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const padX = Math.max(24, Math.round(w * 0.045));
    const cx = x + w / 2;

    const drawHeader = (align: 'left' | 'center', hy: number, withArrows = false) => {
      const anchor = align === 'center' ? cx : x + padX;
      let cy = hy;
      if (el.uiLabel) {
        ctx.fillStyle = muted;
        ctx.font = '600 10px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.uiLabel.toUpperCase(), anchor, cy);
        cy += 18;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? anchor - 40 : anchor, cy, 80, 6.5, 3.25);
        ctx.fill();
        cy += 16;
      }

      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, anchor, cy);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? anchor - 120 : anchor, cy + 2, 240, 18, 9);
        ctx.fill();
      }

      if (withArrows) {
        const ay = cy + 8;
        [x + w - padX - 44, x + w - padX - 14].forEach((ax, idx) => {
          ctx.fillStyle = isDark ? '#f4f4f5' : '#09090b';
          ctx.beginPath();
          ctx.arc(ax, ay, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(idx === 0 ? '←' : '→', ax, ay);
        });
      }

      cy += 34;
      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, anchor, cy);
        cy += 22;
      }
      return cy;
    };

    const drawReviewCard = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      item: { label: string; description: string } | undefined,
      style: 'cards' | 'masonry' | 'marquee'
    ) => {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, style === 'marquee' ? 8 : 14);
      ctx.fill();
      ctx.stroke();

      const ip = 16;
      if (style === 'cards') {
        // Avatar circle top-left + logo pill top-right
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(bx + ip + 16, by + ip + 16, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = surface;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(bx + bw - ip - 72, by + ip + 4, 72, 24, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + bw - ip - 58, by + ip + 12.5, 44, 7, 3.5);
        ctx.fill();

        // Quote mark
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.65;
        ctx.font = '700 28px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('“', bx + ip, by + 62);
        ctx.globalAlpha = 1;

        // Quote text or skeleton bars
        if (item?.description) {
          ctx.fillStyle = fg;
          ctx.font = '500 13px Inter, system-ui, sans-serif';
          ctx.fillText(item.description.slice(0, 34), bx + ip, by + 96);
          if (item.description.length > 34) {
            ctx.fillText(item.description.slice(34, 68), bx + ip, by + 114);
          }
        } else {
          [0.92, 0.84, 0.62].forEach((rW, i) => {
            ctx.fillStyle = skelStrong;
            ctx.beginPath();
            ctx.roundRect(bx + ip, by + 96 + i * 16, (bw - ip * 2) * rW, 9, 4.5);
            ctx.fill();
          });
        }

        // Bottom author block
        const ay = by + bh - ip - 28;
        ctx.fillStyle = border;
        ctx.fillRect(bx + ip, ay, 2, 24);
        if (item?.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textBaseline = 'top';
          ctx.fillText(item.label, bx + ip + 10, ay + 2);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + ip + 10, ay + 2, 78, 8, 4);
          ctx.fill();
        }
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + ip + 10, ay + 15, 58, 6, 3);
        ctx.fill();
      } else if (style === 'masonry') {
        if (item?.description) {
          ctx.fillStyle = fg;
          ctx.font = '400 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(item.description.slice(0, 32), bx + ip, by + ip);
        } else {
          [0.9, 0.82, 0.58].forEach((rW, i) => {
            if (by + ip + i * 13 + 8 > by + bh - 44) return;
            ctx.fillStyle = skel;
            ctx.beginPath();
            ctx.roundRect(bx + ip, by + ip + i * 13, (bw - ip * 2) * rW, 7, 3.5);
            ctx.fill();
          });
        }
        const ay = by + bh - ip - 22;
        if (item?.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 11px Inter, system-ui, sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.label, bx + ip, ay + 11);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + ip, ay + 4, 68, 7, 3.5);
          ctx.fill();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + ip, ay + 15, 48, 5.5, 2.75);
          ctx.fill();
        }
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(bx + bw - ip - 11, ay + 11, 11, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // marquee row card: small logo bar top, quote middle, square avatar + name bottom
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(bx + ip, by + ip - 2, 42, 8, 4);
        ctx.fill();
        if (item?.description) {
          ctx.fillStyle = fg;
          ctx.font = '400 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(item.description.slice(0, 30), bx + ip, by + 34);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + ip, by + 34, (bw - ip * 2) * 0.9, 6.5, 3.25);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(bx + ip, by + 46, (bw - ip * 2) * 0.68, 6.5, 3.25);
          ctx.fill();
        }
        const ay = by + bh - 34;
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(bx + ip, ay, 22, 22, 5);
        ctx.fill();
        if (item?.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 10.5px Inter, system-ui, sans-serif';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.label, bx + ip + 30, ay + 11);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + ip + 30, ay + 4, 62, 6.5, 3.25);
          ctx.fill();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + ip + 30, ay + 14, 46, 5, 2.5);
          ctx.fill();
        }
      }
    };

    if (variant === 'single') {
      // Minimal centered single pull-quote
      const midY = y + h * 0.24;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx - 42, midY - 26, 84, 18, 5);
      ctx.fill();

      const quote = el.body || '';
      if (quote) {
        ctx.fillStyle = fg;
        ctx.font = '500 18px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`“${quote.slice(0, 56)}”`, cx, midY + 18);
        if (quote.length > 56) ctx.fillText(quote.slice(56, 112), cx, midY + 46);
      } else {
        [0.64, 0.72, 0.44].forEach((rW, i) => {
          const bw = Math.round(w * rW);
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(cx - bw / 2, midY + 18 + i * 24, bw, 13, 6.5);
          ctx.fill();
        });
      }

      const ay = y + h - 68;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(cx - 56, ay + 14, 16, 0, Math.PI * 2);
      ctx.fill();
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '600 12.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, cx - 32, ay + 3);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - 32, ay + 5, 76, 8, 4);
        ctx.fill();
      }
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - 32, ay + 18, 96, 6, 3);
      ctx.fill();
    } else if (variant === 'masonry') {
      const topEnd = drawHeader('center', y + 26, false) + 12;
      const gap = 14;
      const cw = (w - padX * 2 - gap * 2) / 3;
      const heights = [126, 98, 108, 104, 128, 102];
      for (let col = 0; col < 3; col++) {
        let cy = topEnd;
        for (let row = 0; row < 2; row++) {
          const idx = col * 2 + row;
          const bh = heights[idx] || 108;
          if (cy + bh > y + h - 14) break;
          drawReviewCard(x + padX + col * (cw + gap), cy, cw, bh, items[idx], 'masonry');
          cy += bh + gap;
        }
      }
    } else if (variant === 'marquee') {
      const topEnd = drawHeader('center', y + 24, false) + 14;
      const gap = 12;
      const cw = Math.max(180, (w - padX * 2 - gap * 2) / 3);
      const rh = Math.min(118, Math.max(96, (y + h - topEnd - gap - 22) / 2));
      for (let row = 0; row < 2; row++) {
        const offset = row === 1 ? -46 : 0;
        for (let col = 0; col < 4; col++) {
          drawReviewCard(
            x + padX + offset + col * (cw + gap),
            topEnd + row * (rh + gap),
            cw,
            rh,
            items[(row * 3 + col) % items.length],
            'marquee'
          );
        }
      }
    } else {
      // cards (default, matching Image 1 & 4)
      const topEnd = drawHeader('left', y + 24, true) + 14;
      const gap = 16;
      const cw = (w - padX * 2 - gap * 2) / 3;
      const ch = Math.max(160, y + h - topEnd - 24);
      for (let i = 0; i < 3; i++) {
        drawReviewCard(x + padX + i * (cw + gap), topEnd, cw, ch, items[i], 'cards');
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-contact') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'split';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const pad = Math.max(24, Math.round(w * 0.045));
    const drawInput = (ix: number, iy: number, iw: number, ih: number, lbl?: string) => {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(ix, iy, iw, ih, 8);
      ctx.fill();
      ctx.stroke();
      if (lbl) {
        ctx.fillStyle = muted;
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = ih > 48 ? 'top' : 'middle';
        ctx.fillText(lbl, ix + 12, ih > 48 ? iy + 10 : iy + ih / 2);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(ix + 12, ih > 48 ? iy + 12 : iy + ih / 2 - 3.5, Math.min(84, iw * 0.48), 7, 3.5);
        ctx.fill();
      }
    };

    const drawFormCard = (fx: number, fy: number, fw: number, fh: number, boxed = true) => {
      if (boxed) {
        ctx.fillStyle = isDark ? '#141416' : '#ffffff';
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(fx, fy, fw, fh, 12);
        ctx.fill();
        ctx.stroke();
      }
      const ip = boxed ? 18 : 0;
      const iw = fw - ip * 2;
      const gap = 10;
      let py = fy + ip;
      const halfW = (iw - gap) / 2;

      drawInput(fx + ip, py, halfW, 34);
      drawInput(fx + ip + halfW + gap, py, halfW, 34);
      py += 44;
      drawInput(fx + ip, py, iw, 34);
      py += 44;
      const msgH = Math.max(54, fh - ip * 2 - 44 * 2 - 48);
      drawInput(fx + ip, py, iw, msgH);
      py += msgH + 12;

      // Primary submit button
      const btnLbl = el.buttonText || '';
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(fx + ip, py, iw, 36, 9);
      ctx.fill();
      if (btnLbl) {
        ctx.fillStyle = contrastText(accent);
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btnLbl, fx + fw / 2, py + 18);
      } else {
        ctx.fillStyle = contrastText(accent);
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.roundRect(fx + fw / 2 - 38, py + 14.5, 76, 7, 3.5);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    const drawHeader = (hx: number, hy: number, align: 'left' | 'center', maxW: number) => {
      let cy = hy;
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = `700 ${align === 'center' ? 22 : 20}px Inter, system-ui, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, cy);
        cy += 30;
      } else {
        const hw = Math.min(maxW, align === 'center' ? 190 : 160);
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, cy + 2, hw, 18, 9);
        ctx.fill();
        cy += 28;
      }
      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, hx, cy);
        cy += 22;
      } else {
        const sw = Math.min(maxW, align === 'center' ? 220 : 180);
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? hx - sw / 2 : hx, cy, sw, 7.5, 3.75);
        ctx.fill();
        cy += 18;
      }
      return cy;
    };

    const infoItems = [
      { value: el.uiLabel || '' },
      { value: el.uiHint || '' },
      { value: el.uiSecondaryAction || '' },
    ];

    if (variant === 'centered') {
      const topEnd = drawHeader(x + w / 2, y + 26, 'center', w - pad * 2) + 12;
      const fw = Math.min(w - pad * 2, 430);
      const fh = Math.max(210, y + h - topEnd - 24);
      drawFormCard(x + (w - fw) / 2, topEnd, fw, fh, true);
    } else if (variant === 'cards') {
      const topEnd = drawHeader(x + w / 2, y + 24, 'center', w - pad * 2) + 12;
      const gap = 14;
      const cw = (w - pad * 2 - gap * 2) / 3;
      const ch = 66;
      infoItems.forEach((item, i) => {
        const cx = x + pad + i * (cw + gap);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cx, topEnd, cw, ch, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(cx + 22, topEnd + ch / 2, 11, 0, Math.PI * 2);
        ctx.fill();

        if (item.value) {
          ctx.fillStyle = fg;
          ctx.font = '500 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.value, cx + 42, topEnd + ch / 2);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(cx + 42, topEnd + ch / 2 - 9, Math.min(82, cw - 56), 7, 3.5);
          ctx.fill();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(cx + 42, topEnd + ch / 2 + 3, Math.min(62, cw - 56), 6, 3);
          ctx.fill();
        }
      });

      const fy = topEnd + ch + 16;
      const fw = w - pad * 2;
      const fh = Math.max(150, y + h - fy - 20);
      drawFormCard(x + pad, fy, fw, fh, true);
    } else if (variant === 'split-map') {
      const gap = 22;
      const leftW = Math.round((w - pad * 2 - gap) * 0.5);
      const rightW = w - pad * 2 - gap - leftW;
      const topEnd = drawHeader(x + pad, y + 26, 'left', leftW) + 8;
      drawFormCard(x + pad, topEnd, leftW, Math.max(190, y + h - topEnd - 24), false);

      // Map / Location panel on right
      const mx = x + pad + leftW + gap;
      const my = y + 24;
      const mh = h - 48;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(mx, my, rightW, mh, 12);
      ctx.clip();

      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(rightW / img.naturalWidth, mh / img.naturalHeight);
        ctx.drawImage(
          img,
          mx + (rightW - img.naturalWidth * scale) / 2,
          my + (mh - img.naturalHeight * scale) / 2,
          img.naturalWidth * scale,
          img.naturalHeight * scale
        );
      } else {
        ctx.fillStyle = skelSoft;
        ctx.fillRect(mx, my, rightW, mh);
        // Subtle road grid lines
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1.5;
        for (let g = 1; g < 5; g++) {
          ctx.beginPath();
          ctx.moveTo(mx + (rightW * g) / 5, my);
          ctx.lineTo(mx + (rightW * g) / 5, my + mh);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(mx, my + (mh * g) / 5);
          ctx.lineTo(mx + rightW, my + (mh * g) / 5);
          ctx.stroke();
        }
        // Location pin marker
        const pcx = mx + rightW / 2;
        const pcy = my + mh / 2;
        ctx.fillStyle = `${accent}26`;
        ctx.beginPath();
        ctx.arc(pcx, pcy, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(pcx, pcy, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pcx, pcy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx, my, rightW, mh, 12);
      ctx.stroke();
      ctx.restore();
    } else {
      // split (default): left contact info + right form card
      const gap = 26;
      const leftW = Math.round((w - pad * 2 - gap) * 0.42);
      const rightW = w - pad * 2 - gap - leftW;
      let cy = drawHeader(x + pad, y + 36, 'left', leftW) + 20;

      infoItems.forEach((item) => {
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, 32, 32, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x + pad + 16, cy + 16, 5, 0, Math.PI * 2);
        ctx.fill();

        if (item.value) {
          ctx.fillStyle = fg;
          ctx.font = '500 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.value, x + pad + 44, cy + 16);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pad + 44, cy + 12.5, Math.min(130, leftW - 56), 7, 3.5);
          ctx.fill();
        }
        cy += 48;
      });

      drawFormCard(x + pad + leftW + gap, y + 26, rightW, h - 52, true);
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-waitlist') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'centered';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    const drawEmailForm = (
      fx: number,
      fy: number,
      fw: number,
      fh: number,
      onBanner = false
    ) => {
      const btnLbl = el.buttonText || '';
      const bw = btnLbl ? Math.max(96, Math.min(130, fw * 0.34)) : Math.min(104, fw * 0.3);
      const gap = 8;
      const iw = Math.max(100, fw - bw - gap);

      ctx.fillStyle = onBanner ? 'rgba(255,255,255,0.16)' : skelSoft;
      ctx.strokeStyle = onBanner ? 'rgba(255,255,255,0.35)' : border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(fx, fy, iw, fh, 10);
      ctx.fill();
      ctx.stroke();

      if (el.uiHint) {
        ctx.fillStyle = onBanner ? 'rgba(255,255,255,0.88)' : muted;
        ctx.font = '400 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiHint, fx + 12, fy + fh / 2);
      } else {
        ctx.fillStyle = onBanner ? 'rgba(255,255,255,0.5)' : skel;
        ctx.beginPath();
        ctx.roundRect(fx + 12, fy + fh / 2 - 3.5, Math.min(106, iw - 24), 7, 3.5);
        ctx.fill();
      }

      const bBg = onBanner ? contrastText(accent) : accent;
      const bFg = onBanner ? (bBg === '#ffffff' ? '#09090b' : '#ffffff') : contrastText(accent);
      ctx.fillStyle = bBg;
      ctx.beginPath();
      ctx.roundRect(fx + iw + gap, fy, bw, fh, 10);
      ctx.fill();
      if (btnLbl) {
        ctx.fillStyle = bFg;
        ctx.font = '600 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btnLbl, fx + iw + gap + bw / 2, fy + fh / 2);
      } else {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.roundRect(fx + iw + gap + bw / 2 - 28, fy + fh / 2 - 3.5, 56, 7, 3.5);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const pad = Math.max(24, Math.round(w * 0.05));

    if (variant === 'banner') {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, isDark ? '#312e81' : '#4f46e5');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      const bFg = contrastText(accent);
      const midY = y + h / 2;
      if (el.text) {
        ctx.fillStyle = bFg;
        ctx.font = '700 20px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, x + pad, midY - 22);
      } else {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.roundRect(x + pad, midY - 20, Math.min(220, w * 0.36), 16, 8);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (el.body) {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.82;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, x + pad, midY + 6);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.roundRect(x + pad, midY + 8, Math.min(180, w * 0.3), 7, 3.5);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      const fw = Math.min(320, w * 0.44);
      drawEmailForm(x + w - pad - fw, midY - 19, fw, 38, true);
      ctx.restore();
      return true;
    }

    // Standard card background for centered, split, minimal
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    if (variant === 'minimal') {
      const midY = y + h / 2;
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '600 16px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text, x + pad, midY);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + pad, midY - 7, Math.min(190, w * 0.32), 14, 7);
        ctx.fill();
      }
      const fw = Math.min(320, w * 0.46);
      drawEmailForm(x + w - pad - fw, midY - 18, fw, 36, false);
    } else if (variant === 'split') {
      const leftW = Math.round((w - pad * 3) * 0.56);
      const midY = y + h / 2;
      let cy = midY - 62;
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, x + pad, cy);
        cy += 32;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, Math.min(220, leftW * 0.85), 18, 9);
        ctx.fill();
        cy += 28;
      }
      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, x + pad, cy);
        cy += 24;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, Math.min(200, leftW * 0.8), 7, 3.5);
        ctx.fill();
        cy += 22;
      }
      drawEmailForm(x + pad, cy + 4, leftW, 38, false);

      // Right visual preview card
      const mx = x + pad * 2 + leftW;
      const mw = w - pad * 3 - leftW;
      const my = y + 24;
      const mh = h - 48;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 12);
      ctx.clip();
      const img = el.imageUrl ? getCachedImg(el.imageUrl) : null;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = Math.max(mw / img.naturalWidth, mh / img.naturalHeight);
        ctx.drawImage(
          img,
          mx + (mw - img.naturalWidth * scale) / 2,
          my + (mh - img.naturalHeight * scale) / 2,
          img.naturalWidth * scale,
          img.naturalHeight * scale
        );
      } else {
        ctx.fillStyle = skelSoft;
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = border;
        ctx.strokeRect(mx + 16, my + 20, mw - 32, mh - 40);
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(mx + 28, my + 34, Math.min(84, mw - 56), 9, 4.5);
        ctx.fill();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(mx + 28, my + 52, Math.max(40, mw - 56), 7, 3.5);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(mx + 28, my + 66, Math.max(30, (mw - 56) * 0.72), 7, 3.5);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // centered (default): eyebrow pill, heading, subheading, inline email form, avatar proof
      const cx = x + w / 2;
      let cy = y + Math.max(24, h * 0.14);

      if (el.uiLabel) {
        ctx.fillStyle = `${accent}1a`;
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        const pw = ctx.measureText(el.uiLabel).width + 24;
        ctx.beginPath();
        ctx.roundRect(cx - pw / 2, cy, pw, 22, 11);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, cx, cy + 11);
      } else {
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(cx - 48, cy, 96, 20, 10);
        ctx.fill();
        ctx.stroke();
      }
      cy += 34;

      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 24px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, cx, cy);
        cy += 34;
      } else {
        const hw = Math.min(w - pad * 2, 280);
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - hw / 2, cy, hw, 20, 10);
        ctx.fill();
        cy += 32;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, cx, cy);
        cy += 28;
      } else {
        const sw = Math.min(w - pad * 2, 230);
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(cx - sw / 2, cy, sw, 8, 4);
        ctx.fill();
        cy += 24;
      }

      const fw = Math.min(w - pad * 2, 360);
      drawEmailForm(cx - fw / 2, cy, fw, 38, false);
      cy += 54;

      // Subtle avatar social-proof strip
      for (let a = 0; a < 3; a++) {
        ctx.fillStyle = a === 1 ? skelStrong : skel;
        ctx.beginPath();
        ctx.arc(cx - 56 + a * 12, cy + 8, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = surface;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - 18, cy + 4.5, 86, 7, 3.5);
      ctx.fill();
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-stats') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'bento';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const stats = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
        ];
    const dotColors = ['#a78bfa', '#38bdf8', '#10b981', '#fbbf24'];

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const pad = Math.max(22, Math.round(w * 0.04));

    const drawValue = (
      vx: number,
      vy: number,
      size: number,
      val?: string,
      align: 'left' | 'center' = 'left'
    ) => {
      if (val) {
        ctx.fillStyle = fg;
        ctx.font = `700 ${size}px Inter, system-ui, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(val, vx, vy);
      } else {
        const bw = Math.round(size * 2.4);
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? vx - bw / 2 : vx, vy + 2, bw, Math.round(size * 0.78), 6);
        ctx.fill();
      }
    };

    if (variant === 'carded') {
      const gap = 14;
      const count = 4;
      const cw = (w - pad * 2 - gap * (count - 1)) / count;
      const ch = h - pad * 2;
      for (let i = 0; i < count; i++) {
        const bx = x + pad + i * (cw + gap);
        const by = y + pad;
        const colAcc = dotColors[i % dotColors.length];

        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw, ch, 12);
        ctx.fill();
        ctx.stroke();

        // Top icon badge + trend pill
        ctx.fillStyle = `${colAcc}22`;
        ctx.beginPath();
        ctx.roundRect(bx + 14, by + 14, 28, 28, 8);
        ctx.fill();
        ctx.fillStyle = colAcc;
        ctx.beginPath();
        ctx.arc(bx + 28, by + 28, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `${colAcc}1f`;
        ctx.beginPath();
        ctx.roundRect(bx + cw - 52, by + 18, 38, 18, 9);
        ctx.fill();
        ctx.fillStyle = colAcc;
        ctx.beginPath();
        ctx.roundRect(bx + cw - 44, by + 24, 22, 6, 3);
        ctx.fill();

        // Big stat value + label
        drawValue(bx + 14, by + ch - 58, 26, stats[i]?.label, 'left');
        if (stats[i]?.description) {
          ctx.fillStyle = muted;
          ctx.font = '500 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(stats[i].description, bx + 14, by + ch - 24);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + 14, by + ch - 22, Math.min(82, cw - 28), 7, 3.5);
          ctx.fill();
        }
      }
    } else if (variant === 'strip') {
      const count = 4;
      const cw = (w - pad * 2) / count;
      const midY = y + h / 2;
      for (let i = 0; i < count; i++) {
        const sx = x + pad + i * cw;
        const cx = sx + cw / 2;
        if (i > 0) {
          ctx.strokeStyle = border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, y + 26);
          ctx.lineTo(sx, y + h - 26);
          ctx.stroke();
        }
        drawValue(cx, midY - 22, 28, stats[i]?.label, 'center');
        if (stats[i]?.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(stats[i].description, cx, midY + 14);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(cx - 38, midY + 16, 76, 7, 3.5);
          ctx.fill();
        }
      }
    } else if (variant === 'dot-matrix') {
      const gap = 14;
      const cw = (w - pad * 2 - gap) / 2;
      const ch = (h - pad * 2 - gap) / 2;
      for (let i = 0; i < 4; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = x + pad + col * (cw + gap);
        const by = y + pad + row * (ch + gap);
        const colAcc = dotColors[i % dotColors.length];

        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw, ch, 14);
        ctx.fill();
        ctx.stroke();

        // Top label + circular '↗' icon
        if (stats[i]?.description) {
          ctx.fillStyle = fg;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(stats[i].description, bx + 16, by + 16);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 16, by + 18, 78, 8, 4);
          ctx.fill();
        }
        ctx.fillStyle = isDark ? '#27272a' : '#ffffff';
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.arc(bx + cw - 24, by + 24, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = muted;
        ctx.font = '500 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↗', bx + cw - 24, by + 24);

        // Big value bottom-left
        drawValue(bx + 16, by + ch - 50, 26, stats[i]?.label, 'left');
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + 16, by + ch - 18, 64, 6.5, 3.25);
        ctx.fill();

        // Colored dot-matrix mini bar chart bottom-right
        const cols = 10;
        const dxStart = bx + cw - 16 - cols * 8;
        const dyBase = by + ch - 16;
        for (let cc = 0; cc < cols; cc++) {
          const bars = 2 + ((cc * 3 + i * 2) % 4);
          for (let bb = 0; bb < bars; bb++) {
            ctx.fillStyle = colAcc;
            ctx.globalAlpha = 0.45 + (bb / 5) * 0.55;
            ctx.beginPath();
            ctx.arc(dxStart + cc * 8, dyBase - bb * 7, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
    } else if (variant === 'sparklines') {
      const gap = 14;
      const cw = (w - pad * 2 - gap * 2) / 3;
      const ch = h - pad * 2;
      for (let i = 0; i < 3; i++) {
        const bx = x + pad + i * (cw + gap);
        const by = y + pad;
        const colAcc = dotColors[i % dotColors.length];

        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw, ch, 14);
        ctx.fill();
        ctx.stroke();

        // Title + 'Weekly ▾' pill
        if (stats[i]?.description) {
          ctx.fillStyle = fg;
          ctx.font = '600 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(stats[i].description, bx + 16, by + 18);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 16, by + 20, 62, 9, 4.5);
          ctx.fill();
        }
        ctx.fillStyle = surface;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(bx + cw - 68, by + 15, 52, 20, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + cw - 58, by + 22, 32, 6, 3);
        ctx.fill();

        // Big stat number
        drawValue(bx + 16, by + 54, 30, stats[i]?.label, 'left');

        // Smooth sparkline curve
        const cy1 = by + ch * 0.56;
        const cy2 = by + ch * 0.7;
        ctx.save();
        ctx.strokeStyle = colAcc;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (i === 0) {
          ctx.moveTo(bx + 16, cy2);
          ctx.lineTo(bx + cw * 0.42, cy1);
          ctx.lineTo(bx + cw - 24, cy1);
        } else if (i === 1) {
          ctx.moveTo(bx + 16, cy2);
          ctx.bezierCurveTo(bx + cw * 0.35, cy2, bx + cw * 0.42, cy1 - 8, bx + cw * 0.55, cy1 - 8);
          ctx.bezierCurveTo(bx + cw * 0.68, cy1 - 8, bx + cw * 0.78, cy2, bx + cw - 20, cy2);
        } else {
          ctx.moveTo(bx + 16, cy2 + 8);
          ctx.quadraticCurveTo(bx + cw * 0.58, cy2, bx + cw - 24, cy1 - 12);
        }
        ctx.stroke();
        // Glowing endpoint dot
        ctx.fillStyle = colAcc;
        ctx.beginPath();
        ctx.arc(i === 1 ? bx + cw * 0.55 : bx + cw - 24, i === 2 ? cy1 - 12 : i === 1 ? cy1 - 8 : cy1, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Bottom note skeleton + circular arrow button
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + 16, by + ch - 30, cw * 0.52, 6.5, 3.25);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(bx + 16, by + ch - 19, cw * 0.36, 6.5, 3.25);
        ctx.fill();
        ctx.fillStyle = colAcc;
        ctx.beginPath();
        ctx.arc(bx + cw - 26, by + ch - 24, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('→', bx + cw - 26, by + ch - 24);
      }
    } else {
      // bento (default, matching Image 1): left editorial + right 1-wide / 2-half KPI cards
      const gap = 16;
      const leftW = Math.round((w - pad * 2 - gap) * 0.42);
      const rightW = w - pad * 2 - gap - leftW;
      const rx = x + pad + leftW + gap;

      let cy = y + 32;
      if (el.uiLabel) {
        ctx.fillStyle = skelSoft;
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        const pw = ctx.measureText(el.uiLabel).width + 20;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, pw, 22, 11);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, x + pad + 10, cy + 11);
      } else {
        ctx.fillStyle = skelSoft;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, 94, 22, 11);
        ctx.fill();
      }
      cy += 36;

      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 24px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, x + pad, cy);
        cy += 34;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, Math.min(200, leftW - 20), 20, 10);
        ctx.fill();
        cy += 28;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, Math.min(150, leftW * 0.68), 20, 10);
        ctx.fill();
        cy += 32;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, x + pad, cy);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, Math.min(190, leftW - 24), 7, 3.5);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x + pad, cy + 12, Math.min(140, leftW * 0.62), 7, 3.5);
        ctx.fill();
      }

      // Bottom avatar proof strip on left column
      const ay = y + h - 46;
      for (let a = 0; a < 4; a++) {
        ctx.fillStyle = a % 2 === 0 ? skelStrong : skel;
        ctx.beginPath();
        ctx.arc(x + pad + 10 + a * 12, ay + 10, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = surface;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(x + pad + 64, ay + 6.5, 68, 7, 3.5);
      ctx.fill();

      // Right Bento KPI Cards (1 top wide + 2 bottom split)
      const topH = Math.round((h - pad * 2 - gap) * 0.5);
      const botH = h - pad * 2 - gap - topH;
      const halfW = (rightW - gap) / 2;

      const drawBentoStat = (bx: number, by: number, bw: number, bh: number, sIdx: number) => {
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(bx + 16, by + 16, 12, 12, 3);
        ctx.fill();
        if (stats[sIdx]?.description) {
          ctx.fillStyle = muted;
          ctx.font = '500 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(stats[sIdx].description, bx + 36, by + 22);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + 36, by + 18.5, Math.min(88, bw - 54), 7, 3.5);
          ctx.fill();
        }

        drawValue(bx + 16, by + bh - 56, 30, stats[sIdx]?.label, 'left');
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + 16, by + bh - 20, Math.min(130, bw - 36), 6.5, 3.25);
        ctx.fill();
      };

      drawBentoStat(rx, y + pad, rightW, topH, 0);
      drawBentoStat(rx, y + pad + topH + gap, halfW, botH, 1);
      drawBentoStat(rx + halfW + gap, y + pad + topH + gap, halfW, botH, 2);
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-team') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'grid';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const members = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
        ];

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const pad = Math.max(24, Math.round(w * 0.045));
    const cx = x + w / 2;

    const drawHeader = (hx: number, hy: number, align: 'left' | 'center', maxW: number) => {
      let cy = hy;
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = `700 ${align === 'center' ? 22 : 20}px Inter, system-ui, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, cy);
        cy += 30;
      } else {
        const hw = Math.min(maxW, align === 'center' ? 210 : 160);
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, cy + 2, hw, 18, 9);
        ctx.fill();
        cy += 28;
      }
      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, hx, cy);
        cy += 24;
      } else {
        const sw = Math.min(maxW, align === 'center' ? 230 : 170);
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(align === 'center' ? hx - sw / 2 : hx, cy, sw, 7.5, 3.75);
        ctx.fill();
        cy += 20;
      }
      return cy;
    };

    const drawSocialDots = (sx: number, sy: number, center = false) => {
      const startX = center ? sx - 16 : sx;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(startX + i * 16, sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (variant === 'list') {
      const topEnd = drawHeader(cx, y + 24, 'center', w - pad * 2) + 12;
      let ry = topEnd;
      const rh = 62;
      for (let i = 0; i < Math.min(4, members.length) && ry + rh <= y + h - 12; i++) {
        const m = members[i];
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + pad, ry + rh);
        ctx.lineTo(x + w - pad, ry + rh);
        ctx.stroke();

        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(x + pad + 22, ry + rh / 2, 18, 0, Math.PI * 2);
        ctx.fill();

        if (m.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(m.label, x + pad + 52, ry + 16);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pad + 52, ry + 18, 96, 9, 4.5);
          ctx.fill();
        }
        if (m.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(m.description, x + pad + 52, ry + 34);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(x + pad + 52, ry + 34, 72, 6.5, 3.25);
          ctx.fill();
        }
        drawSocialDots(x + w - pad - 42, ry + rh / 2, false);
        ry += rh;
      }
    } else if (variant === 'split') {
      const gap = 22;
      const leftW = Math.round((w - pad * 2 - gap) * 0.36);
      const rightW = w - pad * 2 - gap - leftW;
      const cy = drawHeader(x + pad, y + 36, 'left', leftW);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x + pad, cy + 12, 98, 32, 16);
      ctx.fill();

      // Right 2x2 compact member cards
      const rx = x + pad + leftW + gap;
      const cg = 12;
      const cw = (rightW - cg) / 2;
      const ch = (h - 56 - cg) / 2;
      for (let i = 0; i < 4; i++) {
        const m = members[i] || { label: '', description: '' };
        const bx = rx + (i % 2) * (cw + cg);
        const by = y + 28 + Math.floor(i / 2) * (ch + cg);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw, ch, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(bx + 28, by + ch / 2, 18, 0, Math.PI * 2);
        ctx.fill();
        if (m.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(m.label, bx + 54, by + ch / 2 - 12);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 54, by + ch / 2 - 10, Math.min(72, cw - 66), 8, 4);
          ctx.fill();
        }
        if (m.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(m.description, bx + 54, by + ch / 2 + 4);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + 54, by + ch / 2 + 4, Math.min(54, cw - 66), 6, 3);
          ctx.fill();
        }
      }
    } else if (variant === 'cards') {
      const topEnd = drawHeader(cx, y + 24, 'center', w - pad * 2) + 12;
      const gap = 14;
      const count = 4;
      const cw = (w - pad * 2 - gap * (count - 1)) / count;
      const ch = Math.max(150, y + h - topEnd - 24);
      for (let i = 0; i < count; i++) {
        const m = members[i] || { label: '', description: '' };
        const bx = x + pad + i * (cw + gap);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, topEnd, cw, ch, 12);
        ctx.fill();
        ctx.stroke();

        // Top photo area skeleton
        const imgH = Math.max(66, Math.round(ch * 0.56));
        ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.beginPath();
        ctx.roundRect(bx + 8, topEnd + 8, cw - 16, imgH - 8, 8);
        ctx.fill();

        const ty = topEnd + imgH + 10;
        if (m.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(m.label, bx + 12, ty);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 12, ty + 2, Math.min(76, cw - 24), 8, 4);
          ctx.fill();
        }
        if (m.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 10.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(m.description, bx + 12, ty + 18);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + 12, ty + 18, Math.min(58, cw - 24), 6, 3);
          ctx.fill();
        }
        drawSocialDots(bx + 16, topEnd + ch - 16, false);
      }
    } else {
      // grid (default): centered heading + 4 circular avatars with name, role, socials
      const topEnd = drawHeader(cx, y + 26, 'center', w - pad * 2) + 18;
      const count = 4;
      const cw = (w - pad * 2) / count;
      for (let i = 0; i < count; i++) {
        const m = members[i] || { label: '', description: '' };
        const mcx = x + pad + i * cw + cw / 2;
        const avR = Math.min(34, Math.max(22, cw * 0.22));
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(mcx, topEnd + avR, avR, 0, Math.PI * 2);
        ctx.fill();

        const ty = topEnd + avR * 2 + 14;
        if (m.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(m.label, mcx, ty);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(mcx - 36, ty + 2, 72, 8.5, 4.25);
          ctx.fill();
        }
        if (m.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(m.description, mcx, ty + 18);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(mcx - 28, ty + 18, 56, 6, 3);
          ctx.fill();
        }
        drawSocialDots(mcx, ty + 38, true);
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-blog') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'featured';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const posts = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
        ];

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const pad = Math.max(22, Math.round(w * 0.04));

    const drawHeader = (hx: number, hy: number, align: 'left' | 'center') => {
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, hy);
        return hy + 34;
      }
      const hw = align === 'center' ? 180 : 140;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, hy + 2, hw, 18, 9);
      ctx.fill();
      return hy + 32;
    };

    const drawPostCard = (
      bx: number,
      by: number,
      bw: number,
      bh: number,
      post?: { label: string; description: string }
    ) => {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      const imgH = Math.max(58, Math.round(bh * 0.46));
      ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
      ctx.beginPath();
      ctx.roundRect(bx + 8, by + 8, bw - 16, imgH - 8, 8);
      ctx.fill();

      const ty = by + imgH + 10;
      // Category pill
      ctx.fillStyle = `${accent}22`;
      ctx.beginPath();
      ctx.roundRect(bx + 12, ty, 44, 13, 6.5);
      ctx.fill();

      if (post?.label) {
        ctx.fillStyle = fg;
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(post.label.slice(0, 26), bx + 12, ty + 20);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(bx + 12, ty + 20, Math.min(130, bw - 24), 8.5, 4.25);
        ctx.fill();
      }
      if (post?.description) {
        ctx.fillStyle = muted;
        ctx.font = '400 10.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(post.description.slice(0, 34), bx + 12, ty + 35);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + 12, ty + 36, Math.max(30, bw - 32), 6, 3);
        ctx.fill();
      }
    };

    if (variant === 'minimal') {
      const topEnd = drawHeader(x + pad, y + 24, 'left') + 8;
      let ry = topEnd;
      const rh = 46;
      for (let i = 0; i < Math.min(5, posts.length) && ry + rh <= y + h - 12; i++) {
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + pad, ry + rh);
        ctx.lineTo(x + w - pad, ry + rh);
        ctx.stroke();

        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad, ry + 19.5, 58, 7, 3.5);
        ctx.fill();
        if (posts[i]?.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(posts[i].label, x + pad + 82, ry + rh / 2);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pad + 82, ry + 18.5, Math.min(260, w - pad * 2 - 180), 9, 4.5);
          ctx.fill();
        }
        ctx.fillStyle = `${accent}22`;
        ctx.beginPath();
        ctx.roundRect(x + w - pad - 56, ry + 14, 56, 18, 9);
        ctx.fill();
        ry += rh;
      }
    } else if (variant === 'list') {
      const topEnd = drawHeader(x + pad, y + 22, 'left') + 8;
      let ry = topEnd;
      const rh = 86;
      for (let i = 0; i < Math.min(3, posts.length) && ry + rh <= y + h - 14; i++) {
        const p = posts[i];
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + pad, ry + rh);
        ctx.lineTo(x + w - pad, ry + rh);
        ctx.stroke();

        ctx.fillStyle = `${accent}22`;
        ctx.beginPath();
        ctx.roundRect(x + pad, ry + 14, 50, 14, 7);
        ctx.fill();
        if (p?.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 13.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(p.label, x + pad, ry + 34);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pad, ry + 36, Math.min(260, w - pad * 2 - 140), 11, 5.5);
          ctx.fill();
        }
        if (p?.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(p.description, x + pad, ry + 56);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(x + pad, ry + 56, Math.min(220, w - pad * 2 - 160), 7, 3.5);
          ctx.fill();
        }

        // Thumbnail on right
        ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.beginPath();
        ctx.roundRect(x + w - pad - 104, ry + 12, 104, rh - 24, 9);
        ctx.fill();
        ry += rh;
      }
    } else if (variant === 'split') {
      // Left editorial column (heading, description, View All pill, ← → arrows) + 2 side-by-side cards right
      const gap = 22;
      const leftW = Math.round((w - pad * 2 - gap) * 0.32);
      const rightW = w - pad * 2 - gap - leftW;
      let cy = y + 34;

      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, x + pad, cy);
        cy += 34;
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, Math.min(168, leftW - 16), 18, 9);
        ctx.fill();
        cy += 30;
      }

      if (el.body) {
        ctx.fillStyle = muted;
        ctx.font = '400 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.body, x + pad, cy);
        cy += 32;
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, Math.max(60, leftW - 20), 6.5, 3.25);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x + pad, cy + 12, Math.max(40, leftW * 0.72), 6.5, 3.25);
        ctx.fill();
        cy += 34;
      }

      // View All outline pill
      ctx.fillStyle = surface;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x + pad, cy, 92, 32, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.buttonText || 'View All', x + pad + 46, cy + 16);

      // Carousel arrows bottom-left
      const ay = y + h - 42;
      [0, 1].forEach((idx) => {
        const ax = x + pad + 14 + idx * 36;
        ctx.fillStyle = idx === 1 ? accent : surface;
        ctx.strokeStyle = idx === 1 ? accent : border;
        ctx.beginPath();
        ctx.arc(ax, ay, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = idx === 1 ? contrastText(accent) : muted;
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(idx === 0 ? '←' : '→', ax, ay);
      });

      // Right 2 side-by-side post cards
      const cg = 14;
      const cw = (rightW - cg) / 2;
      const rx = x + pad + leftW + gap;
      const ch = h - 52;
      for (let i = 0; i < 2; i++) {
        const p = posts[i];
        const bx = rx + i * (cw + cg);
        const by = y + 26;
        const imgH = Math.max(88, Math.round(ch * 0.48));
        ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.beginPath();
        ctx.roundRect(bx, by, cw, imgH, 12);
        ctx.fill();

        const ty = by + imgH + 14;
        if (p?.label) {
          ctx.fillStyle = i === 0 ? accent : fg;
          ctx.font = '700 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(p.label.slice(0, 28), bx, ty);
        } else {
          ctx.fillStyle = i === 0 ? accent : skelStrong;
          ctx.globalAlpha = i === 0 ? 0.75 : 1;
          ctx.beginPath();
          ctx.roundRect(bx, ty + 2, cw * 0.88, 10, 5);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(bx, ty + 16, cw * 0.62, 10, 5);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (p?.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(p.description.slice(0, 34), bx, ty + 36);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx, ty + 36, cw * 0.92, 6.5, 3.25);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(bx, ty + 48, cw * 0.72, 6.5, 3.25);
          ctx.fill();
        }
        ctx.fillStyle = accent;
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Read more →', bx, by + ch - 20);
      }
    } else if (variant === 'bento') {
      // Bento asymmetric blog grid: 1 tall card left + 2 stacked horizontal cards right
      const topEnd = drawHeader(x + pad, y + 22, 'left') + 10;
      const gap = 14;
      const availW = w - pad * 2;
      const availH = Math.max(180, y + h - topEnd - 24);
      const leftW = Math.round((availW - gap) * 0.5);
      const rightW = availW - gap - leftW;

      // Left tall hero article card
      drawPostCard(x + pad, topEnd, leftW, availH, posts[0]);

      // Right 2 stacked cards
      const rh = (availH - gap) / 2;
      const rx = x + pad + leftW + gap;
      for (let i = 0; i < 2; i++) {
        const p = posts[i + 1];
        const by = topEnd + i * (rh + gap);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(rx, by, rightW, rh, 12);
        ctx.fill();
        ctx.stroke();

        const thumbW = Math.max(76, Math.round(rightW * 0.36));
        ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.beginPath();
        ctx.roundRect(rx + 8, by + 8, thumbW, rh - 16, 8);
        ctx.fill();

        const tx = rx + thumbW + 18;
        const tw = rightW - thumbW - 28;
        ctx.fillStyle = `${accent}22`;
        ctx.beginPath();
        ctx.roundRect(tx, by + 16, 44, 13, 6.5);
        ctx.fill();
        if (p?.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(p.label.slice(0, 24), tx, by + 36);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(tx, by + 38, Math.max(36, tw * 0.85), 8.5, 4.25);
          ctx.fill();
        }
        if (p?.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 10.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(p.description.slice(0, 30), tx, by + 54);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(tx, by + 54, Math.max(28, tw * 0.68), 6, 3);
          ctx.fill();
        }
      }
    } else if (variant === 'grid') {
      const topEnd = drawHeader(x + w / 2, y + 24, 'center') + 12;
      const gap = 14;
      const cw = (w - pad * 2 - gap * 2) / 3;
      const ch = Math.max(150, y + h - topEnd - 24);
      for (let i = 0; i < 3; i++) {
        drawPostCard(x + pad + i * (cw + gap), topEnd, cw, ch, posts[i]);
      }
    } else {
      // featured (default): large horizontal featured post on top + 3-col grid below
      const topEnd = drawHeader(x + pad, y + 22, 'left') + 8;
      const featH = Math.max(120, Math.round((y + h - topEnd - 38) * 0.48));
      const fw = w - pad * 2;
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x + pad, topEnd, fw, featH, 14);
      ctx.fill();
      ctx.stroke();

      const imgW = Math.round(fw * 0.46);
      ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
      ctx.beginPath();
      ctx.roundRect(x + pad + 10, topEnd + 10, imgW - 10, featH - 20, 10);
      ctx.fill();

      const tx = x + pad + imgW + 22;
      const tw = fw - imgW - 36;
      ctx.fillStyle = `${accent}24`;
      ctx.beginPath();
      ctx.roundRect(tx, topEnd + 22, 62, 18, 9);
      ctx.fill();
      if (posts[0]?.label) {
        ctx.fillStyle = fg;
        ctx.font = '700 18px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(posts[0].label, tx, topEnd + 48);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(tx, topEnd + 50, Math.min(200, tw), 15, 7.5);
        ctx.fill();
      }
      if (posts[0]?.description) {
        ctx.fillStyle = muted;
        ctx.font = '400 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(posts[0].description, tx, topEnd + 78);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(tx, topEnd + 76, Math.max(60, tw * 0.9), 7, 3.5);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(tx, topEnd + 89, Math.max(40, tw * 0.65), 7, 3.5);
        ctx.fill();
      }

      // 3-column article grid below
      const gy = topEnd + featH + 14;
      const gh = Math.max(120, y + h - gy - 20);
      const gap = 14;
      const cw = (fw - gap * 2) / 3;
      for (let i = 0; i < 3; i++) {
        drawPostCard(x + pad + i * (cw + gap), gy, cw, gh, posts[i + 1]);
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-integrations') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'grid';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const shelfIcons = (el.uiSecondaryAction || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const drawAppIcon = (ix: number, iy: number, sz: number, idx: number) => {
      const slug = shelfIcons[idx];
      if (slug) {
        const entry = findIcon(slug);
        if (entry && (entry.svgBody || entry.svgPath)) {
          const vb = entry.viewBox || '0 0 24 24';
          const col = entry.category === 'iconoir' ? fg : entry.color;
          const svg = entry.svgBody
            ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" style="color:${col}">${entry.svgBody}</svg>`
            : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="${col}"><path d="${entry.svgPath}"/></svg>`;
          const img = getCachedImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
          if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, ix, iy, sz, sz);
          }
          return entry.label;
        }
      }
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(ix + 2, iy + 2, sz - 4, sz - 4, 6);
      ctx.fill();
      return '';
    };

    const pad = Math.max(22, Math.round(w * 0.04));
    const drawHeader = (hx: number, hy: number, align: 'left' | 'center') => {
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, hy);
        return hy + 32;
      }
      const hw = align === 'center' ? 190 : 150;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, hy + 2, hw, 18, 9);
      ctx.fill();
      return hy + 30;
    };

    if (variant === 'orbit') {
      const topEnd = drawHeader(x + w / 2, y + 24, 'center');
      const ocx = x + w / 2;
      const ocy = topEnd + (y + h - topEnd) / 2 - 4;
      const rad = Math.min(w * 0.3, (y + h - topEnd) * 0.36);

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(ocx, ocy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Center hub mark
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(ocx - 24, ocy - 24, 48, 48, 14);
      ctx.fill();
      drawShelfIcon(ocx - 13, ocy - 13, 26, contrastText(accent));

      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 - Math.PI / 2;
        const nx = ocx + Math.cos(ang) * rad;
        const ny = ocy + Math.sin(ang) * rad;
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(nx - 20, ny - 20, 40, 40, 11);
        ctx.fill();
        ctx.stroke();
        drawAppIcon(nx - 11, ny - 11, 22, i);
      }
    } else if (variant === 'list') {
      const topEnd = drawHeader(x + pad, y + 22, 'left') + 8;
      let ry = topEnd;
      const rh = 56;
      const count = Math.max(4, shelfIcons.length);
      for (let i = 0; i < count && ry + rh <= y + h - 12; i++) {
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + pad, ry + rh);
        ctx.lineTo(x + w - pad, ry + rh);
        ctx.stroke();

        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(x + pad, ry + 11, 34, 34, 9);
        ctx.fill();
        ctx.stroke();
        const label = drawAppIcon(x + pad + 7, ry + 18, 20, i);

        if (label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(label, x + pad + 46, ry + 14);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pad + 46, ry + 15, 84, 8.5, 4.25);
          ctx.fill();
        }
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad + 46, ry + 31, Math.min(200, w - pad * 2 - 170), 6.5, 3.25);
        ctx.fill();

        ctx.fillStyle = i === 0 ? accent : skelSoft;
        ctx.strokeStyle = i === 0 ? accent : border;
        ctx.beginPath();
        ctx.roundRect(x + w - pad - 74, ry + 15, 74, 26, 13);
        ctx.fill();
        ctx.stroke();
        ry += rh;
      }
    } else if (variant === 'featured') {
      const topEnd = drawHeader(x + pad, y + 22, 'left');
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(x + w - pad - 180, y + 20, 180, 30, 8);
      ctx.fill();
      ctx.stroke();

      const gap = 12;
      const cols = 4;
      const rows = 2;
      const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
      const ch = (y + h - topEnd - 30 - gap) / rows;
      for (let i = 0; i < cols * rows; i++) {
        const bx = x + pad + (i % cols) * (cw + gap);
        const by = topEnd + 10 + Math.floor(i / cols) * (ch + gap);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw, ch, 12);
        ctx.fill();
        ctx.stroke();

        const label = drawAppIcon(bx + cw / 2 - 14, by + ch / 2 - 22, 28, i);
        if (label) {
          ctx.fillStyle = fg;
          ctx.font = '600 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(label.slice(0, 14), bx + cw / 2, by + ch / 2 + 12);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + cw / 2 - 24, by + ch / 2 + 14, 48, 6.5, 3.25);
          ctx.fill();
        }
      }
    } else {
      // grid (default): 3x2 app cards with icon, toggle pill, name, description
      const topEnd = drawHeader(x + w / 2, y + 24, 'center') + 12;
      const gap = 14;
      const cols = 3;
      const rows = 2;
      const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
      const ch = Math.max(96, (y + h - topEnd - 24 - gap) / rows);
      for (let i = 0; i < cols * rows; i++) {
        const bx = x + pad + (i % cols) * (cw + gap);
        const by = topEnd + Math.floor(i / cols) * (ch + gap);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw, ch, 12);
        ctx.fill();
        ctx.stroke();

        const label = drawAppIcon(bx + 14, by + 14, 24, i);
        // Mini connect toggle pill top-right
        const on = i % 3 === 0;
        ctx.fillStyle = on ? accent : skelStrong;
        ctx.beginPath();
        ctx.roundRect(bx + cw - 42, by + 18, 28, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(on ? bx + cw - 22 : bx + cw - 34, by + 26, 5.5, 0, Math.PI * 2);
        ctx.fill();

        if (label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(label.slice(0, 18), bx + 14, by + 48);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 14, by + 50, Math.min(82, cw - 28), 8.5, 4.25);
          ctx.fill();
        }
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + 14, by + 66, Math.max(40, cw - 28), 6.5, 3.25);
        ctx.fill();
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-compare') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'pricing';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const colNames = (el.uiHint || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const rows = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
        ];

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const pad = Math.max(22, Math.round(w * 0.04));
    const drawHeader = (hx: number, hy: number, align: 'left' | 'center') => {
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 20px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, hy);
        return hy + 34;
      }
      const hw = align === 'center' ? 190 : 150;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, hy + 2, hw, 16, 8);
      ctx.fill();
      return hy + 32;
    };

    const drawCheck = (cx: number, cy: number, on: boolean, color: string) => {
      ctx.fillStyle = on ? `${color}22` : skelSoft;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = on ? color : muted;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (on) {
        ctx.moveTo(cx - 3.5, cy);
        ctx.lineTo(cx - 1, cy + 2.8);
        ctx.lineTo(cx + 4, cy - 3);
      } else {
        ctx.moveTo(cx - 3.5, cy);
        ctx.lineTo(cx + 3.5, cy);
      }
      ctx.stroke();
    };

    if (variant === 'versus') {
      const topEnd = drawHeader(x + w / 2, y + 24, 'center') + 10;
      const gap = 16;
      const cw = (w - pad * 2 - gap) / 2;
      const ch = Math.max(180, y + h - topEnd - 24);
      [0, 1].forEach((side) => {
        const bx = x + pad + side * (cw + gap);
        const isUs = side === 1;
        ctx.fillStyle = isUs ? (isDark ? '#18181f' : '#ffffff') : skelSoft;
        ctx.strokeStyle = isUs ? accent : border;
        ctx.lineWidth = isUs ? 1.5 : 1;
        ctx.beginPath();
        ctx.roundRect(bx, topEnd, cw, ch, 14);
        ctx.fill();
        ctx.stroke();

        const title = colNames[side] || '';
        if (title) {
          ctx.fillStyle = isUs ? accent : fg;
          ctx.font = '700 14px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(title, bx + 18, topEnd + 18);
        } else {
          ctx.fillStyle = isUs ? accent : skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 18, topEnd + 20, 88, 11, 5.5);
          ctx.fill();
        }

        let ry = topEnd + 50;
        for (let i = 0; i < Math.min(5, rows.length) && ry + 26 < topEnd + ch - 12; i++) {
          drawCheck(bx + 26, ry + 8, isUs, isUs ? accent : muted);
          if (rows[i]?.label) {
            ctx.fillStyle = fg;
            ctx.font = '500 11.5px Inter, system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(rows[i].label, bx + 44, ry + 8);
          } else {
            ctx.fillStyle = isUs ? skelStrong : skel;
            ctx.beginPath();
            ctx.roundRect(bx + 44, ry + 4.5, Math.min(160, cw - 68), 7, 3.5);
            ctx.fill();
          }
          ry += 32;
        }
      });
    } else if (variant === 'spec') {
      const topEnd = drawHeader(x + pad, y + 22, 'left') + 6;
      const tw = w - pad * 2;
      const rh = 38;
      ctx.fillStyle = skelSoft;
      ctx.beginPath();
      ctx.roundRect(x + pad, topEnd, tw, 30, 8);
      ctx.fill();
      let ry = topEnd + 36;
      for (let i = 0; i < Math.min(6, rows.length) && ry + rh <= y + h - 12; i++) {
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + pad, ry + rh);
        ctx.lineTo(x + w - pad, ry + rh);
        ctx.stroke();

        if (rows[i]?.label) {
          ctx.fillStyle = fg;
          ctx.font = '500 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(rows[i].label, x + pad + 12, ry + rh / 2);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pad + 12, ry + rh / 2 - 4, 118, 8, 4);
          ctx.fill();
        }
        if (rows[i]?.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(rows[i].description, x + pad + tw * 0.48, ry + rh / 2);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(x + pad + tw * 0.48, ry + rh / 2 - 3.5, Math.min(180, tw * 0.4), 7, 3.5);
          ctx.fill();
        }
        ry += rh;
      }
    } else {
      // pricing matrix OR checkgrid (3 plan columns)
      const topEnd = drawHeader(x + w / 2, y + 22, 'center') + 10;
      const tw = w - pad * 2;
      const labelW = Math.round(tw * 0.4);
      const colW = (tw - labelW) / 3;
      const isMatrix = variant === 'pricing';

      // Highlight middle column
      if (isMatrix) {
        const hx = x + pad + labelW + colW;
        ctx.fillStyle = `${accent}10`;
        ctx.strokeStyle = `${accent}44`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(hx, topEnd, colW, y + h - topEnd - 18, 12);
        ctx.fill();
        ctx.stroke();
      }

      // Column headers
      for (let c = 0; c < 3; c++) {
        const cx = x + pad + labelW + c * colW + colW / 2;
        if (colNames[c]) {
          ctx.fillStyle = c === 1 ? accent : fg;
          ctx.font = '700 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(colNames[c], cx, topEnd + 20);
        } else {
          ctx.fillStyle = c === 1 ? accent : skelStrong;
          ctx.beginPath();
          ctx.roundRect(cx - 28, topEnd + 15.5, 56, 9, 4.5);
          ctx.fill();
        }
      }

      let ry = topEnd + 42;
      const rh = 38;
      const bottomLimit = isMatrix ? y + h - 62 : y + h - 18;
      for (let i = 0; i < Math.min(6, rows.length) && ry + rh <= bottomLimit; i++) {
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + pad, ry);
        ctx.lineTo(x + w - pad, ry);
        ctx.stroke();

        if (rows[i]?.label) {
          ctx.fillStyle = fg;
          ctx.font = '500 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(rows[i].label, x + pad + 8, ry + rh / 2);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(x + pad + 8, ry + rh / 2 - 3.5, Math.min(140, labelW - 24), 7, 3.5);
          ctx.fill();
        }

        for (let c = 0; c < 3; c++) {
          const ccx = x + pad + labelW + c * colW + colW / 2;
          const on = c === 2 || (c === 1 && i < 4) || (c === 0 && i < 2);
          drawCheck(ccx, ry + rh / 2, on, c === 1 ? accent : '#10b981');
        }
        ry += rh;
      }

      // Bottom CTA pills on matrix variant
      if (isMatrix) {
        for (let c = 0; c < 3; c++) {
          const cx = x + pad + labelW + c * colW + colW / 2;
          const bw = Math.min(92, colW - 24);
          ctx.fillStyle = c === 1 ? accent : skelSoft;
          ctx.strokeStyle = c === 1 ? accent : border;
          ctx.beginPath();
          ctx.roundRect(cx - bw / 2, y + h - 52, bw, 28, 14);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-announcement') {
    const variant = el.uiVariant || 'banner';
    const r = variant === 'pill' ? h / 2 : el.borderRadius ?? 10;
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const midY = y + h / 2;
    const msg = el.text || '';
    const cta = el.buttonText || '';
    const badge = el.uiBadgeText || 'NEW';

    if (variant === 'banner' || variant === 'countdown') {
      const bFg = contrastText(accent);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, w, h);

      if (variant === 'countdown') {
        if (msg) {
          ctx.fillStyle = bFg;
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(msg, x + 20, midY);
        } else {
          ctx.fillStyle = bFg;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.roundRect(x + 20, midY - 4, Math.min(180, w * 0.28), 8, 4);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Countdown chip boxes centered
        const cx = x + w / 2 - 48;
        ['04', '18', '32'].forEach((num, i) => {
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.roundRect(cx + i * 34, midY - 11, 26, 22, 5);
          ctx.fill();
          ctx.fillStyle = bFg;
          ctx.font = '700 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(num, cx + i * 34 + 13, midY);
        });

        const bw = cta ? Math.max(78, ctx.measureText(cta).width + 24) : 82;
        ctx.fillStyle = bFg;
        ctx.beginPath();
        ctx.roundRect(x + w - bw - 18, midY - 13, bw, 26, 13);
        ctx.fill();
        if (cta) {
          ctx.fillStyle = bFg === '#ffffff' ? '#09090b' : '#ffffff';
          ctx.font = '600 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cta, x + w - bw / 2 - 18, midY);
        }
      } else {
        // banner: centered message + inline CTA + close ×
        const textW = msg ? ctx.measureText(msg).width : 170;
        const startX = x + w / 2 - (textW + (cta ? 86 : 0)) / 2;
        if (msg) {
          ctx.fillStyle = bFg;
          ctx.font = '500 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(msg, startX, midY);
        } else {
          ctx.fillStyle = bFg;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.roundRect(startX, midY - 4, 170, 8, 4);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (cta) {
          ctx.fillStyle = bFg;
          ctx.font = '700 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${cta} →`, startX + textW + 16, midY);
        }
        ctx.fillStyle = bFg;
        ctx.globalAlpha = 0.75;
        ctx.font = '400 16px Inter, system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', x + w - 16, midY);
        ctx.globalAlpha = 1;
      }
    } else {
      // pill or minimal
      ctx.fillStyle = el.fill !== 'transparent' ? el.fill : skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      ctx.stroke();

      if (variant === 'pill') {
        ctx.fillStyle = accent;
        ctx.font = '700 9.5px Inter, system-ui, sans-serif';
        const pw = Math.max(40, ctx.measureText(badge).width + 16);
        ctx.beginPath();
        ctx.roundRect(x + 8, midY - 10, pw, 20, 10);
        ctx.fill();
        ctx.fillStyle = contrastText(accent);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badge, x + 8 + pw / 2, midY);

        if (msg) {
          ctx.fillStyle = fg;
          ctx.font = '500 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(msg, x + pw + 18, midY);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pw + 18, midY - 3.5, Math.min(200, w - pw - 96), 7, 3.5);
          ctx.fill();
        }
        ctx.fillStyle = muted;
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('→', x + w - 16, midY);
      } else {
        // minimal
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x + 18, midY, 4, 0, Math.PI * 2);
        ctx.fill();
        if (msg) {
          ctx.fillStyle = fg;
          ctx.font = '500 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(msg, x + 32, midY);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(x + 32, midY - 3.5, Math.min(240, w - 150), 7, 3.5);
          ctx.fill();
        }
        const bw = cta ? Math.max(70, ctx.measureText(cta).width + 22) : 68;
        ctx.fillStyle = surface;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(x + w - bw - 12, midY - 12, bw, 24, 6);
        ctx.fill();
        ctx.stroke();
        if (cta) {
          ctx.fillStyle = fg;
          ctx.font = '600 10.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(cta, x + w - bw / 2 - 12, midY);
        }
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-settings') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'sidebar';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const tabs = (el.uiHint || 'Profile, Account, Billing, Notifications, Security')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const activeIdx = el.uiSelectedIndex ?? 0;

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const drawToggle = (tx: number, ty: number, on: boolean) => {
      ctx.fillStyle = on ? accent : skelStrong;
      ctx.beginPath();
      ctx.roundRect(tx, ty, 32, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(on ? tx + 23 : tx + 9, ty + 9, 6.5, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawFormBody = (fx: number, fy: number, fw: number, fh: number) => {
      // Section heading
      ctx.fillStyle = fg;
      ctx.font = '700 16px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(tabs[activeIdx] || 'Settings', fx, fy);

      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(fx, fy + 24, Math.min(200, fw * 0.6), 6.5, 3.25);
      ctx.fill();

      // Avatar row
      let py = fy + 48;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(fx + 20, py + 20, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(fx + 52, py + 8, 84, 24, 6);
      ctx.fill();
      ctx.stroke();
      py += 58;

      // Two-column input skeletons
      const gap = 12;
      const halfW = (fw - gap) / 2;
      [0, 1].forEach((c) => {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(fx + c * (halfW + gap), py, 56, 7, 3.5);
        ctx.fill();
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(fx + c * (halfW + gap), py + 14, halfW, 32, 7);
        ctx.fill();
        ctx.stroke();
      });
      py += 62;

      // Full-width input
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(fx, py, 72, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(fx, py + 14, fw, 32, 7);
      ctx.fill();
      ctx.stroke();
      py += 64;

      // Toggle rows
      if (py + 56 < fy + fh - 44) {
        [true, false].forEach((on, idx) => {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(fx, py + 4, 110, 7.5, 3.75);
          ctx.fill();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(fx, py + 16, Math.min(180, fw - 60), 6, 3);
          ctx.fill();
          drawToggle(fx + fw - 34, py + 4, on);
          py += idx === 0 ? 36 : 30;
        });
      }

      // Save CTA button bottom-right
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(fx + fw - 96, fy + fh - 34, 96, 32, 8);
      ctx.fill();
      ctx.fillStyle = contrastText(accent);
      ctx.font = '600 11.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.buttonText || 'Save changes', fx + fw - 48, fy + fh - 18);
    };

    if (variant === 'tabs') {
      const pad = 24;
      ctx.fillStyle = fg;
      ctx.font = '700 18px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(el.text || 'Settings', x + pad, y + 20);

      // Horizontal tab strip
      let tx = x + pad;
      const ty = y + 54;
      ctx.font = '500 11.5px Inter, system-ui, sans-serif';
      tabs.forEach((tab, i) => {
        const tw = ctx.measureText(tab).width;
        const active = i === activeIdx;
        ctx.fillStyle = active ? fg : muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(tab, tx, ty);
        if (active) {
          ctx.fillStyle = accent;
          ctx.fillRect(tx, ty + 20, tw, 2);
        }
        tx += tw + 20;
      });
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + pad, ty + 22);
      ctx.lineTo(x + w - pad, ty + 22);
      ctx.stroke();

      drawFormBody(x + pad, ty + 38, w - pad * 2, h - 110);
    } else if (variant === 'cards') {
      const pad = 22;
      let cy = y + 20;
      ctx.fillStyle = fg;
      ctx.font = '700 18px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(el.text || 'Settings', x + pad, cy);
      cy += 34;

      const cardDefs = [
        { h: 108, danger: false },
        { h: 96, danger: false },
        { h: 74, danger: true },
      ];
      cardDefs.forEach((def, idx) => {
        if (cy + def.h > y + h - 14) return;
        ctx.fillStyle = def.danger ? 'rgba(239,68,68,0.06)' : skelSoft;
        ctx.strokeStyle = def.danger ? '#ef4444' : border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + pad, cy, w - pad * 2, def.h, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = def.danger ? '#ef4444' : skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + pad + 16, cy + 16, 88, 9, 4.5);
        ctx.fill();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad + 16, cy + 32, Math.min(240, w - pad * 2 - 140), 6.5, 3.25);
        ctx.fill();

        if (idx === 1) {
          drawToggle(x + w - pad - 48, cy + 28, true);
          drawToggle(x + w - pad - 48, cy + 56, false);
        } else {
          ctx.fillStyle = def.danger ? '#ef4444' : accent;
          ctx.beginPath();
          ctx.roundRect(x + w - pad - 96, cy + def.h - 38, 80, 26, 7);
          ctx.fill();
        }
        cy += def.h + 12;
      });
    } else if (variant === 'minimal') {
      const pad = 26;
      let ry = y + 24;
      const rh = 64;
      for (let i = 0; i < 4 && ry + rh <= y + h - 14; i++) {
        ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + pad, ry + rh);
        ctx.lineTo(x + w - pad, ry + rh);
        ctx.stroke();

        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + pad, ry + 18, 98, 9, 4.5);
        ctx.fill();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + pad, ry + 34, 150, 6.5, 3.25);
        ctx.fill();

        if (i % 2 === 1) {
          drawToggle(x + w - pad - 34, ry + 23, i === 1);
        } else {
          ctx.fillStyle = skelSoft;
          ctx.strokeStyle = border;
          ctx.beginPath();
          ctx.roundRect(x + w - pad - 200, ry + 17, 200, 30, 7);
          ctx.fill();
          ctx.stroke();
        }
        ry += rh;
      }
    } else {
      // sidebar (default): left nav rail + right form panel
      const navW = Math.min(180, Math.round(w * 0.28));
      ctx.fillStyle = isDark ? '#121215' : '#f4f4f5';
      ctx.fillRect(x, y, navW, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + navW, y);
      ctx.lineTo(x + navW, y + h);
      ctx.stroke();

      ctx.fillStyle = fg;
      ctx.font = '700 14px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(el.text || 'Settings', x + 18, y + 20);

      let ny = y + 54;
      tabs.forEach((tab, i) => {
        const active = i === activeIdx;
        if (active) {
          ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
          ctx.beginPath();
          ctx.roundRect(x + 10, ny - 5, navW - 20, 28, 7);
          ctx.fill();
        }
        ctx.fillStyle = active ? fg : muted;
        ctx.font = `${active ? '600' : '500'} 11.5px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(tab, x + 20, ny + 2);
        ny += 32;
      });

      drawFormBody(x + navW + 24, y + 22, w - navW - 48, h - 44);
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-chatbot') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'welcome';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const drawComposer = (cx: number, cy: number, cw: number, ch: number) => {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 12);
      ctx.fill();
      ctx.stroke();

      if (el.uiHint) {
        ctx.fillStyle = muted;
        ctx.font = '400 11.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(el.uiHint, cx + 14, cy + 12);
      } else {
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(cx + 14, cy + 14, Math.min(140, cw - 60), 7.5, 3.75);
        ctx.fill();
      }

      // Bottom action pills + send button inside composer
      ctx.fillStyle = `${accent}1e`;
      ctx.beginPath();
      ctx.roundRect(cx + 12, cy + ch - 30, 86, 20, 10);
      ctx.fill();
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx + 106, cy + ch - 27, 16, 14, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(cx + 128, cy + ch - 27, 16, 14, 4);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx + cw - 20, cy + ch - 20, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = contrastText(accent);
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('↑', cx + cw - 20, cy + ch - 20);
    };

    const drawSidebar = (sw: number) => {
      ctx.fillStyle = isDark ? '#121215' : '#f8fafc';
      ctx.fillRect(x, y, sw, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + sw, y);
      ctx.lineTo(x + sw, y + h);
      ctx.stroke();

      // Brand header
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x + 14, y + 14, 22, 22, 6);
      ctx.fill();
      if (el.uiLabel) {
        ctx.fillStyle = fg;
        ctx.font = '700 12.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.uiLabel, x + 44, y + 25);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(x + 44, y + 21, 58, 8, 4);
        ctx.fill();
      }

      // "+ New chat" solid button
      ctx.fillStyle = isDark ? '#f4f4f5' : '#18181b';
      ctx.beginPath();
      ctx.roundRect(x + 14, y + 48, sw - 28, 30, 8);
      ctx.fill();
      ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+ New chat', x + sw / 2, y + 63);

      // Search input skeleton
      ctx.fillStyle = surface;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(x + 14, y + 88, sw - 28, 26, 7);
      ctx.fill();
      ctx.stroke();

      // History rows
      let ry = y + 130;
      for (let i = 0; i < 6 && ry < y + h - 90; i++) {
        if (i === 0 || i === 3) {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + 14, ry, 42, 6, 3);
          ctx.fill();
          ry += 16;
        }
        ctx.fillStyle = i === 1 ? skelStrong : skel;
        ctx.beginPath();
        ctx.roundRect(x + 14, ry, (sw - 34) * (i % 2 === 0 ? 0.85 : 0.65), 6.5, 3.25);
        ctx.fill();
        ry += 20;
      }

      // Bottom user profile or upgrade card
      if (variant === 'thread') {
        ctx.fillStyle = `${accent}14`;
        ctx.strokeStyle = `${accent}44`;
        ctx.beginPath();
        ctx.roundRect(x + 12, y + h - 76, sw - 24, 62, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(x + 22, y + h - 34, sw - 44, 14, 7);
        ctx.fill();
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.arc(x + 26, y + h - 26, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(x + 44, y + h - 30, sw - 64, 7, 3.5);
        ctx.fill();
      }
    };

    if (variant === 'widget') {
      // Compact floating assistant drawer card
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, w, 54);
      ctx.fillStyle = contrastText(accent);
      ctx.font = '700 13px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.uiLabel || 'AI Assistant', x + 18, y + 27);

      // Alternating chat bubbles
      let by = y + 74;
      [false, true, false].forEach((isUser, idx) => {
        const bw = Math.min(w - 64, idx === 2 ? w * 0.72 : w * 0.62);
        const bh = idx === 2 ? 52 : 36;
        const bx = isUser ? x + w - 16 - bw : x + 16;
        ctx.fillStyle = isUser ? accent : skelSoft;
        ctx.strokeStyle = isUser ? accent : border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isUser ? contrastText(accent) : skelStrong;
        ctx.globalAlpha = isUser ? 0.65 : 0.85;
        ctx.beginPath();
        ctx.roundRect(bx + 12, by + 13, bw - 28, 7, 3.5);
        ctx.fill();
        if (bh > 40) {
          ctx.beginPath();
          ctx.roundRect(bx + 12, by + 27, (bw - 28) * 0.65, 7, 3.5);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        by += bh + 12;
      });

      drawComposer(x + 14, y + h - 78, w - 28, 64);
    } else if (variant === 'minimal') {
      // Single-pane centered prompt composer
      const cx = x + w / 2;
      const midY = y + h * 0.34;
      const grad = ctx.createRadialGradient(cx, midY - 46, 4, cx, midY - 46, 30);
      grad.addColorStop(0, `${accent}dd`);
      grad.addColorStop(1, `${accent}18`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, midY - 46, 26, 0, Math.PI * 2);
      ctx.fill();

      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, cx, midY);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - 120, midY + 2, 240, 18, 9);
        ctx.fill();
      }

      const cw = Math.min(w - 80, 480);
      drawComposer(cx - cw / 2, midY + 46, cw, 78);

      // 3 compact suggestion chips below composer
      const chipW = 112;
      const cg = 10;
      const sx = cx - (chipW * 3 + cg * 2) / 2;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(sx + i * (chipW + cg), midY + 140, chipW, 26, 13);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(sx + i * (chipW + cg) + 18, midY + 149.5, chipW - 36, 7, 3.5);
        ctx.fill();
      }
    } else if (variant === 'thread') {
      // Image 2: ChatCore active conversation thread + embedded code block
      const sw = Math.min(185, Math.round(w * 0.25));
      drawSidebar(sw);

      const mx = x + sw;
      const mw = w - sw;
      // Top header bar
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx, y + 44);
      ctx.lineTo(x + w, y + 44);
      ctx.stroke();
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(mx + 20, y + 18, 120, 8, 4);
      ctx.fill();
      ctx.fillStyle = isDark ? '#f4f4f5' : '#18181b';
      ctx.beginPath();
      ctx.roundRect(x + w - 76, y + 11, 58, 22, 6);
      ctx.fill();

      // User message bubble right
      const ubw = Math.min(mw - 80, 260);
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(x + w - 28 - ubw - 28, y + 66, ubw, 42, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(x + w - 34, y + 80, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(x + w - 46 - ubw, y + 79, ubw - 28, 7, 3.5);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x + w - 46 - ubw, y + 92, (ubw - 28) * 0.72, 7, 3.5);
      ctx.fill();

      // AI response card left with embedded code block skeleton
      const rx = mx + 24;
      const rw = mw - 56;
      const ry = y + 124;
      const rh = Math.max(140, h - 224);
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(rx + 14, ry + 14, 22, 22, 6);
      ctx.fill();
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(rx + 46, ry + 18, Math.min(180, rw - 66), 8, 4);
      ctx.fill();
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(rx + 46, ry + 32, Math.min(260, rw - 66), 6.5, 3.25);
      ctx.fill();

      // Embedded code panel
      if (rh > 100) {
        const cbY = ry + 50;
        const cbH = Math.max(46, rh - 66);
        ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(rx + 14, cbY, rw - 28, cbH, 8);
        ctx.fill();
        ctx.stroke();
        // Code lines
        for (let l = 0; l < 4 && cbY + 18 + l * 14 < cbY + cbH - 8; l++) {
          ctx.fillStyle = l === 1 ? `${accent}66` : skel;
          ctx.beginPath();
          ctx.roundRect(rx + 26, cbY + 16 + l * 14, (rw - 68) * (l % 2 === 0 ? 0.65 : 0.45), 6, 3);
          ctx.fill();
        }
      }

      drawComposer(mx + 24, y + h - 84, mw - 48, 68);
    } else {
      // welcome (default, matching Image 1 — Cortex style)
      const sw = Math.min(185, Math.round(w * 0.25));
      drawSidebar(sw);

      const mx = x + sw;
      const mw = w - sw;
      const cx = mx + mw / 2;

      // Top bar (model pill left, action pills right)
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(mx + 20, y + 14, 92, 26, 13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isDark ? '#f4f4f5' : '#18181b';
      ctx.beginPath();
      ctx.roundRect(x + w - 78, y + 14, 62, 26, 7);
      ctx.fill();
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(x + w - 156, y + 14, 70, 26, 7);
      ctx.fill();
      ctx.stroke();

      // Soft glowing orb
      const orbY = y + Math.max(88, h * 0.22);
      const grad = ctx.createRadialGradient(cx, orbY, 4, cx, orbY, 34);
      grad.addColorStop(0, `${accent}ee`);
      grad.addColorStop(0.55, `${accent}44`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, orbY, 34, 0, Math.PI * 2);
      ctx.fill();

      // Greeting heading
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 20px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, cx, orbY + 42);
      } else {
        ctx.fillStyle = `${accent}55`;
        ctx.beginPath();
        ctx.roundRect(cx - 56, orbY + 38, 112, 12, 6);
        ctx.fill();
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - 110, orbY + 56, 220, 16, 8);
        ctx.fill();
      }

      // Central prompt composer
      const cw = Math.min(mw - 64, 420);
      const compY = orbY + 86;
      drawComposer(cx - cw / 2, compY, cw, 78);

      // 3 quick-prompt cards below composer
      const qy = compY + 94;
      const qh = Math.min(78, y + h - qy - 20);
      if (qh > 46) {
        const gap = 10;
        const qw = (cw - gap * 2) / 3;
        for (let i = 0; i < 3; i++) {
          const bx = cx - cw / 2 + i * (qw + gap);
          ctx.fillStyle = skelSoft;
          ctx.strokeStyle = border;
          ctx.beginPath();
          ctx.roundRect(bx, qy, qw, qh, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 12, qy + 12, 14, 14, 4);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(bx + 12, qy + 34, Math.max(30, qw - 28), 7, 3.5);
          ctx.fill();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + 12, qy + 47, Math.max(24, (qw - 28) * 0.72), 6, 3);
          ctx.fill();
        }
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-steps') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'horizontal';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';
    const steps = el.uiOptions?.length
      ? el.uiOptions
      : [
          { label: '', description: '' },
          { label: '', description: '' },
          { label: '', description: '' },
        ];

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const pad = Math.max(24, Math.round(w * 0.045));
    const drawHeader = (hx: number, hy: number, align: 'left' | 'center') => {
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        ctx.fillText(el.text, hx, hy);
        return hy + 34;
      }
      const hw = align === 'center' ? 200 : 160;
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(align === 'center' ? hx - hw / 2 : hx, hy + 2, hw, 18, 9);
      ctx.fill();
      return hy + 32;
    };

    const drawStepBadge = (bx: number, by: number, num: number) => {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = contrastText(accent);
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), bx, by);
    };

    if (variant === 'vertical') {
      const topEnd = drawHeader(x + pad, y + 24, 'left') + 12;
      const stepH = Math.max(58, (y + h - topEnd - 24) / Math.min(4, steps.length));
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + pad + 14, topEnd + 18);
      ctx.lineTo(x + pad + 14, topEnd + stepH * (Math.min(4, steps.length) - 1) + 18);
      ctx.stroke();

      steps.slice(0, 4).forEach((s, i) => {
        const sy = topEnd + i * stepH;
        drawStepBadge(x + pad + 14, sy + 18, i + 1);
        if (s.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(s.label, x + pad + 42, sy + 8);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(x + pad + 42, sy + 10, 140, 9, 4.5);
          ctx.fill();
        }
        if (s.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(s.description, x + pad + 42, sy + 28);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(x + pad + 42, sy + 28, Math.min(340, w - pad * 2 - 64), 7, 3.5);
          ctx.fill();
        }
      });
    } else if (variant === 'split') {
      const gap = 24;
      const leftW = Math.round((w - pad * 2 - gap) * 0.38);
      const rightW = w - pad * 2 - gap - leftW;
      const cy = drawHeader(x + pad, y + 36, 'left');
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(x + pad, cy + 4, Math.max(60, leftW - 24), 7, 3.5);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x + pad, cy + 18, Math.max(40, leftW * 0.65), 7, 3.5);
      ctx.fill();

      const rx = x + pad + leftW + gap;
      const sh = (h - 56 - 20) / 3;
      steps.slice(0, 3).forEach((s, i) => {
        const sy = y + 28 + i * (sh + 10);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(rx, sy, rightW, sh, 12);
        ctx.fill();
        ctx.stroke();
        drawStepBadge(rx + 26, sy + sh / 2, i + 1);
        if (s.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 12.5px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(s.label, rx + 50, sy + sh / 2 - 12);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(rx + 50, sy + sh / 2 - 10, 110, 8.5, 4.25);
          ctx.fill();
        }
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(rx + 50, sy + sh / 2 + 4, Math.max(50, rightW - 72), 6.5, 3.25);
        ctx.fill();
      });
    } else if (variant === 'bento') {
      const topEnd = drawHeader(x + w / 2, y + 22, 'center') + 10;
      const gap = 14;
      const fw = w - pad * 2;
      const topH = Math.round((y + h - topEnd - 24 - gap) * 0.48);
      const botH = y + h - topEnd - 24 - gap - topH;
      const halfW = (fw - gap) / 2;

      const drawCard = (bx: number, by: number, bw: number, bh: number, i: number) => {
        const s = steps[i] || { label: '', description: '' };
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();
        drawStepBadge(bx + 26, by + 26, i + 1);
        if (s.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(s.label, bx + 50, by + 18);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 50, by + 21, 108, 9, 4.5);
          ctx.fill();
        }
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(bx + 18, by + 56, Math.max(40, bw - 40), 7, 3.5);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(bx + 18, by + 70, Math.max(30, (bw - 40) * 0.72), 7, 3.5);
        ctx.fill();
      };
      drawCard(x + pad, topEnd, fw, topH, 0);
      drawCard(x + pad, topEnd + topH + gap, halfW, botH, 1);
      drawCard(x + pad + halfW + gap, topEnd + topH + gap, halfW, botH, 2);
    } else {
      // horizontal (default): 3 step cards connected by dashed line
      const topEnd = drawHeader(x + w / 2, y + 26, 'center') + 18;
      const gap = 20;
      const cw = (w - pad * 2 - gap * 2) / 3;
      const ch = Math.max(130, y + h - topEnd - 24);

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + pad + cw / 2, topEnd + 28);
      ctx.lineTo(x + w - pad - cw / 2, topEnd + 28);
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < 3; i++) {
        const s = steps[i] || { label: '', description: '' };
        const bx = x + pad + i * (cw + gap);
        const cx = bx + cw / 2;
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, topEnd, cw, ch, 14);
        ctx.fill();
        ctx.stroke();

        drawStepBadge(cx, topEnd + 28, i + 1);
        if (s.label) {
          ctx.fillStyle = fg;
          ctx.font = '600 13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(s.label, cx, topEnd + 58);
        } else {
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(cx - 46, topEnd + 60, 92, 9, 4.5);
          ctx.fill();
        }
        if (s.description) {
          ctx.fillStyle = muted;
          ctx.font = '400 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(s.description.slice(0, 34), cx, topEnd + 80);
        } else {
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(cx - cw * 0.36, topEnd + 82, cw * 0.72, 6.5, 3.25);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(cx - cw * 0.25, topEnd + 94, cw * 0.5, 6.5, 3.25);
          ctx.fill();
        }
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-dashboard') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || 'analytics';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();

    const drawTopBar = (tx: number, tw: number) => {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx, y + 44);
      ctx.lineTo(tx + tw, y + 44);
      ctx.stroke();
      if (el.text) {
        ctx.fillStyle = fg;
        ctx.font = '700 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text, tx + 18, y + 22);
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(tx + 18, y + 17.5, 96, 9, 4.5);
        ctx.fill();
      }
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.beginPath();
      ctx.roundRect(tx + tw - 178, y + 10, 128, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.arc(tx + tw - 26, y + 22, 11, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawChart = (cx: number, cy: number, cw: number, ch: number) => {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 10);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const pts = [0.72, 0.56, 0.62, 0.36, 0.48, 0.25, 0.32];
      pts.forEach((p, i) => {
        const px = cx + 16 + ((cw - 32) * i) / (pts.length - 1);
        const py = cy + 20 + (ch - 36) * p;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };

    const drawTable = (tx: number, ty: number, tw: number, th: number) => {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tw, th, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
      ctx.fillRect(tx + 1, ty + 1, tw - 2, 26);

      const rows = Math.floor((th - 34) / 28);
      for (let i = 0; i < rows; i++) {
        const ry = ty + 36 + i * 28;
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(tx + 14, ry, Math.min(96, tw * 0.24), 6.5, 3.25);
        ctx.fill();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(tx + tw * 0.36, ry, Math.min(110, tw * 0.24), 6.5, 3.25);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? `${accent}33` : skelStrong;
        ctx.beginPath();
        ctx.roundRect(tx + tw - 66, ry - 3, 50, 13, 6.5);
        ctx.fill();
      }
    };

    if (variant === 'kanban') {
      drawTopBar(x, w);
      const pad = 16;
      const gap = 12;
      const cw = (w - pad * 2 - gap * 2) / 3;
      const cy = y + 60;
      const ch = h - 76;
      for (let c = 0; c < 3; c++) {
        const bx = x + pad + c * (cw + gap);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(bx, cy, cw, ch, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(bx + 12, cy + 12, 62, 8, 4);
        ctx.fill();
        for (let t = 0; t < (c === 1 ? 2 : 3); t++) {
          const ty = cy + 32 + t * 76;
          if (ty + 66 > cy + ch - 8) break;
          ctx.fillStyle = surface;
          ctx.strokeStyle = border;
          ctx.beginPath();
          ctx.roundRect(bx + 10, ty, cw - 20, 66, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 20, ty + 14, cw - 52, 7.5, 3.75);
          ctx.fill();
          ctx.fillStyle = skel;
          ctx.beginPath();
          ctx.roundRect(bx + 20, ty + 28, (cw - 52) * 0.65, 6, 3);
          ctx.fill();
          ctx.fillStyle = t === 0 ? `${accent}44` : skelStrong;
          ctx.beginPath();
          ctx.roundRect(bx + 20, ty + 44, 38, 12, 6);
          ctx.fill();
        }
      }
    } else if (variant === 'table') {
      drawTopBar(x, w);
      drawTable(x + 18, y + 60, w - 36, h - 78);
    } else {
      // analytics (with left rail) or executive (full-width top bar)
      const sw = variant === 'analytics' ? Math.min(138, Math.round(w * 0.2)) : 0;
      if (sw > 0) {
        ctx.fillStyle = isDark ? '#121215' : '#f8fafc';
        ctx.fillRect(x, y, sw, h);
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + sw, y);
        ctx.lineTo(x + sw, y + h);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(x + 14, y + 14, 18, 18, 5);
        ctx.fill();
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i === 0 ? skelStrong : skel;
          ctx.beginPath();
          ctx.roundRect(x + 14, y + 54 + i * 26, sw - 32, 8, 4);
          ctx.fill();
        }
      }

      const mx = x + sw;
      const mw = w - sw;
      drawTopBar(mx, mw);

      // KPI row
      const pad = 16;
      const gap = 12;
      const kCount = variant === 'executive' ? 3 : 4;
      const kw = (mw - pad * 2 - gap * (kCount - 1)) / kCount;
      const ky = y + 58;
      const kh = 68;
      for (let i = 0; i < kCount; i++) {
        const kx = mx + pad + i * (kw + gap);
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(kx, ky, kw, kh, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = skel;
        ctx.beginPath();
        ctx.roundRect(kx + 12, ky + 14, Math.min(54, kw - 24), 6, 3);
        ctx.fill();
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(kx + 12, ky + 30, Math.min(72, kw - 24), 16, 5);
        ctx.fill();
      }

      const bodyY = ky + kh + 14;
      const bodyH = Math.max(110, y + h - bodyY - 16);
      if (variant === 'executive') {
        const halfW = (mw - pad * 2 - gap) / 2;
        drawChart(mx + pad, bodyY, halfW, bodyH);
        drawTable(mx + pad + halfW + gap, bodyY, halfW, bodyH);
      } else {
        const ch = Math.round((bodyH - gap) * 0.56);
        drawChart(mx + pad, bodyY, mw - pad * 2, ch);
        drawTable(mx + pad, bodyY + ch + gap, mw - pad * 2, bodyH - ch - gap);
      }
    }

    ctx.restore();
    return true;
  }

  if (el.type === 'ui-empty') {
    const r = el.borderRadius ?? 16;
    const variant = el.uiVariant || '404';
    const skel = isDark ? '#27272a' : '#e4e4e7';
    const skelStrong = isDark ? '#3f3f46' : '#d4d4d8';
    const skelSoft = isDark ? '#1c1c20' : '#f4f4f5';

    ctx.save();
    ctx.fillStyle = el.fill !== 'transparent' ? el.fill : surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();

    const cx = x + w / 2;
    let cy = y + h * 0.24;

    if (variant === '404') {
      ctx.fillStyle = accent;
      ctx.font = `800 ${Math.min(72, Math.round(h * 0.24))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.uiLabel || '404', cx, cy - 16);
      cy += Math.min(78, Math.round(h * 0.26));
    } else if (variant === 'maintenance') {
      ctx.fillStyle = `${accent}1e`;
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx - 10, cy + 6, 20, 20, 5);
      ctx.fill();
      cy += 64;
    } else {
      ctx.fillStyle = skelSoft;
      ctx.strokeStyle = border;
      ctx.setLineDash(variant === 'empty' ? [4, 4] : []);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy + 18, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      if (variant === 'search') {
        ctx.strokeStyle = muted;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 2, cy + 16, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 4, cy + 22);
        ctx.lineTo(cx + 10, cy + 28);
        ctx.stroke();
      } else {
        ctx.fillStyle = skelStrong;
        ctx.beginPath();
        ctx.roundRect(cx - 9, cy + 9, 18, 18, 5);
        ctx.fill();
      }
      cy += 64;
    }

    // Heading
    if (el.text) {
      ctx.fillStyle = fg;
      ctx.font = '700 20px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.text, cx, cy);
      cy += 30;
    } else {
      ctx.fillStyle = skelStrong;
      ctx.beginPath();
      ctx.roundRect(cx - 96, cy, 192, 16, 8);
      ctx.fill();
      cy += 28;
    }

    // Subheading
    if (el.body) {
      ctx.fillStyle = muted;
      ctx.font = '400 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(el.body, cx, cy);
      cy += 28;
    } else {
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - 110, cy, 220, 7, 3.5);
      ctx.fill();
      cy += 24;
    }

    if (variant === 'maintenance') {
      // Progress bar skeleton
      const pw = Math.min(240, w - 80);
      ctx.fillStyle = skel;
      ctx.beginPath();
      ctx.roundRect(cx - pw / 2, cy, pw, 8, 4);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx - pw / 2, cy, pw * 0.68, 8, 4);
      ctx.fill();
    } else if (variant === 'search') {
      // Suggested quick pills
      const cw = 74;
      const gap = 8;
      const sx = cx - (cw * 3 + gap * 2) / 2;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = skelSoft;
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.roundRect(sx + i * (cw + gap), cy, cw, 24, 12);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // CTA button
      const btn = el.buttonText || '';
      const bw = btn ? Math.max(108, ctx.measureText(btn).width + 32) : 112;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, cy, bw, 34, 17);
      ctx.fill();
      if (btn) {
        ctx.fillStyle = contrastText(accent);
        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(btn, cx, cy + 17);
      }
    }

    ctx.restore();
    return true;
  }

  return false;
}
