import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { ExternalLink, Frame } from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';

export function FigureEmbedView({ node, selected }: NodeViewProps) {
  const figureId = node.attrs.figureId as string;
  const elements = useRubberStore((s) => s.file.elements);
  const setViewport = useRubberStore((s) => s.setViewport);
  const setSelectedIds = useRubberStore((s) => s.setSelectedIds);
  const viewMode = useRubberStore((s) => s.viewMode);
  const setViewMode = useRubberStore((s) => s.setViewMode);

  const figure = elements.find((e) => e.id === figureId && e.type === 'figure');
  const children = figure
    ? elements.filter(
        (e) =>
          e.id !== figure.id &&
          (e.figureId === figure.id ||
            (e.x >= figure.x &&
              e.y >= figure.y &&
              e.x + e.width <= figure.x + figure.width &&
              e.y + e.height <= figure.y + figure.height))
      )
    : [];

  const handleJump = () => {
    if (!figure) return;
    if (viewMode === 'document') {
      setViewMode('both');
    }
    setSelectedIds([figure.id]);
    setViewport({
      x: -figure.x * 0.85 + 60,
      y: -figure.y * 0.85 + 60,
      zoom: 0.85,
    });
  };

  if (!figure) {
    return (
      <NodeViewWrapper className="my-4">
        <div className="rounded-lg border border-dashed border-zinc-700 bg-zinc-900/50 px-4 py-3 text-xs text-zinc-400 flex items-center gap-2">
          <Frame className="w-4 h-4 text-zinc-500" />
          <span>Missing Figure ({figureId}) — deleted from canvas</span>
        </div>
      </NodeViewWrapper>
    );
  }

  const pad = 16;
  const vbX = figure.x - pad;
  const vbY = figure.y - pad;
  const vbW = Math.max(figure.width + pad * 2, 100);
  const vbH = Math.max(figure.height + pad * 2, 80);

  return (
    <NodeViewWrapper className="my-4">
      <div
        className={`group rounded-lg border transition-colors overflow-hidden bg-zinc-950/80 ${
          selected ? 'border-blue-500 ring-1 ring-blue-500/40' : 'border-zinc-800 hover:border-zinc-700'
        }`}
      >
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800/80 bg-zinc-900/60 text-xs text-zinc-300">
          <div className="flex items-center gap-1.5 font-medium">
            <Frame className="w-3.5 h-3.5 text-blue-400" />
            <span>{figure.title || 'Figure'}</span>
          </div>
          <button
            type="button"
            onClick={handleJump}
            className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white px-1.5 py-0.5 rounded hover:bg-zinc-800 transition-colors"
            title="Focus Figure on Canvas"
          >
            <span>Focus</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
        <div className="p-2 flex items-center justify-center max-h-60 overflow-hidden cursor-pointer" onClick={handleJump}>
          <svg
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className="w-full h-44 select-none"
          >
            <rect
              x={figure.x}
              y={figure.y}
              width={figure.width}
              height={figure.height}
              rx={6}
              fill={figure.fill}
              stroke={figure.stroke}
              strokeWidth={figure.strokeWidth}
            />
            {children.map((el) => {
              if (el.type === 'rect') {
                return (
                  <g key={el.id}>
                    <rect
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      rx={4}
                      fill={el.fill}
                      stroke={el.stroke}
                      strokeWidth={el.strokeWidth}
                    />
                    {el.text && (
                      <text
                        x={el.x + el.width / 2}
                        y={el.y + el.height / 2}
                        fill="#e4e4e7"
                        fontSize={el.fontSize || 12}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {el.text.split('\n')[0]}
                      </text>
                    )}
                  </g>
                );
              }
              if (el.type === 'ellipse') {
                return (
                  <ellipse
                    key={el.id}
                    cx={el.x + el.width / 2}
                    cy={el.y + el.height / 2}
                    rx={el.width / 2}
                    ry={el.height / 2}
                    fill={el.fill}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                  />
                );
              }
              if (el.type === 'diamond') {
                const cx = el.x + el.width / 2;
                const cy = el.y + el.height / 2;
                return (
                  <polygon
                    key={el.id}
                    points={`${cx},${el.y} ${el.x + el.width},${cy} ${cx},${el.y + el.height} ${el.x},${cy}`}
                    fill={el.fill}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                  />
                );
              }
              if (el.type === 'arrow' || el.type === 'line') {
                const pts = el.points || [
                  { x: 0, y: 0 },
                  { x: el.width, y: el.height },
                ];
                if (pts.length < 2) return null;
                const p1 = { x: el.x + pts[0].x, y: el.y + pts[0].y };
                const p2 = { x: el.x + pts[pts.length - 1].x, y: el.y + pts[pts.length - 1].y };
                return (
                  <line
                    key={el.id}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={el.stroke}
                    strokeWidth={el.strokeWidth}
                  />
                );
              }
              if (el.type === 'text' && el.text) {
                return (
                  <text
                    key={el.id}
                    x={el.x}
                    y={el.y + (el.fontSize || 13)}
                    fill={el.stroke}
                    fontSize={el.fontSize || 13}
                  >
                    {el.text.split('\n')[0]}
                  </text>
                );
              }
              return null;
            })}
          </svg>
        </div>
      </div>
    </NodeViewWrapper>
  );
}
