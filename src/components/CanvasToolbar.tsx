import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ArrowUpRight,
  Check,
  ChevronRight,
  Circle,
  Cloud,
  Code2,
  Columns2,
  Database,
  Diamond,
  Frame,
  GitCommitHorizontal,
  Hand,
  LayoutTemplate,
  List,
  Minus,
  MoreHorizontal,
  MousePointer2,
  Pencil,
  ShieldCheck,
  Smile,
  Square,
  Tag,
  Type,
  Workflow,
} from 'lucide-react';
import { RubberLogo } from './RubberLogo';
import { useRubberStore } from '../store/useRubberStore';
import type { CanvasElement, ConnectorStyle, ToolType } from '../types/rubber';

const CONNECTOR_TYPES: { id: ConnectorStyle; label: string }[] = [
  { id: 'straight', label: 'Straight' },
  { id: 'zigzag', label: 'Zigzag' },
  { id: 'curved', label: 'Curved' },
];

function ConnectorTypeGlyph({ kind }: { kind: ConnectorStyle }) {
  if (kind === 'straight') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <line x1="2.5" y1="13.5" x2="13.5" y2="2.5" />
      </svg>
    );
  }
  if (kind === 'zigzag') {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="2.5,12.5 8,12.5 8,3.5 13.5,3.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M2.5 12.5 C 8 12.5, 8 3.5, 13.5 3.5" />
    </svg>
  );
}

const TOOLS: {
  id: ToolType;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: MousePointer2 },
  { id: 'pan', label: 'Pan', shortcut: 'H', icon: Hand },
  { id: 'rect', label: 'Rectangle', shortcut: 'R', icon: Square },
  { id: 'ellipse', label: 'Ellipse', shortcut: 'O', icon: Circle },
  { id: 'diamond', label: 'Diamond', shortcut: 'M', icon: Diamond },
  { id: 'connector', label: 'Connect', shortcut: 'C', icon: GitCommitHorizontal },
  { id: 'arrow', label: 'Arrow', shortcut: 'A', icon: ArrowUpRight },
  { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
  { id: 'freedraw', label: 'Draw', shortcut: 'D', icon: Pencil },
  { id: 'text', label: 'Text', shortcut: 'T', icon: Type },
  { id: 'icon', label: 'Icon', shortcut: 'I', icon: Smile },
  { id: 'figure', label: 'Figure', shortcut: 'F', icon: Frame },
];

interface DiagramItem {
  id: string;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  build: (cx: number, cy: number, z: number) => CanvasElement;
}

const makeDiagramEl = (
  prefix: string,
  partial: Omit<CanvasElement, 'id' | 'zIndex'>,
  z: number
): CanvasElement => ({
  id: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  zIndex: z,
  ...partial,
});

const DIAGRAM_ELEMENTS: DiagramItem[] = [
  {
    id: 'diag-arch-card',
    label: 'Arch Card',
    sub: 'Cloud / VPC service node',
    icon: Cloud,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'arch',
        {
          type: 'ui-arch-card',
          uiVariant: 'vertical',
          iconName: 'aws-vpc',
          text: 'Inspection',
          uiLabel: '10.0.0.0/22',
          body: 'Every flow between VPCs, to the colo and to the internet',
          x: cx - 110,
          y: cy - 125,
          width: 220,
          height: 250,
          stroke: '#a855f7',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 10,
        },
        z
      ),
  },
  {
    id: 'diag-erm-table',
    label: 'DB Table (ERM)',
    sub: 'Schema entity with PK / FK',
    icon: Database,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'erm',
        {
          type: 'ui-erm-table',
          iconName: 'user',
          text: 'users',
          body: 'id: string [PK]\nuserSettingsId: string [FK]\ndisplayName: string\nemail: string [UQ]\nrolesId: string [FK]',
          x: cx - 110,
          y: cy - 90,
          width: 220,
          height: 174,
          stroke: '#52525b',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 6,
        },
        z
      ),
  },
  {
    id: 'diag-seq-actor',
    label: 'Sequence Actor',
    sub: 'Participant + dashed lifeline',
    icon: ArrowUpDown,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'seq',
        {
          type: 'ui-seq-actor',
          iconName: 'server',
          text: 'checkout',
          uiLabel: 'Node.js service',
          x: cx - 75,
          y: cy - 160,
          width: 150,
          height: 320,
          stroke: '#52525b',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 8,
        },
        z
      ),
  },
  {
    id: 'diag-swimlane',
    label: 'Swimlane',
    sub: 'Multi-lane process container',
    icon: Columns2,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'lane',
        {
          type: 'ui-swimlane',
          uiVariant: 'horizontal',
          text: 'Checkout Flow',
          body: 'Client\nAPI Gateway\nWorkers\nDatabase',
          x: cx - 280,
          y: cy - 160,
          width: 560,
          height: 320,
          stroke: '#3f3f46',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 8,
        },
        Math.min(z, 1)
      ),
  },
  {
    id: 'diag-adr-card',
    label: 'ADR Card',
    sub: 'Architecture decision status',
    icon: ShieldCheck,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'adr',
        {
          type: 'ui-adr-card',
          uiVariant: 'accepted',
          uiLabel: 'ADR-014',
          text: 'Use Event-Driven Order Processing',
          body: 'Publish order.created events to RabbitMQ instead of synchronous HTTP retries.',
          buttonText: 'Platform Team',
          uiHint: '2026-12-28',
          x: cx - 150,
          y: cy - 80,
          width: 300,
          height: 160,
          stroke: '#3f3f46',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 8,
        },
        z
      ),
  },
  {
    id: 'diag-api-card',
    label: 'API Card',
    sub: 'Endpoint method & JSON payload',
    icon: Code2,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'api',
        {
          type: 'ui-api-card',
          uiVariant: 'POST',
          text: '/v1/checkout',
          uiLabel: '200 OK',
          body: '{\n  "orderId": "ord_9f2a",\n  "amount": 4900,\n  "currency": "usd"\n}',
          x: cx - 140,
          y: cy - 75,
          width: 280,
          height: 150,
          stroke: '#3f3f46',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 8,
        },
        z
      ),
  },
  {
    id: 'diag-legend',
    label: 'Legend Box',
    sub: 'Color & connector key',
    icon: List,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'leg',
        {
          type: 'ui-legend',
          text: 'Legend',
          body: 'VPC | #a855f7 | box\nPublic subnet | #22c55e | box\nPrivate subnet | #06b6d4 | box\nAsync event | #a78bfa | arrow\nResponse | #a1a1aa | dashed-line',
          x: cx - 95,
          y: cy - 85,
          width: 190,
          height: 170,
          stroke: '#3f3f46',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 8,
        },
        z
      ),
  },
  {
    id: 'diag-flow-node',
    label: 'Flow Node',
    sub: 'Pill, card or diamond + badge',
    icon: Workflow,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'flow',
        {
          type: 'ui-flow-node',
          uiVariant: 'rect',
          text: 'Create Account Request',
          x: cx - 80,
          y: cy - 36,
          width: 160,
          height: 72,
          stroke: '#52525b',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 8,
        },
        z
      ),
  },
  {
    id: 'diag-section-box',
    label: 'Container Box',
    sub: 'Tinted header band for flows',
    icon: Frame,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'sec',
        {
          type: 'ui-section-box',
          iconName: 'user',
          text: 'Employee',
          x: cx - 320,
          y: cy - 100,
          width: 640,
          height: 200,
          stroke: '#3b82f6',
          fill: 'transparent',
          strokeWidth: 1.25,
          borderRadius: 10,
        },
        Math.min(z, 1)
      ),
  },
  {
    id: 'diag-mini-node',
    label: 'Mini Container',
    sub: 'Sub-group box with logo & title',
    icon: Tag,
    build: (cx, cy, z) =>
      makeDiagramEl(
        'mini',
        {
          type: 'ui-mini-node',
          iconName: 'layers',
          text: 'Stream Tier',
          uiLabel: '',
          x: cx - 120,
          y: cy - 75,
          width: 240,
          height: 150,
          stroke: '#3f3f46',
          fill: 'transparent',
          strokeWidth: 1.15,
          borderRadius: 8,
        },
        Math.min(z, 1)
      ),
  },
];

export function CanvasToolbar() {
  const activeTool = useRubberStore((s) => s.activeTool);
  const setActiveTool = useRubberStore((s) => s.setActiveTool);
  const connectorStyle = useRubberStore((s) => s.connectorStyle);
  const setConnectorStyle = useRubberStore((s) => s.setConnectorStyle);
  const setPendingIcon = useRubberStore((s) => s.setPendingIcon);
  const isDslOpen = useRubberStore((s) => s.isDslOpen);
  const setDslOpen = useRubberStore((s) => s.setDslOpen);
  const isAiChatOpen = useRubberStore((s) => s.isAiChatOpen);
  const setAiChatOpen = useRubberStore((s) => s.setAiChatOpen);
  const isWireframeOpen = useRubberStore((s) => s.isWireframeOpen);
  const setWireframeOpen = useRubberStore((s) => s.setWireframeOpen);
  const setIconPickerOpen = useRubberStore((s) => s.setIconPickerOpen);
  const elements = useRubberStore((s) => s.file.elements);
  const setElements = useRubberStore((s) => s.setElements);
  const setSelectedIds = useRubberStore((s) => s.setSelectedIds);
  const viewport = useRubberStore((s) => s.viewport);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';
  const [showConnectorMenu, setShowConnectorMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showConnectorMenu && !showMoreMenu) return;
    const onDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setShowConnectorMenu(false);
        setShowMoreMenu(false);
      }
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [showConnectorMenu, showMoreMenu]);

  const handleToolClick = (id: ToolType) => {
    setShowMoreMenu(false);
    if (id === 'connector') {
      setShowConnectorMenu((prev) => (activeTool === 'connector' ? !prev : true));
    } else {
      setShowConnectorMenu(false);
    }
    setActiveTool(id);
    if (id === 'icon') {
      setPendingIcon('');
      setIconPickerOpen(true);
    }
  };

  const insertDiagramItem = (item: DiagramItem) => {
    const cx = (340 - viewport.x) / viewport.zoom;
    const cy = (300 - viewport.y) / viewport.zoom;
    const el = item.build(cx, cy, elements.length + 1);
    setElements([...elements, el], true);
    setSelectedIds([el.id]);
    setActiveTool('select');
    setShowMoreMenu(false);
  };

  return (
    <div ref={toolbarRef} className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2">
      {/* Diagram-as-Code trigger */}
      <button
        type="button"
        onClick={() => setDslOpen(!isDslOpen)}
        title="Diagram-as-Code (DSL)"
        className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center transition-all ${
          isDslOpen
            ? isDark
              ? 'bg-white text-zinc-900 border-white shadow-md'
              : 'bg-zinc-900 text-white border-zinc-900 shadow-md'
            : isDark
            ? 'glass-panel-dark text-zinc-300 hover:text-white'
            : 'glass-panel-light text-zinc-700 hover:text-zinc-950'
        }`}
      >
        <Code2 className="w-4 h-4" />
        <span className="text-[8px] font-medium mt-0.5 leading-none">DSL</span>
      </button>

      {/* AI Chat trigger (below DSL) */}
      <button
        type="button"
        onClick={() => setAiChatOpen(!isAiChatOpen)}
        title="AI Chat (Ctrl+J)"
        className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center transition-all ${
          isAiChatOpen
            ? 'bg-gradient-to-br from-purple-600 to-pink-500 border-purple-400/50 text-white shadow-md'
            : isDark
            ? 'glass-panel-dark text-purple-300 hover:text-white'
            : 'glass-panel-light text-purple-600 hover:text-purple-700'
        }`}
      >
        <RubberLogo bare className="w-4 h-4" />
        <span className="text-[8px] font-medium mt-0.5 leading-none">AI</span>
      </button>

      {/* Wireframe / UI Kit trigger */}
      <button
        type="button"
        onClick={() => setWireframeOpen(!isWireframeOpen)}
        title="Wireframe & UI Kit"
        className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center transition-all ${
          isWireframeOpen
            ? isDark
              ? 'bg-white text-zinc-900 border-white shadow-md'
              : 'bg-zinc-900 text-white border-zinc-900 shadow-md'
            : isDark
            ? 'glass-panel-dark text-zinc-300 hover:text-white'
            : 'glass-panel-light text-zinc-700 hover:text-zinc-950'
        }`}
      >
        <LayoutTemplate className="w-4 h-4" />
        <span className="text-[8px] font-medium mt-0.5 leading-none">UI</span>
      </button>

      {/* Main Tool Palette */}
      <div
        className={`flex flex-col gap-0.5 p-1.5 rounded-2xl border ${
          isDark
            ? 'glass-panel-dark text-zinc-400'
            : 'glass-panel-light text-zinc-600'
        }`}
      >
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <div key={tool.id} className="relative">
              <button
                type="button"
                onClick={() => handleToolClick(tool.id)}
                title={`${tool.label} (${tool.shortcut})`}
                className={`relative w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
                  active
                    ? isDark
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'bg-zinc-900 text-white shadow-sm'
                    : isDark
                    ? 'hover:bg-white/10 hover:text-zinc-100'
                    : 'hover:bg-black/5 hover:text-zinc-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tool.id === 'connector' ? (
                  <ChevronRight className="w-2.5 h-2.5 absolute bottom-0.5 right-0.5 opacity-70" />
                ) : (
                  <span className="absolute bottom-0.5 right-0.5 text-[8px] opacity-60 font-mono leading-none">
                    {tool.shortcut}
                  </span>
                )}
              </button>

              {/* Connector style dropdown (Straight / Zigzag / Curved) */}
              {tool.id === 'connector' && activeTool === 'connector' && showConnectorMenu && (
                <div
                  className={`absolute left-11 top-1/2 -translate-y-1/2 w-36 flex flex-col gap-0.5 p-1 rounded-xl border shadow-2xl z-30 ${
                    isDark
                      ? 'glass-panel-dark text-zinc-200'
                      : 'glass-panel-light text-zinc-800'
                  }`}
                >
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Connector Type
                  </div>
                  {CONNECTOR_TYPES.map((ct) => {
                    const isSel = connectorStyle === ct.id;
                    return (
                      <button
                        key={ct.id}
                        type="button"
                        onClick={() => {
                          setConnectorStyle(ct.id);
                          setShowConnectorMenu(false);
                        }}
                        className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          isSel
                            ? isDark
                              ? 'bg-white text-zinc-900'
                              : 'bg-zinc-900 text-white'
                            : isDark
                            ? 'hover:bg-white/10 text-zinc-300'
                            : 'hover:bg-black/5 text-zinc-700'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <ConnectorTypeGlyph kind={ct.id} />
                          <span>{ct.label}</span>
                        </span>
                        {isSel && <Check className="w-3 h-3" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* More Architecture & Tech Doc Elements */}
        <div className="relative pt-0.5 mt-0.5 border-t border-zinc-700/30">
          <button
            type="button"
            onClick={() => {
              setShowConnectorMenu(false);
              setShowMoreMenu((prev) => !prev);
            }}
            title="More Diagram & Tech Doc Elements"
            className={`relative w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
              showMoreMenu
                ? isDark
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'bg-zinc-900 text-white shadow-sm'
                : isDark
                ? 'hover:bg-white/10 hover:text-zinc-100'
                : 'hover:bg-black/5 hover:text-zinc-900'
            }`}
          >
            <MoreHorizontal className="w-4 h-4" />
            <ChevronRight className="w-2.5 h-2.5 absolute bottom-0.5 right-0.5 opacity-70" />
          </button>

          {showMoreMenu && (
            <div
              className={`absolute left-11 bottom-0 w-56 flex flex-col gap-0.5 p-1.5 rounded-xl border shadow-2xl z-30 ${
                isDark
                  ? 'glass-panel-dark text-zinc-200'
                  : 'glass-panel-light text-zinc-800'
              }`}
            >
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Diagram &amp; Tech Docs
              </div>
              {DIAGRAM_ELEMENTS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => insertDiagramItem(item)}
                    className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left transition-colors ${
                      isDark
                        ? 'hover:bg-white/10 text-zinc-200'
                        : 'hover:bg-black/5 text-zinc-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-blue-400" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-tight">{item.label}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{item.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
