import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Node, mergeAttributes } from '@tiptap/core';
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, EditorContent, type NodeViewProps } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckSquare,
  ChevronRight,
  Clock,
  Code2,
  Download,
  FileText,
  Frame,
  GitCommitHorizontal,
  GitCompare,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  Kanban,
  Link2,
  List,
  ListOrdered,
  Minus,
  Paperclip,
  Plus,
  Quote,
  Table as TableIcon,
  Tag,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import { FigureEmbedExtension } from './FigureEmbedNode';
import { RefCardExtension } from './RefCardNode';

interface SlashItem {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords: string;
  run: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp|svg|bmp)(\?.*)?$/i.test(url);
}

function getYouTubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

function ImageNodeView({ node, deleteNode, selected }: NodeViewProps) {
  return (
    <NodeViewWrapper className="relative my-3 group inline-block max-w-full">
      <img
        src={node.attrs.src}
        alt={node.attrs.alt || ''}
        title={node.attrs.title || undefined}
        className={`max-w-full h-auto rounded-lg block transition-all ${
          selected ? 'ring-2 ring-blue-500' : ''
        }`}
      />
      <button
        type="button"
        onClick={deleteNode}
        contentEditable={false}
        title="Delete image"
        className="absolute top-2 right-2 p-1.5 rounded-md bg-zinc-950/80 border border-zinc-700/80 text-zinc-200 hover:bg-red-600 hover:border-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </NodeViewWrapper>
  );
}

const PRIORITY_STYLES = {
  High: 'bg-red-500/15 text-red-400 border-red-500/35',
  Medium: 'bg-zinc-500/15 text-zinc-300 border-zinc-600/40',
  Low: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
} as const;

type KanbanPriority = keyof typeof PRIORITY_STYLES;

interface KanbanCard {
  id: string;
  title: string;
  priority: KanbanPriority;
  assignee: string;
  date: string;
}

interface KanbanColumn {
  id: string;
  title: string;
  cards: KanbanCard[];
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';
}

function KanbanNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const columns: KanbanColumn[] = Array.isArray(node.attrs.columns) ? node.attrs.columns : [];
  const [dragging, setDragging] = useState<{ colId: string; cardId: string } | null>(null);
  const [overColId, setOverColId] = useState<string | null>(null);

  const cyclePriority = (colId: string, card: KanbanCard) => {
    const order: KanbanPriority[] = ['High', 'Medium', 'Low'];
    const next = order[(order.indexOf(card.priority) + 1) % order.length];
    updateCard(colId, card.id, { priority: next });
  };

  const updateCard = (colId: string, cardId: string, patch: Partial<KanbanCard>) => {
    updateAttributes({
      columns: columns.map((col) =>
        col.id === colId
          ? {
              ...col,
              cards: col.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
            }
          : col
      ),
    });
  };

  const updateColumnTitle = (colId: string, title: string) => {
    updateAttributes({
      columns: columns.map((col) => (col.id === colId ? { ...col, title } : col)),
    });
  };

  const addCard = (colId: string) => {
    updateAttributes({
      columns: columns.map((col) =>
        col.id === colId
          ? {
              ...col,
              cards: [
                ...col.cards,
                {
                  id: `kc-${Date.now()}`,
                  title: 'New task',
                  priority: 'Medium' as KanbanPriority,
                  assignee: 'Unassigned',
                  date: new Date().toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  }),
                },
              ],
            }
          : col
      ),
    });
  };

  const deleteCard = (colId: string, cardId: string) => {
    updateAttributes({
      columns: columns.map((col) =>
        col.id === colId
          ? { ...col, cards: col.cards.filter((c) => c.id !== cardId) }
          : col
      ),
    });
  };

  const moveCard = (fromColId: string, cardId: string, toColId: string) => {
    if (fromColId === toColId) return;
    let moved: KanbanCard | undefined;
    const stripped = columns.map((col) => {
      if (col.id !== fromColId) return col;
      moved = col.cards.find((c) => c.id === cardId);
      return { ...col, cards: col.cards.filter((c) => c.id !== cardId) };
    });
    if (!moved) return;
    const cardToInsert = moved;
    updateAttributes({
      columns: stripped.map((col) =>
        col.id === toColId ? { ...col, cards: [...col.cards, cardToInsert] } : col
      ),
    });
  };

  return (
    <NodeViewWrapper className="my-5 group relative" contentEditable={false}>
      <button
        type="button"
        onClick={deleteNode}
        title="Delete kanban board"
        className="absolute -top-2.5 right-0 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity z-10"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
        {columns.map((col) => {
          const isOver = overColId === col.id;
          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragging && overColId !== col.id) setOverColId(col.id);
              }}
              onDragLeave={() => {
                if (overColId === col.id) setOverColId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging) moveCard(dragging.colId, dragging.cardId, col.id);
                setDragging(null);
                setOverColId(null);
              }}
              className={`rounded-xl border p-3 transition-colors bg-[#161618] ${
                isOver ? 'border-blue-500/60 bg-blue-500/[0.04]' : 'border-zinc-800/90'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between mb-3 px-0.5">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <input
                    type="text"
                    value={col.title}
                    onChange={(e) => updateColumnTitle(col.id, e.target.value)}
                    aria-label="Column title"
                    className="min-w-0 w-full bg-transparent text-xs font-semibold text-zinc-100 outline-none focus:bg-zinc-900 rounded px-1 -ml-1 py-0.5"
                    placeholder="Column name"
                  />
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800/90 border border-zinc-700/60 text-[10px] font-medium text-zinc-300 leading-none shrink-0">
                    {col.cards.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => addCard(col.id)}
                  title={`Add card to ${col.title}`}
                  className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Cards */}
              <div className="space-y-2.5">
                {col.cards.map((card) => (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={() => setDragging({ colId: col.id, cardId: card.id })}
                    onDragEnd={() => {
                      setDragging(null);
                      setOverColId(null);
                    }}
                    className="group/card relative rounded-lg border border-zinc-800/90 bg-[#1a1a1d] hover:border-zinc-700 p-3 cursor-grab active:cursor-grabbing transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) => updateCard(col.id, card.id, { title: e.target.value })}
                        className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-zinc-100 outline-none"
                        placeholder="Task title"
                      />
                      <button
                        type="button"
                        onClick={() => cyclePriority(col.id, card)}
                        title="Click to change priority"
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                          PRIORITY_STYLES[card.priority] || PRIORITY_STYLES.Medium
                        }`}
                      >
                        {card.priority}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[9px] font-semibold text-zinc-200 shrink-0">
                          {getInitials(card.assignee)}
                        </span>
                        <input
                          type="text"
                          value={card.assignee}
                          onChange={(e) => updateCard(col.id, card.id, { assignee: e.target.value })}
                          className="bg-transparent outline-none truncate w-24 text-[11px] text-zinc-400"
                          placeholder="Assignee"
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="text"
                          value={card.date}
                          onChange={(e) => updateCard(col.id, card.id, { date: e.target.value })}
                          className="bg-transparent outline-none text-right w-20 text-[10px] text-zinc-500"
                          placeholder="Date"
                        />
                        <button
                          type="button"
                          onClick={() => deleteCard(col.id, card.id)}
                          title="Delete card"
                          className="opacity-0 group-hover/card:opacity-100 p-0.5 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </NodeViewWrapper>
  );
}

const KanbanExtension = Node.create({
  name: 'kanbanBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      columns: {
        default: [
          { id: 'col-backlog', title: 'Backlog', cards: [] },
          { id: 'col-progress', title: 'In Progress', cards: [] },
          { id: 'col-done', title: 'Done', cards: [] },
        ],
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="kanban-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'kanban-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(KanbanNodeView);
  },
});

const STATUS_PILL_STYLES = {
  Draft: 'bg-zinc-500/15 text-zinc-300 border-zinc-600/40',
  'In Review': 'bg-blue-500/15 text-blue-400 border-blue-500/40',
  Approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
  Blocked: 'bg-red-500/15 text-red-400 border-red-500/40',
  Shipped: 'bg-purple-500/15 text-purple-400 border-purple-500/40',
} as const;

type StatusPillKind = keyof typeof STATUS_PILL_STYLES;

function StatusPillNodeView({ node, updateAttributes }: NodeViewProps) {
  const status = (node.attrs.status as StatusPillKind) || 'Draft';
  const cls = STATUS_PILL_STYLES[status] || STATUS_PILL_STYLES.Draft;
  return (
    <NodeViewWrapper as="span" className="inline-flex align-middle mx-1" contentEditable={false}>
      <select
        value={status}
        onChange={(e) => updateAttributes({ status: e.target.value })}
        aria-label="Status"
        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider outline-none cursor-pointer ${cls}`}
      >
        {(Object.keys(STATUS_PILL_STYLES) as StatusPillKind[]).map((k) => (
          <option key={k} value={k} className="bg-zinc-900 text-zinc-100">
            {k}
          </option>
        ))}
      </select>
    </NodeViewWrapper>
  );
}

const StatusPillExtension = Node.create({
  name: 'statusPill',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      status: { default: 'Draft' },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-type="status-pill"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-type': 'status-pill' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(StatusPillNodeView);
  },
});

function CodeDiffNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const title = (node.attrs.title as string) || 'diff';
  const code = (node.attrs.code as string) || '';
  const lines = code.split('\n');

  return (
    <NodeViewWrapper className="my-4 group relative" contentEditable={false}>
      <div className="rounded-lg border border-zinc-800 bg-[#0d0d10] overflow-hidden">
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800/80 bg-zinc-900/70">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <GitCompare className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <input
              type="text"
              value={title}
              onChange={(e) => updateAttributes({ title: e.target.value })}
              className="bg-transparent text-[11px] font-mono text-zinc-300 outline-none flex-1 min-w-0"
              placeholder="filename.ts"
            />
          </div>
          <button
            type="button"
            onClick={deleteNode}
            title="Delete diff"
            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>

        {/* Live highlighted overlay + transparent editable textarea */}
        <div className="relative font-mono text-xs leading-6 overflow-x-auto">
          <div className="p-3 pointer-events-none select-none min-h-[5.5rem]" aria-hidden="true">
            {lines.map((line, i) => {
              const isAdd = line.startsWith('+');
              const isDel = line.startsWith('-');
              return (
                <div
                  key={i}
                  className={`px-1.5 -mx-1.5 rounded-sm whitespace-pre ${
                    isAdd
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : isDel
                      ? 'bg-red-500/15 text-red-300'
                      : 'text-zinc-300'
                  }`}
                >
                  {line || ' '}
                </div>
              );
            })}
          </div>
          <textarea
            value={code}
            onChange={(e) => updateAttributes({ code: e.target.value })}
            spellCheck={false}
            aria-label="Code diff"
            className="absolute inset-0 w-full h-full p-3 bg-transparent text-transparent caret-zinc-100 font-mono text-xs leading-6 outline-none resize-none whitespace-pre overflow-hidden"
            placeholder="- old line&#10;+ new line"
          />
        </div>
      </div>
    </NodeViewWrapper>
  );
}

const CodeDiffExtension = Node.create({
  name: 'codeDiffBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      title: { default: 'src/config.ts' },
      code: {
        default: '- const mode = "cloud";\n+ const mode = "local-first";',
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="code-diff"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'code-diff' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CodeDiffNodeView);
  },
});

interface TimelineEntry {
  id: string;
  date: string;
  title: string;
  note: string;
  done?: boolean;
}

function TimelineNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const items: TimelineEntry[] = Array.isArray(node.attrs.items) ? node.attrs.items : [];

  const updateItem = (id: string, patch: Partial<TimelineEntry>) => {
    updateAttributes({
      items: items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const addItem = () => {
    updateAttributes({
      items: [
        ...items,
        { id: `tl-${Date.now()}`, date: 'Month Year', title: 'New milestone', note: '', done: false },
      ],
    });
  };

  const removeItem = (id: string) => {
    updateAttributes({ items: items.filter((it) => it.id !== id) });
  };

  return (
    <NodeViewWrapper className="my-6 group relative" contentEditable={false}>
      <button
        type="button"
        onClick={deleteNode}
        title="Delete timeline"
        className="absolute -top-2 right-0 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity z-10"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      <div className="space-y-0">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const isDone = Boolean(item.done);
          const nextDone = !isLast && Boolean(items[idx + 1]?.done);
          const lineBright = isDone && nextDone;

          return (
            <div key={item.id} className="relative group/item flex gap-4">
              {/* Left rail: hollow circle + connecting vertical line */}
              <div className="flex flex-col items-center shrink-0">
                <button
                  type="button"
                  onClick={() => updateItem(item.id, { done: !isDone })}
                  title={isDone ? 'Mark pending' : 'Mark completed'}
                  className={`mt-1 w-3.5 h-3.5 rounded-full border-2 bg-transparent transition-colors shrink-0 ${
                    isDone ? 'border-zinc-200 hover:border-white' : 'border-zinc-700 hover:border-zinc-400'
                  }`}
                />
                {!isLast && (
                  <div
                    className={`w-[2px] flex-1 my-1 transition-colors ${
                      lineBright ? 'bg-zinc-200' : 'bg-zinc-800'
                    }`}
                  />
                )}
              </div>

              {/* Right content */}
              <div className={`flex-1 min-w-0 ${isLast ? 'pb-1' : 'pb-6'}`}>
                <input
                  type="text"
                  value={item.date}
                  onChange={(e) => updateItem(item.id, { date: e.target.value })}
                  className="block w-full bg-transparent text-xs text-zinc-400 outline-none mb-0.5"
                  placeholder="March 2024"
                />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateItem(item.id, { title: e.target.value })}
                  className="block w-full bg-transparent text-sm font-semibold text-zinc-100 outline-none mb-0.5"
                  placeholder="Milestone title"
                />
                <input
                  type="text"
                  value={item.note}
                  onChange={(e) => updateItem(item.id, { note: e.target.value })}
                  className="block w-full bg-transparent text-sm text-zinc-400 outline-none leading-relaxed"
                  placeholder="Add description..."
                />
              </div>

              <button
                type="button"
                onClick={() => removeItem(item.id)}
                title="Remove milestone"
                className="opacity-0 group-hover/item:opacity-100 self-start mt-1 p-1 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addItem}
        className="mt-2 ml-7 opacity-0 group-hover:opacity-100 flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-200 transition-opacity"
      >
        <Plus className="w-3 h-3" />
        <span>Add milestone</span>
      </button>
    </NodeViewWrapper>
  );
}

const TimelineExtension = Node.create({
  name: 'timelineBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      items: {
        default: [
          {
            id: 'tl-1',
            date: 'March 2024',
            title: 'Project Initialized',
            note: 'Successfully set up the project repository and initial architecture.',
            done: true,
          },
          {
            id: 'tl-2',
            date: 'April 2024',
            title: 'Beta Release',
            note: 'Launched the beta version for early testers and feedback.',
            done: true,
          },
          {
            id: 'tl-3',
            date: 'June 2024',
            title: 'Official Launch',
            note: 'The platform is now live for all users worldwide.',
            done: false,
          },
        ],
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="timeline-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'timeline-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(TimelineNodeView);
  },
});

const CHANGELOG_TAG_STYLES = {
  Added: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Changed: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  Fixed: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Removed: 'bg-red-500/15 text-red-400 border-red-500/30',
} as const;

type ChangelogTag = keyof typeof CHANGELOG_TAG_STYLES;

interface ChangelogEntry {
  id: string;
  version: string;
  date: string;
  tag: ChangelogTag;
  summary: string;
}

function ChangelogNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const entries: ChangelogEntry[] = Array.isArray(node.attrs.entries) ? node.attrs.entries : [];

  const updateEntry = (id: string, patch: Partial<ChangelogEntry>) => {
    updateAttributes({
      entries: entries.map((en) => (en.id === id ? { ...en, ...patch } : en)),
    });
  };

  const addEntry = () => {
    updateAttributes({
      entries: [
        {
          id: `cl-${Date.now()}`,
          version: 'v0.1.0',
          date: new Date().toISOString().slice(0, 10),
          tag: 'Added',
          summary: 'Describe change...',
        },
        ...entries,
      ],
    });
  };

  const removeEntry = (id: string) => {
    updateAttributes({ entries: entries.filter((en) => en.id !== id) });
  };

  return (
    <NodeViewWrapper className="my-4 group relative" contentEditable={false}>
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
            <GitCommitHorizontal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Changelog</span>
          </div>
          <button
            type="button"
            onClick={deleteNode}
            title="Delete changelog"
            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="group/item flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-md border border-zinc-800/70 bg-zinc-950/50 px-2.5 py-2"
            >
              <input
                type="text"
                value={entry.version}
                onChange={(e) => updateEntry(entry.id, { version: e.target.value })}
                className="w-16 bg-zinc-800/80 rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold text-zinc-100 outline-none"
                placeholder="v1.0.0"
              />
              <select
                value={entry.tag}
                onChange={(e) =>
                  updateEntry(entry.id, { tag: e.target.value as ChangelogTag })
                }
                aria-label="Change type"
                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold outline-none cursor-pointer ${
                  CHANGELOG_TAG_STYLES[entry.tag] || CHANGELOG_TAG_STYLES.Added
                }`}
              >
                <option value="Added" className="bg-zinc-900 text-zinc-100">Added</option>
                <option value="Changed" className="bg-zinc-900 text-zinc-100">Changed</option>
                <option value="Fixed" className="bg-zinc-900 text-zinc-100">Fixed</option>
                <option value="Removed" className="bg-zinc-900 text-zinc-100">Removed</option>
              </select>
              <input
                type="text"
                value={entry.summary}
                onChange={(e) => updateEntry(entry.id, { summary: e.target.value })}
                className="flex-1 min-w-36 bg-transparent text-xs text-zinc-200 outline-none"
                placeholder="Release note..."
              />
              <input
                type="text"
                value={entry.date}
                onChange={(e) => updateEntry(entry.id, { date: e.target.value })}
                className="w-20 bg-transparent text-[10px] font-mono text-zinc-500 text-right outline-none"
                placeholder="Date"
              />
              <button
                type="button"
                onClick={() => removeEntry(entry.id)}
                title="Remove entry"
                className="opacity-0 group-hover/item:opacity-100 p-0.5 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addEntry}
          className="mt-3 flex items-center gap-1 text-[11px] text-zinc-400 hover:text-emerald-400 transition-colors"
        >
          <Plus className="w-3 h-3" />
          <span>Add release</span>
        </button>
      </div>
    </NodeViewWrapper>
  );
}

const ChangelogExtension = Node.create({
  name: 'changelogBlock',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      entries: {
        default: [
          {
            id: 'cl-1',
            version: 'v0.1.0',
            date: new Date().toISOString().slice(0, 10),
            tag: 'Added',
            summary: 'Initial Rubber workspace with docs, canvas & DSL',
          },
        ],
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="changelog-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'changelog-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ChangelogNodeView);
  },
});

const CALLOUT_STYLES = {
  note: {
    border: 'border-blue-500/40',
    bg: 'bg-blue-500/[0.08]',
    iconBg: 'bg-blue-500/15',
    text: 'text-blue-400',
    label: 'Note',
  },
  tip: {
    border: 'border-emerald-500/40',
    bg: 'bg-emerald-500/[0.08]',
    iconBg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    label: 'Tip',
  },
  warning: {
    border: 'border-amber-500/40',
    bg: 'bg-amber-500/[0.08]',
    iconBg: 'bg-amber-500/15',
    text: 'text-amber-400',
    label: 'Warning',
  },
  caution: {
    border: 'border-red-500/40',
    bg: 'bg-red-500/[0.08]',
    iconBg: 'bg-red-500/15',
    text: 'text-red-400',
    label: 'Caution',
  },
} as const;

type CalloutKind = keyof typeof CALLOUT_STYLES;

function CalloutNodeView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const kind = (node.attrs.kind as CalloutKind) || 'note';
  const style = CALLOUT_STYLES[kind] || CALLOUT_STYLES.note;
  const Icon = kind === 'warning' || kind === 'caution' ? AlertTriangle : Info;

  return (
    <NodeViewWrapper className="my-3.5 group relative">
      <div
        className={`relative rounded-lg border ${style.border} ${style.bg} px-4 py-3 flex items-center gap-3 transition-colors`}
      >
        <div
          className={`w-6 h-6 rounded-md ${style.iconBg} flex items-center justify-center shrink-0`}
          contentEditable={false}
        >
          <Icon className={`w-3.5 h-3.5 ${style.text}`} />
        </div>
        <NodeViewContent className="callout-body flex-1 text-sm outline-none min-w-0" />
        <div
          className="absolute top-1/2 -translate-y-1/2 right-2.5 flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity rounded-md bg-zinc-950/90 backdrop-blur-sm border border-zinc-800 px-2 py-1 shadow-lg"
          contentEditable={false}
        >
          <select
            value={kind}
            onChange={(e) => updateAttributes({ kind: e.target.value })}
            aria-label="Callout type"
            className={`bg-transparent text-[10px] font-semibold uppercase tracking-wider outline-none cursor-pointer ${style.text}`}
          >
            <option value="note" className="bg-zinc-900 text-zinc-100">Note</option>
            <option value="tip" className="bg-zinc-900 text-zinc-100">Tip</option>
            <option value="warning" className="bg-zinc-900 text-zinc-100">Warning</option>
            <option value="caution" className="bg-zinc-900 text-zinc-100">Caution</option>
          </select>
          <div className="w-px h-3 bg-zinc-800" />
          <button
            type="button"
            onClick={deleteNode}
            title="Delete callout"
            className="p-0.5 rounded hover:bg-red-500/20 text-zinc-400 hover:text-red-400"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    </NodeViewWrapper>
  );
}

const CalloutExtension = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      kind: { default: 'note' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'callout' }), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutNodeView);
  },
});

function ToggleNodeView({ node, updateAttributes, deleteNode, editor, getPos }: NodeViewProps) {
  const open = Boolean(node.attrs.open);
  const title = (node.attrs.title as string) || 'Toggle section';
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !editor) return;

    const handleSelectionUpdate = () => {
      if (wrapperRef.current?.contains(document.activeElement)) return;
      const pos = typeof getPos === 'function' ? getPos() : undefined;
      if (typeof pos !== 'number') return;
      const { from, to } = editor.state.selection;
      const nodeEnd = pos + node.nodeSize;
      const isInside = from >= pos && to <= nodeEnd;
      if (!isInside) {
        updateAttributes({ open: false });
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as globalThis.Node)) {
        updateAttributes({ open: false });
      }
    };

    editor.on('selectionUpdate', handleSelectionUpdate);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      editor.off('selectionUpdate', handleSelectionUpdate);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open, editor, getPos, node.nodeSize, updateAttributes]);

  return (
    <NodeViewWrapper className="my-3 group relative">
      <div ref={wrapperRef} className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2">
        <div className="flex items-center gap-2" contentEditable={false}>
          <button
            type="button"
            onClick={() => updateAttributes({ open: !open })}
            className="p-0.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-transform"
          >
            <ChevronRight
              className={`w-4 h-4 transition-transform ${open ? 'rotate-90' : ''}`}
            />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => updateAttributes({ title: e.target.value })}
            placeholder="Toggle heading..."
            className="flex-1 bg-transparent text-sm font-medium outline-none text-zinc-100"
          />
          <button
            type="button"
            onClick={deleteNode}
            title="Delete toggle"
            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-opacity"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className={open ? 'mt-2 pl-6 border-l border-zinc-800' : 'hidden'}>
          <NodeViewContent className="text-sm outline-none" />
        </div>
      </div>
    </NodeViewWrapper>
  );
}

const ToggleExtension = Node.create({
  name: 'toggleBlock',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      title: { default: 'Toggle section' },
      open: { default: true },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'toggle-block' }), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ToggleNodeView);
  },
});

function FileCardNodeView({ node, deleteNode, selected }: NodeViewProps) {
  const { name, size, dataUrl, mimeType } = node.attrs as {
    name: string;
    size: string;
    dataUrl: string;
    mimeType?: string;
  };
  const ext = (name?.split('.').pop() || 'FILE').toUpperCase().slice(0, 5);

  return (
    <NodeViewWrapper className="my-3 group relative w-full" contentEditable={false}>
      <div
        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border transition-colors bg-zinc-900/80 ${
          selected ? 'border-blue-500 ring-1 ring-blue-500/40' : 'border-zinc-800 hover:border-zinc-700'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-md bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-blue-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100 truncate">{name}</div>
            <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 mt-0.5">
              <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono font-semibold">
                {ext}
              </span>
              <span>{size}</span>
              {mimeType && <span className="truncate max-w-28 opacity-70">{mimeType.split('/')[1]}</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <a
            href={dataUrl}
            download={name}
            title="Download file"
            className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={deleteNode}
            title="Remove file"
            className="p-1.5 rounded-md hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </NodeViewWrapper>
  );
}

const FileCardExtension = Node.create({
  name: 'fileCard',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      name: { default: 'file' },
      size: { default: '' },
      dataUrl: { default: '' },
      mimeType: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="file-card"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'file-card' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(FileCardNodeView);
  },
});

function YouTubeNodeView({ node, deleteNode, selected }: NodeViewProps) {
  const videoId = node.attrs.videoId as string;
  return (
    <NodeViewWrapper className="relative my-4 group block max-w-full">
      <div
        className={`relative w-full aspect-video rounded-lg overflow-hidden border bg-black ${
          selected ? 'border-blue-500 ring-2 ring-blue-500/40' : 'border-zinc-800'
        }`}
      >
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}`}
          title="YouTube video player"
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
      <button
        type="button"
        onClick={deleteNode}
        contentEditable={false}
        title="Delete video"
        className="absolute top-2 right-2 p-1.5 rounded-md bg-zinc-950/80 border border-zinc-700/80 text-zinc-200 hover:bg-red-600 hover:border-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </NodeViewWrapper>
  );
}

const YouTubeExtension = Node.create({
  name: 'youtubeEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      videoId: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="youtube-embed"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'youtube-embed' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(YouTubeNodeView);
  },
});

const ImageExtension = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
      title: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'img[src]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'img',
      mergeAttributes(HTMLAttributes, {
        style: 'max-width:100%;height:auto;border-radius:8px;margin:0.75rem 0;display:block;',
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },
});

export function DocumentPane() {
  const documentHtml = useRubberStore((s) => s.file.documentHtml);
  const setDocumentHtml = useRubberStore((s) => s.setDocumentHtml);
  const elements = useRubberStore((s) => s.file.elements);
  const files = useRubberStore((s) => s.files);
  const folders = useRubberStore((s) => s.folders);
  const activeFileId = useRubberStore((s) => s.activeFileId);
  const docTrail = useRubberStore((s) => s.docTrail);
  const openFile = useRubberStore((s) => s.openFile);
  const workspaces = useRubberStore((s) => s.workspaces);
  const activeWorkspaceId = useRubberStore((s) => s.activeWorkspaceId);
  const theme = useRubberStore((s) => s.theme);

  const [showEmbedMenu, setShowEmbedMenu] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [tableRect, setTableRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    el: HTMLTableElement;
  } | null>(null);

  // MarkdownX-style `/` slash menu state
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [slashPos, setSlashPos] = useState<{ top: number; left: number; from: number; to: number }>({
    top: 80,
    left: 48,
    from: 0,
    to: 0,
  });
  const [slashIndex, setSlashIndex] = useState(0);

  // `[[` Link Picker state (links to Canvas Figures/Nodes or other Document Pages)
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkQuery, setLinkQuery] = useState('');
  const [linkPos, setLinkPos] = useState<{ top: number; left: number; from: number; to: number }>({
    top: 80,
    left: 48,
    from: 0,
    to: 0,
  });
  const [linkIndex, setLinkIndex] = useState(0);

  const figures = elements.filter((e) => e.type === 'figure');

  const linkTargets = useMemo(() => {
    const LINKABLE_CANVAS_TYPES = new Set([
      'figure',
      'ui-erm-table',
      'ui-seq-actor',
      'ui-section-box',
      'ui-mini-node',
      'ui-swimlane',
      'ui-adr-card',
      'ui-api-card',
      'ui-arch-card',
      'ui-flow-node',
      'ui-legend',
    ]);
    const canvasItems = elements
      .filter((e) => !e.hidden && LINKABLE_CANVAS_TYPES.has(e.type))
      .map((e) => ({
        id: `canvas-${e.id}`,
        targetType: 'canvas' as const,
        targetFileId: activeFileId,
        targetElementId: e.id,
        label: e.title || e.text || e.uiLabel || e.type.replace('ui-', ''),
        sub: e.type === 'figure' ? 'Canvas · Figure' : `Canvas · ${e.type.replace('ui-', '')}`,
      }));

    const pageItems = files
      .filter((f) => (f.workspaceId ?? 'ws-default') === activeWorkspaceId && f.id !== activeFileId)
      .map((f) => ({
        id: `doc-${f.id}`,
        targetType: 'doc' as const,
        targetFileId: f.id,
        targetElementId: null,
        label: f.title || 'Untitled',
        sub: `Page · ${f.elements.length} canvas items`,
      }));

    const all = [...canvasItems, ...pageItems];
    const q = linkQuery.trim().toLowerCase();
    if (!q) return all.slice(0, 12);
    return all
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [activeFileId, activeWorkspaceId, elements, files, linkQuery]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder: 'Write technical docs, RFCs, or type / for MarkdownX commands...',
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      ImageExtension,
      YouTubeExtension,
      FileCardExtension,
      CalloutExtension,
      ToggleExtension,
      TimelineExtension,
      ChangelogExtension,
      StatusPillExtension,
      CodeDiffExtension,
      KanbanExtension,
      FigureEmbedExtension,
      RefCardExtension,
    ],
    content: documentHtml,
    onUpdate: ({ editor: ed }) => {
      setDocumentHtml(ed.getHTML());

      const { from } = ed.state.selection;
      const textBefore = ed.state.doc.textBetween(Math.max(0, from - 40), from, '\n');

      // Detect `[[` link trigger before cursor
      const linkMatch = textBefore.match(/\[\[([a-zA-Z0-9 _-]*)$/);
      if (linkMatch) {
        const coords = ed.view.coordsAtPos(from);
        const q = linkMatch[1] || '';
        setLinkQuery(q);
        setLinkPos({
          top: Math.min(coords.bottom + 8, window.innerHeight - 300),
          left: Math.min(coords.left, window.innerWidth - 300),
          from: from - q.length - 2,
          to: from,
        });
        setLinkOpen(true);
        setLinkIndex(0);
        setSlashOpen(false);
        return;
      }
      setLinkOpen(false);

      // Detect `/` slash command pattern before cursor
      const match = textBefore.match(/(?:^|\s)\/([a-zA-Z0-9-]*)$/);
      if (match) {
        const coords = ed.view.coordsAtPos(from);
        const query = match[1] || '';
        setSlashQuery(query);
        setSlashPos({
          top: Math.min(coords.bottom + 8, window.innerHeight - 300),
          left: Math.min(coords.left, window.innerWidth - 280),
          from: from - query.length - 1,
          to: from,
        });
        setSlashOpen(true);
        setSlashIndex(0);
      } else {
        setSlashOpen(false);
      }
    },
    editorProps: {
      attributes: {
        class:
          'rubber-prose outline-none min-h-[calc(100vh-140px)] px-8 py-6 max-w-3xl mx-auto',
      },
    },
  });

  // Sync external file loads
  useEffect(() => {
    if (editor && editor.getHTML() !== documentHtml) {
      editor.commands.setContent(documentHtml, { emitUpdate: false });
    }
  }, [documentHtml, editor]);

  const slashItems: SlashItem[] = useMemo(() => {
    if (!editor) return [];
    const base: SlashItem[] = [
      {
        id: 'h1',
        label: 'Heading 1',
        description: 'Large section heading',
        icon: Heading1,
        keywords: 'h1 title heading',
        run: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
      },
      {
        id: 'h2',
        label: 'Heading 2',
        description: 'Medium section heading',
        icon: Heading2,
        keywords: 'h2 subtitle heading',
        run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        id: 'h3',
        label: 'Heading 3',
        description: 'Small subsection heading',
        icon: Heading3,
        keywords: 'h3 heading',
        run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      },
      {
        id: 'bullet',
        label: 'Bullet List',
        description: 'Unordered list items',
        icon: List,
        keywords: 'ul bullet list',
        run: () => editor.chain().focus().toggleBulletList().run(),
      },
      {
        id: 'ordered',
        label: 'Numbered List',
        description: 'Ordered step list',
        icon: ListOrdered,
        keywords: 'ol number ordered list',
        run: () => editor.chain().focus().toggleOrderedList().run(),
      },
      {
        id: 'callout',
        label: 'Callout',
        description: 'Note, tip, warning, or caution',
        icon: Info,
        keywords: 'callout alert note tip warning caution',
        run: () =>
          editor
            .chain()
            .focus()
            .insertContent({
              type: 'callout',
              attrs: { kind: 'note' },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Write a note...' }] }],
            })
            .run(),
      },
      {
        id: 'kanban',
        label: 'Kanban Board',
        description: 'Backlog, In Progress, Done',
        icon: Kanban,
        keywords: 'kanban board tasks columns backlog sprint',
        run: () => editor.chain().focus().insertContent({ type: 'kanbanBlock' }).run(),
      },
      {
        id: 'status',
        label: 'Status Pill',
        description: 'Inline status badge',
        icon: Tag,
        keywords: 'status pill badge draft approved blocked shipped',
        run: () => editor.chain().focus().insertContent({ type: 'statusPill' }).run(),
      },
      {
        id: 'diff',
        label: 'Code Diff',
        description: 'Before/after snippet',
        icon: GitCompare,
        keywords: 'diff code compare patch',
        run: () => editor.chain().focus().insertContent({ type: 'codeDiffBlock' }).run(),
      },
      {
        id: 'timeline',
        label: 'Timeline',
        description: 'Project milestones',
        icon: Clock,
        keywords: 'timeline milestone roadmap phases',
        run: () => editor.chain().focus().insertContent({ type: 'timelineBlock' }).run(),
      },
      {
        id: 'changelog',
        label: 'Changelog',
        description: 'Release history',
        icon: GitCommitHorizontal,
        keywords: 'changelog release version notes log',
        run: () => editor.chain().focus().insertContent({ type: 'changelogBlock' }).run(),
      },
      {
        id: 'toggle',
        label: 'Toggle',
        description: 'Collapsible section',
        icon: ChevronRight,
        keywords: 'toggle collapse details accordion',
        run: () =>
          editor
            .chain()
            .focus()
            .insertContent({
              type: 'toggleBlock',
              attrs: { title: 'Details', open: true },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hidden content...' }] }],
            })
            .run(),
      },
      {
        id: 'todo',
        label: 'Task Checklist',
        description: 'Track checkboxes in doc',
        icon: CheckSquare,
        keywords: 'todo task check checkbox',
        run: () => editor.chain().focus().toggleTaskList().run(),
      },
      {
        id: 'code',
        label: 'Code Block',
        description: 'Monospace fenced snippet',
        icon: Code2,
        keywords: 'code snippet pre',
        run: () => editor.chain().focus().toggleCodeBlock().run(),
      },
      {
        id: 'quote',
        label: 'Blockquote',
        description: 'Callout or citation',
        icon: Quote,
        keywords: 'quote callout note',
        run: () => editor.chain().focus().toggleBlockquote().run(),
      },
      {
        id: 'table',
        label: 'Table',
        description: '3×3 table with header row',
        icon: TableIcon,
        keywords: 'table grid rows',
        run: () =>
          editor
            .chain()
            .focus()
            .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
            .run(),
      },
      {
        id: 'divider',
        label: 'Divider',
        description: 'Horizontal rule separator',
        icon: Minus,
        keywords: 'hr divider line rule',
        run: () => editor.chain().focus().setHorizontalRule().run(),
      },
      {
        id: 'image',
        label: 'Image URL',
        description: 'Insert markdown image link',
        icon: ImageIcon,
        keywords: 'image img photo url',
        run: () => {
          const url = window.prompt('Enter image URL:');
          if (url) {
            editor
              .chain()
              .focus()
              .insertContent(`<p><img src="${url}" alt="Image" style="max-width:100%;border-radius:8px;" /></p>`)
              .run();
          }
        },
      },
      {
        id: 'file',
        label: 'File Upload',
        description: 'Attach a file card',
        icon: Paperclip,
        keywords: 'file upload attachment pdf zip doc',
        run: () => {},
      },
      {
        id: 'youtube',
        label: 'YouTube Embed',
        description: 'Paste a YouTube video link',
        icon: Video,
        keywords: 'youtube video embed',
        run: () => {},
      },
      ...figures.map((fig) => ({
        id: `fig-${fig.id}`,
        label: `Embed ${fig.title || 'Figure'}`,
        description: 'Live link to Canvas Figure',
        icon: Frame,
        keywords: `figure canvas diagram embed ${fig.title || ''}`,
        run: () =>
          editor
            .chain()
            .focus()
            .insertContent({ type: 'figureEmbed', attrs: { figureId: fig.id } })
            .run(),
      })),
      {
        id: 'link-picker',
        label: 'Link Page or Canvas Node',
        description: 'Insert a mini link card (or type [[)',
        icon: ArrowUpRight,
        keywords: 'link ref card page document figure diagram [[',
        run: () => {
          editor.chain().focus().insertContent('[[').run();
        },
      },
      ...files
        .filter((f) => (f.workspaceId ?? 'ws-default') === activeWorkspaceId && f.id !== activeFileId)
        .slice(0, 6)
        .map((f) => ({
          id: `link-doc-${f.id}`,
          label: `Link Page: ${f.title || 'Untitled'}`,
          description: 'Mini card linking to this document',
          icon: FileText,
          keywords: `link page doc ${f.title || ''}`,
          run: () =>
            editor
              .chain()
              .focus()
              .insertContent({
                type: 'refCard',
                attrs: {
                  targetType: 'doc',
                  targetFileId: f.id,
                  targetElementId: null,
                  fallbackLabel: f.title || 'Untitled',
                  fallbackSub: 'Page',
                },
              })
              .run(),
        })),
    ];

    const q = slashQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [activeFileId, activeWorkspaceId, editor, figures, files, slashQuery]);

  const insertDroppedUrl = useCallback((rawUrl: string) => {
    if (!editor) return;
    const url = rawUrl.trim();
    if (!/^https?:\/\//i.test(url)) return;

    const ytId = getYouTubeId(url);
    if (ytId) {
      editor
        .chain()
        .focus()
        .insertContent({ type: 'youtubeEmbed', attrs: { videoId: ytId } })
        .run();
      return;
    }

    if (isImageUrl(url)) {
      editor
        .chain()
        .focus()
        .insertContent({ type: 'image', attrs: { src: url, alt: 'Dropped image' } })
        .run();
      return;
    }

    let host = url;
    try {
      host = new URL(url).hostname;
    } catch {
      // keep raw
    }
    editor
      .chain()
      .focus()
      .insertContent(
        `<p>🔗 <a href="${escapeHtml(url)}" target="_blank" rel="noreferrer"><strong>${escapeHtml(host)}</strong> — ${escapeHtml(url)}</a></p>`
      )
      .run();
  }, [editor]);

  const executeSlashItem = useCallback((item: SlashItem) => {
    if (!editor) return;
    // Remove `/query` before running command
    editor.chain().focus().deleteRange({ from: slashPos.from, to: slashPos.to }).run();
    if (item.id === 'file') {
      fileInputRef.current?.click();
    } else if (item.id === 'youtube') {
      const url = window.prompt('Enter YouTube URL:');
      if (url) insertDroppedUrl(url);
    } else {
      item.run();
    }
    setSlashOpen(false);
    setSlashQuery('');
  }, [editor, slashPos.from, slashPos.to, insertDroppedUrl]);

  // Clicking anywhere outside the doc editor unselects document text/nodes and closes doc popovers
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest('.ProseMirror') ||
        target.closest('[data-doc-toolbar]') ||
        target.closest('[data-slash-menu]') ||
        target.closest('[data-table-edge-control]')
      ) {
        return;
      }
      setSlashOpen(false);
      setLinkOpen(false);
      setShowEmbedMenu(false);
      if (editor && (!editor.state.selection.empty || editor.isFocused)) {
        editor.commands.setTextSelection(editor.state.selection.to);
        editor.commands.blur();
      }
      window.getSelection()?.removeAllRanges();
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [editor]);

  // Keyboard navigation for `/` slash menu
  useEffect(() => {
    if (!slashOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex((i) => (slashItems.length ? (i + 1) % slashItems.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex((i) =>
          slashItems.length ? (i - 1 + slashItems.length) % slashItems.length : 0
        );
      } else if (e.key === 'Enter' && slashItems[slashIndex]) {
        e.preventDefault();
        executeSlashItem(slashItems[slashIndex]);
      } else if (e.key === 'Escape') {
        setSlashOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [slashOpen, slashItems, slashIndex, executeSlashItem]);

  const insertRefCard = useCallback(
    (item: (typeof linkTargets)[number], replaceRange?: { from: number; to: number }) => {
      if (!editor) return;
      const chain = editor.chain().focus();
      if (replaceRange) {
        chain.deleteRange(replaceRange);
      }
      chain
        .insertContent({
          type: 'refCard',
          attrs: {
            targetType: item.targetType,
            targetFileId: item.targetFileId,
            targetElementId: item.targetElementId,
            fallbackLabel: item.label,
            fallbackSub: item.sub,
          },
        })
        .run();
      setLinkOpen(false);
      setLinkQuery('');
      setShowEmbedMenu(false);
    },
    [editor]
  );

  // Keyboard navigation for `[[` Link Picker
  useEffect(() => {
    if (!linkOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setLinkIndex((i) => (linkTargets.length ? (i + 1) % linkTargets.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setLinkIndex((i) =>
          linkTargets.length ? (i - 1 + linkTargets.length) % linkTargets.length : 0
        );
      } else if (e.key === 'Enter' && linkTargets[linkIndex]) {
        e.preventDefault();
        insertRefCard(linkTargets[linkIndex], { from: linkPos.from, to: linkPos.to });
      } else if (e.key === 'Escape') {
        setLinkOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [linkOpen, linkTargets, linkIndex, insertRefCard, linkPos.from, linkPos.to]);

  // Track active/hovered table bounds for inline edge `+` controls
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const updateRect = (tbl: HTMLTableElement | null) => {
      if (!tbl || !container.contains(tbl)) {
        setTableRect(null);
        return;
      }
      const cRect = container.getBoundingClientRect();
      const tRect = tbl.getBoundingClientRect();
      setTableRect({
        top: tRect.top - cRect.top + container.scrollTop,
        left: tRect.left - cRect.left + container.scrollLeft,
        width: tRect.width,
        height: tRect.height,
        el: tbl,
      });
    };

    const onMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const tbl = target?.closest('table') as HTMLTableElement | null;
      if (tbl) {
        updateRect(tbl);
        return;
      }
      if (target?.closest('[data-table-edge-control]')) return;
      setTableRect((prev) => {
        if (!prev) return null;
        const r = prev.el.getBoundingClientRect();
        const inZone =
          e.clientX >= r.left - 8 &&
          e.clientX <= r.right + 40 &&
          e.clientY >= r.top - 36 &&
          e.clientY <= r.bottom + 40;
        return inZone ? prev : null;
      });
    };

    const onScroll = () => setTableRect(null);

    container.addEventListener('mousemove', onMouseMove);
    container.addEventListener('scroll', onScroll);
    return () => {
      container.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('scroll', onScroll);
    };
  }, [editor]);

  if (!editor) return null;

  const isDark = theme === 'dark';

  const insertFigureEmbed = (figureId: string) => {
    editor
      .chain()
      .focus()
      .insertContent({ type: 'figureEmbed', attrs: { figureId } })
      .run();
    setShowEmbedMenu(false);
  };

  const insertDroppedFile = (file: File) => {
    if (!editor) return;
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          editor
            .chain()
            .focus()
            .insertContent({
              type: 'image',
              attrs: { src: reader.result, alt: file.name },
            })
            .run();
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    const isCode = /\.(ts|tsx|js|jsx|rs|py|go|json|yaml|yml|toml|sql|sh|css|html|xml|csv)$/i.test(
      file.name
    );
    const isText =
      file.type.startsWith('text/') ||
      /\.(md|txt|log)$/i.test(file.name) ||
      isCode;

    if (isText) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        if (isCode) {
          editor
            .chain()
            .focus()
            .insertContent(
              `<p><strong>${escapeHtml(file.name)}</strong></p><pre><code>${escapeHtml(text)}</code></pre>`
            )
            .run();
        } else {
          const paras = text
            .split(/\r?\n\r?\n/)
            .map((p) => `<p>${escapeHtml(p).replace(/\r?\n/g, '<br />')}</p>`)
            .join('');
          editor.chain().focus().insertContent(paras || `<p>${escapeHtml(file.name)}</p>`).run();
        }
      };
      reader.readAsText(file);
      return;
    }

    // Binary / other files (PDF, ZIP, DOCX, etc.) -> mini file card block
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'fileCard',
            attrs: {
              name: file.name,
              size: formatBytes(file.size),
              dataUrl: reader.result,
              mimeType: file.type || '',
            },
          })
          .run();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach(insertDroppedFile);
      return;
    }

    const uri =
      e.dataTransfer.getData('text/uri-list') ||
      e.dataTransfer.getData('text/plain');
    if (uri && /^https?:\/\//i.test(uri.trim())) {
      insertDroppedUrl(uri.trim());
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.files;
    if (items && items.length > 0) {
      e.preventDefault();
      Array.from(items).forEach(insertDroppedFile);
      return;
    }
    const text = e.clipboardData?.getData('text/plain')?.trim();
    if (text && /^https?:\/\/\S+$/i.test(text) && (isImageUrl(text) || getYouTubeId(text))) {
      e.preventDefault();
      insertDroppedUrl(text);
    }
  };

  const focusTableEnd = (tbl: HTMLTableElement) => {
    if (!editor) return;
    try {
      const lastCell = tbl.querySelector('tr:last-child td:last-child, tr:last-child th:last-child');
      if (lastCell) {
        const pos = editor.view.posAtDOM(lastCell, 0);
        editor.chain().focus().setTextSelection(pos + 1).run();
      }
    } catch {
      editor.chain().focus().run();
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={`relative h-full flex flex-col overflow-hidden ${
        isDark ? 'bg-zinc-950/35 text-zinc-100' : 'bg-white/40 text-zinc-900'
      }`}
    >
      {isDraggingOver && (
        <div className="pointer-events-none absolute inset-3 z-40 rounded-xl border-2 border-dashed border-blue-500 bg-blue-500/10 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 text-blue-400">
          <Upload className="w-7 h-7" />
          <span className="text-sm font-semibold">Drop image, URL, or file to insert</span>
          <span className="text-xs opacity-75">Supports PNG/JPG/SVG, URLs, Markdown, code, PDFs & more</span>
        </div>
      )}

      {/* `[[` Link Picker Dropdown (Canvas Nodes/Figures & Document Pages) */}
      {linkOpen && (
        <div
          data-slash-menu
          style={{ top: linkPos.top, left: linkPos.left }}
          className={`fixed z-40 w-72 max-h-72 overflow-y-auto no-scrollbar rounded-xl border p-1.5 shadow-2xl ${
            isDark
              ? 'bg-[#18181b] border-zinc-800 text-zinc-200'
              : 'bg-white border-zinc-200 text-zinc-800'
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Link Canvas Diagram or Page
          </div>
          {linkTargets.length === 0 ? (
            <div className="px-2 py-2.5 text-xs text-zinc-500">
              No matching figures, diagram nodes, or pages.
            </div>
          ) : (
            linkTargets.map((item, idx) => {
              const active = idx === linkIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertRefCard(item, { from: linkPos.from, to: linkPos.to });
                  }}
                  onMouseEnter={() => setLinkIndex(idx)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                    active
                      ? 'bg-blue-600/20 text-blue-400'
                      : isDark
                      ? 'hover:bg-zinc-800/70'
                      : 'hover:bg-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {item.targetType === 'doc' ? (
                      <FileText className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Frame className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{item.label}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{item.sub}</div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60" />
                </button>
              );
            })
          )}
        </div>
      )}
      {/* Pinned Document Navigation Breadcrumb */}
      {(() => {
        const trailFiles = docTrail
          .map((id) => files.find((f) => f.id === id))
          .filter((f): f is NonNullable<typeof f> => Boolean(f));
        const activeFile = files.find((f) => f.id === activeFileId);
        const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);
        const activeFolder = activeFile?.folderId
          ? folders.find((fld) => fld.id === activeFile.folderId)
          : undefined;
        const prevFile = trailFiles.length > 1 ? trailFiles[trailFiles.length - 2] : null;

        return (
          <div
            className={`shrink-0 px-6 py-2 border-b flex items-center gap-1 flex-wrap text-[11px] ${
              isDark
                ? 'border-zinc-800/70 bg-zinc-950/50 text-zinc-400'
                : 'border-zinc-200/80 bg-white/60 text-zinc-500'
            }`}
          >
            {prevFile && (
              <button
                type="button"
                onClick={() => openFile(prevFile.id)}
                title={`Back to ${prevFile.title}`}
                className={`p-1 rounded-md transition-colors mr-0.5 ${
                  isDark
                    ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                    : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
            {trailFiles.length > 1 ? (
              trailFiles.map((tf, idx) => {
                const isLast = idx === trailFiles.length - 1;
                return (
                  <span key={tf.id} className="flex items-center gap-1 min-w-0">
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0" />}
                    <button
                      type="button"
                      onClick={() => !isLast && openFile(tf.id)}
                      disabled={isLast}
                      className={`px-1.5 py-0.5 rounded-md truncate max-w-[160px] transition-colors ${
                        isLast
                          ? isDark
                            ? 'text-zinc-100 font-semibold cursor-default'
                            : 'text-zinc-900 font-semibold cursor-default'
                          : isDark
                          ? 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70'
                          : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                      }`}
                    >
                      {tf.title || 'Untitled'}
                    </button>
                  </span>
                );
              })
            ) : (
              <>
                <span className="px-1.5 py-0.5 truncate max-w-[120px]">
                  {activeWs?.name || 'Workspace'}
                </span>
                {activeFolder && (
                  <>
                    <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0" />
                    <span className="px-1.5 py-0.5 truncate max-w-[120px]">
                      {activeFolder.name}
                    </span>
                  </>
                )}
                <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0" />
                <span
                  className={`px-1.5 py-0.5 font-semibold truncate max-w-[180px] ${
                    isDark ? 'text-zinc-100' : 'text-zinc-900'
                  }`}
                >
                  {activeFile?.title || 'Untitled'}
                </span>
              </>
            )}
          </div>
        );
      })()}

      <div ref={scrollContainerRef} className="relative flex-1 overflow-y-auto no-scrollbar pb-20">
        <EditorContent editor={editor} />

        {/* Notion-style edge `+` controls directly on hovered table */}
        {tableRect && (
          <>
            {/* Right edge: + Column */}
            <button
              type="button"
              data-table-edge-control
              onClick={() => {
                focusTableEnd(tableRect.el);
                editor.chain().focus().addColumnAfter().run();
                setTimeout(() => setTableRect(null), 50);
              }}
              style={{
                top: tableRect.top,
                left: tableRect.left + tableRect.width + 6,
                height: tableRect.height,
              }}
              title="Add column"
              className="absolute w-6 rounded-md border border-zinc-700/70 bg-zinc-900/90 hover:bg-blue-600 hover:border-blue-500 text-zinc-400 hover:text-white flex items-center justify-center transition-colors z-30 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            {/* Bottom edge: + Row */}
            <button
              type="button"
              data-table-edge-control
              onClick={() => {
                focusTableEnd(tableRect.el);
                editor.chain().focus().addRowAfter().run();
                setTimeout(() => setTableRect(null), 50);
              }}
              style={{
                top: tableRect.top + tableRect.height + 6,
                left: tableRect.left,
                width: tableRect.width,
              }}
              title="Add row"
              className="absolute h-6 rounded-md border border-zinc-700/70 bg-zinc-900/90 hover:bg-blue-600 hover:border-blue-500 text-zinc-400 hover:text-white flex items-center justify-center transition-colors z-30 shadow"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            {/* Top-right corner: Delete table */}
            <button
              type="button"
              data-table-edge-control
              onClick={() => {
                focusTableEnd(tableRect.el);
                editor.chain().focus().deleteTable().run();
                setTableRect(null);
              }}
              style={{
                top: tableRect.top - 26,
                left: tableRect.left + tableRect.width - 22,
              }}
              title="Delete table"
              className="absolute w-6 h-6 rounded-md border border-zinc-700/70 bg-zinc-900/90 hover:bg-red-600 hover:border-red-500 text-zinc-400 hover:text-white flex items-center justify-center transition-colors z-30 shadow"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </>
        )}
      </div>

      {/* MarkdownX-style `/` Slash Command Dropdown */}
      {slashOpen && slashItems.length > 0 && (
        <div
          data-slash-menu
          style={{ top: slashPos.top, left: slashPos.left }}
          className={`fixed z-50 w-64 max-h-72 overflow-y-auto no-scrollbar rounded-2xl border p-1.5 ${
            isDark
              ? 'glass-panel-dark text-zinc-200'
              : 'glass-panel-light text-zinc-800'
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Insert Block
          </div>
          {slashItems.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === slashIndex;
            return (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  executeSlashItem(item);
                }}
                onMouseEnter={() => setSlashIndex(idx)}
                className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-left transition-colors ${
                  active
                    ? 'bg-blue-600/20 text-blue-400'
                    : isDark
                    ? 'hover:bg-zinc-800/70'
                    : 'hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-xs font-medium truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* `[[` Link Picker Dropdown (Canvas Nodes/Figures & Document Pages) */}
      {linkOpen && (
        <div
          data-slash-menu
          style={{ top: linkPos.top, left: linkPos.left }}
          className={`fixed z-40 w-72 max-h-72 overflow-y-auto no-scrollbar rounded-xl border p-1.5 shadow-2xl ${
            isDark
              ? 'bg-[#18181b] border-zinc-800 text-zinc-200'
              : 'bg-white border-zinc-200 text-zinc-800'
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Link Canvas Diagram or Page
          </div>
          {linkTargets.length === 0 ? (
            <div className="px-2 py-2.5 text-xs text-zinc-500">
              No matching figures, diagram nodes, or pages.
            </div>
          ) : (
            linkTargets.map((item, idx) => {
              const active = idx === linkIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertRefCard(item, { from: linkPos.from, to: linkPos.to });
                  }}
                  onMouseEnter={() => setLinkIndex(idx)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
                    active
                      ? 'bg-blue-600/20 text-blue-400'
                      : isDark
                      ? 'hover:bg-zinc-800/70'
                      : 'hover:bg-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {item.targetType === 'doc' ? (
                      <FileText className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Frame className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{item.label}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{item.sub}</div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60" />
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Bottom Floating Formatting Bar */}
      <div className="pointer-events-none absolute bottom-4 left-0 right-0 flex justify-center z-20">
        <div
          data-doc-toolbar
          className={`pointer-events-auto relative flex items-center gap-0.5 px-2.5 py-1.5 rounded-2xl border ${
            isDark
              ? 'glass-panel-dark text-zinc-300'
              : 'glass-panel-light text-zinc-700'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowEmbedMenu((v) => !v)}
            className="p-1.5 rounded hover:bg-zinc-800/70 hover:text-white flex items-center gap-1 text-xs"
            title="Insert Figure Embed"
          >
            <Plus className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-zinc-700/60 mx-1" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${
              editor.isActive('heading', { level: 1 }) ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Heading 1"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${
              editor.isActive('heading', { level: 2 }) ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Heading 2"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${
              editor.isActive('bulletList') ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${
              editor.isActive('orderedList') ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${
              editor.isActive('taskList') ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Checklist"
          >
            <CheckSquare className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-zinc-700/60 mx-1" />

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${
              editor.isActive('codeBlock') ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Code Block"
          >
            <Code2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
            className="p-1.5 rounded hover:bg-zinc-800/70"
            title="Insert Table"
          >
            <TableIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${
              editor.isActive('blockquote') ? 'bg-zinc-800 text-blue-400' : ''
            }`}
            title="Quote"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className="p-1.5 rounded hover:bg-zinc-800/70"
            title="Divider"
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-zinc-700/60 mx-1" />

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) insertDroppedFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="p-1.5 rounded hover:bg-zinc-800/70"
            title="Insert Image"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                if (f.type.startsWith('image/')) {
                  insertDroppedFile(f);
                } else {
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      editor
                        .chain()
                        .focus()
                        .insertContent({
                          type: 'fileCard',
                          attrs: {
                            name: f.name,
                            size: formatBytes(f.size),
                            dataUrl: reader.result,
                            mimeType: f.type || '',
                          },
                        })
                        .run();
                    }
                  };
                  reader.readAsDataURL(f);
                }
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 rounded hover:bg-zinc-800/70"
            title="File Upload"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const url = window.prompt('Paste URL, image URL, or YouTube link:');
              if (url) insertDroppedUrl(url);
            }}
            className="p-1.5 rounded hover:bg-zinc-800/70"
            title="Embed URL"
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowEmbedMenu((v) => !v)}
            className={`p-1.5 rounded hover:bg-zinc-800/70 ${showEmbedMenu ? 'text-blue-400 bg-blue-500/15' : ''}`}
            title="Link Page or Canvas Figure (or type [[)"
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>

          {showEmbedMenu && (
            <div
              className={`absolute bottom-12 right-0 w-64 max-h-72 overflow-y-auto no-scrollbar rounded-xl border shadow-2xl p-1.5 z-30 ${
                isDark
                  ? 'bg-[#1c1c21] border-zinc-800 text-zinc-200'
                  : 'bg-white border-zinc-200 text-zinc-800'
              }`}
            >
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Link Mini Card (or type [[)
              </div>
              {linkTargets.length === 0 ? (
                <div className="px-2 py-2 text-xs text-zinc-500">
                  No figures, diagram nodes, or other pages yet.
                </div>
              ) : (
                linkTargets.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => insertRefCard(item)}
                    className="w-full flex items-center justify-between gap-2 px-2 py-1.5 text-xs rounded-lg hover:bg-blue-600/20 hover:text-blue-400 text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {item.targetType === 'doc' ? (
                        <FileText className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Frame className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                      )}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="text-[10px] text-zinc-500 shrink-0">
                      {item.targetType === 'doc' ? 'Page' : 'Canvas'}
                    </span>
                  </button>
                ))
              )}
              {figures.length > 0 && (
                <>
                  <div className="my-1 border-t border-zinc-700/40" />
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Embed Live Figure Preview
                  </div>
                  {figures.map((fig) => (
                    <button
                      key={fig.id}
                      type="button"
                      onClick={() => insertFigureEmbed(fig.id)}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-xs rounded-lg hover:bg-blue-600/20 hover:text-blue-400 text-left"
                    >
                      <Frame className="w-3.5 h-3.5 text-blue-400" />
                      <span className="truncate">{fig.title || fig.id}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Word Count & Reading Time Pill */}
      {(() => {
        const plain = documentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const words = plain ? plain.split(' ').length : 0;
        const mins = Math.max(1, Math.ceil(words / 200));
        return (
          <div
            className={`hidden sm:flex items-center gap-1.5 absolute bottom-4 right-4 z-10 px-2.5 py-1 rounded-full border text-[10.5px] pointer-events-none ${
              isDark
                ? 'bg-zinc-900/70 border-white/8 text-zinc-400'
                : 'bg-white/75 border-black/[0.06] text-zinc-500'
            }`}
          >
            <span>{words} {words === 1 ? 'word' : 'words'}</span>
            <span>·</span>
            <span>{mins} min read</span>
          </div>
        );
      })()}
    </div>
  );
}
