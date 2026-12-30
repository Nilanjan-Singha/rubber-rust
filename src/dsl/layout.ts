import type { ElkNode } from 'elkjs/lib/elk.bundled.js';
import type { CanvasElement } from '../types/rubber';
import { parseDsl, resolveColor } from './parser';
import { findIcon } from '../icons/catalog';

let elkInstance: InstanceType<typeof import('elkjs/lib/elk.bundled.js').default> | null = null;

async function getElk() {
  if (!elkInstance) {
    const { default: ELK } = await import('elkjs/lib/elk.bundled.js');
    elkInstance = new ELK();
  }
  return elkInstance;
}

export async function compileDslToElements(
  source: string,
  originX = 120,
  originY = 480,
  existingFigureId?: string
): Promise<{ figureId: string; elements: CanvasElement[] }> {
  const elk = await getElk();
  const parsed = parseDsl(source);
  const figureId = existingFigureId || `fig-dsl-${Date.now()}`;
  const dslGroupId = figureId;

  const elkGraph: ElkNode = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.spacing.nodeNode': '48',
      'elk.layered.spacing.nodeNodeBetweenLayers': '72',
      'elk.padding': '[top=40,left=36,bottom=36,right=36]',
    },
    children: parsed.nodes.map((n) => ({
      id: n.id,
      width: n.fields ? 220 : 150,
      height: n.fields ? 40 + Math.max(1, n.fields.length) * 26 : n.icon ? 76 : 62,
    })),
    edges: parsed.edges.map((e) => ({
      id: e.id,
      sources: [e.from],
      targets: [e.to],
    })),
  };

  const laidOut = await elk.layout(elkGraph);
  const totalW = Math.max(laidOut.width || 420, 320);
  const totalH = Math.max(laidOut.height || 240, 180);

  const out: CanvasElement[] = [];

  // Wrapping Figure
  out.push({
    id: figureId,
    type: 'figure',
    title: parsed.title || 'DSL Diagram',
    x: originX,
    y: originY,
    width: totalW,
    height: totalH,
    stroke: '#3f3f46',
    fill: 'rgba(24, 24, 27, 0.55)',
    strokeWidth: 1.5,
    dslGroupId,
    zIndex: 0,
  });

  // Nodes
  (laidOut.children || []).forEach((c, idx) => {
    const meta = parsed.nodes.find((n) => n.id === c.id);
    const iconMeta = findIcon(meta?.icon);
    const stroke = meta?.color
      ? resolveColor(meta.color)
      : meta?.fields
      ? '#52525b'
      : iconMeta?.color || '#60a5fa';
    const fill = `${stroke}1f`;
    const nx = originX + (c.x || 0);
    const ny = originY + (c.y || 0);
    const nw = c.width || 150;
    const nh = c.height || 64;

    out.push({
      id: `dsl-node-${Date.now()}-${idx}`,
      type: meta?.fields ? 'ui-erm-table' : meta?.icon ? 'icon' : meta?.shape || 'rect',
      iconName: meta?.icon,
      figureId,
      dslGroupId,
      x: nx,
      y: ny,
      width: nw,
      height: nh,
      stroke,
      fill: meta?.fields ? 'transparent' : fill,
      strokeWidth: meta?.fields ? 1.25 : 1.5,
      borderRadius: meta?.fields ? 6 : undefined,
      text: meta?.label || c.id,
      body: meta?.fields ? meta.fields.join('\n') : undefined,
      fontSize: 13,
      zIndex: idx + 1,
    });
  });

  // Edges
  (laidOut.edges || []).forEach((e, idx) => {
    const meta = parsed.edges.find((pe) => pe.id === e.id);
    const sec = e.sections?.[0];
    if (!sec) return;
    const pts = [
      { x: 0, y: 0 },
      ...(sec.bendPoints || []).map((bp) => ({
        x: bp.x - sec.startPoint.x,
        y: bp.y - sec.startPoint.y,
      })),
      {
        x: sec.endPoint.x - sec.startPoint.x,
        y: sec.endPoint.y - sec.startPoint.y,
      },
    ];

    out.push({
      id: `dsl-edge-${Date.now()}-${idx}`,
      type: meta?.arrow ? 'arrow' : 'line',
      figureId,
      dslGroupId,
      x: originX + sec.startPoint.x,
      y: originY + sec.startPoint.y,
      width: Math.abs(sec.endPoint.x - sec.startPoint.x),
      height: Math.abs(sec.endPoint.y - sec.startPoint.y),
      points: pts,
      stroke: '#a1a1aa',
      fill: 'transparent',
      strokeWidth: 1.5,
      dashed: meta?.dashed,
      ermCardinality: meta?.ermCardinality,
      text: meta?.label,
      zIndex: 100 + idx,
    });
  });

  return { figureId, elements: out };
}
