import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Code2,
  Download,
  FilePlus2,
  FileText,
  Frame,
  GitCommitHorizontal,
  Hand,
  Home,
  LayoutPanelLeft,
  LayoutTemplate,
  Magnet,
  Moon,
  MousePointer2,
  Search,
  Settings,
  Smile,
  Sparkles,
  Square,
  Star,
  Sun,
  Type,
  Users,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';

interface PaletteItem {
  id: string;
  group: 'Documents' | 'Workspaces' | 'Actions' | 'Views & Theme' | 'Canvas Tools';
  label: string;
  hint?: string;
  keywords?: string;
  icon: React.ComponentType<{ className?: string }>;
  starred?: boolean;
  run: () => void;
}

export function CommandPalette() {
  const isOpen = useRubberStore((s) => s.isCommandPaletteOpen);
  const setOpen = useRubberStore((s) => s.setCommandPaletteOpen);
  const files = useRubberStore((s) => s.files);
  const folders = useRubberStore((s) => s.folders);
  const workspaces = useRubberStore((s) => s.workspaces);
  const activeWorkspaceId = useRubberStore((s) => s.activeWorkspaceId);
  const switchWorkspace = useRubberStore((s) => s.switchWorkspace);
  const openFile = useRubberStore((s) => s.openFile);
  const createFile = useRubberStore((s) => s.createFile);
  const setShowHome = useRubberStore((s) => s.setShowHome);
  const setViewMode = useRubberStore((s) => s.setViewMode);
  const setActiveTool = useRubberStore((s) => s.setActiveTool);
  const setDslOpen = useRubberStore((s) => s.setDslOpen);
  const setAiChatOpen = useRubberStore((s) => s.setAiChatOpen);
  const setWireframeOpen = useRubberStore((s) => s.setWireframeOpen);
  const setIconPickerOpen = useRubberStore((s) => s.setIconPickerOpen);
  const setExportOpen = useRubberStore((s) => s.setExportOpen);
  const setSettingsOpen = useRubberStore((s) => s.setSettingsOpen);
  const snapToGrid = useRubberStore((s) => s.snapToGrid);
  const setSnapToGrid = useRubberStore((s) => s.setSnapToGrid);
  const theme = useRubberStore((s) => s.theme);
  const setTheme = useRubberStore((s) => s.setTheme);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const isDark = theme === 'dark';

  const items = useMemo<PaletteItem[]>(() => {
    const docItems: PaletteItem[] = files.map((doc) => {
      const folder = doc.folderId ? folders.find((fl) => fl.id === doc.folderId) : null;
      const ws = workspaces.find((w) => w.id === (doc.workspaceId ?? 'ws-default'));
      const hintParts = [folder?.name, ws && ws.id !== activeWorkspaceId ? ws.name : null].filter(Boolean);
      return {
        id: `doc-${doc.id}`,
        group: 'Documents',
        label: doc.title || 'Untitled',
        hint: hintParts.join(' · ') || 'All Docs',
        keywords: `document file ${doc.title} ${folder?.name || ''} ${ws?.name || ''}`,
        icon: FileText,
        starred: doc.starred,
        run: () => {
          const targetWs = doc.workspaceId ?? 'ws-default';
          if (targetWs !== activeWorkspaceId) {
            switchWorkspace(targetWs);
          }
          openFile(doc.id);
        },
      };
    });

    const wsItems: PaletteItem[] =
      workspaces.length > 1
        ? workspaces.map((ws) => ({
            id: `ws-${ws.id}`,
            group: 'Workspaces',
            label: `Switch to ${ws.name}`,
            hint: ws.id === activeWorkspaceId ? 'Current' : 'Workspace',
            keywords: `workspace switch ${ws.name}`,
            icon: Users,
            run: () => {
              switchWorkspace(ws.id);
              setShowHome(true);
            },
          }))
        : [];

    const actionItems: PaletteItem[] = [
      {
        id: 'new-doc',
        group: 'Actions',
        label: 'New Document',
        hint: 'Create',
        keywords: 'create new document file',
        icon: FilePlus2,
        run: () => createFile(null, 'Untitled Document'),
      },
      {
        id: 'home',
        group: 'Actions',
        label: 'Go to Home & Folders',
        hint: 'Dashboard',
        keywords: 'home dashboard folders files',
        icon: Home,
        run: () => setShowHome(true),
      },
      {
        id: 'settings',
        group: 'Actions',
        label: 'Open Settings',
        hint: 'General, AI, Sync, Data',
        keywords: 'settings preferences ai openrouter sync gdrive onedrive theme',
        icon: Settings,
        run: () => setSettingsOpen(true),
      },
      {
        id: 'open-ai',
        group: 'Actions',
        label: 'Ask Rubber AI',
        hint: 'Ctrl+J',
        keywords: 'ai chat assistant generate diagram',
        icon: Sparkles,
        run: () => {
          setShowHome(false);
          setViewMode('both');
          setAiChatOpen(true);
        },
      },
      {
        id: 'open-dsl',
        group: 'Actions',
        label: 'Open Diagram-as-Code (DSL)',
        hint: 'DSL',
        keywords: 'dsl code diagram mermaid elk',
        icon: Code2,
        run: () => {
          setShowHome(false);
          setViewMode('both');
          setDslOpen(true);
        },
      },
      {
        id: 'open-ui',
        group: 'Actions',
        label: 'Open Wireframe & UI Kit',
        hint: 'U',
        keywords: 'wireframe ui kit blocks components',
        icon: LayoutTemplate,
        run: () => {
          setShowHome(false);
          setViewMode('both');
          setWireframeOpen(true);
        },
      },
      {
        id: 'open-icons',
        group: 'Actions',
        label: 'Browse Icon Shelf',
        hint: 'I',
        keywords: 'icons aws gcp azure iconoir social',
        icon: Smile,
        run: () => {
          setShowHome(false);
          setViewMode('both');
          setIconPickerOpen(true);
        },
      },
      {
        id: 'export',
        group: 'Actions',
        label: 'Export Workspace',
        hint: 'Ctrl+E',
        keywords: 'export png svg markdown json backup',
        icon: Download,
        run: () => setExportOpen(true),
      },
    ];

    const viewItems: PaletteItem[] = [
      {
        id: 'view-both',
        group: 'Views & Theme',
        label: 'Split View (Document + Canvas)',
        keywords: 'split both view',
        icon: LayoutPanelLeft,
        run: () => setViewMode('both'),
      },
      {
        id: 'view-doc',
        group: 'Views & Theme',
        label: 'Document Only View',
        keywords: 'document write view',
        icon: LayoutPanelLeft,
        run: () => setViewMode('document'),
      },
      {
        id: 'view-canvas',
        group: 'Views & Theme',
        label: 'Canvas Only View',
        keywords: 'canvas whiteboard diagram view',
        icon: LayoutPanelLeft,
        run: () => setViewMode('canvas'),
      },
      {
        id: 'theme',
        group: 'Views & Theme',
        label: `Switch to ${isDark ? 'Light' : 'Dark'} Mode`,
        keywords: 'theme light dark appearance',
        icon: isDark ? Sun : Moon,
        run: () => setTheme(isDark ? 'light' : 'dark'),
      },
      {
        id: 'snap-grid',
        group: 'Views & Theme',
        label: `Turn ${snapToGrid ? 'Off' : 'On'} 8px Grid Snapping`,
        hint: snapToGrid ? 'ON' : 'OFF',
        keywords: 'snap grid 8px magnet',
        icon: Magnet,
        run: () => setSnapToGrid(!snapToGrid),
      },
    ];

    const toolItems: PaletteItem[] = [
      { id: 'tool-select', group: 'Canvas Tools', label: 'Select Tool', hint: 'V', icon: MousePointer2, run: () => { setShowHome(false); setActiveTool('select'); } },
      { id: 'tool-pan', group: 'Canvas Tools', label: 'Pan Tool', hint: 'H', icon: Hand, run: () => { setShowHome(false); setActiveTool('pan'); } },
      { id: 'tool-rect', group: 'Canvas Tools', label: 'Rectangle Tool', hint: 'R', icon: Square, run: () => { setShowHome(false); setActiveTool('rect'); } },
      { id: 'tool-connect', group: 'Canvas Tools', label: 'Connect Tool', hint: 'C', icon: GitCommitHorizontal, run: () => { setShowHome(false); setActiveTool('connector'); } },
      { id: 'tool-arrow', group: 'Canvas Tools', label: 'Arrow Tool', hint: 'A', icon: ArrowUpRight, run: () => { setShowHome(false); setActiveTool('arrow'); } },
      { id: 'tool-text', group: 'Canvas Tools', label: 'Text Tool', hint: 'T', icon: Type, run: () => { setShowHome(false); setActiveTool('text'); } },
      { id: 'tool-figure', group: 'Canvas Tools', label: 'Figure Container Tool', hint: 'F', icon: Frame, run: () => { setShowHome(false); setActiveTool('figure'); } },
    ];

    const all = [...docItems, ...wsItems, ...actionItems, ...viewItems, ...toolItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.hint && item.hint.toLowerCase().includes(q)) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
    );
  }, [
    files,
    folders,
    workspaces,
    activeWorkspaceId,
    query,
    isDark,
    snapToGrid,
    switchWorkspace,
    openFile,
    createFile,
    setShowHome,
    setSettingsOpen,
    setViewMode,
    setAiChatOpen,
    setDslOpen,
    setWireframeOpen,
    setIconPickerOpen,
    setExportOpen,
    setTheme,
    setSnapToGrid,
    setActiveTool,
  ]);

  const safeIndex = items.length > 0 ? Math.min(selectedIndex, items.length - 1) : 0;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[safeIndex]) {
        e.preventDefault();
        items[safeIndex].run();
        setOpen(false);
        setQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, items, safeIndex, setOpen]);

  if (!isOpen) return null;

  const groups: PaletteItem['group'][] = [
    'Documents',
    'Workspaces',
    'Actions',
    'Views & Theme',
    'Canvas Tools',
  ];

  let flatIdx = -1;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center pt-20 bg-black/45 backdrop-blur-xs p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className={`w-full max-w-xl rounded-2xl border overflow-hidden ${
          isDark ? 'glass-panel-dark text-zinc-100' : 'glass-panel-light text-zinc-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center gap-2.5 px-4 py-3 border-b ${
            isDark ? 'border-white/8' : 'border-black/[0.06]'
          }`}
        >
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search documents, workspaces, settings, or commands..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-500"
          />
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-zinc-400">
            ESC
          </span>
        </div>

        <div className="max-h-96 overflow-y-auto no-scrollbar p-2 space-y-2">
          {groups.map((group) => {
            const groupItems = items.filter((it) => it.group === group);
            if (groupItems.length === 0) return null;
            return (
              <div key={group} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  {group}
                </div>
                {groupItems.map((cmd) => {
                  flatIdx += 1;
                  const idx = flatIdx;
                  const Icon = cmd.icon;
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        cmd.run();
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs text-left transition-colors ${
                        active
                          ? isDark
                            ? 'bg-white/14 text-white'
                            : 'bg-zinc-900 text-white'
                          : isDark
                          ? 'text-zinc-300 hover:bg-white/8'
                          : 'text-zinc-700 hover:bg-black/5'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        <span className="truncate font-medium">{cmd.label}</span>
                        {cmd.starred && (
                          <Star className="w-3 h-3 text-amber-400 shrink-0" fill="currentColor" />
                        )}
                      </span>
                      {cmd.hint && (
                        <span
                          className={`text-[10.5px] shrink-0 ${
                            active ? 'opacity-75' : 'text-zinc-400'
                          }`}
                        >
                          {cmd.hint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {items.length === 0 && (
            <div className="px-3 py-8 text-xs text-zinc-500 text-center">
              No matching documents or commands
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
