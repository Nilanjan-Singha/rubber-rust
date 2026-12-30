import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import {
  ArrowUpDown,
  ArrowUpRight,
  Cloud,
  Code2,
  Columns2,
  Database,
  FileText,
  Frame,
  Layers,
  List,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import type { ElementType } from '../types/rubber';

function RefTargetIcon({
  targetType,
  elementType,
}: {
  targetType: 'canvas' | 'doc';
  elementType?: ElementType;
}) {
  if (targetType === 'doc') return <FileText className="w-3.5 h-3.5" />;
  switch (elementType) {
    case 'ui-erm-table':
      return <Database className="w-3.5 h-3.5" />;
    case 'ui-seq-actor':
      return <ArrowUpDown className="w-3.5 h-3.5" />;
    case 'ui-swimlane':
      return <Columns2 className="w-3.5 h-3.5" />;
    case 'ui-adr-card':
      return <ShieldCheck className="w-3.5 h-3.5" />;
    case 'ui-api-card':
      return <Code2 className="w-3.5 h-3.5" />;
    case 'ui-arch-card':
      return <Cloud className="w-3.5 h-3.5" />;
    case 'ui-flow-node':
      return <Workflow className="w-3.5 h-3.5" />;
    case 'ui-legend':
      return <List className="w-3.5 h-3.5" />;
    case 'ui-section-box':
    case 'ui-mini-node':
      return <Layers className="w-3.5 h-3.5" />;
    default:
      return <Frame className="w-3.5 h-3.5" />;
  }
}

function getFriendlyCanvasType(type?: ElementType): string {
  switch (type) {
    case 'figure':
      return 'Figure';
    case 'ui-erm-table':
      return 'DB Table (ERM)';
    case 'ui-seq-actor':
      return 'Sequence Actor';
    case 'ui-swimlane':
      return 'Swimlane';
    case 'ui-adr-card':
      return 'ADR Card';
    case 'ui-api-card':
      return 'API Card';
    case 'ui-arch-card':
      return 'Arch Card';
    case 'ui-flow-node':
      return 'Flow Node';
    case 'ui-legend':
      return 'Legend';
    case 'ui-section-box':
      return 'Container Box';
    case 'ui-mini-node':
      return 'Mini Container';
    default:
      return type ? type.replace('ui-', '') : 'Canvas Node';
  }
}

export function RefCardView({ node, selected }: NodeViewProps) {
  const targetType = (node.attrs.targetType as 'canvas' | 'doc') || 'canvas';
  const targetFileId = (node.attrs.targetFileId as string) || '';
  const targetElementId = (node.attrs.targetElementId as string | null) || null;
  const fallbackLabel = (node.attrs.fallbackLabel as string) || 'Reference';
  const fallbackSub = (node.attrs.fallbackSub as string) || '';

  const files = useRubberStore((s) => s.files);
  const activeFileId = useRubberStore((s) => s.activeFileId);
  const openLinkedFile = useRubberStore((s) => s.openLinkedFile);
  const viewMode = useRubberStore((s) => s.viewMode);
  const setViewMode = useRubberStore((s) => s.setViewMode);
  const setSelectedIds = useRubberStore((s) => s.setSelectedIds);
  const setViewport = useRubberStore((s) => s.setViewport);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  const targetFile = files.find((f) => f.id === targetFileId);
  const targetEl =
    targetType === 'canvas' && targetElementId
      ? targetFile?.elements.find((e) => e.id === targetElementId)
      : undefined;

  const isMissing =
    targetType === 'doc' ? !targetFile : !targetFile || !targetEl;

  const title =
    targetType === 'doc'
      ? targetFile?.title || fallbackLabel
      : targetEl?.title || targetEl?.text || targetEl?.uiLabel || fallbackLabel;

  const subtitle =
    targetType === 'doc'
      ? targetFile
        ? `Page · ${targetFile.elements.length} canvas items`
        : fallbackSub || 'Missing page'
      : targetEl
      ? `${targetFileId !== activeFileId && targetFile ? `${targetFile.title} · ` : ''}Canvas · ${getFriendlyCanvasType(targetEl.type)}`
      : fallbackSub || 'Missing canvas element';

  const accentColor =
    targetType === 'doc'
      ? 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25'
      : 'text-blue-400 bg-blue-500/12 border-blue-500/25';

  const handleOpen = () => {
    if (!targetFile) return;
    if (targetType === 'doc') {
      openLinkedFile(targetFile.id);
      return;
    }
    if (!targetEl) return;
    if (targetFile.id !== activeFileId) {
      openLinkedFile(targetFile.id);
    }
    if (viewMode === 'document') {
      setViewMode('both');
    }
    const zoom = 0.85;
    const cx = targetEl.x + targetEl.width / 2;
    const cy = targetEl.y + targetEl.height / 2;
    const canvasW = Math.max(360, window.innerWidth * 0.45);
    const canvasH = Math.max(320, window.innerHeight - 100);
    setSelectedIds([targetEl.id]);
    setViewport({
      zoom,
      x: canvasW / 2 - cx * zoom,
      y: canvasH / 2 - cy * zoom,
    });
  };

  return (
    <NodeViewWrapper className="my-2">
      <button
        type="button"
        onClick={handleOpen}
        disabled={isMissing}
        className={`group w-full max-w-md flex items-center justify-between gap-3 px-3 py-2 rounded-xl border text-left transition-all ${
          selected
            ? 'border-blue-500 ring-1 ring-blue-500/40'
            : isDark
            ? 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-700 hover:bg-zinc-900'
            : 'border-zinc-200 bg-zinc-50/90 hover:border-zinc-300 hover:bg-white'
        } ${isMissing ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${accentColor}`}
          >
            <RefTargetIcon targetType={targetType} elementType={targetEl?.type} />
          </div>
          <div className="min-w-0">
            <div
              className={`text-xs font-semibold truncate ${
                isDark ? 'text-zinc-100' : 'text-zinc-900'
              }`}
            >
              {title}
            </div>
            <div className="text-[10.5px] text-zinc-500 truncate">{subtitle}</div>
          </div>
        </div>
        <ArrowUpRight
          className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
            isDark ? 'text-zinc-500 group-hover:text-zinc-200' : 'text-zinc-400 group-hover:text-zinc-700'
          }`}
        />
      </button>
    </NodeViewWrapper>
  );
}
