import { findIcon } from '../icons/catalog';
import type { CanvasElement } from '../types/rubber';
import { renderUiWidget, UI_WIDGET_TYPES } from './renderUiWidgets';

function getBounds(el: CanvasElement) {
  if ((el.type === 'line' || el.type === 'arrow' || el.type === 'freedraw') && el.points && el.points.length >= 2) {
    const xs = el.points.map((p) => el.x + p.x);
    const ys = el.points.map((p) => el.y + p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    return {
      x: minX,
      y: minY,
      width: Math.max(Math.max(...xs) - minX, 12),
      height: Math.max(Math.max(...ys) - minY, 12),
    };
  }
  return { x: el.x, y: el.y, width: el.width, height: el.height };
}

function computeExportBox(elements: CanvasElement[]) {
  const visible = elements.filter((e) => !e.hidden);
  if (visible.length === 0) {
    return { minX: 0, minY: 0, width: 800, height: 500, visible };
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const el of visible) {
    const b = getBounds(el);
    minX = Math.min(minX, b.x);
    minY = Math.min(
      minY,
      el.type === 'figure' ? b.y - 30 : el.type === 'ui-flow-node' ? b.y - 14 : b.y
    );
    maxX = Math.max(maxX, b.x + b.width);
    maxY = Math.max(maxY, b.y + b.height);
  }
  const pad = 40;
  return {
    minX: Math.floor(minX - pad),
    minY: Math.floor(minY - pad),
    width: Math.max(400, Math.ceil(maxX - minX + pad * 2)),
    height: Math.max(260, Math.ceil(maxY - minY + pad * 2)),
    visible,
  };
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function preloadElementImages(elements: CanvasElement[], isDark: boolean) {
  const cache = new Map<string, HTMLImageElement>();
  const urls = new Set<string>();

  for (const el of elements) {
    if (el.imageUrl) urls.add(el.imageUrl);
    if (el.iconName) {
      const entry = findIcon(el.iconName);
      if (entry) {
        const vb = entry.viewBox || '0 0 24 24';
        const candidateColors = new Set<string>([
          entry.color,
          isDark ? '#f4f4f5' : '#18181b',
          isDark ? '#f4f4f5' : '#0f172a',
          isDark ? '#a1a1aa' : '#475569',
          '#7c3aed',
        ]);
        if (el.stroke) candidateColors.add(el.stroke);
        const nodeStroke =
          el.stroke &&
          el.stroke !== '#52525b' &&
          el.stroke !== '#a1a1aa' &&
          el.stroke !== '#d4d4d8' &&
          el.stroke !== '#3f3f46'
            ? el.stroke
            : isDark
            ? '#a1a1aa'
            : '#27272a';
        candidateColors.add(nodeStroke);
        for (const col of candidateColors) {
          let svg = '';
          if (entry.svgBody) {
            svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" style="color:${col}">${entry.svgBody}</svg>`;
          } else if (entry.svgPath) {
            svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="${col}"><path d="${entry.svgPath}"/></svg>`;
          }
          if (svg) urls.add(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
        }
      }
    }
  }

  await Promise.all(
    Array.from(urls).map(async (u) => {
      const img = await loadImg(u);
      if (img) cache.set(u, img);
    })
  );
  return cache;
}

function drawElementOnCtx(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  isDark: boolean,
  imgCache: Map<string, HTMLImageElement>
) {
  ctx.save();
  if (el.opacity !== undefined && el.opacity < 1) ctx.globalAlpha = el.opacity;
  if (el.rotation) {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }
  ctx.strokeStyle = el.stroke;
  ctx.fillStyle = el.fill;
  ctx.lineWidth = el.strokeWidth || 1.5;
  if (el.dashed) ctx.setLineDash([6, 4]);

  const getCachedImg = (url: string) => imgCache.get(url) || null;

  if (el.type === 'figure') {
    ctx.beginPath();
    ctx.roundRect(el.x, el.y, el.width, el.height, 8);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    const label = el.title || 'Figure';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    const bw = Math.max(84, ctx.measureText(label).width + 20);
    ctx.fillStyle = isDark ? '#27272a' : '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(el.x, el.y - 26, bw, 22, 5);
    ctx.fill();
    ctx.fillStyle = isDark ? '#e4e4e7' : '#18181b';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, el.x + 10, el.y - 15);
  } else if (UI_WIDGET_TYPES.has(el.type)) {
    renderUiWidget(ctx, el, isDark, getCachedImg);
  } else if (el.type === 'rect' || el.type === 'sticky') {
    ctx.beginPath();
    ctx.roundRect(el.x, el.y, el.width, el.height, el.borderRadius ?? 8);
    ctx.fill();
    ctx.stroke();
    if (el.text) {
      ctx.fillStyle = isDark ? '#f4f4f5' : '#0f172a';
      ctx.font = `${el.fontSize || 13}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = el.text.split('\n');
      const lh = (el.fontSize || 13) * 1.35;
      const topY = el.y + el.height / 2 - ((lines.length - 1) * lh) / 2;
      lines.forEach((ln, i) => ctx.fillText(ln, el.x + el.width / 2, topY + i * lh));
    }
  } else if (el.type === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(el.x + el.width / 2, el.y + el.height / 2, el.width / 2, el.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (el.type === 'diamond') {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.beginPath();
    ctx.moveTo(cx, el.y);
    ctx.lineTo(el.x + el.width, cy);
    ctx.lineTo(cx, el.y + el.height);
    ctx.lineTo(el.x, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (el.type === 'icon') {
    const entry = findIcon(el.iconName);
    const pad = Math.min(el.width, el.height) * 0.1;
    if (entry?.svgBody) {
      const vb = entry.viewBox || '0 0 24 24';
      const col = el.stroke || entry.color;
      const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" style="color:${col}">${entry.svgBody}</svg>`)}`;
      const img = getCachedImg(url);
      if (img) ctx.drawImage(img, el.x + pad, el.y + pad, el.width - pad * 2, el.height - pad * 2);
    } else if (entry?.svgPath) {
      const p2d = new Path2D(entry.svgPath);
      const scale = Math.min(el.width - pad * 2, el.height - pad * 2) / 24;
      ctx.save();
      ctx.translate(el.x + pad, el.y + pad);
      ctx.scale(scale, scale);
      ctx.fillStyle = el.stroke || entry.color;
      ctx.fill(p2d);
      ctx.restore();
    }
  } else if ((el.type === 'line' || el.type === 'arrow') && el.points && el.points.length >= 2) {
    const p0 = { x: el.x + el.points[0].x, y: el.y + el.points[0].y };
    const pEnd = { x: el.x + el.points[el.points.length - 1].x, y: el.y + el.points[el.points.length - 1].y };
    const style = el.connectorStyle || 'straight';
    let arrowFrom = p0;
    let startTo = pEnd;
    ctx.beginPath();
    if (el.points.length === 2 && style === 'zigzag') {
      const dx = pEnd.x - p0.x;
      const dy = pEnd.y - p0.y;
      const horiz = Math.abs(dx) >= Math.abs(dy);
      if (horiz) {
        const mx = (p0.x + pEnd.x) / 2;
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(mx, p0.y);
        ctx.lineTo(mx, pEnd.y);
        ctx.lineTo(pEnd.x, pEnd.y);
        startTo = { x: mx, y: p0.y };
        arrowFrom = { x: mx, y: pEnd.y };
      } else {
        const my = (p0.y + pEnd.y) / 2;
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p0.x, my);
        ctx.lineTo(pEnd.x, my);
        ctx.lineTo(pEnd.x, pEnd.y);
        startTo = { x: p0.x, y: my };
        arrowFrom = { x: pEnd.x, y: my };
      }
    } else if (el.points.length === 2 && style === 'curved') {
      const dx = pEnd.x - p0.x;
      const dy = pEnd.y - p0.y;
      const horiz = Math.abs(dx) >= Math.abs(dy);
      const cp1 = horiz ? { x: p0.x + dx * 0.5, y: p0.y } : { x: p0.x, y: p0.y + dy * 0.5 };
      const cp2 = horiz ? { x: pEnd.x - dx * 0.5, y: pEnd.y } : { x: pEnd.x, y: pEnd.y - dy * 0.5 };
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, pEnd.x, pEnd.y);
      startTo = cp1;
      arrowFrom = cp2;
    } else {
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < el.points.length; i++) ctx.lineTo(el.x + el.points[i].x, el.y + el.points[i].y);
      const prev = el.points[el.points.length - 2];
      startTo = { x: el.x + el.points[1].x, y: el.y + el.points[1].y };
      arrowFrom = { x: el.x + prev.x, y: el.y + prev.y };
    }
    ctx.stroke();
    const drawFoot = (fx: number, fy: number, tx: number, ty: number, kind: '1' | 'n') => {
      const a = Math.atan2(ty - fy, tx - fx);
      const ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
      ctx.beginPath();
      if (kind === '1') {
        for (const d of [6, 11]) {
          const bx = tx - ux * d, by = ty - uy * d;
          ctx.moveTo(bx + px * 5.5, by + py * 5.5);
          ctx.lineTo(bx - px * 5.5, by - py * 5.5);
        }
      } else {
        const bx = tx - ux * 12, by = ty - uy * 12;
        ctx.moveTo(bx + px * 5.5, by + py * 5.5);
        ctx.lineTo(bx - px * 5.5, by - py * 5.5);
        ctx.moveTo(bx, by);
        ctx.lineTo(tx + px * 6.5, ty + py * 6.5);
        ctx.moveTo(bx, by);
        ctx.lineTo(tx, ty);
        ctx.moveTo(bx, by);
        ctx.lineTo(tx - px * 6.5, ty - py * 6.5);
      }
      ctx.stroke();
    };
    if (el.ermCardinality && el.ermCardinality !== 'none') {
      ctx.setLineDash([]);
      const [lk, rk] = el.ermCardinality.split(':');
      drawFoot(startTo.x, startTo.y, p0.x, p0.y, lk === '1' ? '1' : 'n');
      drawFoot(arrowFrom.x, arrowFrom.y, pEnd.x, pEnd.y, rk === '1' ? '1' : 'n');
    } else if (el.type === 'arrow') {
      ctx.setLineDash([]);
      const ang = Math.atan2(pEnd.y - arrowFrom.y, pEnd.x - arrowFrom.x);
      ctx.beginPath();
      ctx.moveTo(pEnd.x, pEnd.y);
      ctx.lineTo(pEnd.x - 9 * Math.cos(ang - Math.PI / 6), pEnd.y - 9 * Math.sin(ang - Math.PI / 6));
      ctx.moveTo(pEnd.x, pEnd.y);
      ctx.lineTo(pEnd.x - 9 * Math.cos(ang + Math.PI / 6), pEnd.y - 9 * Math.sin(ang + Math.PI / 6));
      ctx.stroke();
    }
    if (el.text) {
      const mx = (p0.x + pEnd.x) / 2;
      const my = (p0.y + pEnd.y) / 2;
      ctx.font = '500 11px Inter, system-ui, sans-serif';
      const pw = ctx.measureText(el.text).width + 14;
      ctx.fillStyle = isDark ? '#18181b' : '#ffffff';
      ctx.beginPath();
      ctx.roundRect(mx - pw / 2, my - 10, pw, 20, 6);
      ctx.fill();
      ctx.strokeStyle = isDark ? '#3f3f46' : '#e2e8f0';
      ctx.stroke();
      ctx.fillStyle = isDark ? '#e4e4e7' : '#334155';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.text, mx, my);
    }
  } else if (el.type === 'freedraw' && el.points && el.points.length > 1) {
    ctx.beginPath();
    ctx.moveTo(el.x + el.points[0].x, el.y + el.points[0].y);
    for (let i = 1; i < el.points.length; i++) ctx.lineTo(el.x + el.points[i].x, el.y + el.points[i].y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else if (el.type === 'text') {
    ctx.fillStyle = el.stroke;
    ctx.font = `${el.fontSize || 14}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    (el.text || '').split('\n').forEach((ln, i) => ctx.fillText(ln, el.x, el.y + i * (el.fontSize || 14) * 1.35));
  }

  ctx.restore();
}

export async function renderHighDpiPngBlob(elements: CanvasElement[], isDark: boolean): Promise<Blob | null> {
  const { minX, minY, width, height, visible } = computeExportBox(elements);
  const scale = 2; // 2x Retina
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const imgCache = await preloadElementImages(visible, isDark);

  ctx.scale(scale, scale);
  ctx.fillStyle = isDark ? '#121215' : '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.translate(-minX, -minY);

  const sorted = [...visible].sort((a, b) => {
    if (a.type === 'figure' && b.type !== 'figure') return -1;
    if (a.type !== 'figure' && b.type === 'figure') return 1;
    return a.zIndex - b.zIndex;
  });

  for (const el of sorted) {
    drawElementOnCtx(ctx, el, isDark, imgCache);
  }

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

function escapeXml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function buildFullSvg(elements: CanvasElement[], isDark: boolean): Promise<string> {
  const { minX, minY, width, height, visible } = computeExportBox(elements);
  const imgCache = await preloadElementImages(visible, isDark);
  const sorted = [...visible].sort((a, b) => {
    if (a.type === 'figure' && b.type !== 'figure') return -1;
    if (a.type !== 'figure' && b.type === 'figure') return 1;
    return a.zIndex - b.zIndex;
  });

  const nodes: string[] = [];
  for (const el of sorted) {
    if (UI_WIDGET_TYPES.has(el.type) || el.type === 'icon') {
      // Rasterize UI widgets, diagram cards, and icons at 2x into crisp embedded SVG <image>
      const pad = 16;
      const c = document.createElement('canvas');
      c.width = (el.width + pad * 2) * 2;
      c.height = (el.height + pad * 2) * 2;
      const cctx = c.getContext('2d');
      if (cctx) {
        cctx.scale(2, 2);
        cctx.translate(-(el.x - pad), -(el.y - pad));
        drawElementOnCtx(cctx, el, isDark, imgCache);
        nodes.push(`<image x="${el.x - pad}" y="${el.y - pad}" width="${el.width + pad * 2}" height="${el.height + pad * 2}" href="${c.toDataURL('image/png')}" />`);
      }
    } else if (el.type === 'figure' || el.type === 'rect' || el.type === 'sticky') {
      const dash = el.dashed ? ' stroke-dasharray="6 4"' : '';
      const r = el.type === 'figure' ? 8 : (el.borderRadius ?? 8);
      nodes.push(`<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="${r}" fill="${escapeXml(el.fill)}" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}"${dash} />`);
      const label = el.type === 'figure' ? (el.title || 'Figure') : (el.text || '');
      if (el.type === 'figure') {
        nodes.push(`<text x="${el.x + 10}" y="${el.y - 10}" fill="${isDark ? '#e4e4e7' : '#18181b'}" font-size="12" font-weight="600" font-family="Inter, sans-serif">${escapeXml(label)}</text>`);
      } else if (label) {
        nodes.push(`<text x="${el.x + el.width / 2}" y="${el.y + el.height / 2}" text-anchor="middle" dominant-baseline="middle" fill="${isDark ? '#f4f4f5' : '#0f172a'}" font-size="${el.fontSize || 13}" font-family="Inter, sans-serif">${escapeXml(label.split('\n')[0])}</text>`);
      }
    } else if (el.type === 'ellipse') {
      nodes.push(`<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${escapeXml(el.fill)}" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" />`);
    } else if (el.type === 'diamond') {
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      nodes.push(`<polygon points="${cx},${el.y} ${el.x + el.width},${cy} ${cx},${el.y + el.height} ${el.x},${cy}" fill="${escapeXml(el.fill)}" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" />`);
    } else if ((el.type === 'line' || el.type === 'arrow') && el.points && el.points.length >= 2) {
      const p0 = { x: el.x + el.points[0].x, y: el.y + el.points[0].y };
      const pEnd = { x: el.x + el.points[el.points.length - 1].x, y: el.y + el.points[el.points.length - 1].y };
      let d = `M ${p0.x} ${p0.y}`;
      let startTo = pEnd;
      let arrowFrom = p0;
      if (el.points.length === 2 && el.connectorStyle === 'zigzag') {
        const horiz = Math.abs(pEnd.x - p0.x) >= Math.abs(pEnd.y - p0.y);
        if (horiz) {
          const mx = (p0.x + pEnd.x) / 2;
          d = `M ${p0.x} ${p0.y} L ${mx} ${p0.y} L ${mx} ${pEnd.y} L ${pEnd.x} ${pEnd.y}`;
          startTo = { x: mx, y: p0.y };
          arrowFrom = { x: mx, y: pEnd.y };
        } else {
          const my = (p0.y + pEnd.y) / 2;
          d = `M ${p0.x} ${p0.y} L ${p0.x} ${my} L ${pEnd.x} ${my} L ${pEnd.x} ${pEnd.y}`;
          startTo = { x: p0.x, y: my };
          arrowFrom = { x: pEnd.x, y: my };
        }
      } else if (el.points.length === 2 && el.connectorStyle === 'curved') {
        const dx = pEnd.x - p0.x;
        const dy = pEnd.y - p0.y;
        const horiz = Math.abs(dx) >= Math.abs(dy);
        const cp1 = horiz ? { x: p0.x + dx * 0.5, y: p0.y } : { x: p0.x, y: p0.y + dy * 0.5 };
        const cp2 = horiz ? { x: pEnd.x - dx * 0.5, y: pEnd.y } : { x: pEnd.x, y: pEnd.y - dy * 0.5 };
        d = `M ${p0.x} ${p0.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${pEnd.x} ${pEnd.y}`;
        startTo = cp1;
        arrowFrom = cp2;
      } else {
        for (let i = 1; i < el.points.length; i++) {
          d += ` L ${el.x + el.points[i].x} ${el.y + el.points[i].y}`;
        }
        startTo = { x: el.x + el.points[1].x, y: el.y + el.points[1].y };
        const prev = el.points[el.points.length - 2];
        arrowFrom = { x: el.x + prev.x, y: el.y + prev.y };
      }
      const dash = el.dashed ? ' stroke-dasharray="6 4"' : '';
      nodes.push(`<path d="${d}" fill="none" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}"${dash} />`);
      if (el.ermCardinality && el.ermCardinality !== 'none') {
        const footPath = (fx: number, fy: number, tx: number, ty: number, kind: '1' | 'n') => {
          const a = Math.atan2(ty - fy, tx - fx);
          const ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
          if (kind === '1') {
            return [6, 11]
              .map((dist) => {
                const bx = tx - ux * dist, by = ty - uy * dist;
                return `M ${bx + px * 5.5} ${by + py * 5.5} L ${bx - px * 5.5} ${by - py * 5.5}`;
              })
              .join(' ');
          }
          const bx = tx - ux * 12, by = ty - uy * 12;
          return `M ${bx + px * 5.5} ${by + py * 5.5} L ${bx - px * 5.5} ${by - py * 5.5} M ${bx} ${by} L ${tx + px * 6.5} ${ty + py * 6.5} M ${bx} ${by} L ${tx} ${ty} M ${bx} ${by} L ${tx - px * 6.5} ${ty - py * 6.5}`;
        };
        const [lk, rk] = el.ermCardinality.split(':');
        nodes.push(`<path d="${footPath(startTo.x, startTo.y, p0.x, p0.y, lk === '1' ? '1' : 'n')}" fill="none" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" />`);
        nodes.push(`<path d="${footPath(arrowFrom.x, arrowFrom.y, pEnd.x, pEnd.y, rk === '1' ? '1' : 'n')}" fill="none" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" />`);
      } else if (el.type === 'arrow') {
        const ang = Math.atan2(pEnd.y - arrowFrom.y, pEnd.x - arrowFrom.x);
        const ax1 = pEnd.x - 9 * Math.cos(ang - Math.PI / 6);
        const ay1 = pEnd.y - 9 * Math.sin(ang - Math.PI / 6);
        const ax2 = pEnd.x - 9 * Math.cos(ang + Math.PI / 6);
        const ay2 = pEnd.y - 9 * Math.sin(ang + Math.PI / 6);
        nodes.push(`<path d="M ${ax1} ${ay1} L ${pEnd.x} ${pEnd.y} L ${ax2} ${ay2}" fill="none" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" />`);
      }
      if (el.text) {
        const mx = (p0.x + pEnd.x) / 2;
        const my = (p0.y + pEnd.y) / 2;
        const pw = el.text.length * 6.5 + 14;
        nodes.push(`<rect x="${mx - pw / 2}" y="${my - 10}" width="${pw}" height="20" rx="6" fill="${isDark ? '#18181b' : '#ffffff'}" stroke="${isDark ? '#3f3f46' : '#e2e8f0'}" stroke-width="1" />`);
        nodes.push(`<text x="${mx}" y="${my}" text-anchor="middle" dominant-baseline="middle" fill="${isDark ? '#e4e4e7' : '#334155'}" font-size="11" font-family="Inter, sans-serif">${escapeXml(el.text)}</text>`);
      }
    } else if (el.type === 'freedraw' && el.points && el.points.length > 1) {
      const d = `M ${el.x + el.points[0].x} ${el.y + el.points[0].y} ` + el.points.slice(1).map((p) => `L ${el.x + p.x} ${el.y + p.y}`).join(' ');
      nodes.push(`<path d="${d}" fill="none" stroke="${escapeXml(el.stroke)}" stroke-width="${el.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" />`);
    } else if (el.type === 'text' && el.text) {
      const fs = el.fontSize || 14;
      el.text.split('\n').forEach((ln, i) => {
        nodes.push(`<text x="${el.x}" y="${el.y + fs + i * fs * 1.35}" fill="${escapeXml(el.stroke)}" font-size="${fs}" font-family="Inter, sans-serif">${escapeXml(ln)}</text>`);
      });
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" style="background:${isDark ? '#121215' : '#ffffff'}">
  <defs>
    <marker id="rubber-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5" fill="none" stroke="#60a5fa" stroke-width="1.5" />
    </marker>
  </defs>
  ${nodes.join('\n  ')}
</svg>`;
}
