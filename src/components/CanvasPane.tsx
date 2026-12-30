import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Copy,
  Group,
  HelpCircle,
  Minus,
  MoreHorizontal,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  Slash,
  Trash2,
  Ungroup,
  X,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import type { CanvasElement, Point } from '../types/rubber';
import { CanvasToolbar } from './CanvasToolbar';
import { findIcon, onIconsLoaded } from '../icons/catalog';
import { renderUiWidget, UI_WIDGET_TYPES } from '../canvas/renderUiWidgets';

const STROKE_PALETTE = ['#a1a1aa', '#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#f472b6'];

// Cache compiled Path2D objects so icon SVG paths are parsed once and reused across frames
const PATH2D_CACHE = new Map<string, Path2D>();
function getCachedPath2D(svgPath: string): Path2D {
  let p = PATH2D_CACHE.get(svgPath);
  if (!p) {
    p = new Path2D(svgPath);
    PATH2D_CACHE.set(svgPath, p);
  }
  return p;
}

// Cache rasterized SVG HTMLImageElement objects for stroke-based Iconoir & Social icons
const SVG_IMG_CACHE = new Map<string, HTMLImageElement>();
function getCachedSvgImage(
  svgBody: string,
  color: string,
  viewBox = '0 0 24 24',
  onLoad: () => void
): HTMLImageElement | null {
  const key = `${viewBox}::${color}::${svgBody}`;
  const existing = SVG_IMG_CACHE.get(key);
  if (existing) return existing.complete ? existing : null;
  const coloredBody = svgBody.replace(/currentColor/g, color);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="128" height="128">${coloredBody}</svg>`;
  const img = new Image();
  img.onload = onLoad;
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  SVG_IMG_CACHE.set(key, img);
  return null;
}

function isContainerElement(el: CanvasElement): boolean {
  return (
    el.type === 'figure' ||
    el.type === 'ui-section-box' ||
    el.type === 'ui-mini-node' ||
    el.type === 'ui-swimlane'
  );
}

function collectContainerChildren(
  container: CanvasElement,
  all: CanvasElement[],
  out: Set<string>,
  visited = new Set<string>()
) {
  if (visited.has(container.id)) return;
  visited.add(container.id);
  const cArea = container.width * container.height;

  for (const child of all) {
    if (child.id === container.id || child.hidden || child.locked) continue;
    if (child.type === 'line' || child.type === 'arrow') continue;

    const isDirectFigureChild = container.type === 'figure' && child.figureId === container.id;
    const cx = child.x + child.width / 2;
    const cy = child.y + child.height / 2;
    const isSpatiallyInside =
      container.type !== 'figure' &&
      cx >= container.x &&
      cx <= container.x + container.width &&
      cy >= container.y &&
      cy <= container.y + container.height &&
      child.width * child.height < cArea;

    if (isDirectFigureChild || isSpatiallyInside) {
      out.add(child.id);
      if (isContainerElement(child)) {
        collectContainerChildren(child, all, out, visited);
      }
    }
  }

  for (const conn of all) {
    if ((conn.type !== 'line' && conn.type !== 'arrow') || conn.hidden || conn.locked) continue;
    if (
      conn.startElementId &&
      conn.endElementId &&
      (out.has(conn.startElementId) || conn.startElementId === container.id) &&
      (out.has(conn.endElementId) || conn.endElementId === container.id)
    ) {
      out.add(conn.id);
    }
  }
}

type HandlePos = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
type AnchorSide = 'top' | 'right' | 'bottom' | 'left';

function getResizeHandles(
  b: { x: number; y: number; width: number; height: number },
  zoom: number
): [HandlePos, number, number][] {
  const list: [HandlePos, number, number][] = [
    ['nw', b.x - 3, b.y - 3],
    ['ne', b.x + b.width + 3, b.y - 3],
    ['sw', b.x - 3, b.y + b.height + 3],
    ['se', b.x + b.width + 3, b.y + b.height + 3],
  ];
  if (b.width * zoom > 36) {
    list.push(['n', b.x + b.width / 2, b.y - 3]);
    list.push(['s', b.x + b.width / 2, b.y + b.height + 3]);
  }
  if (b.height * zoom > 36) {
    list.push(['w', b.x - 3, b.y + b.height / 2]);
    list.push(['e', b.x + b.width + 3, b.y + b.height / 2]);
  }
  return list;
}

function getResizeCursor(pos: HandlePos): string {
  if (pos === 'nw' || pos === 'se') return 'nwse-resize';
  if (pos === 'ne' || pos === 'sw') return 'nesw-resize';
  if (pos === 'n' || pos === 's') return 'ns-resize';
  return 'ew-resize';
}

function isConnectableElement(el: CanvasElement): boolean {
  return el.type !== 'line' && el.type !== 'arrow' && el.type !== 'freedraw' && !el.hidden;
}

function countSideConnectors(allElements: CanvasElement[], elId: string, side: AnchorSide): number {
  let n = 0;
  for (const c of allElements) {
    if (c.type !== 'arrow' && c.type !== 'line') continue;
    if (c.startElementId === elId && c.startAnchor === side) n++;
    if (c.endElementId === elId && c.endAnchor === side) n++;
  }
  return n;
}

function gradualOffsets(count: number, isHoveredEdge: boolean): number[] {
  if (count >= 4) return [0.12, 0.2, 0.35, 0.5, 0.65, 0.8, 0.88];
  if (count >= 2) return [0.2, 0.35, 0.5, 0.65, 0.8];
  if (count >= 1 || isHoveredEdge) return [0.35, 0.5, 0.65];
  return [0.5];
}

function getElementAnchors(
  el: CanvasElement,
  allElements: CanvasElement[] = [],
  pointerWorld?: Point | null,
  proximityTol = 26
): { side: AnchorSide; offset: number; x: number; y: number }[] {
  const out: { side: AnchorSide; offset: number; x: number; y: number }[] = [];
  const nearX = pointerWorld && pointerWorld.x >= el.x - 10 && pointerWorld.x <= el.x + el.width + 10;
  const nearY = pointerWorld && pointerWorld.y >= el.y - 10 && pointerWorld.y <= el.y + el.height + 10;

  const topCount = countSideConnectors(allElements, el.id, 'top');
  const topHover = Boolean(nearX && pointerWorld && Math.abs(pointerWorld.y - el.y) <= proximityTol && el.width >= 120);
  for (const offset of gradualOffsets(topCount, topHover)) {
    out.push({ side: 'top', offset, x: el.x + el.width * offset, y: el.y });
  }

  const bottomCount = countSideConnectors(allElements, el.id, 'bottom');
  const bottomHover = Boolean(nearX && pointerWorld && Math.abs(pointerWorld.y - (el.y + el.height)) <= proximityTol && el.width >= 120);
  for (const offset of gradualOffsets(bottomCount, bottomHover)) {
    out.push({ side: 'bottom', offset, x: el.x + el.width * offset, y: el.y + el.height });
  }

  const leftCount = countSideConnectors(allElements, el.id, 'left');
  const leftHover = Boolean(nearY && pointerWorld && Math.abs(pointerWorld.x - el.x) <= proximityTol && el.height >= 100);
  for (const offset of gradualOffsets(leftCount, leftHover)) {
    out.push({ side: 'left', offset, x: el.x, y: el.y + el.height * offset });
  }

  const rightCount = countSideConnectors(allElements, el.id, 'right');
  const rightHover = Boolean(nearY && pointerWorld && Math.abs(pointerWorld.x - (el.x + el.width)) <= proximityTol && el.height >= 100);
  for (const offset of gradualOffsets(rightCount, rightHover)) {
    out.push({ side: 'right', offset, x: el.x + el.width, y: el.y + el.height * offset });
  }

  return out;
}

function getAnchorPoint(el: CanvasElement, side: AnchorSide, offset = 0.5): Point {
  if (side === 'top') return { x: el.x + el.width * offset, y: el.y };
  if (side === 'right') return { x: el.x + el.width, y: el.y + el.height * offset };
  if (side === 'bottom') return { x: el.x + el.width * offset, y: el.y + el.height };
  return { x: el.x, y: el.y + el.height * offset };
}

function findNearestAnchor(
  elements: CanvasElement[],
  wx: number,
  wy: number,
  maxDist: number,
  excludeId?: string
): { elementId: string; side: AnchorSide; offset: number; x: number; y: number } | null {
  let best: { elementId: string; side: AnchorSide; offset: number; x: number; y: number; dist: number } | null = null;
  for (const el of elements) {
    if (!isConnectableElement(el) || el.id === excludeId) continue;
    for (const a of getElementAnchors(el, elements, { x: wx, y: wy }, maxDist + 14)) {
      const dist = Math.hypot(a.x - wx, a.y - wy);
      if (dist <= maxDist && (!best || dist < best.dist)) {
        best = { elementId: el.id, side: a.side, offset: a.offset, x: a.x, y: a.y, dist };
      }
    }
  }
  return best
    ? { elementId: best.elementId, side: best.side, offset: best.offset, x: best.x, y: best.y }
    : null;
}

function syncConnectedArrows(allElements: CanvasElement[]): CanvasElement[] {
  const byId = new Map(allElements.map((e) => [e.id, e]));
  let changed = false;
  const out = allElements.map((el) => {
    if ((el.type !== 'arrow' && el.type !== 'line') || (!el.startElementId && !el.endElementId)) {
      return el;
    }
    const pts = el.points && el.points.length >= 2
      ? el.points
      : [{ x: 0, y: 0 }, { x: el.width, y: el.height }];
    let absStart = { x: el.x + pts[0].x, y: el.y + pts[0].y };
    let absEnd = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
    let updated = false;

    if (el.startElementId && el.startAnchor) {
      const target = byId.get(el.startElementId);
      if (target) {
        absStart = getAnchorPoint(target, el.startAnchor, el.startOffset ?? 0.5);
        updated = true;
      }
    }
    if (el.endElementId && el.endAnchor) {
      const target = byId.get(el.endElementId);
      if (target) {
        absEnd = getAnchorPoint(target, el.endAnchor, el.endOffset ?? 0.5);
        updated = true;
      }
    }
    if (!updated) return el;
    changed = true;
    const dx = absEnd.x - absStart.x;
    const dy = absEnd.y - absStart.y;
    return {
      ...el,
      x: absStart.x,
      y: absStart.y,
      width: Math.abs(dx),
      height: Math.abs(dy),
      points: [{ x: 0, y: 0 }, { x: dx, y: dy }],
    };
  });
  return changed ? out : allElements;
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  size = 9
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - size * Math.cos(angle - Math.PI / 6),
    toY - size * Math.sin(angle - Math.PI / 6)
  );
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - size * Math.cos(angle + Math.PI / 6),
    toY - size * Math.sin(angle + Math.PI / 6)
  );
  ctx.stroke();
}

function drawCrowsFoot(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  kind: '1' | 'n'
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const px = -uy;
  const py = ux;
  ctx.beginPath();
  if (kind === '1') {
    for (const d of [6, 11]) {
      const bx = toX - ux * d;
      const by = toY - uy * d;
      ctx.moveTo(bx + px * 5.5, by + py * 5.5);
      ctx.lineTo(bx - px * 5.5, by - py * 5.5);
    }
  } else {
    const bx = toX - ux * 12;
    const by = toY - uy * 12;
    ctx.moveTo(bx + px * 5.5, by + py * 5.5);
    ctx.lineTo(bx - px * 5.5, by - py * 5.5);
    ctx.moveTo(bx, by);
    ctx.lineTo(toX + px * 6.5, toY + py * 6.5);
    ctx.moveTo(bx, by);
    ctx.lineTo(toX, toY);
    ctx.moveTo(bx, by);
    ctx.lineTo(toX - px * 6.5, toY - py * 6.5);
  }
  ctx.stroke();
}

function getElementBounds(el: CanvasElement) {
  if ((el.type === 'line' || el.type === 'arrow' || el.type === 'freedraw') && el.points && el.points.length >= 2) {
    const xs = el.points.map((p) => el.x + p.x);
    const ys = el.points.map((p) => el.y + p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);
    return {
      x: minX,
      y: minY,
      width: Math.max(maxX - minX, 12),
      height: Math.max(maxY - minY, 12),
    };
  }
  return { x: el.x, y: el.y, width: el.width, height: el.height };
}

function getFigureHeaderWidth(title?: string): number {
  const label = title || 'Figure';
  return Math.max(84, label.length * 7.8 + 26);
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  if (maxX < rx || minX > rx + rw || maxY < ry || minY > ry + rh) return false;
  // Axis-aligned fast path + Liang-Barsky / sampled fallback
  if (Math.abs(x1 - x2) < 0.5 || Math.abs(y1 - y2) < 0.5) return true;
  for (let i = 1; i <= 8; i++) {
    const t = i / 9;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (px >= rx && px <= rx + rw && py >= ry && py <= ry + rh) return true;
  }
  return false;
}

interface ObstacleRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function getConnectorObstacles(el: CanvasElement, allElements: CanvasElement[]): ObstacleRect[] {
  const pad = 12;
  const out: ObstacleRect[] = [];
  for (const o of allElements) {
    if (
      !isConnectableElement(o) ||
      o.type === 'figure' ||
      o.id === el.id ||
      o.id === el.startElementId ||
      o.id === el.endElementId
    ) {
      continue;
    }
    out.push({
      x: o.x - pad,
      y: o.y - pad,
      width: o.width + pad * 2,
      height: o.height + pad * 2,
    });
  }
  return out;
}

function pathBlockingObstacles(pts: Point[], obstacles: ObstacleRect[]): ObstacleRect[] {
  const hits: ObstacleRect[] = [];
  for (const obs of obstacles) {
    let hit = false;
    for (let i = 1; i < pts.length; i++) {
      if (segmentIntersectsRect(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, obs.x, obs.y, obs.width, obs.height)) {
        hit = true;
        break;
      }
    }
    if (hit) hits.push(obs);
  }
  return hits;
}

function pathLength(pts: Point[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return total;
}

function anchorStub(pt: Point, side?: AnchorSide, dist = 22): Point {
  if (side === 'top') return { x: pt.x, y: pt.y - dist };
  if (side === 'right') return { x: pt.x + dist, y: pt.y };
  if (side === 'bottom') return { x: pt.x, y: pt.y + dist };
  if (side === 'left') return { x: pt.x - dist, y: pt.y };
  return pt;
}

function simplifyOrthogonal(pts: Point[]): Point[] {
  const out: Point[] = [];
  for (const p of pts) {
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(prev.x - p.x, prev.y - p.y) > 0.5) {
      out.push(p);
    }
  }
  return out;
}

function computeOrthogonalRoute(el: CanvasElement, allElements: CanvasElement[]): Point[] {
  const pts = el.points && el.points.length >= 2 ? el.points : [{ x: 0, y: 0 }, { x: el.width, y: el.height }];
  const p0 = { x: el.x + pts[0].x, y: el.y + pts[0].y };
  const pEnd = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
  const s1 = anchorStub(p0, el.startAnchor, 22);
  const s2 = anchorStub(pEnd, el.endAnchor, 22);

  const dx = s2.x - s1.x;
  const dy = s2.y - s1.y;
  const preferHoriz =
    el.startAnchor === 'left' ||
    el.startAnchor === 'right' ||
    (el.startAnchor !== 'top' && el.startAnchor !== 'bottom' && Math.abs(dx) >= Math.abs(dy));

  const primary = simplifyOrthogonal(
    preferHoriz
      ? [p0, s1, { x: (s1.x + s2.x) / 2, y: s1.y }, { x: (s1.x + s2.x) / 2, y: s2.y }, s2, pEnd]
      : [p0, s1, { x: s1.x, y: (s1.y + s2.y) / 2 }, { x: s2.x, y: (s1.y + s2.y) / 2 }, s2, pEnd]
  );

  const obstacles = getConnectorObstacles(el, allElements);
  const blocking = pathBlockingObstacles(primary, obstacles);
  if (blocking.length === 0) return primary;

  // Compute union bounding box of blocking obstacles + try long-route detours around them
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const b of blocking) {
    minX = Math.min(minX, b.x);
    minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.width);
    maxY = Math.max(maxY, b.y + b.height);
  }
  const margin = 16;
  const topLane = minY - margin;
  const bottomLane = maxY + margin;
  const leftLane = minX - margin;
  const rightLane = maxX + margin;

  const candidates: Point[][] = [
    // Alternate axis L/Z
    simplifyOrthogonal([p0, s1, { x: s1.x, y: s2.y }, s2, pEnd]),
    simplifyOrthogonal([p0, s1, { x: s2.x, y: s1.y }, s2, pEnd]),
    // Detour over top
    simplifyOrthogonal([p0, s1, { x: s1.x, y: topLane }, { x: s2.x, y: topLane }, s2, pEnd]),
    // Detour under bottom
    simplifyOrthogonal([p0, s1, { x: s1.x, y: bottomLane }, { x: s2.x, y: bottomLane }, s2, pEnd]),
    // Detour around left
    simplifyOrthogonal([p0, s1, { x: leftLane, y: s1.y }, { x: leftLane, y: s2.y }, s2, pEnd]),
    // Detour around right
    simplifyOrthogonal([p0, s1, { x: rightLane, y: s1.y }, { x: rightLane, y: s2.y }, s2, pEnd]),
  ];

  let bestClear: Point[] | null = null;
  let bestClearLen = Infinity;
  let leastBlocked: Point[] = primary;
  let leastBlockedCount = blocking.length;

  for (const cand of candidates) {
    const hits = pathBlockingObstacles(cand, obstacles);
    const len = pathLength(cand);
    if (hits.length === 0 && len < bestClearLen) {
      bestClear = cand;
      bestClearLen = len;
    } else if (hits.length < leastBlockedCount) {
      leastBlocked = cand;
      leastBlockedCount = hits.length;
    }
  }

  return bestClear || leastBlocked;
}

function getConnectorLabelPos(el: CanvasElement, allElements: CanvasElement[]): Point {
  const pts = el.points && el.points.length >= 2 ? el.points : [{ x: 0, y: 0 }, { x: el.width, y: el.height }];
  const p0 = { x: el.x + pts[0].x, y: el.y + pts[0].y };
  const pEnd = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
  if (pts.length === 2 && (el.connectorStyle === 'zigzag' || el.connectorStyle === 'curved')) {
    const route = computeOrthogonalRoute(el, allElements);
    if (el.connectorStyle === 'zigzag' && route.length >= 2) {
      // Midpoint along total polyline length
      const total = pathLength(route);
      let walk = 0;
      for (let i = 1; i < route.length; i++) {
        const seg = Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
        if (walk + seg >= total / 2 && seg > 0) {
          const t = (total / 2 - walk) / seg;
          return {
            x: route[i - 1].x + (route[i].x - route[i - 1].x) * t,
            y: route[i - 1].y + (route[i].y - route[i - 1].y) * t,
          };
        }
        walk += seg;
      }
    }
  }
  return { x: (p0.x + pEnd.x) / 2, y: (p0.y + pEnd.y) / 2 };
}

function hitTest(el: CanvasElement, wx: number, wy: number, allElements: CanvasElement[] = []): boolean {
  if ((el.type === 'line' || el.type === 'arrow') && el.points && el.points.length >= 2) {
    const pts = el.points;
    const p0 = { x: el.x + pts[0].x, y: el.y + pts[0].y };
    const pEnd = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
    const style = el.connectorStyle || 'straight';
    const tol = 8;

    if (pts.length === 2 && (style === 'zigzag' || style === 'curved')) {
      const route = computeOrthogonalRoute(el, allElements);
      for (let i = 1; i < route.length; i++) {
        if (distToSegment(wx, wy, route[i - 1].x, route[i - 1].y, route[i].x, route[i].y) <= tol) {
          return true;
        }
      }
      if (style === 'curved') {
        const dx = pEnd.x - p0.x;
        const dy = pEnd.y - p0.y;
        const preferHoriz =
          el.startAnchor === 'left' ||
          el.startAnchor === 'right' ||
          (el.startAnchor !== 'top' && el.startAnchor !== 'bottom' && Math.abs(dx) >= Math.abs(dy));
        const cp1 = preferHoriz ? { x: p0.x + dx * 0.5, y: p0.y } : { x: p0.x, y: p0.y + dy * 0.5 };
        const cp2 = preferHoriz ? { x: pEnd.x - dx * 0.5, y: pEnd.y } : { x: pEnd.x, y: pEnd.y - dy * 0.5 };
        let prev = p0;
        for (let i = 1; i <= 12; i++) {
          const t = i / 12;
          const u = 1 - t;
          const bx = u * u * u * p0.x + 3 * u * u * t * cp1.x + 3 * u * t * t * cp2.x + t * t * t * pEnd.x;
          const by = u * u * u * p0.y + 3 * u * u * t * cp1.y + 3 * u * t * t * cp2.y + t * t * t * pEnd.y;
          if (distToSegment(wx, wy, prev.x, prev.y, bx, by) <= tol) return true;
          prev = { x: bx, y: by };
        }
      }
      return false;
    }

    for (let i = 1; i < pts.length; i++) {
      if (
        distToSegment(
          wx,
          wy,
          el.x + pts[i - 1].x,
          el.y + pts[i - 1].y,
          el.x + pts[i].x,
          el.y + pts[i].y
        ) <= tol
      ) {
        return true;
      }
    }
    return false;
  }
  if (el.type === 'figure') {
    // Hit figure border or dynamic header badge
    const headerW = getFigureHeaderWidth(el.title);
    const inHeader =
      wx >= el.x && wx <= el.x + headerW && wy >= el.y - 28 && wy <= el.y + 4;
    const onBorder =
      wx >= el.x - 6 &&
      wx <= el.x + el.width + 6 &&
      wy >= el.y - 6 &&
      wy <= el.y + el.height + 6 &&
      !(
        wx > el.x + 8 &&
        wx < el.x + el.width - 8 &&
        wy > el.y + 8 &&
        wy < el.y + el.height - 8
      );
    return inHeader || onBorder;
  }
  const b = getElementBounds(el);
  return wx >= b.x - 6 && wx <= b.x + b.width + 6 && wy >= b.y - 6 && wy <= b.y + b.height + 6;
}

export const CanvasPane = memo(function CanvasPane() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const elements = useRubberStore((s) => s.file.elements);
  const setElements = useRubberStore((s) => s.setElements);
  const activeTool = useRubberStore((s) => s.activeTool);
  const setActiveTool = useRubberStore((s) => s.setActiveTool);
  const connectorStyle = useRubberStore((s) => s.connectorStyle);
  const setIconPickerOpen = useRubberStore((s) => s.setIconPickerOpen);
  const isWireframeOpen = useRubberStore((s) => s.isWireframeOpen);
  const setWireframeOpen = useRubberStore((s) => s.setWireframeOpen);
  const pendingIcon = useRubberStore((s) => s.pendingIcon);
  const setPendingIcon = useRubberStore((s) => s.setPendingIcon);
  const selectedIds = useRubberStore((s) => s.selectedIds);
  const setSelectedIds = useRubberStore((s) => s.setSelectedIds);
  const viewport = useRubberStore((s) => s.viewport);
  const setViewport = useRubberStore((s) => s.setViewport);
  const deleteSelected = useRubberStore((s) => s.deleteSelected);
  const updateElement = useRubberStore((s) => s.updateElement);
  const snapToGrid = useRubberStore((s) => s.snapToGrid);
  const showHome = useRubberStore((s) => s.showHome);
  const viewMode = useRubberStore((s) => s.viewMode);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [hoverCursor, setHoverCursor] = useState<string>('default');
  const [openMenu, setOpenMenu] = useState<'none' | 'color' | 'fill' | 'weight' | 'size' | 'fontStyle' | 'connectorStyle' | 'ermCardinality' | 'more'>('none');
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [iconsRev, setIconsRev] = useState(0);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [showHotkeys, setShowHotkeys] = useState(false);
  const [showCanvasSearch, setShowCanvasSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const searchableElements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = elements.filter((el) => !el.hidden && el.type !== 'freedraw');
    if (!q) return list.slice(0, 10);
    return list
      .filter((el) => {
        const hay = [
          el.text,
          el.title,
          el.uiLabel,
          el.body,
          el.iconName,
          el.type.replace('ui-', ''),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 12);
  }, [elements, searchQuery]);

  const jumpToElement = useCallback(
    (el: CanvasElement) => {
      const b = getElementBounds(el);
      const pad = 120;
      const fitZoom =
        canvasSize.w > 0 && canvasSize.h > 0
          ? Math.min(
              1.15,
              Math.max(
                0.35,
                Math.min(
                  (canvasSize.w - pad * 2) / Math.max(40, b.width),
                  (canvasSize.h - pad * 2) / Math.max(40, b.height)
                )
              )
            )
          : 1;
      const targetZoom = Math.min(fitZoom, Math.max(0.75, viewport.zoom));
      setViewport({
        zoom: targetZoom,
        x: canvasSize.w / 2 - (b.x + b.width / 2) * targetZoom,
        y: canvasSize.h / 2 - (b.y + b.height / 2) * targetZoom,
      });
      setSelectedIds([el.id]);
      setActiveTool('select');
    },
    [canvasSize.h, canvasSize.w, setActiveTool, setSelectedIds, setViewport, viewport.zoom]
  );

  useEffect(() => {
    return onIconsLoaded(() => setIconsRev((r) => r + 1));
  }, []);

  // Track container size smoothly so switching Both <-> Canvas full window resizes instantly
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      setCanvasSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Memoize z-sorted elements so viewport/selection/cursor changes skip re-sorting
  const sortedElements = useMemo(() => {
    return [...elements].sort((a, b) => {
      if (a.type === 'figure' && b.type !== 'figure') return -1;
      if (a.type !== 'figure' && b.type === 'figure') return 1;
      return a.zIndex - b.zIndex;
    });
  }, [elements]);

  const interactionRef = useRef<{
    mode: 'none' | 'pan' | 'drag' | 'resize' | 'draw' | 'freedraw' | 'marquee';
    startScreen: Point;
    startWorld: Point;
    startViewport: Point;
    resizeHandle?: HandlePos;
    targetId?: string;
    origPositions?: Record<string, { x: number; y: number; width: number; height: number }>;
    origPoints?: { x: number; y: number }[];
    origElOrigin?: Point;
    origFontSize?: number;
    origType?: CanvasElement['type'];
    origBaseWidth?: number;
    origBaseHeight?: number;
    draftElement?: CanvasElement;
    marqueeRect?: { x: number; y: number; width: number; height: number };
    snapGuides?: { axis: 'x' | 'y'; pos: number }[];
    hoveredAnchor?: { elementId: string; side: AnchorSide; offset: number; x: number; y: number } | null;
    pointerWorld?: Point | null;
  }>({
    mode: 'none',
    startScreen: { x: 0, y: 0 },
    startWorld: { x: 0, y: 0 },
    startViewport: { x: 0, y: 0 },
  });

  const screenToWorld = useCallback(
    (clientX: number, clientY: number): Point => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - viewport.x) / viewport.zoom,
        y: (clientY - rect.top - viewport.y) / viewport.zoom,
      };
    },
    [viewport]
  );

  // Keyboard shortcuts for tools & delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        const activeEl = document.activeElement as HTMLElement | null;
        const activeTag = activeEl?.tagName;
        if (
          !showHome &&
          viewMode !== 'document' &&
          activeTag !== 'INPUT' &&
          activeTag !== 'TEXTAREA' &&
          activeTag !== 'SELECT' &&
          !activeEl?.isContentEditable
        ) {
          e.preventDefault();
          setShowCanvasSearch(true);
          setSearchIndex(0);
          setTimeout(() => searchInputRef.current?.focus(), 0);
        }
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }
      if (e.code === 'Space') {
        setIsSpaceDown(true);
      }
      if (e.key === 'Escape') {
        setSelectedIds([]);
        setOpenMenu('none');
        setContextMenu(null);
        setShowHotkeys(false);
        setShowCanvasSearch(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        setViewport({ x: 40, y: 40, zoom: 1 });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l' && selectedIds.length > 0) {
        e.preventDefault();
        const idSet = new Set(selectedIds);
        const allLocked = elements.filter((el) => idSet.has(el.id)).every((el) => el.locked);
        setElements(
          elements.map((el) => (idSet.has(el.id) ? { ...el, locked: !allLocked } : el)),
          true
        );
        return;
      }
      if (e.shiftKey && (e.key === '!' || e.code === 'Digit1')) {
        e.preventDefault();
        const visible = elements.filter((el) => !el.hidden);
        if (visible.length === 0 || canvasSize.w === 0) return;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const el of visible) {
          const b = getElementBounds(el);
          minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
          maxX = Math.max(maxX, b.x + b.width); maxY = Math.max(maxY, b.y + b.height);
        }
        const cw = Math.max(40, maxX - minX);
        const ch = Math.max(40, maxY - minY);
        const fz = Math.min(1, Math.max(0.2, Math.min((canvasSize.w - 160) / cw, (canvasSize.h - 160) / ch)));
        setViewport({ zoom: fz, x: canvasSize.w / 2 - ((minX + maxX) / 2) * fz, y: canvasSize.h / 2 - ((minY + maxY) / 2) * fz });
        return;
      }
      if (e.shiftKey && (e.key === '@' || e.code === 'Digit2') && selectedIds.length > 0) {
        e.preventDefault();
        const selEls = elements.filter((el) => selectedIds.includes(el.id) && !el.hidden);
        if (selEls.length === 0 || canvasSize.w === 0) return;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const el of selEls) {
          const b = getElementBounds(el);
          minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
          maxX = Math.max(maxX, b.x + b.width); maxY = Math.max(maxY, b.y + b.height);
        }
        const cw = Math.max(40, maxX - minX);
        const ch = Math.max(40, maxY - minY);
        const fz = Math.min(1.5, Math.max(0.2, Math.min((canvasSize.w - 160) / cw, (canvasSize.h - 160) / ch)));
        setViewport({ zoom: fz, x: canvasSize.w / 2 - ((minX + maxX) / 2) * fz, y: canvasSize.h / 2 - ((minY + maxY) / 2) * fz });
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        const activeEl = document.activeElement as HTMLElement | null;
        const activeTag = activeEl?.tagName;
        if (
          !showHome &&
          viewMode !== 'document' &&
          activeTag !== 'INPUT' &&
          activeTag !== 'TEXTAREA' &&
          activeTag !== 'SELECT' &&
          !activeEl?.isContentEditable
        ) {
          e.preventDefault();
          setSelectedIds(
            elements.filter((el) => !el.hidden && !el.locked).map((el) => el.id)
          );
          setActiveTool('select');
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedIds.length > 0) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && !(document.activeElement as HTMLElement)?.isContentEditable) {
          const selSet = new Set(selectedIds);
          // Include figure children if a figure is selected
          for (const id of selectedIds) {
            const item = elements.find((el) => el.id === id);
            if (item?.type === 'figure') {
              elements.forEach((child) => {
                if (child.figureId === item.id) selSet.add(child.id);
              });
            }
          }
          const copied = elements.filter((el) => selSet.has(el.id));
          try {
            localStorage.setItem('rubber_clipboard_v1', JSON.stringify(copied));
          } catch {
            // ignore quota errors
          }
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && !(document.activeElement as HTMLElement)?.isContentEditable) {
          try {
            const raw = localStorage.getItem('rubber_clipboard_v1');
            if (!raw) return;
            const parsed = JSON.parse(raw) as CanvasElement[];
            if (!Array.isArray(parsed) || parsed.length === 0) return;
            e.preventDefault();
            const idMap = new Map<string, string>();
            const groupMap = new Map<string, string>();
            const baseTs = Date.now();
            parsed.forEach((el, idx) => {
              idMap.set(el.id, `${el.type === 'figure' ? 'fig' : 'el'}-${baseTs}-${idx}`);
              if (el.groupId && !groupMap.has(el.groupId)) {
                groupMap.set(el.groupId, `grp-${baseTs}-${groupMap.size}`);
              }
            });
            const pasted: CanvasElement[] = parsed.map((el, idx) => ({
              ...el,
              id: idMap.get(el.id)!,
              x: el.x + 24,
              y: el.y + 24,
              figureId: el.figureId ? idMap.get(el.figureId) : undefined,
              groupId: el.groupId ? groupMap.get(el.groupId) : undefined,
              startElementId: el.startElementId ? idMap.get(el.startElementId) : undefined,
              endElementId: el.endElementId ? idMap.get(el.endElementId) : undefined,
              zIndex: elements.length + idx + 1,
            }));
            setElements([...elements, ...pasted], true);
            setSelectedIds(pasted.map((p) => p.id));
          } catch {
            // ignore invalid clipboard
          }
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedIds.length > 0) {
        e.preventDefault();
        const dupes = elements
          .filter((el) => selectedIds.includes(el.id))
          .map((el, idx) => ({
            ...el,
            id: `${el.type === 'figure' ? 'fig' : 'el'}-${Date.now()}-${idx}`,
            x: el.x + 20,
            y: el.y + 20,
            zIndex: elements.length + idx + 1,
          }));
        setElements([...elements, ...dupes], true);
        setSelectedIds(dupes.map((d) => d.id));
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g' && selectedIds.length > 0) {
        e.preventDefault();
        if (e.shiftKey) {
          // Ungroup
          const idSet = new Set(selectedIds);
          setElements(
            elements.map((el) => (idSet.has(el.id) ? { ...el, groupId: undefined } : el)),
            true
          );
        } else if (selectedIds.length >= 2) {
          // Group
          const gid = `grp-${Date.now()}`;
          const idSet = new Set(selectedIds);
          setElements(
            elements.map((el) => (idSet.has(el.id) ? { ...el, groupId: gid } : el)),
            true
          );
        }
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedIds.length > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        const idSet = new Set(selectedIds);
        setElements(
          syncConnectedArrows(
            elements.map((el) => (idSet.has(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el))
          ),
          false
        );
        return;
      }
      if (e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === ']') {
        if (selectedIds.length > 0) {
          const maxZ = Math.max(0, ...elements.map((el) => el.zIndex));
          const idSet = new Set(selectedIds);
          setElements(elements.map((el) => (idSet.has(el.id) ? { ...el, zIndex: maxZ + 1 } : el)), true);
        }
      } else if (k === '[') {
        if (selectedIds.length > 0) {
          const minZ = Math.min(0, ...elements.map((el) => el.zIndex));
          const idSet = new Set(selectedIds);
          setElements(elements.map((el) => (idSet.has(el.id) ? { ...el, zIndex: el.type === 'figure' ? 0 : minZ - 1 } : el)), true);
        }
      } else if (k === 'v') setActiveTool('select');
      else if (k === 'h') setActiveTool('pan');
      else if (k === 'r') setActiveTool('rect');
      else if (k === 'o') setActiveTool('ellipse');
      else if (k === 'm') setActiveTool('diamond');
      else if (k === 'c') setActiveTool('connector');
      else if (k === 'a') setActiveTool('arrow');
      else if (k === 'l') setActiveTool('line');
      else if (k === 'd') setActiveTool('freedraw');
      else if (k === 't') setActiveTool('text');
      else if (k === 'f') setActiveTool('figure');
      else if (k === 'i') {
        setPendingIcon('');
        setActiveTool('icon');
        setIconPickerOpen(true);
      } else if (k === 'u') {
        setWireframeOpen(!isWireframeOpen);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setIsSpaceDown(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [canvasSize.h, canvasSize.w, deleteSelected, elements, isWireframeOpen, selectedIds, setActiveTool, setElements, setIconPickerOpen, setPendingIcon, setSelectedIds, setViewport, setWireframeOpen, showHome, viewMode]);

  // Render Canvas2D (skips redundant backing-store reallocation when size is unchanged)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvasSize.w || container.clientWidth;
    const height = canvasSize.h || container.clientHeight;
    if (width === 0 || height === 0) return;

    const targetW = Math.floor(width * dpr);
    const targetH = Math.floor(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = isDark ? '#141416' : '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    // Subtle dot grid
    const gridSpacing = 24 * viewport.zoom;
    if (gridSpacing >= 8) {
      const offsetX = ((viewport.x % gridSpacing) + gridSpacing) % gridSpacing;
      const offsetY = ((viewport.y % gridSpacing) + gridSpacing) % gridSpacing;
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
      for (let gx = offsetX; gx < width; gx += gridSpacing) {
        for (let gy = offsetY; gy < height; gy += gridSpacing) {
          ctx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
        }
      }
    }

    // Apply world transform
    ctx.translate(viewport.x, viewport.y);
    ctx.scale(viewport.zoom, viewport.zoom);

    const draft = interactionRef.current.draftElement;
    const allElements = draft ? [...sortedElements, draft] : sortedElements;
    const sorted = allElements;

    for (const el of sorted) {
      if (el.hidden) continue;
      ctx.save();
      if (typeof el.opacity === 'number') {
        ctx.globalAlpha = Math.max(0.1, Math.min(1, el.opacity));
      }
      if (el.rotation) {
        const b = getElementBounds(el);
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        ctx.translate(cx, cy);
        ctx.rotate((el.rotation * Math.PI) / 180);
        ctx.translate(-cx, -cy);
      }
      ctx.strokeStyle = el.stroke;
      ctx.fillStyle = el.fill;
      ctx.lineWidth = el.strokeWidth;
      if (el.dashed) {
        ctx.setLineDash([6, 4]);
      }

      if (UI_WIDGET_TYPES.has(el.type)) {
        const rendered = renderUiWidget(ctx, el, isDark, (url) => {
          let img = SVG_IMG_CACHE.get(url);
          if (!img) {
            img = new Image();
            img.onload = () => setCanvasSize((prev) => ({ w: prev.w, h: prev.h }));
            img.src = url;
            SVG_IMG_CACHE.set(url, img);
          }
          return img.complete ? img : null;
        });
        if (rendered) {
          ctx.restore();
          continue;
        }
      }

      if (el.type === 'figure') {
        // Figure container (light-mode aware default surface)
        const isDefaultDarkFill = el.fill === 'rgba(24, 24, 27, 0.55)';
        const isDefaultDarkStroke = el.stroke === '#3f3f46';
        ctx.fillStyle = !isDark && isDefaultDarkFill ? 'rgba(255, 255, 255, 0.78)' : el.fill;
        ctx.strokeStyle = !isDark && isDefaultDarkStroke ? '#94a3b8' : el.stroke;
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.width, el.height, 8);
        ctx.fill();
        ctx.stroke();

        // Figure header badge above top-left (hidden while inline-renaming)
        if (editingId !== el.id) {
          const label = el.title || 'Figure';
          ctx.font = '600 12px Inter, system-ui, sans-serif';
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = isDark ? '#27272a' : '#e2e8f0';
          ctx.strokeStyle = !isDark && isDefaultDarkStroke ? '#94a3b8' : el.stroke;
          ctx.beginPath();
          ctx.roundRect(el.x, el.y - 26, Math.max(64, tw + 22), 22, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isDark ? '#e4e4e7' : '#0f172a';
          ctx.fillText(label, el.x + 11, el.y - 11);
        }
      } else if (el.type === 'icon') {
        const iconMeta = findIcon(el.iconName);
        const iconColor = iconMeta?.color || el.stroke;
        if (el.dslGroupId && el.text) {
          // DSL node: draw boxed card + icon + label
          const cardScale = Math.max(0.5, Math.min(el.width / 150, el.height / 76));
          ctx.beginPath();
          ctx.roundRect(el.x, el.y, el.width, el.height, 8 * cardScale);
          ctx.fill();
          ctx.stroke();
          if (iconMeta?.svgBody) {
            const iconSize = 24 * cardScale;
            const img = getCachedSvgImage(
              iconMeta.svgBody,
              iconColor,
              iconMeta.viewBox || '0 0 24 24',
              () => setCanvasSize((prev) => ({ w: prev.w, h: prev.h }))
            );
            if (img) {
              ctx.drawImage(img, el.x + el.width / 2 - iconSize / 2, el.y + 11 * cardScale, iconSize, iconSize);
            }
          } else if (iconMeta?.svgPath) {
            ctx.save();
            const iconSize = 22 * cardScale;
            ctx.translate(el.x + el.width / 2 - iconSize / 2, el.y + 12 * cardScale);
            ctx.scale(iconSize / 24, iconSize / 24);
            ctx.fillStyle = iconColor;
            ctx.fill(getCachedPath2D(iconMeta.svgPath));
            ctx.restore();
          } else if (el.iconName) {
            const badge = iconMeta?.glyph || el.iconName.slice(0, 3).toUpperCase();
            ctx.fillStyle = iconColor;
            ctx.font = `700 ${Math.round(11 * cardScale)}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badge, el.x + el.width / 2, el.y + 23 * cardScale);
          }
          if (editingId !== el.id) {
            ctx.fillStyle = isDark ? '#f4f4f5' : '#0f172a';
            ctx.font = `${Math.round((el.fontSize || 13) * cardScale)}px Inter, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(el.text, el.x + el.width / 2, el.y + el.height * 0.68);
          }
        } else if (iconMeta?.svgBody) {
          // Standalone Iconoir outline icon: crisp scalable SVG, no box, no text
          const size = Math.max(12, Math.min(el.width, el.height));
          const ix = el.x + (el.width - size) / 2;
          const iy = el.y + (el.height - size) / 2;
          const img = getCachedSvgImage(
            iconMeta.svgBody,
            el.stroke || iconColor,
            iconMeta.viewBox || '0 0 24 24',
            () => {
              setCanvasSize((prev) => ({ w: prev.w, h: prev.h }));
            }
          );
          if (img) {
            ctx.drawImage(img, ix, iy, size, size);
          }
        } else if (iconMeta?.svgPath) {
          // Standalone icon: pure scalable vector logo, no box, no text
          ctx.save();
          const size = Math.max(12, Math.min(el.width, el.height));
          const ix = el.x + (el.width - size) / 2;
          const iy = el.y + (el.height - size) / 2;
          ctx.translate(ix, iy);
          ctx.scale(size / 24, size / 24);
          ctx.fillStyle = iconColor;
          ctx.fill(getCachedPath2D(iconMeta.svgPath));
          ctx.restore();
        } else {
          const badge = iconMeta?.glyph || (el.iconName || 'ICO').slice(0, 3).toUpperCase();
          ctx.fillStyle = iconColor;
          ctx.font = `700 ${Math.max(10, Math.min(el.width, el.height) * 0.35)}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badge, el.x + el.width / 2, el.y + el.height / 2);
        }
      } else if (el.type === 'device') {
        const r = el.borderRadius ?? (el.deviceKind === 'phone' ? 28 : el.deviceKind === 'tablet' ? 18 : 10);
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.width, el.height, r);
        ctx.fill();
        ctx.stroke();

        if (el.deviceKind === 'browser') {
          const barH = 36;
          // Minimal label above top-left corner (matching wireframe Browser spec)
          ctx.fillStyle = isDark ? '#a1a1aa' : '#475569';
          ctx.font = '13px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'bottom';
          ctx.fillText(el.title || 'Browser', el.x, el.y - 6);

          // Top chrome divider line
          ctx.strokeStyle = isDark ? 'rgba(228,228,231,0.38)' : 'rgba(30,30,30,0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(el.x, el.y + barH);
          ctx.lineTo(el.x + el.width, el.y + barH);
          ctx.stroke();

          // 3 hollow outline circles (wireframe window dots)
          [18, 32, 46].forEach((offsetX) => {
            ctx.beginPath();
            ctx.arc(el.x + offsetX, el.y + barH / 2, 3.6, 0, Math.PI * 2);
            ctx.stroke();
          });

          // Full-width hollow pill URL bar
          const urlX = el.x + 62;
          const urlW = Math.max(40, el.width - 78);
          ctx.beginPath();
          ctx.roundRect(urlX, el.y + 9, urlW, 18, 9);
          ctx.stroke();
        } else if (el.deviceKind === 'phone') {
          // Phone notch pill
          ctx.fillStyle = isDark ? '#09090b' : '#1e293b';
          ctx.beginPath();
          ctx.roundRect(el.x + el.width / 2 - 36, el.y + 10, 72, 14, 7);
          ctx.fill();
          // Home indicator bar
          ctx.fillStyle = isDark ? '#52525b' : '#94a3b8';
          ctx.beginPath();
          ctx.roundRect(el.x + el.width / 2 - 42, el.y + el.height - 14, 84, 4, 2);
          ctx.fill();
        }
      } else if (el.type === 'sticky') {
        const r = el.borderRadius ?? 6;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.28)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.width, el.height, r);
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.width, el.height, r);
        ctx.stroke();
        if (el.text && editingId !== el.id) {
          ctx.fillStyle = '#1f2937';
          ctx.font = `${el.fontSize || 13}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          const lines = el.text.split('\n');
          const lh = (el.fontSize || 13) * 1.4;
          lines.forEach((line, i) => ctx.fillText(line, el.x + 12, el.y + 14 + i * lh));
        }
      } else if (el.type === 'ui-button') {
        const r = el.borderRadius ?? 8;
        const variant = el.uiVariant;
        const fillCol =
          variant === 'delete'
            ? '#dc2626'
            : variant === 'secondary'
            ? isDark
              ? '#18181b'
              : '#ffffff'
            : variant === 'primary'
            ? '#7c3aed'
            : el.fill;
        const strokeCol =
          variant === 'delete'
            ? '#b91c1c'
            : variant === 'secondary'
            ? isDark
              ? '#3f3f46'
              : '#d4d4d8'
            : variant === 'primary'
            ? '#6d28d9'
            : el.stroke;
        const textCol =
          variant === 'secondary' ? (isDark ? '#f4f4f5' : '#18181b') : '#ffffff';

        ctx.fillStyle = fillCol;
        ctx.strokeStyle = strokeCol;
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.width, el.height, r);
        ctx.fill();
        ctx.stroke();
        if (el.text && editingId !== el.id) {
          ctx.fillStyle = textCol;
          ctx.font = `600 ${el.fontSize || 13}px Inter, system-ui, sans-serif`;
          ctx.textBaseline = 'middle';
          const iconEntry = el.iconName ? findIcon(el.iconName) : undefined;
          let iconSize = 0;
          let iconImg: HTMLImageElement | null = null;
          if (iconEntry && (iconEntry.svgBody || iconEntry.svgPath)) {
            const vb = iconEntry.viewBox || '0 0 24 24';
            const svg = iconEntry.svgBody
              ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" style="color:${textCol}">${iconEntry.svgBody}</svg>`
              : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="${textCol}"><path d="${iconEntry.svgPath}"/></svg>`;
            const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
            let img = SVG_IMG_CACHE.get(url);
            if (!img) {
              img = new Image();
              img.onload = () => setCanvasSize((prev) => ({ w: prev.w, h: prev.h }));
              img.src = url;
              SVG_IMG_CACHE.set(url, img);
            }
            if (img.complete && img.naturalWidth > 0) {
              iconImg = img;
              iconSize = Math.min(18, Math.max(12, el.height * 0.42));
            }
          }
          if (iconImg) {
            const tw = ctx.measureText(el.text).width;
            const gap = 7;
            const startX = el.x + (el.width - (iconSize + gap + tw)) / 2;
            ctx.drawImage(iconImg, startX, el.y + (el.height - iconSize) / 2, iconSize, iconSize);
            ctx.textAlign = 'left';
            ctx.fillText(el.text, startX + iconSize + gap, el.y + el.height / 2);
          } else {
            ctx.textAlign = 'center';
            ctx.fillText(el.text, el.x + el.width / 2, el.y + el.height / 2);
          }
        }
      } else if (el.type === 'ui-input') {
        const r = el.borderRadius ?? 8;
        const hasLabel = Boolean(el.uiLabel);
        const hasHint = Boolean(el.uiHint);
        const boxY = hasLabel ? el.y + 20 : el.y;
        const hintSpace = hasHint ? 18 : 0;
        const boxH = Math.max(28, el.height - (hasLabel ? 20 : 0) - hintSpace);

        if (hasLabel) {
          ctx.fillStyle = isDark ? '#f4f4f5' : '#18181b';
          ctx.font = '500 12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(el.uiLabel || '', el.x, el.y);
          if (el.uiRequired) {
            const lw = ctx.measureText(el.uiLabel || '').width;
            ctx.fillStyle = '#7c3aed';
            ctx.fillText(' *', el.x + lw, el.y);
          }
        }

        const neutralInputFills = new Set(['#18181b', '#0f0f12', '#1c1c21', '#ffffff', '#f8fafc', '#f1f5f9']);
        const neutralInputStrokes = new Set(['#3f3f46', '#52525b', '#d4d4d8', '#cbd5e1', '#94a3b8']);
        ctx.fillStyle = neutralInputFills.has(el.fill.toLowerCase())
          ? isDark
            ? '#18181b'
            : '#ffffff'
          : el.fill;
        ctx.strokeStyle = neutralInputStrokes.has(el.stroke.toLowerCase())
          ? isDark
            ? '#3f3f46'
            : '#d4d4d8'
          : el.stroke;
        ctx.beginPath();
        ctx.roundRect(el.x, boxY, el.width, boxH, r);
        ctx.fill();
        ctx.stroke();
        if (el.text && editingId !== el.id) {
          ctx.fillStyle = isDark ? '#a1a1aa' : '#64748b';
          ctx.font = `${el.fontSize || 12}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.text, el.x + 12, boxY + boxH / 2);
        }
        if (hasHint) {
          ctx.fillStyle = isDark ? '#a1a1aa' : '#64748b';
          ctx.font = '11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(el.uiHint || '', el.x, boxY + boxH + 5);
        }
      } else if (el.type === 'ui-card') {
        const r = el.borderRadius ?? 12;
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.width, el.height, r);
        ctx.fill();
        ctx.stroke();

        let cursorY = el.y + 16;
        if (el.text && editingId !== el.id) {
          ctx.fillStyle = isDark ? '#f4f4f5' : '#0f172a';
          ctx.font = `600 ${el.fontSize || 14}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(el.text, el.x + 16, cursorY);
          cursorY += (el.fontSize || 14) + 12;
        }

        const hasBody = Boolean(el.body && el.body.trim());
        const hasImage = Boolean(el.imageUrl && el.imageUrl.trim());

        if (hasBody) {
          ctx.fillStyle = isDark ? '#a1a1aa' : '#475569';
          ctx.font = '12px Inter, system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          const maxW = Math.max(40, el.width - 32);
          const words = el.body!.split(/\s+/);
          let line = '';
          for (const w of words) {
            const test = line ? `${line} ${w}` : w;
            if (ctx.measureText(test).width > maxW && line) {
              ctx.fillText(line, el.x + 16, cursorY);
              cursorY += 17;
              line = w;
            } else {
              line = test;
            }
          }
          if (line) {
            ctx.fillText(line, el.x + 16, cursorY);
            cursorY += 22;
          }
        }

        if (hasImage) {
          const imgKey = `card-img::${el.imageUrl}`;
          let img = SVG_IMG_CACHE.get(imgKey);
          if (!img) {
            img = new Image();
            img.onload = () => setCanvasSize((prev) => ({ w: prev.w, h: prev.h }));
            img.src = el.imageUrl!;
            SVG_IMG_CACHE.set(imgKey, img);
          }
          const reserveBtn = el.buttonText ? 44 : 16;
          const imgH = Math.max(32, el.y + el.height - cursorY - reserveBtn);
          const imgW = Math.max(40, el.width - 32);
          if (img.complete && img.naturalWidth > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(el.x + 16, cursorY, imgW, imgH, 6);
            ctx.clip();
            ctx.drawImage(img, el.x + 16, cursorY, imgW, imgH);
            ctx.restore();
          } else {
            ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
            ctx.beginPath();
            ctx.roundRect(el.x + 16, cursorY, imgW, imgH, 6);
            ctx.fill();
          }
        } else if (!hasBody) {
          // Default subtle wireframe skeleton bars when empty
          const reserveBtn = el.buttonText ? 46 : 20;
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
          ctx.beginPath();
          ctx.roundRect(el.x + 16, cursorY, Math.max(40, el.width - 32), 10, 4);
          ctx.roundRect(el.x + 16, cursorY + 20, Math.max(40, (el.width - 32) * 0.72), 10, 4);
          ctx.roundRect(
            el.x + 16,
            cursorY + 44,
            Math.max(40, (el.width - 32) * 0.85),
            Math.max(24, el.y + el.height - (cursorY + 44) - reserveBtn),
            6
          );
          ctx.fill();
        }

        if (el.buttonText) {
          const bw = Math.max(76, el.buttonText.length * 7.5 + 24);
          const bh = 28;
          const bx = el.x + el.width - bw - 16;
          const by = el.y + el.height - bh - 12;
          ctx.fillStyle = '#2563eb';
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 6);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.buttonText, bx + bw / 2, by + bh / 2);
        }
      } else if (el.type === 'rect') {
        ctx.beginPath();
        ctx.roundRect(el.x, el.y, el.width, el.height, el.borderRadius ?? 8);
        ctx.fill();
        ctx.stroke();

        if (el.text && editingId !== el.id) {
          ctx.fillStyle = isDark ? '#f4f4f5' : '#0f172a';
          ctx.font = `${el.fontSize || 13}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const lines = el.text.split('\n');
          const lineH = (el.fontSize || 13) * 1.35;
          const startY = el.y + el.height / 2 - ((lines.length - 1) * lineH) / 2;
          lines.forEach((line, idx) => {
            ctx.fillText(line, el.x + el.width / 2, startY + idx * lineH);
          });
        }
      } else if (el.type === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(
          el.x + el.width / 2,
          el.y + el.height / 2,
          Math.abs(el.width / 2),
          Math.abs(el.height / 2),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
        if (el.text && editingId !== el.id) {
          ctx.fillStyle = isDark ? '#f4f4f5' : '#0f172a';
          ctx.font = `${el.fontSize || 13}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.text, el.x + el.width / 2, el.y + el.height / 2);
        }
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
        if (el.text && editingId !== el.id) {
          ctx.fillStyle = isDark ? '#f4f4f5' : '#0f172a';
          ctx.font = `${el.fontSize || 13}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.text, cx, cy);
        }
      } else if ((el.type === 'line' || el.type === 'arrow') && el.points && el.points.length >= 2) {
        const pts = el.points;
        const p0 = { x: el.x + pts[0].x, y: el.y + pts[0].y };
        const pEnd = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
        const style = el.connectorStyle || 'straight';

        let arrowFrom = { x: el.x + pts[pts.length - 2].x, y: el.y + pts[pts.length - 2].y };
        let startTo = { x: el.x + pts[1].x, y: el.y + pts[1].y };

        ctx.beginPath();
        if (pts.length === 2 && style === 'zigzag') {
          const route = computeOrthogonalRoute(el, allElements);
          ctx.moveTo(route[0].x, route[0].y);
          for (let i = 1; i < route.length; i++) {
            ctx.lineTo(route[i].x, route[i].y);
          }
          startTo = route[1] || pEnd;
          arrowFrom = route[route.length - 2] || p0;
        } else if (pts.length === 2 && style === 'curved') {
          const dx = pEnd.x - p0.x;
          const dy = pEnd.y - p0.y;
          const preferHoriz =
            el.startAnchor === 'left' ||
            el.startAnchor === 'right' ||
            (el.startAnchor !== 'top' && el.startAnchor !== 'bottom' && Math.abs(dx) >= Math.abs(dy));
          const cp1 = preferHoriz
            ? { x: p0.x + dx * 0.5, y: p0.y }
            : { x: p0.x, y: p0.y + dy * 0.5 };
          const cp2 = preferHoriz
            ? { x: pEnd.x - dx * 0.5, y: pEnd.y }
            : { x: pEnd.x, y: pEnd.y - dy * 0.5 };

          // Check if direct Bezier crosses any obstacle; if so, draw rounded detour curve
          const obstacles = getConnectorObstacles(el, allElements);
          const bezierPts: Point[] = [];
          for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const u = 1 - t;
            bezierPts.push({
              x: u * u * u * p0.x + 3 * u * u * t * cp1.x + 3 * u * t * t * cp2.x + t * t * t * pEnd.x,
              y: u * u * u * p0.y + 3 * u * u * t * cp1.y + 3 * u * t * t * cp2.y + t * t * t * pEnd.y,
            });
          }
          if (pathBlockingObstacles(bezierPts, obstacles).length === 0) {
            ctx.moveTo(p0.x, p0.y);
            ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, pEnd.x, pEnd.y);
            startTo = cp1;
            arrowFrom = cp2;
          } else {
            const route = computeOrthogonalRoute(el, allElements);
            ctx.moveTo(route[0].x, route[0].y);
            for (let i = 1; i < route.length - 1; i++) {
              const curr = route[i];
              const next = route[i + 1];
              const prev = route[i - 1];
              const rad = Math.min(18, Math.hypot(curr.x - prev.x, curr.y - prev.y) / 2, Math.hypot(next.x - curr.x, next.y - curr.y) / 2);
              const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y) || 1;
              const d2 = Math.hypot(next.x - curr.x, next.y - curr.y) || 1;
              ctx.lineTo(curr.x - ((curr.x - prev.x) / d1) * rad, curr.y - ((curr.y - prev.y) / d1) * rad);
              ctx.quadraticCurveTo(curr.x, curr.y, curr.x + ((next.x - curr.x) / d2) * rad, curr.y + ((next.y - curr.y) / d2) * rad);
            }
            ctx.lineTo(route[route.length - 1].x, route[route.length - 1].y);
            startTo = route[1] || pEnd;
            arrowFrom = route[route.length - 2] || p0;
          }
        } else {
          ctx.moveTo(p0.x, p0.y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(el.x + pts[i].x, el.y + pts[i].y);
          }
        }
        ctx.stroke();
        if (el.ermCardinality && el.ermCardinality !== 'none') {
          ctx.setLineDash([]);
          const [leftKind, rightKind] = el.ermCardinality.split(':');
          drawCrowsFoot(ctx, startTo.x, startTo.y, p0.x, p0.y, leftKind === '1' ? '1' : 'n');
          drawCrowsFoot(ctx, arrowFrom.x, arrowFrom.y, pEnd.x, pEnd.y, rightKind === '1' ? '1' : 'n');
        } else if (el.type === 'arrow') {
          ctx.setLineDash([]);
          drawArrowHead(ctx, arrowFrom.x, arrowFrom.y, pEnd.x, pEnd.y);
        }
        if (el.text && editingId !== el.id) {
          const mid = getConnectorLabelPos(el, allElements);
          ctx.save();
          ctx.font = '500 11px Inter, system-ui, sans-serif';
          const tw = ctx.measureText(el.text).width;
          const pw = tw + 14;
          const ph = 20;
          ctx.beginPath();
          ctx.roundRect(mid.x - pw / 2, mid.y - ph / 2, pw, ph, 6);
          ctx.fillStyle = isDark ? '#18181b' : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = isDark ? '#3f3f46' : '#e2e8f0';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = isDark ? '#e4e4e7' : '#334155';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.text, mid.x, mid.y);
          ctx.restore();
        }
      } else if (el.type === 'freedraw' && el.points && el.points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(el.x + el.points[0].x, el.y + el.points[0].y);
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.x + el.points[i].x, el.y + el.points[i].y);
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      } else if (el.type === 'text' && editingId !== el.id) {
        ctx.fillStyle = el.stroke;
        const family =
          el.fontFamily === 'mono'
            ? 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
            : 'Inter, system-ui, sans-serif';
        const weight = el.fontWeight === 'bold' ? '700 ' : '';
        const italic = el.fontStyle === 'italic' ? 'italic ' : '';
        const fSize = el.fontSize || 14;
        ctx.font = `${italic}${weight}${fSize}px ${family}`;
        const align = el.textAlign || 'left';
        ctx.textAlign = align;
        ctx.textBaseline = 'top';
        const lines = (el.text || 'Text').split('\n');
        const lineH = fSize * (el.lineHeight || 1.35);
        const tx =
          align === 'center'
            ? el.x + el.width / 2
            : align === 'right'
            ? el.x + el.width
            : el.x;
        lines.forEach((line, idx) => {
          ctx.fillText(line, tx, el.y + idx * lineH);
        });
      }

      ctx.restore();
    }

    // Selection highlights & resize handles
    for (const id of selectedIds) {
      const el = allElements.find((e) => e.id === id);
      if (!el) continue;

      if ((el.type === 'line' || el.type === 'arrow') && el.points && el.points.length >= 2) {
        const pts = el.points;
        const p0 = { x: el.x + pts[0].x, y: el.y + pts[0].y };
        const pEnd = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
        const style = el.connectorStyle || 'straight';

        ctx.save();
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = (el.strokeWidth || 1.5) + 3 / viewport.zoom;
        ctx.globalAlpha = 0.35;
        ctx.setLineDash([6 / viewport.zoom, 4 / viewport.zoom]);
        ctx.beginPath();
        if (pts.length === 2 && style === 'zigzag') {
          const route = computeOrthogonalRoute(el, allElements);
          ctx.moveTo(route[0].x, route[0].y);
          for (let i = 1; i < route.length; i++) ctx.lineTo(route[i].x, route[i].y);
        } else if (pts.length === 2 && style === 'curved') {
          const dx = pEnd.x - p0.x;
          const dy = pEnd.y - p0.y;
          const preferHoriz =
            el.startAnchor === 'left' ||
            el.startAnchor === 'right' ||
            (el.startAnchor !== 'top' && el.startAnchor !== 'bottom' && Math.abs(dx) >= Math.abs(dy));
          const cp1 = preferHoriz ? { x: p0.x + dx * 0.5, y: p0.y } : { x: p0.x, y: p0.y + dy * 0.5 };
          const cp2 = preferHoriz ? { x: pEnd.x - dx * 0.5, y: pEnd.y } : { x: pEnd.x, y: pEnd.y - dy * 0.5 };
          const obstacles = getConnectorObstacles(el, allElements);
          const bezierPts: Point[] = [];
          for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const u = 1 - t;
            bezierPts.push({
              x: u * u * u * p0.x + 3 * u * u * t * cp1.x + 3 * u * t * t * cp2.x + t * t * t * pEnd.x,
              y: u * u * u * p0.y + 3 * u * u * t * cp1.y + 3 * u * t * t * cp2.y + t * t * t * pEnd.y,
            });
          }
          if (pathBlockingObstacles(bezierPts, obstacles).length === 0) {
            ctx.moveTo(p0.x, p0.y);
            ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, pEnd.x, pEnd.y);
          } else {
            const route = computeOrthogonalRoute(el, allElements);
            ctx.moveTo(route[0].x, route[0].y);
            for (let i = 1; i < route.length - 1; i++) {
              const curr = route[i];
              const next = route[i + 1];
              const prev = route[i - 1];
              const rad = Math.min(18, Math.hypot(curr.x - prev.x, curr.y - prev.y) / 2, Math.hypot(next.x - curr.x, next.y - curr.y) / 2);
              const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y) || 1;
              const d2 = Math.hypot(next.x - curr.x, next.y - curr.y) || 1;
              ctx.lineTo(curr.x - ((curr.x - prev.x) / d1) * rad, curr.y - ((curr.y - prev.y) / d1) * rad);
              ctx.quadraticCurveTo(curr.x, curr.y, curr.x + ((next.x - curr.x) / d2) * rad, curr.y + ((next.y - curr.y) / d2) * rad);
            }
            ctx.lineTo(route[route.length - 1].x, route[route.length - 1].y);
          }
        } else {
          ctx.moveTo(p0.x, p0.y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(el.x + pts[i].x, el.y + pts[i].y);
        }
        ctx.stroke();

        // Crisp dashed selection line + circular endpoint handles
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.5 / viewport.zoom;
        ctx.stroke();
        ctx.setLineDash([]);
        const rEnd = 4.5 / viewport.zoom;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#3b82f6';
        for (const ep of [p0, pEnd]) {
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, rEnd, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      const b = getElementBounds(el);
      ctx.save();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1.5 / viewport.zoom;
      ctx.setLineDash([4 / viewport.zoom, 3 / viewport.zoom]);
      ctx.strokeRect(b.x - 3, b.y - 3, b.width + 6, b.height + 6);
      ctx.setLineDash([]);

      // 8 resize handles (4 corners + 4 edges when large enough)
      const hs = 7 / viewport.zoom;
      const handles = getResizeHandles(b, viewport.zoom);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#3b82f6';
      for (const [pos, cx, cy] of handles) {
        if (pos === 'n' || pos === 's') {
          const pw = 10 / viewport.zoom;
          const ph = 4.5 / viewport.zoom;
          ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
          ctx.strokeRect(cx - pw / 2, cy - ph / 2, pw, ph);
        } else if (pos === 'e' || pos === 'w') {
          const pw = 4.5 / viewport.zoom;
          const ph = 10 / viewport.zoom;
          ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
          ctx.strokeRect(cx - pw / 2, cy - ph / 2, pw, ph);
        } else {
          ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
          ctx.strokeRect(cx - hs / 2, cy - hs / 2, hs, hs);
        }
      }
      ctx.restore();
    }

    // Connecting dots on connectable elements when Connector or Arrow tool is active
    const hoveredAnc = interactionRef.current.hoveredAnchor;
    if (activeTool === 'connector' || hoveredAnc) {
      ctx.save();
      const dotR = 4.5 / viewport.zoom;
      const activeR = 6.5 / viewport.zoom;
      for (const el of allElements) {
        if (!isConnectableElement(el)) continue;
        const isHoveredEl = hoveredAnc?.elementId === el.id;
        for (const a of getElementAnchors(
          el,
          allElements,
          interactionRef.current.pointerWorld,
          26 / viewport.zoom
        )) {
          const isThisActive =
            isHoveredEl && hoveredAnc?.side === a.side && hoveredAnc?.offset === a.offset;
          if (isThisActive) {
            ctx.beginPath();
            ctx.arc(a.x, a.y, activeR + 4 / viewport.zoom, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(59, 130, 246, 0.25)';
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(a.x, a.y, isThisActive ? activeR : dotR, 0, Math.PI * 2);
          ctx.fillStyle = isThisActive ? '#3b82f6' : '#ffffff';
          ctx.fill();
          ctx.lineWidth = 1.5 / viewport.zoom;
          ctx.strokeStyle = '#3b82f6';
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Active smart snapping alignment guides
    const guides = interactionRef.current.snapGuides;
    if (guides && guides.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 1 / viewport.zoom;
      ctx.setLineDash([4 / viewport.zoom, 3 / viewport.zoom]);
      const worldLeft = -viewport.x / viewport.zoom - 200;
      const worldRight = (canvasSize.w - viewport.x) / viewport.zoom + 200;
      const worldTop = -viewport.y / viewport.zoom - 200;
      const worldBottom = (canvasSize.h - viewport.y) / viewport.zoom + 200;
      for (const g of guides) {
        ctx.beginPath();
        if (g.axis === 'x') {
          ctx.moveTo(g.pos, worldTop);
          ctx.lineTo(g.pos, worldBottom);
        } else {
          ctx.moveTo(worldLeft, g.pos);
          ctx.lineTo(worldRight, g.pos);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Active marquee selection box
    const mq = interactionRef.current.marqueeRect;
    if (mq) {
      ctx.save();
      ctx.fillStyle = 'rgba(59, 130, 246, 0.12)';
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1.25 / viewport.zoom;
      ctx.fillRect(mq.x, mq.y, mq.width, mq.height);
      ctx.strokeRect(mq.x, mq.y, mq.width, mq.height);
      ctx.restore();
    }

    ctx.restore();
  }, [sortedElements, selectedIds, viewport, isDark, editingId, canvasSize, iconsRev, activeTool]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setContextMenu(null);
    setShowHotkeys(false);
    setShowCanvasSearch(false);
    if (editingId) return;
    if (e.button === 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const world = screenToWorld(e.clientX, e.clientY);

    // Middle mouse, Spacebar, or Pan tool => pan
    if (e.button === 1 || isSpaceDown || activeTool === 'pan') {
      interactionRef.current = {
        mode: 'pan',
        startScreen: { x: e.clientX, y: e.clientY },
        startWorld: world,
        startViewport: { x: viewport.x, y: viewport.y },
      };
      return;
    }

    if (activeTool === 'select') {
      // Check resize handles on single selected element (ALL types)
      if (selectedIds.length === 1) {
        const sel = elements.find((el) => el.id === selectedIds[0]);
        if (sel) {
          const b = getElementBounds(sel);
          const tol = 10 / viewport.zoom;
          const handles = getResizeHandles(b, viewport.zoom);
          for (const [pos, hx, hy] of handles) {
            if (Math.abs(world.x - hx) <= tol && Math.abs(world.y - hy) <= tol) {
              interactionRef.current = {
                mode: 'resize',
                startScreen: { x: e.clientX, y: e.clientY },
                startWorld: world,
                startViewport: { x: viewport.x, y: viewport.y },
                resizeHandle: pos,
                targetId: sel.id,
                origPositions: {
                  [sel.id]: { x: b.x, y: b.y, width: b.width, height: b.height },
                },
                origPoints: sel.points ? sel.points.map((p) => ({ ...p })) : undefined,
                origElOrigin: { x: sel.x, y: sel.y },
                origFontSize: sel.type === 'text' ? sel.fontSize || 14 : undefined,
                origType: sel.type,
                origBaseWidth: UI_WIDGET_TYPES.has(sel.type) ? sel.baseWidth || b.width : undefined,
                origBaseHeight: UI_WIDGET_TYPES.has(sel.type) ? sel.baseHeight || b.height : undefined,
              };
              return;
            }
          }
        }
      }

      // Hit test top-most non-figure first, then figure
      const nonFigs = [...elements]
        .filter((el) => el.type !== 'figure')
        .sort((a, b) => b.zIndex - a.zIndex || a.width * a.height - b.width * b.height);
      const figs = [...elements]
        .filter((el) => el.type === 'figure')
        .sort((a, b) => b.zIndex - a.zIndex);

      const hit =
        nonFigs.find((el) => !el.hidden && !el.locked && hitTest(el, world.x, world.y, elements)) ||
        figs.find((el) => !el.hidden && !el.locked && hitTest(el, world.x, world.y, elements));

      if (hit) {
        const hitGroupIds = hit.groupId
          ? elements.filter((el) => el.groupId === hit.groupId && !el.hidden && !el.locked).map((el) => el.id)
          : [hit.id];
        const nextSel = e.shiftKey
          ? selectedIds.includes(hit.id)
            ? selectedIds.filter((id) => !hitGroupIds.includes(id))
            : Array.from(new Set([...selectedIds, ...hitGroupIds]))
          : selectedIds.includes(hit.id)
          ? selectedIds
          : hitGroupIds;
        setSelectedIds(nextSel);

        // If moving a Figure or Container (Container Box / Mini Container / Swimlane), also move its children
        const moveIds = new Set(nextSel);
        for (const id of nextSel) {
          const item = elements.find((el) => el.id === id);
          if (item && isContainerElement(item)) {
            collectContainerChildren(item, elements, moveIds);
          }
        }

        // Alt + Drag => duplicate selected items (and their figure children) in place
        if (e.altKey) {
          const baseTs = Date.now();
          const idMap = new Map<string, string>();
          const cloneList = Array.from(moveIds)
            .map((id) => elements.find((el) => el.id === id))
            .filter((el): el is CanvasElement => Boolean(el));
          cloneList.forEach((el, idx) => {
            idMap.set(el.id, `${el.type === 'figure' ? 'fig' : 'el'}-${baseTs}-${idx}`);
          });
          const clones: CanvasElement[] = cloneList.map((el, idx) => ({
            ...el,
            id: idMap.get(el.id)!,
            figureId: el.figureId ? idMap.get(el.figureId) ?? el.figureId : undefined,
            startElementId: el.startElementId ? idMap.get(el.startElementId) : undefined,
            endElementId: el.endElementId ? idMap.get(el.endElementId) : undefined,
            zIndex: elements.length + idx + 1,
          }));
          const origPositions: Record<string, { x: number; y: number; width: number; height: number }> = {};
          clones.forEach((c) => {
            origPositions[c.id] = { x: c.x, y: c.y, width: c.width, height: c.height };
          });
          setElements([...elements, ...clones], false);
          setSelectedIds(clones.map((c) => c.id));
          interactionRef.current = {
            mode: 'drag',
            startScreen: { x: e.clientX, y: e.clientY },
            startWorld: world,
            startViewport: { x: viewport.x, y: viewport.y },
            origPositions,
          };
          return;
        }

        const origPositions: Record<string, { x: number; y: number; width: number; height: number }> = {};
        moveIds.forEach((id) => {
          const item = elements.find((el) => el.id === id);
          if (item) {
            origPositions[id] = {
              x: item.x,
              y: item.y,
              width: item.width,
              height: item.height,
            };
          }
        });

        interactionRef.current = {
          mode: 'drag',
          startScreen: { x: e.clientX, y: e.clientY },
          startWorld: world,
          startViewport: { x: viewport.x, y: viewport.y },
          origPositions,
        };
      } else {
        if (!e.shiftKey) setSelectedIds([]);
        setOpenMenu('none');
        interactionRef.current = {
          mode: 'marquee',
          startScreen: { x: e.clientX, y: e.clientY },
          startWorld: world,
          startViewport: { x: viewport.x, y: viewport.y },
          marqueeRect: { x: world.x, y: world.y, width: 0, height: 0 },
        };
      }
      return;
    }

    // Text or Icon single-click placement
    if (activeTool === 'text' || activeTool === 'icon') {
      const id = `el-${Date.now()}`;
      const newEl: CanvasElement | null =
        activeTool === 'text'
          ? {
              id,
              type: 'text',
              x: world.x,
              y: world.y,
              width: 140,
              height: 28,
              stroke: isDark ? '#f4f4f5' : '#0f172a',
              fill: 'transparent',
              strokeWidth: 1,
              text: 'Double-click to edit',
              fontSize: 14,
              zIndex: elements.length + 1,
            }
          : (() => {
              if (!pendingIcon) {
                setIconPickerOpen(true);
                return null;
              }
              const meta = findIcon(pendingIcon);
              const color = meta?.color || '#60a5fa';
              return {
                id,
                type: 'icon' as const,
                iconName: pendingIcon,
                x: world.x - 32,
                y: world.y - 32,
                width: 64,
                height: 64,
                stroke: color,
                fill: 'transparent',
                strokeWidth: 0,
                text: '',
                zIndex: elements.length + 1,
              };
            })();
      if (!newEl) return;
      setElements([...elements, newEl], true);
      setSelectedIds([id]);
      setActiveTool('select');
      return;
    }

    // Freehand draw
    if (activeTool === 'freedraw') {
      const id = `el-${Date.now()}`;
      interactionRef.current = {
        mode: 'freedraw',
        startScreen: { x: e.clientX, y: e.clientY },
        startWorld: world,
        startViewport: { x: viewport.x, y: viewport.y },
        draftElement: {
          id,
          type: 'freedraw',
          x: world.x,
          y: world.y,
          width: 1,
          height: 1,
          points: [{ x: 0, y: 0 }],
          stroke: '#a1a1aa',
          fill: 'transparent',
          strokeWidth: 2,
          zIndex: elements.length + 1,
        },
      };
      return;
    }

    // Shape / Figure / Line / Arrow / Connector drag-draw
    const isConnector = activeTool === 'connector';
    const isLineOrArrow = activeTool === 'line' || activeTool === 'arrow' || isConnector;
    const startSnap = isLineOrArrow
      ? findNearestAnchor(elements, world.x, world.y, 16 / viewport.zoom)
      : null;
    const startPt = startSnap ? { x: startSnap.x, y: startSnap.y } : world;

    const id = activeTool === 'figure' ? `fig-${Date.now()}` : `el-${Date.now()}`;
    const figCount = elements.filter((el) => el.type === 'figure').length + 1;
    interactionRef.current = {
      mode: 'draw',
      startScreen: { x: e.clientX, y: e.clientY },
      startWorld: startPt,
      startViewport: { x: viewport.x, y: viewport.y },
      draftElement: {
        id,
        type: isConnector ? 'arrow' : activeTool,
        title: activeTool === 'figure' ? `Figure ${figCount}` : undefined,
        x: startPt.x,
        y: startPt.y,
        width: 0,
        height: 0,
        points: isLineOrArrow
          ? [
              { x: 0, y: 0 },
              { x: 0, y: 0 },
            ]
          : undefined,
        connectorStyle: isConnector ? connectorStyle : isLineOrArrow ? 'straight' : undefined,
        startElementId: startSnap?.elementId,
        startAnchor: startSnap?.side,
        startOffset: startSnap?.offset,
        stroke:
          activeTool === 'figure'
            ? isDark
              ? '#3f3f46'
              : '#94a3b8'
            : '#60a5fa',
        fill:
          activeTool === 'figure'
            ? isDark
              ? 'rgba(24, 24, 27, 0.55)'
              : 'rgba(255, 255, 255, 0.78)'
            : isLineOrArrow
            ? 'transparent'
            : 'rgba(59, 130, 246, 0.12)',
        strokeWidth: 1.5,
        fontSize: 13,
        zIndex: activeTool === 'figure' ? 0 : elements.length + 1,
      },
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const inter = interactionRef.current;
    inter.snapGuides = undefined;
    if (inter.mode === 'none') {
      if ((activeTool === 'connector' || activeTool === 'arrow') && !isSpaceDown) {
        const w = screenToWorld(e.clientX, e.clientY);
        const prevPw = inter.pointerWorld;
        inter.pointerWorld = w;
        const near = findNearestAnchor(elements, w.x, w.y, 16 / viewport.zoom);
        const prev = inter.hoveredAnchor;
        if (
          prev?.elementId !== near?.elementId ||
          prev?.side !== near?.side ||
          prev?.offset !== near?.offset ||
          !prevPw ||
          Math.hypot(prevPw.x - w.x, prevPw.y - w.y) > 8
        ) {
          inter.hoveredAnchor = near;
          setViewport({});
        }
        setHoverCursor(near ? 'pointer' : 'crosshair');
        return;
      }
      inter.pointerWorld = null;
      if (activeTool !== 'select' || isSpaceDown) return;
      const w = screenToWorld(e.clientX, e.clientY);

      // Corner resize cursors for single selected element (ALL types)
      if (selectedIds.length === 1) {
        const sel = elements.find((el) => el.id === selectedIds[0]);
        if (sel) {
          const b = getElementBounds(sel);
          const tol = 10 / viewport.zoom;
          const handles = getResizeHandles(b, viewport.zoom);
          for (const [pos, hx, hy] of handles) {
            if (Math.abs(w.x - hx) <= tol && Math.abs(w.y - hy) <= tol) {
              setHoverCursor(getResizeCursor(pos));
              return;
            }
          }
        }
      }

      // Move cursor when hovering over any visible unlocked element
      const hit = elements.some((el) => !el.hidden && !el.locked && hitTest(el, w.x, w.y, elements));
      setHoverCursor(hit ? 'move' : 'default');
      return;
    }

    if (inter.mode === 'pan') {
      const dx = e.clientX - inter.startScreen.x;
      const dy = e.clientY - inter.startScreen.y;
      setViewport({
        x: inter.startViewport.x + dx,
        y: inter.startViewport.y + dy,
      });
      return;
    }

    const world = screenToWorld(e.clientX, e.clientY);

    if (inter.mode === 'drag' && inter.origPositions) {
      let dx = world.x - inter.startWorld.x;
      let dy = world.y - inter.startWorld.y;
      const snap = (v: number) => (snapToGrid ? Math.round(v / 8) * 8 : v);

      // Smart snapping against other visible elements' edges & centers
      const movingIds = Object.keys(inter.origPositions);
      const guides: { axis: 'x' | 'y'; pos: number }[] = [];
      if (movingIds.length > 0 && !snapToGrid) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const id of movingIds) {
          const o = inter.origPositions[id];
          if (!o) continue;
          minX = Math.min(minX, o.x + dx);
          maxX = Math.max(maxX, o.x + o.width + dx);
          minY = Math.min(minY, o.y + dy);
          maxY = Math.max(maxY, o.y + o.height + dy);
        }
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        const threshold = 6 / viewport.zoom;
        let bestDx: number | null = null;
        let bestDy: number | null = null;
        let bestXGuide: number | null = null;
        let bestYGuide: number | null = null;
        let minDistX = threshold;
        let minDistY = threshold;

        const movingSet = new Set(movingIds);
        for (const other of elements) {
          if (movingSet.has(other.id) || other.hidden) continue;
          const oxTargets = [other.x, other.x + other.width / 2, other.x + other.width];
          const myXPoints = [minX, cx, maxX];
          for (const tx of oxTargets) {
            for (const mx of myXPoints) {
              const dist = Math.abs(tx - mx);
              if (dist < minDistX) {
                minDistX = dist;
                bestDx = tx - mx;
                bestXGuide = tx;
              }
            }
          }
          const oyTargets = [other.y, other.y + other.height / 2, other.y + other.height];
          const myYPoints = [minY, cy, maxY];
          for (const ty of oyTargets) {
            for (const my of myYPoints) {
              const dist = Math.abs(ty - my);
              if (dist < minDistY) {
                minDistY = dist;
                bestDy = ty - my;
                bestYGuide = ty;
              }
            }
          }
        }
        if (bestDx !== null && bestXGuide !== null) {
          dx += bestDx;
          guides.push({ axis: 'x', pos: bestXGuide });
        }
        if (bestDy !== null && bestYGuide !== null) {
          dy += bestDy;
          guides.push({ axis: 'y', pos: bestYGuide });
        }
      }
      inter.snapGuides = guides;

      const next = syncConnectedArrows(
        elements.map((el) => {
          const orig = inter.origPositions?.[el.id];
          if (!orig) return el;
          return { ...el, x: snap(orig.x + dx), y: snap(orig.y + dy) };
        })
      );
      setElements(next, false);
      return;
    }

    if (inter.mode === 'resize' && inter.targetId && inter.origPositions) {
      const orig = inter.origPositions[inter.targetId];
      if (!orig) return;
      const dx = world.x - inter.startWorld.x;
      const dy = world.y - inter.startWorld.y;
      const minSize = 16;
      let { x, y, width, height } = orig;
      const h = inter.resizeHandle;
      const isCorner = h === 'nw' || h === 'ne' || h === 'sw' || h === 'se';
      const isUiWidget = Boolean(inter.origType && UI_WIDGET_TYPES.has(inter.origType));
      const lockAspect =
        isCorner && (isUiWidget || inter.origType === 'icon' || e.shiftKey);

      if (h === 'se') {
        width = Math.max(minSize, orig.width + dx);
        height = Math.max(minSize, orig.height + dy);
      } else if (h === 'sw') {
        width = Math.max(minSize, orig.width - dx);
        x = orig.x + (orig.width - width);
        height = Math.max(minSize, orig.height + dy);
      } else if (h === 'ne') {
        width = Math.max(minSize, orig.width + dx);
        height = Math.max(minSize, orig.height - dy);
        y = orig.y + (orig.height - height);
      } else if (h === 'nw') {
        width = Math.max(minSize, orig.width - dx);
        x = orig.x + (orig.width - width);
        height = Math.max(minSize, orig.height - dy);
        y = orig.y + (orig.height - height);
      } else if (h === 'e') {
        width = Math.max(minSize, orig.width + dx);
      } else if (h === 'w') {
        width = Math.max(minSize, orig.width - dx);
        x = orig.x + (orig.width - width);
      } else if (h === 's') {
        height = Math.max(minSize, orig.height + dy);
      } else if (h === 'n') {
        height = Math.max(minSize, orig.height - dy);
        y = orig.y + (orig.height - height);
      }

      if (lockAspect && orig.width > 0 && orig.height > 0) {
        const sx = width / orig.width;
        const sy = height / orig.height;
        const s = Math.abs(sx - 1) >= Math.abs(sy - 1) ? sx : sy;
        const minScale = Math.max(minSize / orig.width, minSize / orig.height);
        const finalScale = Math.max(minScale, s);
        width = orig.width * finalScale;
        height = orig.height * finalScale;
        if (h === 'sw' || h === 'nw') x = orig.x + (orig.width - width);
        if (h === 'ne' || h === 'nw') y = orig.y + (orig.height - height);
      }

      if (inter.origPoints && inter.origElOrigin) {
        const sx = orig.width > 0 ? width / orig.width : 1;
        const sy = orig.height > 0 ? height / orig.height : 1;
        const scaledPoints = inter.origPoints.map((p) => {
          const absX = inter.origElOrigin!.x + p.x;
          const absY = inter.origElOrigin!.y + p.y;
          return {
            x: (absX - orig.x) * sx,
            y: (absY - orig.y) * sy,
          };
        });
        updateElement(
          inter.targetId,
          { x, y, width, height, points: scaledPoints },
          false
        );
      } else if (inter.origFontSize && orig.height > 0 && isCorner) {
        const scaledSize = Math.max(
          8,
          Math.min(180, Math.round(inter.origFontSize * (height / orig.height)))
        );
        updateElement(
          inter.targetId,
          { x, y, width, height, fontSize: scaledSize },
          false
        );
      } else if (isUiWidget && inter.origBaseWidth && inter.origBaseHeight) {
        let baseWidth = inter.origBaseWidth;
        let baseHeight = inter.origBaseHeight;
        if (!isCorner) {
          if (h === 'e' || h === 'w') {
            const curScale = orig.height / inter.origBaseHeight || 1;
            baseWidth = Math.max(20, width / curScale);
          } else {
            const curScale = orig.width / inter.origBaseWidth || 1;
            baseHeight = Math.max(20, height / curScale);
          }
        }
        updateElement(
          inter.targetId,
          { x, y, width, height, baseWidth, baseHeight },
          false
        );
      } else {
        updateElement(inter.targetId, { x, y, width, height }, false);
      }
      return;
    }

    if (inter.mode === 'marquee') {
      const mx = Math.min(inter.startWorld.x, world.x);
      const my = Math.min(inter.startWorld.y, world.y);
      const mw = Math.abs(world.x - inter.startWorld.x);
      const mh = Math.abs(world.y - inter.startWorld.y);
      inter.marqueeRect = { x: mx, y: my, width: mw, height: mh };
      const hits = elements
        .filter((el) => {
          const b = getElementBounds(el);
          return (
            b.x < mx + mw &&
            b.x + b.width > mx &&
            b.y < my + mh &&
            b.y + b.height > my
          );
        })
        .map((el) => el.id);
      setSelectedIds(hits);
      return;
    }

    if (inter.mode === 'freedraw' && inter.draftElement) {
      const pts = inter.draftElement.points || [];
      pts.push({
        x: world.x - inter.draftElement.x,
        y: world.y - inter.draftElement.y,
      });
      inter.draftElement = { ...inter.draftElement, points: [...pts] };
      // force redraw via viewport touch
      setViewport({});
      return;
    }

    if (inter.mode === 'draw' && inter.draftElement) {
      const draft = inter.draftElement;
      if (draft.type === 'line' || draft.type === 'arrow') {
        inter.pointerWorld = world;
        const endSnap = findNearestAnchor(
          elements,
          world.x,
          world.y,
          16 / viewport.zoom,
          draft.startElementId
        );
        inter.hoveredAnchor = endSnap;
        const endPt = endSnap ? { x: endSnap.x, y: endSnap.y } : world;
        let dx = endPt.x - inter.startWorld.x;
        let dy = endPt.y - inter.startWorld.y;
        if (e.shiftKey && !endSnap) {
          const dist = Math.hypot(dx, dy);
          const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
          dx = Math.cos(ang) * dist;
          dy = Math.sin(ang) * dist;
        }
        inter.draftElement = {
          ...draft,
          width: Math.abs(dx),
          height: Math.abs(dy),
          endElementId: endSnap?.elementId,
          endAnchor: endSnap?.side,
          endOffset: endSnap?.offset,
          points: [
            { x: 0, y: 0 },
            { x: dx, y: dy },
          ],
        };
      } else {
        let nw = Math.abs(world.x - inter.startWorld.x);
        let nh = Math.abs(world.y - inter.startWorld.y);
        if (e.shiftKey) {
          const side = Math.max(nw, nh);
          nw = side;
          nh = side;
        }
        const nx = world.x < inter.startWorld.x ? inter.startWorld.x - nw : inter.startWorld.x;
        const ny = world.y < inter.startWorld.y ? inter.startWorld.y - nh : inter.startWorld.y;
        inter.draftElement = { ...draft, x: nx, y: ny, width: nw, height: nh };
      }
      setViewport({});
    }
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (e) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if not captured
      }
    }
    const inter = interactionRef.current;
    inter.snapGuides = undefined;
    inter.hoveredAnchor = null;
    inter.pointerWorld = null;
    if (inter.mode === 'drag' || inter.mode === 'resize') {
      // Capture/release figure children on drag/resize end + sync connected arrows
      const figs = elements.filter((e) => e.type === 'figure');
      const next = syncConnectedArrows(
        elements.map((el) => {
          if (el.type === 'figure') return el;
          const cx = el.x + el.width / 2;
          const cy = el.y + el.height / 2;
          const parent = figs.find(
            (f) => cx >= f.x && cx <= f.x + f.width && cy >= f.y && cy <= f.y + f.height
          );
          return { ...el, figureId: parent?.id };
        })
      );
      setElements(next, true);
    } else if ((inter.mode === 'draw' || inter.mode === 'freedraw') && inter.draftElement) {
      const d = inter.draftElement;
      const valid =
        d.type === 'freedraw'
          ? (d.points?.length || 0) > 2
          : d.type === 'line' || d.type === 'arrow'
          ? Math.hypot(d.width, d.height) > 8
          : d.width > 8 && d.height > 8;

      if (valid) {
        // Assign figureId if inside a figure
        const figs = elements.filter((e) => e.type === 'figure');
        let figureId: string | undefined;
        if (d.type !== 'figure') {
          const cx = d.x + d.width / 2;
          const cy = d.y + d.height / 2;
          figureId = figs.find(
            (f) => cx >= f.x && cx <= f.x + f.width && cy >= f.y && cy <= f.y + f.height
          )?.id;
        }
        const finalized = { ...d, figureId };
        setElements([...elements, finalized], true);
        setSelectedIds([finalized.id]);
        if (d.type !== 'freedraw') {
          setActiveTool('select');
        }
      }
    }

    interactionRef.current = {
      mode: 'none',
      startScreen: { x: 0, y: 0 },
      startWorld: { x: 0, y: 0 },
      startViewport: { x: 0, y: 0 },
    };
  };

  const viewportRef = useRef(viewport);
  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  // Native non-passive wheel listener so Ctrl+wheel / pinch-zoom zooms ONLY the canvas, never the webpage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      const vp = viewportRef.current;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        const factor = Math.exp(-e.deltaY * 0.004);
        const nextZoom = Math.max(0.15, Math.min(3, vp.zoom * factor));
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const wx = (mx - vp.x) / vp.zoom;
        const wy = (my - vp.y) / vp.zoom;
        setViewport({
          zoom: nextZoom,
          x: mx - wx * nextZoom,
          y: my - wy * nextZoom,
        });
      } else {
        e.preventDefault();
        setViewport({
          x: vp.x - e.deltaX,
          y: vp.y - e.deltaY,
        });
      }
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [setViewport]);

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    const hit = [...elements]
      .sort((a, b) => b.zIndex - a.zIndex)
      .find((el) => hitTest(el, world.x, world.y, elements));
    if (hit && hit.type !== 'freedraw') {
      setEditingId(hit.id);
      setEditingText(hit.type === 'figure' ? hit.title || 'Figure' : hit.text || '');
    }
  };

  const commitInlineEdit = () => {
    if (!editingId) return;
    const target = elements.find((e) => e.id === editingId);
    if (target) {
      if (target.type === 'figure') {
        updateElement(editingId, { title: editingText || 'Figure' }, true);
      } else {
        updateElement(editingId, { text: editingText }, true);
      }
    }
    setEditingId(null);
  };

  const editingEl = editingId ? elements.find((e) => e.id === editingId) : null;
  const isContentOffscreen = useMemo(() => {
    const visible = elements.filter((e) => !e.hidden);
    if (visible.length === 0 || canvasSize.w === 0 || canvasSize.h === 0) return false;
    const vLeft = -viewport.x / viewport.zoom;
    const vTop = -viewport.y / viewport.zoom;
    const vRight = (canvasSize.w - viewport.x) / viewport.zoom;
    const vBottom = (canvasSize.h - viewport.y) / viewport.zoom;
    return !visible.some((el) => {
      const b = getElementBounds(el);
      return b.x + b.width >= vLeft && b.x <= vRight && b.y + b.height >= vTop && b.y <= vBottom;
    });
  }, [elements, viewport, canvasSize]);

  const scrollBackToContent = () => {
    const visible = elements.filter((e) => !e.hidden);
    if (visible.length === 0) {
      setViewport({ x: 40, y: 40, zoom: 1 });
      return;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const el of visible) {
      const b = getElementBounds(el);
      minX = Math.min(minX, b.x);
      minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.width);
      maxY = Math.max(maxY, b.y + b.height);
    }
    const contentW = Math.max(40, maxX - minX);
    const contentH = Math.max(40, maxY - minY);
    const pad = 80;
    const fitZoom = Math.min(
      1,
      Math.max(
        0.2,
        Math.min(
          (canvasSize.w - pad * 2) / contentW,
          (canvasSize.h - pad * 2) / contentH
        )
      )
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setViewport({
      zoom: fitZoom,
      x: canvasSize.w / 2 - cx * fitZoom,
      y: canvasSize.h / 2 - cy * fitZoom,
    });
  };

  const singleSelected =
    selectedIds.length === 1 ? elements.find((e) => e.id === selectedIds[0]) : null;
  const multiSelected =
    selectedIds.length >= 2
      ? elements.filter((e) => selectedIds.includes(e.id) && !e.locked)
      : [];
  const hasGroupedSelection = multiSelected.some((e) => Boolean(e.groupId));

  const alignSelected = (mode: 'left' | 'cx' | 'right' | 'top' | 'cy' | 'bottom') => {
    if (multiSelected.length < 2) return;
    const minX = Math.min(...multiSelected.map((e) => e.x));
    const maxX = Math.max(...multiSelected.map((e) => e.x + e.width));
    const midX = (minX + maxX) / 2;
    const minY = Math.min(...multiSelected.map((e) => e.y));
    const maxY = Math.max(...multiSelected.map((e) => e.y + e.height));
    const midY = (minY + maxY) / 2;
    const idSet = new Set(multiSelected.map((e) => e.id));
    setElements(
      syncConnectedArrows(
        elements.map((el) => {
          if (!idSet.has(el.id)) return el;
          if (mode === 'left') return { ...el, x: minX };
          if (mode === 'cx') return { ...el, x: midX - el.width / 2 };
          if (mode === 'right') return { ...el, x: maxX - el.width };
          if (mode === 'top') return { ...el, y: minY };
          if (mode === 'cy') return { ...el, y: midY - el.height / 2 };
          return { ...el, y: maxY - el.height };
        })
      ),
      true
    );
  };

  const distributeSelected = (axis: 'h' | 'v') => {
    if (multiSelected.length < 3) return;
    const sorted = [...multiSelected].sort((a, b) => (axis === 'h' ? a.x - b.x : a.y - b.y));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const span =
      axis === 'h'
        ? last.x + last.width - first.x
        : last.y + last.height - first.y;
    const totalSize = sorted.reduce((acc, e) => acc + (axis === 'h' ? e.width : e.height), 0);
    const gap = (span - totalSize) / (sorted.length - 1);
    const nextPos = new Map<string, number>();
    let cursor = axis === 'h' ? first.x : first.y;
    for (const e of sorted) {
      nextPos.set(e.id, cursor);
      cursor += (axis === 'h' ? e.width : e.height) + gap;
    }
    setElements(
      syncConnectedArrows(
        elements.map((el) => {
          const pos = nextPos.get(el.id);
          if (pos === undefined) return el;
          return axis === 'h' ? { ...el, x: pos } : { ...el, y: pos };
        })
      ),
      true
    );
  };

  const toggleGroupSelected = () => {
    if (multiSelected.length < 2) return;
    const idSet = new Set(multiSelected.map((e) => e.id));
    if (hasGroupedSelection) {
      setElements(
        elements.map((el) => (idSet.has(el.id) ? { ...el, groupId: undefined } : el)),
        true
      );
    } else {
      const gid = `grp-${Date.now()}`;
      setElements(
        elements.map((el) => (idSet.has(el.id) ? { ...el, groupId: gid } : el)),
        true
      );
    }
  };

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => {
          e.preventDefault();
          const world = screenToWorld(e.clientX, e.clientY);
          const hit = [...elements]
            .sort((a, b) => b.zIndex - a.zIndex)
            .find((el) => !el.hidden && hitTest(el, world.x, world.y, elements));
          if (hit && !selectedIds.includes(hit.id)) {
            setSelectedIds([hit.id]);
          }
          const rect = containerRef.current?.getBoundingClientRect();
          if (rect) {
            setContextMenu({
              x: Math.min(e.clientX - rect.left, Math.max(20, rect.width - 190)),
              y: Math.min(e.clientY - rect.top, Math.max(20, rect.height - 260)),
            });
          }
        }}
        style={{
          cursor: isSpaceDown || activeTool === 'pan'
            ? 'grab'
            : activeTool === 'select' || activeTool === 'connector' || activeTool === 'arrow'
            ? hoverCursor
            : 'crosshair',
        }}
        className="block w-full h-full"
      />

      <CanvasToolbar />

      {/* Canvas Search / Jump-to-Node (Ctrl+F) */}
      {showCanvasSearch && (
        <div
          className={`absolute top-3 left-1/2 -translate-x-1/2 z-30 w-80 max-w-[calc(100%-32px)] rounded-2xl border shadow-2xl overflow-hidden ${
            isDark
              ? 'glass-panel-dark text-zinc-100'
              : 'glass-panel-light text-zinc-900'
          }`}
        >
          <div className="flex items-center gap-2 px-3 py-2">
            <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchIndex(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setShowCanvasSearch(false);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setSearchIndex((i) =>
                    searchableElements.length ? (i + 1) % searchableElements.length : 0
                  );
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSearchIndex((i) =>
                    searchableElements.length
                      ? (i - 1 + searchableElements.length) % searchableElements.length
                      : 0
                  );
                } else if (e.key === 'Enter' && searchableElements[searchIndex]) {
                  e.preventDefault();
                  jumpToElement(searchableElements[searchIndex]);
                  setShowCanvasSearch(false);
                }
              }}
              placeholder="Jump to node, table, ADR..."
              className="flex-1 bg-transparent text-xs outline-none placeholder:text-zinc-500"
            />
            <button
              type="button"
              onClick={() => setShowCanvasSearch(false)}
              className="p-0.5 rounded hover:bg-zinc-500/20 text-zinc-400"
              title="Close (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {searchableElements.length > 0 ? (
            <div className="max-h-56 overflow-y-auto no-scrollbar border-t border-zinc-700/30 p-1">
              {searchableElements.map((item, idx) => {
                const label =
                  item.title ||
                  item.text ||
                  item.uiLabel ||
                  item.iconName ||
                  item.type.replace('ui-', '');
                const active = idx === searchIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSearchIndex(idx)}
                    onClick={() => {
                      jumpToElement(item);
                      setShowCanvasSearch(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                      active
                        ? 'bg-blue-600/20 text-blue-400'
                        : isDark
                        ? 'hover:bg-white/5 text-zinc-200'
                        : 'hover:bg-black/5 text-zinc-800'
                    }`}
                  >
                    <span className="truncate font-medium">{label}</span>
                    <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                      {item.type.replace('ui-', '')}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-3 py-2.5 text-[11px] text-zinc-500 border-t border-zinc-700/30">
              No matching canvas elements
            </div>
          )}
        </div>
      )}

      {/* Scroll back to content floating bar */}
      {isContentOffscreen && (
        <button
          type="button"
          onClick={scrollBackToContent}
          className={`absolute ${
            singleSelected || multiSelected.length >= 2 ? 'bottom-16' : 'bottom-4'
          } left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full border text-xs font-medium transition-all hover:scale-[1.02] active:scale-[0.98] ${
            isDark
              ? 'glass-panel-dark text-zinc-100 hover:border-white/25'
              : 'glass-panel-light text-zinc-900 hover:border-black/15'
          }`}
          title="Center view on canvas content"
        >
          Scroll back to content
        </button>
      )}

      {/* Top-right Zoom Controls (Eraser-style) */}
      <div
        className={`absolute top-3 right-3 z-20 flex items-center gap-1 px-2 py-1 rounded-lg border text-xs shadow-lg ${
          isDark
            ? 'bg-[#1c1c21]/95 border-zinc-800 text-zinc-300'
            : 'bg-white/95 border-zinc-200 text-zinc-700'
        }`}
      >
        <button
          type="button"
          onClick={() => setViewport({ zoom: Math.max(0.15, viewport.zoom - 0.1) })}
          className="p-1 rounded hover:bg-zinc-800/60"
          title="Zoom Out"
        >
          <Minus className="w-3 h-3" />
        </button>
        <span className="w-11 text-center font-mono">{Math.round(viewport.zoom * 100)}%</span>
        <button
          type="button"
          onClick={() => setViewport({ zoom: Math.min(3, viewport.zoom + 0.1) })}
          className="p-1 rounded hover:bg-zinc-800/60"
          title="Zoom In"
        >
          <Plus className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => setViewport({ x: 40, y: 40, zoom: 1 })}
          className="p-1 rounded hover:bg-zinc-800/60"
          title="Reset View"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* Selected Element Properties Bar (Eraser-style) */}
      {singleSelected && (
        <div
          className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2.5 py-1.5 rounded-2xl border ${
            isDark
              ? 'glass-panel-dark text-zinc-200'
              : 'glass-panel-light text-zinc-800'
          }`}
        >
          {/* Color Dropdown (● ▾) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'color' ? 'none' : 'color'))}
              className="flex items-center gap-1 px-1.5 py-1 rounded hover:bg-zinc-800/70"
              title="Color"
            >
              <span
                className="w-4 h-4 rounded-full border border-zinc-600"
                style={{ backgroundColor: singleSelected.stroke }}
              />
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>
            {openMenu === 'color' && (
              <div className="absolute bottom-11 left-0 flex items-center gap-1.5 p-2 rounded-lg border border-zinc-800 bg-[#1c1c21] shadow-2xl z-30">
                {STROKE_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      const patch: Partial<CanvasElement> = { stroke: c };
                      if (singleSelected.type !== 'line' && singleSelected.type !== 'arrow' && singleSelected.type !== 'text' && singleSelected.type !== 'freedraw') {
                        patch.fill = `${c}1f`;
                      }
                      updateElement(singleSelected.id, patch, true);
                      setOpenMenu('none');
                    }}
                    className={`w-5 h-5 rounded-full border ${
                      singleSelected.stroke === c ? 'ring-2 ring-white scale-110' : 'border-zinc-700'
                    }`}
                    style={{ backgroundColor: c }}
                    title={c}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Text-specific controls (Text | Code, Size, T style) */}
          {singleSelected.type === 'text' ? (
            <>
              <div className="w-px h-4 bg-zinc-700/70 mx-0.5" />
              <div className="flex items-center rounded-md border border-zinc-700/70 bg-zinc-900/80 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    updateElement(singleSelected.id, { fontFamily: 'sans' }, true)
                  }
                  className={`px-2.5 py-0.5 rounded transition-colors ${
                    singleSelected.fontFamily !== 'mono'
                      ? 'bg-zinc-700/80 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Text
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateElement(singleSelected.id, { fontFamily: 'mono' }, true)
                  }
                  className={`px-2.5 py-0.5 rounded transition-colors ${
                    singleSelected.fontFamily === 'mono'
                      ? 'bg-zinc-700/80 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Code
                </button>
              </div>

              {/* Font Size Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'size' ? 'none' : 'size'))}
                  className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-800/70 text-xs font-medium"
                  title="Text size"
                >
                  <span>
                    {(singleSelected.fontSize || 14) <= 12
                      ? 'Small'
                      : (singleSelected.fontSize || 14) <= 16
                      ? 'Medium'
                      : (singleSelected.fontSize || 14) <= 22
                      ? 'Large'
                      : 'XL'}
                  </span>
                  <ChevronDown className="w-3 h-3 text-zinc-400" />
                </button>
                {openMenu === 'size' && (
                  <div className="absolute bottom-11 left-0 w-28 p-1 rounded-lg border border-zinc-800 bg-[#1c1c21] shadow-2xl z-30 text-xs">
                    {(
                      [
                        ['Small', 12],
                        ['Medium', 15],
                        ['Large', 20],
                        ['XL', 28],
                      ] as const
                    ).map(([label, sz]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          updateElement(singleSelected.id, { fontSize: sz }, true);
                          setOpenMenu('none');
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-zinc-800 ${
                          singleSelected.fontSize === sz ? 'text-blue-400' : 'text-zinc-200'
                        }`}
                      >
                        <span>{label}</span>
                        <span className="text-[10px] text-zinc-500">{sz}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Font Style Dropdown (T ▾) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === 'fontStyle' ? 'none' : 'fontStyle'))}
                  className="flex items-center gap-0.5 px-1.5 py-1 rounded hover:bg-zinc-800/70 text-xs font-serif font-semibold"
                  title="Text style"
                >
                  <span>T</span>
                  <ChevronDown className="w-3 h-3 text-zinc-400" />
                </button>
                {openMenu === 'fontStyle' && (
                  <div className="absolute bottom-11 left-0 w-28 p-1 rounded-lg border border-zinc-800 bg-[#1c1c21] shadow-2xl z-30 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        updateElement(
                          singleSelected.id,
                          { fontWeight: 'normal', fontStyle: 'normal' },
                          true
                        );
                        setOpenMenu('none');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded hover:bg-zinc-800 text-zinc-200"
                    >
                      Regular
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateElement(
                          singleSelected.id,
                          {
                            fontWeight:
                              singleSelected.fontWeight === 'bold' ? 'normal' : 'bold',
                          },
                          true
                        );
                        setOpenMenu('none');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded hover:bg-zinc-800 font-bold text-zinc-200"
                    >
                      Bold
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateElement(
                          singleSelected.id,
                          {
                            fontStyle:
                              singleSelected.fontStyle === 'italic' ? 'normal' : 'italic',
                          },
                          true
                        );
                        setOpenMenu('none');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded hover:bg-zinc-800 italic text-zinc-200"
                    >
                      Italic
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Fill / Shape Color Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'fill' ? 'none' : 'fill'))}
              className="flex items-center gap-1 px-1.5 py-1 rounded hover:bg-zinc-800/70"
              title="Shape fill color"
            >
              {singleSelected.type !== 'line' && singleSelected.type !== 'arrow' && singleSelected.type !== 'freedraw' ? (
                <span
                  className="w-3.5 h-3.5 rounded-sm border border-zinc-500"
                  style={{
                    backgroundColor:
                      singleSelected.fill === 'transparent' ? 'transparent' : singleSelected.fill,
                  }}
                />
              ) : (
                <Slash className="w-3.5 h-3.5" />
              )}
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>
            {openMenu === 'fill' && (
              <div className="absolute bottom-11 left-0 w-44 p-2 rounded-lg border border-zinc-800 bg-[#1c1c21] shadow-2xl z-30 text-xs space-y-2">
                <div className="flex items-center gap-1">
                  {[
                    ['None', 'transparent'],
                    ['Tinted', `${singleSelected.stroke}1f`],
                    ['Solid', `${singleSelected.stroke}55`],
                  ].map(([label, fillVal]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        updateElement(singleSelected.id, { fill: fillVal }, true);
                        setOpenMenu('none');
                      }}
                      className="flex-1 text-center px-1.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-[11px]"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 pt-1 border-t border-zinc-800">
                  {STROKE_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        updateElement(singleSelected.id, { fill: `${c}40` }, true);
                        setOpenMenu('none');
                      }}
                      className="w-4 h-4 rounded-sm border border-zinc-700 hover:scale-110 transition-transform"
                      style={{ backgroundColor: c }}
                      title={`Fill ${c}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Stroke Weight Dropdown (≡ ▾) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'weight' ? 'none' : 'weight'))}
              className="flex items-center gap-0.5 px-1.5 py-1 rounded hover:bg-zinc-800/70"
              title="Stroke weight"
            >
              <MoreVertical className="w-3.5 h-3.5 rotate-90" />
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>
            {openMenu === 'weight' && (
              <div className="absolute bottom-11 left-0 w-24 p-1 rounded-lg border border-zinc-800 bg-[#1c1c21] shadow-2xl z-30 text-xs">
                {[1, 1.5, 2.5, 4].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      updateElement(singleSelected.id, { strokeWidth: w }, true);
                      setOpenMenu('none');
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded hover:bg-zinc-800 ${
                      singleSelected.strokeWidth === w ? 'text-blue-400' : 'text-zinc-200'
                    }`}
                  >
                    <span>{w}px</span>
                    <span
                      className="inline-block w-7 rounded-full bg-current"
                      style={{ height: Math.max(1, w) }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="w-px h-4 bg-zinc-700/70 mx-0.5" />

          {/* Arrow-only direction & connector style controls (shown for lines/arrows) */}
          {(singleSelected.type === 'line' || singleSelected.type === 'arrow') && (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((m) => (m === 'connectorStyle' ? 'none' : 'connectorStyle'))
                  }
                  className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-800/70 text-xs font-medium capitalize"
                  title="Connector type"
                >
                  <span>{singleSelected.connectorStyle || 'straight'}</span>
                  <ChevronDown className="w-3 h-3 text-zinc-400" />
                </button>
                {openMenu === 'connectorStyle' && (
                  <div className="absolute bottom-11 left-0 w-28 rounded-lg border border-zinc-800 bg-[#1c1c21] p-1 shadow-2xl z-30 text-xs">
                    {(['straight', 'zigzag', 'curved'] as const).map((cs) => {
                      const active = (singleSelected.connectorStyle || 'straight') === cs;
                      return (
                        <button
                          key={cs}
                          type="button"
                          onClick={() => {
                            updateElement(singleSelected.id, { connectorStyle: cs }, true);
                            setOpenMenu('none');
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded capitalize hover:bg-zinc-800 ${
                            active ? 'text-blue-400 font-medium' : 'text-zinc-200'
                          }`}
                        >
                          {cs}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((m) => (m === 'ermCardinality' ? 'none' : 'ermCardinality'))
                  }
                  className="flex items-center gap-1 px-2 py-1 rounded hover:bg-zinc-800/70 text-xs font-medium"
                  title="ERM Cardinality (Crow's Foot)"
                >
                  <span className="font-mono">
                    {singleSelected.ermCardinality && singleSelected.ermCardinality !== 'none'
                      ? singleSelected.ermCardinality.toUpperCase()
                      : 'ERM'}
                  </span>
                  <ChevronDown className="w-3 h-3 text-zinc-400" />
                </button>
                {openMenu === 'ermCardinality' && (
                  <div className="absolute bottom-11 left-0 w-32 rounded-lg border border-zinc-800 bg-[#1c1c21] p-1 shadow-2xl z-30 text-xs">
                    {(
                      [
                        { id: 'none', label: 'Standard' },
                        { id: '1:1', label: '1 : 1' },
                        { id: '1:n', label: '1 : N' },
                        { id: 'n:m', label: 'N : M' },
                      ] as const
                    ).map((opt) => {
                      const active = (singleSelected.ermCardinality || 'none') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            updateElement(singleSelected.id, { ermCardinality: opt.id }, true);
                            setOpenMenu('none');
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded hover:bg-zinc-800 ${
                            active ? 'text-blue-400 font-medium' : 'text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (singleSelected.points) {
                    updateElement(
                      singleSelected.id,
                      {
                        type: 'arrow',
                        points: [...singleSelected.points].reverse(),
                      },
                      true
                    );
                  }
                }}
                className="p-1.5 rounded hover:bg-zinc-800/70"
                title="Reverse direction"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateElement(
                    singleSelected.id,
                    { type: singleSelected.type === 'arrow' ? 'line' : 'arrow' },
                    true
                  )
                }
                className={`p-1.5 rounded hover:bg-zinc-800/70 ${
                  singleSelected.type === 'arrow' ? 'bg-zinc-800 text-blue-400' : ''
                }`}
                title="Toggle arrowhead"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() =>
              updateElement(singleSelected.id, { dashed: !singleSelected.dashed }, true)
            }
            className={`px-1.5 py-1 rounded hover:bg-zinc-800/70 font-mono text-xs leading-none ${
              singleSelected.dashed ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Dashed"
          >
            ---
          </button>
            </>
          )}

          <div className="w-px h-4 bg-zinc-700/70 mx-0.5" />

          <button
            type="button"
            onClick={() => {
              const dup: CanvasElement = {
                ...singleSelected,
                id: `${singleSelected.type === 'figure' ? 'fig' : 'el'}-${Date.now()}`,
                x: singleSelected.x + 24,
                y: singleSelected.y + 24,
                zIndex: elements.length + 1,
              };
              setElements([...elements, dup], true);
              setSelectedIds([dup.id]);
            }}
            className="p-1.5 rounded hover:bg-zinc-800/70"
            title="Duplicate"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          {/* More menu (•••) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'more' ? 'none' : 'more'))}
              className="p-1.5 rounded hover:bg-zinc-800/70"
              title="More actions"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {openMenu === 'more' && (
              <div className="absolute bottom-11 right-0 w-36 p-1 rounded-lg border border-zinc-800 bg-[#1c1c21] shadow-2xl z-30 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const maxZ = Math.max(0, ...elements.map((e) => e.zIndex));
                    updateElement(singleSelected.id, { zIndex: maxZ + 1 }, true);
                    setOpenMenu('none');
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded hover:bg-zinc-800 text-zinc-200"
                >
                  Bring to Front
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const minZ = Math.min(0, ...elements.map((e) => e.zIndex));
                    updateElement(singleSelected.id, { zIndex: minZ - 1 }, true);
                    setOpenMenu('none');
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded hover:bg-zinc-800 text-zinc-200"
                >
                  Send to Back
                </button>
                <div className="my-1 h-px bg-zinc-800" />
                <button
                  type="button"
                  onClick={() => {
                    deleteSelected();
                    setOpenMenu('none');
                  }}
                  className="w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:bg-red-500/20 text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inline Text / Frame Name Editor Overlay */}
      {multiSelected.length >= 2 && (
        <div
          className={`absolute bottom-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-0.5 rounded-2xl border px-2.5 py-1.5 ${
            isDark
              ? 'glass-panel-dark text-zinc-200'
              : 'glass-panel-light text-zinc-700'
          }`}
        >
          <span className="text-[10px] font-semibold px-1.5 text-zinc-500">
            {multiSelected.length}
          </span>
          <div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-zinc-700' : 'bg-zinc-200'}`} />
          <button
            type="button"
            onClick={() => alignSelected('left')}
            className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
            title="Align Left"
          >
            <AlignStartVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelected('cx')}
            className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
            title="Align Center Horizontal"
          >
            <AlignCenterVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelected('right')}
            className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
            title="Align Right"
          >
            <AlignEndVertical className="w-3.5 h-3.5" />
          </button>
          <div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-zinc-700' : 'bg-zinc-200'}`} />
          <button
            type="button"
            onClick={() => alignSelected('top')}
            className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
            title="Align Top"
          >
            <AlignStartHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelected('cy')}
            className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
            title="Align Center Vertical"
          >
            <AlignCenterHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelected('bottom')}
            className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
            title="Align Bottom"
          >
            <AlignEndHorizontal className="w-3.5 h-3.5" />
          </button>
          {multiSelected.length >= 3 && (
            <>
              <div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-zinc-700' : 'bg-zinc-200'}`} />
              <button
                type="button"
                onClick={() => distributeSelected('h')}
                className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
                title="Distribute Horizontally"
              >
                <AlignHorizontalDistributeCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => distributeSelected('v')}
                className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
                title="Distribute Vertically"
              >
                <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-zinc-700' : 'bg-zinc-200'}`} />
          <button
            type="button"
            onClick={toggleGroupSelected}
            className="p-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400 transition-colors"
            title={hasGroupedSelection ? 'Ungroup (Ctrl+Shift+G)' : 'Group (Ctrl+G)'}
          >
            {hasGroupedSelection ? <Ungroup className="w-3.5 h-3.5" /> : <Group className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            className="p-1.5 rounded-lg hover:bg-red-500/15 hover:text-red-400 transition-colors"
            title="Delete Selected"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className={`absolute z-40 w-44 rounded-xl border p-1 text-xs shadow-2xl ${
            isDark
              ? 'bg-[#18181b] border-zinc-800 text-zinc-200'
              : 'bg-white border-zinc-200 text-zinc-800'
          }`}
        >
          {selectedIds.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  const dupes = elements
                    .filter((el) => selectedIds.includes(el.id))
                    .map((el, idx) => ({
                      ...el,
                      id: `${el.type === 'figure' ? 'fig' : 'el'}-${Date.now()}-${idx}`,
                      x: el.x + 20,
                      y: el.y + 20,
                      zIndex: elements.length + idx + 1,
                    }));
                  setElements([...elements, ...dupes], true);
                  setSelectedIds(dupes.map((d) => d.id));
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400"
              >
                <span>Duplicate</span>
                <span className="text-[10px] text-zinc-500">Ctrl+D</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const maxZ = Math.max(0, ...elements.map((el) => el.zIndex));
                  const idSet = new Set(selectedIds);
                  setElements(elements.map((el) => (idSet.has(el.id) ? { ...el, zIndex: maxZ + 1 } : el)), true);
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400"
              >
                <span>Bring to Front</span>
                <span className="text-[10px] text-zinc-500">]</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const minZ = Math.min(0, ...elements.map((el) => el.zIndex));
                  const idSet = new Set(selectedIds);
                  setElements(elements.map((el) => (idSet.has(el.id) ? { ...el, zIndex: el.type === 'figure' ? 0 : minZ - 1 } : el)), true);
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400"
              >
                <span>Send to Back</span>
                <span className="text-[10px] text-zinc-500">[</span>
              </button>
              {multiSelected.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    toggleGroupSelected();
                    setContextMenu(null);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400"
                >
                  <span>{hasGroupedSelection ? 'Ungroup' : 'Group'}</span>
                  <span className="text-[10px] text-zinc-500">Ctrl+G</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const idSet = new Set(selectedIds);
                  const allLocked = elements.filter((el) => idSet.has(el.id)).every((el) => el.locked);
                  setElements(elements.map((el) => (idSet.has(el.id) ? { ...el, locked: !allLocked } : el)), true);
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400"
              >
                <span>Toggle Lock</span>
                <span className="text-[10px] text-zinc-500">Ctrl+Shift+L</span>
              </button>
              <div className="my-1 border-t border-zinc-700/40" />
              <button
                type="button"
                onClick={() => {
                  deleteSelected();
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-red-500 hover:bg-red-500/15"
              >
                <span>Delete</span>
                <span className="text-[10px] opacity-70">Del</span>
              </button>
            </>
          )}
          {selectedIds.length === 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSelectedIds(elements.filter((el) => !el.hidden && !el.locked).map((el) => el.id));
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400"
              >
                <span>Select All</span>
                <span className="text-[10px] text-zinc-500">Ctrl+A</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  scrollBackToContent();
                  setContextMenu(null);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/15 hover:text-blue-400"
              >
                <span>Zoom to Fit</span>
                <span className="text-[10px] text-zinc-500">Shift+1</span>
              </button>
            </>
          )}
        </div>
      )}

      {editingEl &&
        (editingEl.type === 'figure' ? (
          <input
            autoFocus
            type="text"
            value={editingText}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setEditingText(e.target.value)}
            onBlur={commitInlineEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitInlineEdit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setEditingId(null);
              }
            }}
            style={{
              left: editingEl.x * viewport.zoom + viewport.x,
              top: (editingEl.y - 27) * viewport.zoom + viewport.y,
              width: Math.max(110, Math.max(editingText.length * 7.8 + 26, 110) * viewport.zoom),
              height: Math.max(22, 24 * viewport.zoom),
              fontSize: Math.max(11, 12 * viewport.zoom),
            }}
            className="absolute z-30 rounded-md border border-blue-500 bg-zinc-900 text-zinc-100 font-semibold px-2 outline-none shadow-lg"
          />
        ) : editingEl.type === 'line' || editingEl.type === 'arrow' ? (
          (() => {
            const mid = getConnectorLabelPos(editingEl, elements);
            const w = Math.max(120, Math.max(editingText.length * 7.5 + 24, 120));
            return (
              <input
                autoFocus
                type="text"
                value={editingText}
                placeholder="Label"
                onFocus={(e) => e.target.select()}
                onChange={(e) => setEditingText(e.target.value)}
                onBlur={commitInlineEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitInlineEdit();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setEditingId(null);
                  }
                }}
                style={{
                  left: mid.x * viewport.zoom + viewport.x - w / 2,
                  top: mid.y * viewport.zoom + viewport.y - 14,
                  width: w,
                }}
                className="absolute z-30 h-7 rounded-lg border border-blue-500 bg-zinc-900 text-zinc-100 text-xs text-center px-2 outline-none shadow-xl"
              />
            );
          })()
        ) : (
          <textarea
            autoFocus
            value={editingText}
            onChange={(e) => setEditingText(e.target.value)}
            onBlur={commitInlineEdit}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setEditingId(null);
              } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                commitInlineEdit();
              }
            }}
            style={{
              left: editingEl.x * viewport.zoom + viewport.x,
              top: editingEl.y * viewport.zoom + viewport.y,
              width: Math.max(140, editingEl.width * viewport.zoom),
              height: Math.max(36, editingEl.height * viewport.zoom),
            }}
            className="absolute z-30 rounded border border-blue-500 bg-zinc-900/95 text-zinc-100 text-xs p-1.5 outline-none resize-none shadow-xl"
          />
        ))}

      {/* Bottom-right floating `?` Hotkeys button & popover */}
      <div className="absolute bottom-4 right-4 z-20">
        {showHotkeys && (
          <div
            className={`absolute bottom-11 right-0 w-72 max-h-[70vh] overflow-y-auto no-scrollbar rounded-2xl border p-3.5 shadow-2xl space-y-3 text-xs ${
              isDark
                ? 'bg-[#18181b] border-zinc-800 text-zinc-200'
                : 'bg-white border-zinc-200 text-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between border-b border-zinc-700/30 pb-2">
              <span className="font-semibold">Keyboard Shortcuts</span>
              <span className="text-[10px] font-mono text-zinc-500">ESC to close</span>
            </div>

            {(
              [
                {
                  title: 'Tools',
                  rows: [
                    ['Select / Pan', 'V / H'],
                    ['Rect / Circle / Diamond', 'R / O / M'],
                    ['Connect / Arrow / Line', 'C / A / L'],
                    ['Draw / Text / Icon / Figure', 'D / T / I / F'],
                    ['UI Kit & Blocks', 'U'],
                  ],
                },
                {
                  title: 'Editing',
                  rows: [
                    ['Copy / Paste / Duplicate', 'Ctrl+C / V / D'],
                    ['Clone on Drag', 'Alt + Drag'],
                    ['Select All', 'Ctrl+A'],
                    ['Group / Ungroup', 'Ctrl+G / Shift+G'],
                    ['Bring Front / Send Back', '] / ['],
                    ['Lock / Unlock', 'Ctrl+Shift+L'],
                    ['Nudge 1px / 10px', 'Arrows / Shift+Arrows'],
                  ],
                },
                {
                  title: 'View & App',
                  rows: [
                    ['Pan Canvas', 'Space + Drag'],
                    ['Zoom to Fit / Selection', 'Shift+1 / Shift+2'],
                    ['Search / Jump to Node', 'Ctrl+F'],
                    ['Reset Zoom (100%)', 'Ctrl+0'],
                    ['Command Palette / AI', 'Ctrl+K / Ctrl+J'],
                  ],
                },
              ] as const
            ).map((sec) => (
              <div key={sec.title} className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  {sec.title}
                </div>
                {sec.rows.map(([label, keys]) => (
                  <div key={label} className="flex items-center justify-between py-0.5 gap-2">
                    <span className="text-[11px] opacity-90">{label}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                        isDark ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {keys}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowHotkeys((v) => !v)}
          className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
            showHotkeys
              ? isDark
                ? 'bg-white text-zinc-900 border-white shadow-md'
                : 'bg-zinc-900 text-white border-zinc-900 shadow-md'
              : isDark
              ? 'glass-panel-dark text-zinc-300 hover:text-white'
              : 'glass-panel-light text-zinc-700 hover:text-zinc-950'
          }`}
          title="Keyboard Shortcuts (?)"
          aria-label="Keyboard Shortcuts"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});
