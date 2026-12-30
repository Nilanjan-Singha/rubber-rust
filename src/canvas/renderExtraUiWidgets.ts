import type { CanvasElement } from '../types/rubber';

export const EXTRA_UI_WIDGET_TYPES = new Set<string>([
  'ui-table',
  'ui-breadcrumbs',
  'ui-pagination',
  'ui-tabs',
  'ui-toast',
  'ui-upload',
  'ui-calendar',
  'ui-arch-card',
  'ui-erm-table',
  'ui-seq-actor',
  'ui-swimlane',
  'ui-adr-card',
  'ui-api-card',
  'ui-legend',
  'ui-flow-node',
  'ui-section-box',
  'ui-mini-node',
]);

function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  maxLines: number
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lineH, maxW));
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
}

export function renderExtraUiWidget(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  isDark: boolean,
  drawShelfIcon?: (ix: number, iy: number, size: number, colorOverride?: string) => boolean
): boolean {
  const { x, y, width: w, height: h } = el;
  const r = el.borderRadius ?? 8;
  const accent = el.stroke && el.stroke !== '#52525b' && el.stroke !== '#a1a1aa' && el.stroke !== '#d4d4d8'
    ? el.stroke
    : '#3b82f6';
  const surface = isDark ? '#18181b' : '#ffffff';
  const surfaceAlt = isDark ? '#111113' : '#f8fafc';
  const border = isDark ? '#27272a' : '#e2e8f0';
  const borderStrong = isDark ? '#3f3f46' : '#cbd5e1';
  const textMain = isDark ? '#f4f4f5' : '#0f172a';
  const textSub = isDark ? '#a1a1aa' : '#475569';
  const textMuted = isDark ? '#71717a' : '#94a3b8';

  ctx.save();
  ctx.textBaseline = 'middle';

  // ── Data Table ──
  if (el.type === 'ui-table') {
    const rawCols = (el.uiLabel || 'Name,Role,Status,Updated')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cols = rawCols.length ? rawCols : ['Name', 'Role', 'Status', 'Updated'];
    const rawRows = (el.body || 'Alex Rivera,Designer,Active,2m ago\nSam Chen,Engineer,Review,1h ago\nMaya Patel,PM,Active,3h ago\nJordan Lee,Lead,Paused,1d ago')
      .split('\n')
      .map((line) => line.split(',').map((c) => c.trim()))
      .filter((cells) => cells.some(Boolean));

    const headerH = Math.min(38, h * 0.24);
    const bodyH = Math.max(0, h - headerH);
    const rowCount = Math.max(1, rawRows.length);
    const rowH = bodyH / rowCount;
    const colW = w / cols.length;

    // Outer card
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = el.strokeWidth || 1;
    ctx.stroke();

    ctx.save();
    roundRect(ctx, x, y, w, h, r);
    ctx.clip();

    // Header bar
    ctx.fillStyle = surfaceAlt;
    ctx.fillRect(x, y, w, headerH);
    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.moveTo(x, y + headerH);
    ctx.lineTo(x + w, y + headerH);
    ctx.stroke();

    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = textSub;
    ctx.textAlign = 'left';
    cols.forEach((col, ci) => {
      ctx.fillText(col, x + ci * colW + 12, y + headerH / 2, colW - 20);
    });

    // Rows
    const zebra = el.uiVariant !== 'clean';
    rawRows.forEach((cells, ri) => {
      const ry = y + headerH + ri * rowH;
      if (zebra && ri % 2 === 1) {
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(15,23,42,0.025)';
        ctx.fillRect(x, ry, w, rowH);
      }
      if (ri > 0) {
        ctx.strokeStyle = border;
        ctx.beginPath();
        ctx.moveTo(x, ry);
        ctx.lineTo(x + w, ry);
        ctx.stroke();
      }
      cells.slice(0, cols.length).forEach((val, ci) => {
        const cx = x + ci * colW + 12;
        const cy = ry + rowH / 2;
        // Status pill styling for common status strings
        const lower = val.toLowerCase();
        if (lower === 'active' || lower === 'done' || lower === 'paid') {
          roundRect(ctx, cx, cy - 10, Math.min(colW - 20, Math.max(46, val.length * 7 + 16)), 20, 10);
          ctx.fillStyle = isDark ? 'rgba(16,185,129,0.16)' : '#d1fae5';
          ctx.fill();
          ctx.font = '600 10.5px Inter, system-ui, sans-serif';
          ctx.fillStyle = isDark ? '#34d399' : '#047857';
          ctx.fillText(val, cx + 9, cy);
        } else if (lower === 'review' || lower === 'pending') {
          roundRect(ctx, cx, cy - 10, Math.min(colW - 20, Math.max(46, val.length * 7 + 16)), 20, 10);
          ctx.fillStyle = isDark ? 'rgba(245,158,11,0.16)' : '#fef3c7';
          ctx.fill();
          ctx.font = '600 10.5px Inter, system-ui, sans-serif';
          ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
          ctx.fillText(val, cx + 9, cy);
        } else if (lower === 'paused' || lower === 'failed' || lower === 'blocked') {
          roundRect(ctx, cx, cy - 10, Math.min(colW - 20, Math.max(46, val.length * 7 + 16)), 20, 10);
          ctx.fillStyle = isDark ? 'rgba(239,68,68,0.16)' : '#fee2e2';
          ctx.fill();
          ctx.font = '600 10.5px Inter, system-ui, sans-serif';
          ctx.fillStyle = isDark ? '#f87171' : '#b91c1c';
          ctx.fillText(val, cx + 9, cy);
        } else {
          ctx.font = ci === 0 ? '500 12px Inter, system-ui, sans-serif' : '400 11.5px Inter, system-ui, sans-serif';
          ctx.fillStyle = ci === 0 ? textMain : textSub;
          ctx.fillText(val, cx, cy, colW - 20);
        }
      });
    });

    ctx.restore();
    ctx.restore();
    return true;
  }

  // ── Breadcrumbs ──
  if (el.type === 'ui-breadcrumbs') {
    const items = (el.text || 'Home,Projects,Rubber,Settings')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sep = el.uiVariant === 'slash' ? '/' : '›';
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    let cx = x + 6;
    const cy = y + h / 2;
    items.forEach((item, idx) => {
      const isLast = idx === items.length - 1;
      ctx.font = isLast ? '600 12px Inter, system-ui, sans-serif' : '500 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = isLast ? textMain : textSub;
      ctx.fillText(item, cx, cy);
      cx += ctx.measureText(item).width;
      if (!isLast) {
        cx += 8;
        ctx.fillStyle = textMuted;
        ctx.fillText(sep, cx, cy);
        cx += ctx.measureText(sep).width + 8;
      }
    });
    ctx.restore();
    return true;
  }

  // ── Pagination ──
  if (el.type === 'ui-pagination') {
    const total = Math.max(3, Math.min(9, el.uiCodeDigits ?? 5));
    const active = Math.max(1, Math.min(total, (el.uiSelectedIndex ?? 1) + 1));
    const btnSize = Math.min(34, h - 4);
    const gap = 6;
    const count = total + 2; // Prev + pages + Next
    const totalW = count * btnSize + (count - 1) * gap;
    let cx = x + (w - totalW) / 2;
    const cy = y + (h - btnSize) / 2;
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';

    for (let i = 0; i < count; i++) {
      const isPrev = i === 0;
      const isNext = i === count - 1;
      const pageNum = i;
      const isActive = !isPrev && !isNext && pageNum === active;

      roundRect(ctx, cx, cy, btnSize, btnSize, Math.min(r, 8));
      ctx.fillStyle = isActive ? accent : surface;
      ctx.fill();
      ctx.strokeStyle = isActive ? accent : border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = isActive ? '#ffffff' : isPrev || isNext ? textSub : textMain;
      ctx.fillText(isPrev ? '‹' : isNext ? '›' : String(pageNum), cx + btnSize / 2, cy + btnSize / 2);
      cx += btnSize + gap;
    }
    ctx.restore();
    return true;
  }

  // ── Tabs ──
  if (el.type === 'ui-tabs') {
    const tabs = (el.text || 'Overview,Analytics,Members,Billing')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const active = Math.max(0, Math.min(tabs.length - 1, el.uiSelectedIndex ?? 0));
    const variant = el.uiVariant || 'underline';

    if (variant === 'segmented' || variant === 'pill') {
      roundRect(ctx, x, y, w, h, variant === 'pill' ? h / 2 : r);
      ctx.fillStyle = isDark ? '#18181b' : '#f1f5f9';
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      const pad = 4;
      const tabW = (w - pad * 2) / Math.max(1, tabs.length);
      tabs.forEach((label, i) => {
        const tx = x + pad + i * tabW;
        if (i === active) {
          roundRect(ctx, tx, y + pad, tabW, h - pad * 2, variant === 'pill' ? (h - pad * 2) / 2 : Math.max(4, r - 2));
          ctx.fillStyle = isDark ? '#27272a' : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = borderStrong;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
        ctx.font = i === active ? '600 12px Inter, system-ui, sans-serif' : '500 12px Inter, system-ui, sans-serif';
        ctx.fillStyle = i === active ? textMain : textSub;
        ctx.textAlign = 'center';
        ctx.fillText(label, tx + tabW / 2, y + h / 2, tabW - 10);
      });
    } else {
      // underline
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.stroke();

      let tx = x + 4;
      ctx.textAlign = 'left';
      tabs.forEach((label, i) => {
        ctx.font = i === active ? '600 12.5px Inter, system-ui, sans-serif' : '500 12.5px Inter, system-ui, sans-serif';
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = i === active ? accent : textSub;
        ctx.fillText(label, tx + 8, y + h / 2);
        if (i === active) {
          ctx.fillStyle = accent;
          ctx.fillRect(tx, y + h - 2.5, tw + 16, 2.5);
        }
        tx += tw + 28;
      });
    }
    ctx.restore();
    return true;
  }

  // ── Toast / Notification ──
  if (el.type === 'ui-toast') {
    const kind = el.uiVariant || 'info';
    const dotColor =
      kind === 'success' ? '#10b981' : kind === 'warning' ? '#f59e0b' : kind === 'error' ? '#ef4444' : '#3b82f6';
    const iconGlyph = kind === 'success' ? '✓' : kind === 'warning' ? '!' : kind === 'error' ? '×' : 'i';

    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, x, y, w, h, Math.max(8, r));
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Accent bar left
    ctx.save();
    roundRect(ctx, x, y, w, h, Math.max(8, r));
    ctx.clip();
    ctx.fillStyle = dotColor;
    ctx.fillRect(x, y, 4, h);
    ctx.restore();

    // Circle badge
    ctx.beginPath();
    ctx.arc(x + 26, y + h / 2, 11, 0, Math.PI * 2);
    ctx.fillStyle = `${dotColor}22`;
    ctx.fill();
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = dotColor;
    ctx.textAlign = 'center';
    ctx.fillText(iconGlyph, x + 26, y + h / 2);

    // Title & message
    ctx.textAlign = 'left';
    ctx.font = '600 12.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    const title = el.uiLabel || 'Changes saved';
    const desc = el.body || 'Your workspace has been updated.';
    ctx.fillText(title, x + 48, y + h / 2 - (desc ? 9 : 0), w - 84);
    if (desc) {
      ctx.font = '400 11.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = textSub;
      ctx.fillText(desc, x + 48, y + h / 2 + 10, w - 84);
    }

    // Close X
    ctx.font = '400 16px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMuted;
    ctx.textAlign = 'center';
    ctx.fillText('×', x + w - 20, y + h / 2);

    ctx.restore();
    return true;
  }

  // ── File Upload Dropzone ──
  if (el.type === 'ui-upload') {
    roundRect(ctx, x, y, w, h, Math.max(10, r));
    ctx.fillStyle = surfaceAlt;
    ctx.fill();
    ctx.strokeStyle = borderStrong;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    const cx = x + w / 2;
    const cy = y + h / 2;

    // Upload icon circle
    ctx.beginPath();
    ctx.arc(cx, cy - 22, 18, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? 'rgba(59,130,246,0.14)' : '#eff6ff';
    ctx.fill();
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Up arrow icon
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15);
    ctx.lineTo(cx, cy - 29);
    ctx.moveTo(cx - 5, cy - 24);
    ctx.lineTo(cx, cy - 29);
    ctx.lineTo(cx + 5, cy - 24);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(el.uiLabel || 'Click to upload or drag & drop', cx, cy + 12, w - 32);
    ctx.font = '400 11.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMuted;
    ctx.fillText(el.uiHint || 'SVG, PNG, JPG or PDF (max. 10MB)', cx, cy + 31, w - 32);

    ctx.restore();
    return true;
  }

  // ── Calendar / Date Picker ──
  if (el.type === 'ui-calendar') {
    roundRect(ctx, x, y, w, h, Math.max(10, r));
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();

    const pad = 16;
    const headerY = y + 26;
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.textAlign = 'center';
    ctx.fillText(el.uiLabel || 'December 2026', x + w / 2, headerY);

    ctx.font = '500 15px Inter, system-ui, sans-serif';
    ctx.fillStyle = textSub;
    ctx.fillText('‹', x + pad + 10, headerY);
    ctx.fillText('›', x + w - pad - 10, headerY);

    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const cellW = (w - pad * 2) / 7;
    const weekY = y + 54;
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMuted;
    days.forEach((d, i) => {
      ctx.fillText(d, x + pad + i * cellW + cellW / 2, weekY);
    });

    const startOffset = 2; // Tue
    const totalDays = 31;
    const activeDay = Math.max(1, Math.min(31, el.uiSelectedIndex ?? 15));
    const gridTop = y + 72;
    const rows = 5;
    const cellH = Math.max(24, (h - 86) / rows);
    ctx.font = '500 11.5px Inter, system-ui, sans-serif';

    for (let d = 1; d <= totalDays; d++) {
      const idx = startOffset + d - 1;
      const col = idx % 7;
      const row = Math.floor(idx / 7);
      if (row >= rows) break;
      const dx = x + pad + col * cellW + cellW / 2;
      const dy = gridTop + row * cellH + cellH / 2;
      if (d === activeDay) {
        ctx.beginPath();
        ctx.arc(dx, dy, Math.min(cellW, cellH) * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = textMain;
      }
      ctx.fillText(String(d), dx, dy);
    }

    ctx.restore();
    return true;
  }

  // ── Architecture Node Card (VPC, Service, CloudFront, Transit Gateway) ──
  if (el.type === 'ui-arch-card') {
    const variant = el.uiVariant || 'vertical';
    const hasCustomStroke =
      Boolean(el.stroke) &&
      !['#52525b', '#a1a1aa', '#d4d4d8', '#3f3f46', '#cbd5e1'].includes(el.stroke.toLowerCase());
    const cardStroke = hasCustomStroke ? el.stroke : borderStrong;
    const iconAccent = hasCustomStroke ? el.stroke : accent;
    const hasCustomFill =
      Boolean(el.fill) &&
      el.fill !== 'transparent' &&
      el.fill !== '#18181b' &&
      el.fill !== '#ffffff';
    const cardFill = hasCustomFill
      ? el.fill
      : hasCustomStroke
      ? isDark
        ? `${el.stroke}14`
        : `${el.stroke}10`
      : surface;

    roundRect(ctx, x, y, w, h, el.borderRadius ?? 10);
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.strokeStyle = cardStroke;
    ctx.lineWidth = el.strokeWidth || 1.25;
    if (el.dashed) ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    const title = el.text || 'Inspection';
    const subtitle = el.uiLabel ?? (variant === 'vertical' ? '10.0.0.0/22' : '');
    const bodyText = el.body || '';

    const drawIconBox = (bx: number, by: number, bSize: number) => {
      roundRect(ctx, bx, by, bSize, bSize, 6);
      ctx.fillStyle = isDark ? `${iconAccent}28` : `${iconAccent}1e`;
      ctx.fill();
      const pad = Math.round(bSize * 0.22);
      const drew = drawShelfIcon?.(bx + pad, by + pad, bSize - pad * 2, iconAccent);
      if (!drew) {
        ctx.fillStyle = iconAccent;
        ctx.font = `700 ${Math.max(10, Math.round(bSize * 0.42))}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(title.slice(0, 2).toUpperCase(), bx + bSize / 2, by + bSize / 2);
      }
    };

    if (variant === 'compact') {
      const iconSize = Math.min(28, Math.max(20, h - 16));
      drawIconBox(x + 12, y + (h - iconSize) / 2, iconSize);
      const tx = x + 12 + iconSize + 10;
      ctx.textAlign = 'left';
      ctx.font = '600 12.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = textMain;
      ctx.fillText(title, tx, y + h / 2 - (subtitle ? 7 : 0), w - (tx - x) - 10);
      if (subtitle) {
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.fillStyle = textSub;
        ctx.fillText(subtitle, tx, y + h / 2 + 8, w - (tx - x) - 10);
      }
      ctx.restore();
      return true;
    }

    if (variant === 'gateway') {
      const iconSize = Math.min(30, Math.max(22, h - 18));
      drawIconBox(x + 14, y + (h - iconSize) / 2, iconSize);
      ctx.textAlign = 'center';
      ctx.font = '600 12.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = textMain;
      ctx.fillText(title, x + w / 2, y + h / 2 - (subtitle ? 8 : 0), w - 96);
      if (subtitle) {
        ctx.font = '400 11px Inter, system-ui, sans-serif';
        ctx.fillStyle = textMuted;
        ctx.fillText(subtitle, x + w / 2, y + h / 2 + 8, w - 96);
      }
      ctx.restore();
      return true;
    }

    // 'vertical' (tall VPC / service card)
    drawIconBox(x + 14, y + 14, 24);
    ctx.textAlign = 'left';
    ctx.font = '600 12.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(title, x + 46, y + (subtitle ? 21 : 26), w - 58);
    if (subtitle) {
      ctx.font = '400 11px Inter, system-ui, sans-serif';
      ctx.fillStyle = textSub;
      ctx.fillText(subtitle, x + 46, y + 36, w - 58);
    }

    if (bodyText) {
      ctx.font = '400 11.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = textSub;
      ctx.textAlign = 'center';
      const maxW = Math.max(40, w - 28);
      const words = bodyText.split(/\s+/);
      const lines: string[] = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      const lineH = 16;
      const topY = Math.max(y + 62, y + h / 2 - ((lines.length - 1) * lineH) / 2);
      lines.forEach((ln, idx) => {
        if (topY + idx * lineH < y + h - 10) {
          ctx.fillText(ln, x + w / 2, topY + idx * lineH, maxW);
        }
      });
    }

    ctx.restore();
    return true;
  }

  // ── Database ERM Entity / Table Card ──
  if (el.type === 'ui-erm-table') {
    const headerH = 34;
    const cardRadius = el.borderRadius ?? 6;
    const rawLines = (
      el.body ||
      'id: string [PK]\norgId: string [FK]\nemail: string [UQ]\ndisplayName: string\ncreatedAt: timestamp'
    )
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const hasCustomAccent =
      Boolean(el.stroke) &&
      el.stroke !== '#52525b' &&
      el.stroke !== '#a1a1aa' &&
      el.stroke !== '#d4d4d8' &&
      el.stroke !== '#3f3f46';

    const cardBg = isDark ? '#18181b' : '#ffffff';
    const headerBg = hasCustomAccent
      ? isDark
        ? `${accent}24`
        : `${accent}14`
      : isDark
      ? '#242429'
      : '#f4f4f5';
    const cardBorder = hasCustomAccent ? accent : isDark ? '#3f3f46' : '#cbd5e1';
    const rowDivider = isDark ? '#27272a' : '#e4e4e7';

    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.stroke();

    ctx.save();
    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.clip();

    // Header bar
    ctx.fillStyle = headerBg;
    ctx.fillRect(x, y, w, headerH);
    ctx.strokeStyle = rowDivider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + headerH);
    ctx.lineTo(x + w, y + headerH);
    ctx.stroke();

    // Optional header icon on the right
    let hasHeaderIcon = false;
    if (el.iconName && drawShelfIcon) {
      hasHeaderIcon = drawShelfIcon(x + w - 26, y + headerH / 2 - 7, 14, textSub);
    }

    // Table name (left-aligned, clean medium weight)
    ctx.textAlign = 'left';
    ctx.font = '600 12.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(el.text || 'users', x + 12, y + headerH / 2, w - (hasHeaderIcon ? 42 : 24));

    // Rows
    const availH = Math.max(24, h - headerH);
    const rowH = Math.min(28, availH / Math.max(1, rawLines.length));
    rawLines.forEach((raw, idx) => {
      const ry = y + headerH + idx * rowH;
      if (ry + rowH > y + h + 2) return;
      if (idx > 0) {
        ctx.strokeStyle = rowDivider;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(x, ry);
        ctx.lineTo(x + w, ry);
        ctx.stroke();
      }

      // Parse "col_name: data_type [PK|FK|UQ]"
      const keyMatch = raw.match(/\[(PK|FK|UQ)\]/i);
      const keyTag = keyMatch ? keyMatch[1].toLowerCase() : '';
      const clean = raw.replace(/\[(PK|FK|UQ)\]/gi, '').trim();
      const colonIdx = clean.indexOf(':');
      const colName = (colonIdx > -1 ? clean.slice(0, colonIdx) : clean.split(/\s+/)[0] || '').trim();
      const colType = (colonIdx > -1 ? clean.slice(colonIdx + 1) : clean.split(/\s+/).slice(1).join(' ') || '').trim();

      const cy = ry + rowH / 2;
      let rightX = x + w - 12;

      // Right-aligned key tag (pk / fk / uq)
      if (keyTag) {
        const tagColor =
          keyTag === 'pk'
            ? isDark ? '#fb923c' : '#ea580c'
            : keyTag === 'fk'
            ? isDark ? '#60a5fa' : '#2563eb'
            : isDark ? '#34d399' : '#059669';
        ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = tagColor;
        ctx.textAlign = 'right';
        ctx.fillText(keyTag, rightX, cy);
        rightX -= ctx.measureText(keyTag).width + 7;
      }

      // Right-aligned data type
      if (colType) {
        ctx.textAlign = 'right';
        ctx.font = '400 10.5px Inter, system-ui, sans-serif';
        ctx.fillStyle = textMuted;
        const maxTypeW = 84;
        ctx.fillText(colType, rightX, cy, maxTypeW);
        rightX -= Math.min(maxTypeW, ctx.measureText(colType).width) + 10;
      }

      // Left-aligned column name
      ctx.textAlign = 'left';
      ctx.font = keyTag === 'pk' ? '500 11.5px Inter, system-ui, sans-serif' : '400 11.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = textMain;
      ctx.fillText(colName, x + 12, cy, Math.max(40, rightX - (x + 12)));
    });

    ctx.restore();
    ctx.restore();
    return true;
  }

  // ── Sequence Diagram Participant + Lifeline ──
  if (el.type === 'ui-seq-actor') {
    const headerH = Math.min(72, Math.max(48, h));
    const cardRadius = el.borderRadius ?? 8;
    const hasCustomAccent =
      Boolean(el.stroke) &&
      el.stroke !== '#52525b' &&
      el.stroke !== '#a1a1aa' &&
      el.stroke !== '#d4d4d8' &&
      el.stroke !== '#3f3f46';

    const cardBg = isDark ? '#18181b' : '#ffffff';
    const cardBorder = hasCustomAccent ? accent : isDark ? '#3f3f46' : '#cbd5e1';

    // Dashed vertical lifeline below header card
    if (h > headerH + 6) {
      ctx.save();
      ctx.strokeStyle = isDark ? '#52525b' : '#94a3b8';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + headerH);
      ctx.lineTo(x + w / 2, y + h);
      ctx.stroke();
      ctx.restore();
    }

    // Header card
    roundRect(ctx, x, y, w, headerH, cardRadius);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.stroke();

    // Icon Shelf icon (centered top)
    let hasIcon = false;
    if (el.iconName && drawShelfIcon) {
      hasIcon = drawShelfIcon(x + w / 2 - 10, y + 10, 20, textMain);
    }

    const titleY = hasIcon ? y + 40 : y + headerH / 2 - (el.uiLabel ? 7 : 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(el.text || 'checkout', x + w / 2, titleY, w - 18);

    if (el.uiLabel) {
      ctx.font = '400 10.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = hasCustomAccent ? accent : textSub;
      ctx.fillText(el.uiLabel, x + w / 2, titleY + 16, w - 18);
    }

    ctx.restore();
    return true;
  }

  // ── Swimlane Container ──
  if (el.type === 'ui-swimlane') {
    const isVert = el.uiVariant === 'vertical';
    const cardRadius = el.borderRadius ?? 8;
    const lanes = (el.body || 'Client\nAPI Gateway\nWorkers\nDatabase')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const count = Math.max(1, lanes.length);
    const titleH = el.text ? 30 : 0;

    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.fillStyle = isDark ? 'rgba(24,24,27,0.55)' : 'rgba(255,255,255,0.75)';
    ctx.fill();
    ctx.strokeStyle = borderStrong;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.stroke();

    ctx.save();
    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.clip();

    if (titleH > 0) {
      ctx.fillStyle = isDark ? '#242429' : '#f4f4f5';
      ctx.fillRect(x, y, w, titleH);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + titleH);
      ctx.lineTo(x + w, y + titleH);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = textMain;
      ctx.fillText(el.text || '', x + 12, y + titleH / 2, w - 24);
    }

    const bodyY = y + titleH;
    const bodyH = Math.max(20, h - titleH);

    if (!isVert) {
      const laneH = bodyH / count;
      const hdrW = Math.min(96, Math.max(64, w * 0.16));
      lanes.forEach((lane, idx) => {
        const ly = bodyY + idx * laneH;
        if (idx % 2 === 1) {
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.015)' : 'rgba(15,23,42,0.015)';
          ctx.fillRect(x, ly, w, laneH);
        }
        ctx.fillStyle = isDark ? 'rgba(39,39,42,0.55)' : 'rgba(241,245,249,0.9)';
        ctx.fillRect(x, ly, hdrW, laneH);
        if (idx > 0) {
          ctx.strokeStyle = border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, ly);
          ctx.lineTo(x + w, ly);
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.fillStyle = textSub;
        ctx.fillText(lane, x + hdrW / 2, ly + laneH / 2, hdrW - 12);
      });
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + hdrW, bodyY);
      ctx.lineTo(x + hdrW, y + h);
      ctx.stroke();
    } else {
      const laneW = w / count;
      const hdrH = 30;
      lanes.forEach((lane, idx) => {
        const lx = x + idx * laneW;
        if (idx % 2 === 1) {
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.015)' : 'rgba(15,23,42,0.015)';
          ctx.fillRect(lx, bodyY, laneW, bodyH);
        }
        ctx.fillStyle = isDark ? 'rgba(39,39,42,0.55)' : 'rgba(241,245,249,0.9)';
        ctx.fillRect(lx, bodyY, laneW, hdrH);
        if (idx > 0) {
          ctx.strokeStyle = border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(lx, bodyY);
          ctx.lineTo(lx, y + h);
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.fillStyle = textSub;
        ctx.fillText(lane, lx + laneW / 2, bodyY + hdrH / 2, laneW - 12);
      });
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, bodyY + hdrH);
      ctx.lineTo(x + w, bodyY + hdrH);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
    return true;
  }

  // ── ADR / RFC Status Card ──
  if (el.type === 'ui-adr-card') {
    const cardRadius = el.borderRadius ?? 8;
    const status = (el.uiVariant || 'accepted').toLowerCase();
    const statusColors: Record<string, { bg: string; fg: string; label: string }> = {
      accepted: {
        bg: isDark ? 'rgba(16,185,129,0.18)' : '#d1fae5',
        fg: isDark ? '#34d399' : '#047857',
        label: 'Accepted',
      },
      proposed: {
        bg: isDark ? 'rgba(245,158,11,0.18)' : '#fef3c7',
        fg: isDark ? '#fbbf24' : '#b45309',
        label: 'Proposed',
      },
      deprecated: {
        bg: isDark ? 'rgba(239,68,68,0.18)' : '#fee2e2',
        fg: isDark ? '#f87171' : '#b91c1c',
        label: 'Deprecated',
      },
      superseded: {
        bg: isDark ? 'rgba(161,161,170,0.18)' : '#e4e4e7',
        fg: isDark ? '#a1a1aa' : '#52525b',
        label: 'Superseded',
      },
    };
    const st = statusColors[status] || statusColors.accepted;

    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = borderStrong;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.stroke();

    // ADR ID pill
    const adrId = el.uiLabel || 'ADR-014';
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    const idW = Math.max(46, ctx.measureText(adrId).width + 14);
    roundRect(ctx, x + 14, y + 12, idW, 20, 5);
    ctx.fillStyle = isDark ? '#27272a' : '#f1f5f9';
    ctx.fill();
    ctx.fillStyle = textSub;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(adrId, x + 14 + idW / 2, y + 22);

    // Status pill
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    const stW = Math.max(58, ctx.measureText(st.label).width + 14);
    roundRect(ctx, x + w - 14 - stW, y + 12, stW, 20, 10);
    ctx.fillStyle = st.bg;
    ctx.fill();
    ctx.fillStyle = st.fg;
    ctx.fillText(st.label, x + w - 14 - stW / 2, y + 22);

    // Title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '600 13px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(el.text || 'Use Event-Driven Order Processing', x + 14, y + 42, w - 28);

    // Body summary
    ctx.font = '400 11.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textSub;
    drawWrappedLines(
      ctx,
      el.body || 'Publish order.created events to RabbitMQ instead of synchronous HTTP retries.',
      x + 14,
      y + 64,
      w - 28,
      16,
      Math.max(2, Math.floor((h - 98) / 16))
    );

    // Footer divider + Owner / Date
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + h - 28);
    ctx.lineTo(x + w - 14, y + h - 28);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMuted;
    ctx.textAlign = 'left';
    ctx.fillText(el.buttonText || 'Platform Team', x + 14, y + h - 14, w / 2 - 14);
    ctx.textAlign = 'right';
    ctx.fillText(el.uiHint || '2026-12-28', x + w - 14, y + h - 14, w / 2 - 14);

    ctx.restore();
    return true;
  }

  // ── API Endpoint / Payload Card ──
  if (el.type === 'ui-api-card') {
    const cardRadius = el.borderRadius ?? 8;
    const method = (el.uiVariant || 'POST').toUpperCase();
    const methodColors: Record<string, { bg: string; fg: string }> = {
      GET: { bg: isDark ? 'rgba(16,185,129,0.2)' : '#d1fae5', fg: isDark ? '#34d399' : '#047857' },
      POST: { bg: isDark ? 'rgba(59,130,246,0.2)' : '#dbeafe', fg: isDark ? '#60a5fa' : '#1d4ed8' },
      PUT: { bg: isDark ? 'rgba(245,158,11,0.2)' : '#fef3c7', fg: isDark ? '#fbbf24' : '#b45309' },
      PATCH: { bg: isDark ? 'rgba(168,85,247,0.2)' : '#f3e8ff', fg: isDark ? '#c084fc' : '#7e22ce' },
      DELETE: { bg: isDark ? 'rgba(239,68,68,0.2)' : '#fee2e2', fg: isDark ? '#f87171' : '#b91c1c' },
    };
    const mc = methodColors[method] || methodColors.POST;
    const headerH = 38;

    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = borderStrong;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.stroke();

    ctx.save();
    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.clip();

    // Header
    ctx.fillStyle = isDark ? '#202025' : '#f8fafc';
    ctx.fillRect(x, y, w, headerH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + headerH);
    ctx.lineTo(x + w, y + headerH);
    ctx.stroke();

    // Method badge
    ctx.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    const mw = Math.max(40, ctx.measureText(method).width + 12);
    roundRect(ctx, x + 10, y + 9, mw, 20, 5);
    ctx.fillStyle = mc.bg;
    ctx.fill();
    ctx.fillStyle = mc.fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(method, x + 10 + mw / 2, y + 19);

    // Status pill (optional)
    let pathMaxW = w - (24 + mw);
    if (el.uiLabel) {
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      const sw = Math.max(40, ctx.measureText(el.uiLabel).width + 12);
      roundRect(ctx, x + w - 10 - sw, y + 10, sw, 18, 9);
      ctx.fillStyle = isDark ? 'rgba(16,185,129,0.14)' : '#ecfdf5';
      ctx.fill();
      ctx.fillStyle = isDark ? '#34d399' : '#059669';
      ctx.fillText(el.uiLabel, x + w - 10 - sw / 2, y + 19);
      pathMaxW -= sw + 8;
    }

    // Endpoint path
    ctx.textAlign = 'left';
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = textMain;
    ctx.fillText(el.text || '/v1/checkout', x + 18 + mw, y + 19, Math.max(40, pathMaxW));

    // Payload code body
    ctx.fillStyle = isDark ? '#121215' : '#ffffff';
    ctx.fillRect(x, y + headerH, w, Math.max(0, h - headerH));
    const codeLines = (
      el.body || '{\n  "orderId": "ord_9f2a",\n  "amount": 4900,\n  "currency": "usd"\n}'
    ).split('\n');
    ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'top';
    codeLines.forEach((ln, idx) => {
      const ly = y + headerH + 10 + idx * 16;
      if (ly + 14 > y + h) return;
      ctx.fillStyle = ln.includes(':') ? (isDark ? '#d4d4d8' : '#334155') : textMuted;
      ctx.fillText(ln, x + 12, ly, w - 24);
    });

    ctx.restore();
    ctx.restore();
    return true;
  }

  // ── Diagram Legend Box ──
  if (el.type === 'ui-legend') {
    const cardRadius = el.borderRadius ?? 8;
    const items = (
      el.body ||
      'VPC | #a855f7 | box\nPublic subnet | #22c55e | box\nPrivate subnet | #06b6d4 | box\nAsync event | #a78bfa | arrow\nResponse | #a1a1aa | dashed-line'
    )
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.fillStyle = isDark ? 'rgba(24,24,27,0.85)' : 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = borderStrong;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMuted;
    ctx.fillText(el.text || 'Legend', x + 12, y + 18, w - 24);

    const rowH = Math.min(26, Math.max(18, (h - 34) / Math.max(1, items.length)));
    items.forEach((raw, idx) => {
      const ry = y + 32 + idx * rowH + rowH / 2;
      if (ry + 8 > y + h) return;
      const parts = raw.split('|').map((p) => p.trim());
      const lbl = parts[0] || '';
      const col = parts[1] || '#60a5fa';
      const kind = (parts[2] || 'box').toLowerCase();

      ctx.save();
      if (kind === 'line' || kind === 'dashed-line' || kind === 'arrow') {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.75;
        if (kind === 'dashed-line') ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x + 12, ry);
        ctx.lineTo(x + 38, ry);
        ctx.stroke();
        if (kind === 'arrow') {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(x + 38, ry);
          ctx.lineTo(x + 33, ry - 3.5);
          ctx.moveTo(x + 38, ry);
          ctx.lineTo(x + 33, ry + 3.5);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.roundRect(x + 12, ry - 6.5, 26, 13, 3.5);
        ctx.fillStyle = `${col}22`;
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.25;
        if (kind === 'dashed-box') ctx.setLineDash([3, 2]);
        ctx.stroke();
      }
      ctx.restore();

      ctx.font = '500 11px Inter, system-ui, sans-serif';
      ctx.fillStyle = textMain;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, x + 46, ry, w - 58);
    });

    ctx.restore();
    return true;
  }

  // ── Flowchart Node with Floating Corner Icon Badge ──
  if (el.type === 'ui-flow-node') {
    const shape = (el.uiVariant || 'rect').toLowerCase();
    const hasCustomAccent =
      Boolean(el.stroke) &&
      el.stroke !== '#52525b' &&
      el.stroke !== '#a1a1aa' &&
      el.stroke !== '#d4d4d8' &&
      el.stroke !== '#3f3f46';

    const defaultFill =
      shape === 'pill'
        ? isDark ? '#0c4a6e' : '#bae6fd'
        : shape === 'diamond'
        ? isDark ? '#422006' : '#fef9c3'
        : isDark ? '#052e16' : '#bbf7d0';

    const nodeFill = el.fill && el.fill !== 'transparent' ? el.fill : defaultFill;
    const nodeStroke = hasCustomAccent ? accent : isDark ? '#a1a1aa' : '#27272a';

    ctx.fillStyle = nodeFill;
    ctx.strokeStyle = nodeStroke;
    ctx.lineWidth = el.strokeWidth || 1.25;

    if (shape === 'diamond') {
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(cx, y + h);
      ctx.lineTo(x, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      const rad = shape === 'pill' ? Math.min(w, h) / 2 : el.borderRadius ?? 8;
      roundRect(ctx, x, y, w, h, rad);
      ctx.fill();
      ctx.stroke();
    }

    // Centered wrapped label
    const labelText = el.text || (shape === 'diamond' ? 'Determine\nRequest Type' : shape === 'pill' ? 'Start Process' : 'Process Request');
    const rawLines = labelText.split('\n');
    const maxTextW = shape === 'diamond' ? w * 0.56 : w - 24;
    ctx.font = '500 12px Inter, system-ui, sans-serif';
    const wrapped: string[] = [];
    for (const part of rawLines) {
      const words = part.split(/\s+/).filter(Boolean);
      let cur = '';
      for (const word of words) {
        const test = cur ? `${cur} ${word}` : word;
        if (ctx.measureText(test).width > maxTextW && cur) {
          wrapped.push(cur);
          cur = word;
        } else {
          cur = test;
        }
      }
      if (cur) wrapped.push(cur);
    }
    const lineH = 15.5;
    const startY = y + h / 2 - ((wrapped.length - 1) * lineH) / 2;
    ctx.fillStyle = textMain;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    wrapped.slice(0, 5).forEach((ln, idx) => {
      ctx.fillText(ln, x + w / 2, startY + idx * lineH, maxTextW);
    });

    // Floating corner icon badge
    const bx = shape === 'diamond' ? x + w * 0.22 - 11 : x + 10;
    const by = shape === 'diamond' ? y + h * 0.14 - 11 : y - 10;
    roundRect(ctx, bx, by, 22, 22, 6);
    ctx.fillStyle = isDark ? '#18181b' : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = nodeStroke;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    const drewShelf = el.iconName && drawShelfIcon ? drawShelfIcon(bx + 4.5, by + 4.5, 13, nodeStroke) : false;
    if (!drewShelf) {
      ctx.fillStyle = nodeStroke;
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fallback = shape === 'pill' ? '▷' : shape === 'diamond' ? '?' : '✓';
      ctx.fillText(fallback, bx + 11, by + 11.5);
    }

    ctx.restore();
    return true;
  }

  // ── Colored Header Container Box (Section / Lane) ──
  if (el.type === 'ui-section-box') {
    const headerH = Math.min(34, Math.max(24, h * 0.25));
    const cardRadius = el.borderRadius ?? 10;
    const col = accent;

    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.fillStyle = isDark ? `${col}12` : `${col}0a`;
    ctx.fill();
    ctx.strokeStyle = isDark ? `${col}70` : `${col}88`;
    ctx.lineWidth = el.strokeWidth || 1.25;
    ctx.stroke();

    ctx.save();
    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.clip();

    // Tinted top header bar
    ctx.fillStyle = isDark ? `${col}26` : `${col}1c`;
    ctx.fillRect(x, y, w, headerH);
    ctx.strokeStyle = isDark ? `${col}48` : `${col}44`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + headerH);
    ctx.lineTo(x + w, y + headerH);
    ctx.stroke();

    // Optional left icon from Icon Shelf
    let textX = x + 12;
    if (el.iconName && drawShelfIcon) {
      if (drawShelfIcon(x + 12, y + headerH / 2 - 7, 14, col)) {
        textX = x + 32;
      }
    }

    // Section title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#f4f4f5' : '#1e293b';
    ctx.fillText(el.text || 'Employee', textX, y + headerH / 2, w - (textX - x) - (el.uiLabel ? 90 : 14));

    // Optional right badge / subtitle
    if (el.uiLabel) {
      ctx.textAlign = 'right';
      ctx.font = '500 10.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = col;
      ctx.fillText(el.uiLabel, x + w - 12, y + headerH / 2, 80);
    }

    ctx.restore();
    ctx.restore();
    return true;
  }

  // ── Mini Container (Top-left Optional Logo + Heading + Optional Subheading + Open Body) ──
  if (el.type === 'ui-mini-node') {
    const cardRadius = el.borderRadius ?? 8;
    const hasCustomAccent =
      Boolean(el.stroke) &&
      el.stroke !== '#52525b' &&
      el.stroke !== '#a1a1aa' &&
      el.stroke !== '#d4d4d8' &&
      el.stroke !== '#3f3f46';

    const cardBg =
      el.fill && el.fill !== 'transparent'
        ? el.fill
        : isDark
        ? 'rgba(24,24,27,0.72)'
        : 'rgba(255,255,255,0.86)';
    const cardBorder = hasCustomAccent ? accent : borderStrong;

    roundRect(ctx, x, y, w, h, cardRadius);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = el.strokeWidth || 1.15;
    ctx.stroke();

    let textX = x + 12;
    if (el.iconName && drawShelfIcon) {
      if (drawShelfIcon(x + 12, y + 11, 15, hasCustomAccent ? accent : textSub)) {
        textX = x + 32;
      }
    }

    const maxTextW = Math.max(40, x + w - 12 - textX);
    const sub = (el.uiLabel || '').trim();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(el.text || 'Stream Tier', textX, y + 18.5, maxTextW);

    if (sub) {
      ctx.font = '400 10.5px Inter, system-ui, sans-serif';
      ctx.fillStyle = textSub;
      ctx.fillText(sub, textX, y + 33, maxTextW);
    }

    ctx.restore();
    return true;
  }

  ctx.restore();
  return false;
}
