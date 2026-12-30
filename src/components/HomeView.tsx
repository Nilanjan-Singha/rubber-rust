import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  FileText,
  Folder as FolderIcon,
  FolderPlus,
  Home,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useRubberStore } from '../store/useRubberStore';
import type { FolderColor, FolderType, RubberFile, RubberFolder } from '../types/rubber';
import { FolderGraphic } from './FolderGraphic';
import { getFolderPalette } from './folderMeta';
import { FolderModal } from './FolderModal';
import { RubberLogo } from './RubberLogo';

type FilterType = 'all' | 'favourites';
type SortType = 'recent' | 'az' | 'za';

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function HomeView() {
  const workspaces = useRubberStore((s) => s.workspaces);
  const activeWorkspaceId = useRubberStore((s) => s.activeWorkspaceId);
  const switchWorkspace = useRubberStore((s) => s.switchWorkspace);
  const createWorkspace = useRubberStore((s) => s.createWorkspace);
  const deleteWorkspace = useRubberStore((s) => s.deleteWorkspace);
  const allFiles = useRubberStore((s) => s.files);
  const allFolders = useRubberStore((s) => s.folders);
  const activeFileId = useRubberStore((s) => s.activeFileId);
  const googleUser = useRubberStore((s) => s.googleUser);
  const theme = useRubberStore((s) => s.theme);

  const files = useMemo(
    () => allFiles.filter((f) => (f.workspaceId ?? 'ws-default') === activeWorkspaceId),
    [allFiles, activeWorkspaceId]
  );
  const folders = useMemo(
    () => allFolders.filter((fl) => (fl.workspaceId ?? 'ws-default') === activeWorkspaceId),
    [allFolders, activeWorkspaceId]
  );
  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const displayWorkspaceName = (ws?: { id: string; name: string }) => {
    if (!ws) return 'Rubber Workspace';
    if (ws.id === 'ws-default' && googleUser) {
      const label = googleUser.name?.trim() || googleUser.email?.split('@')[0] || 'My';
      return `${label}'s Workspace`;
    }
    return ws.name;
  };

  const openFile = useRubberStore((s) => s.openFile);
  const createFile = useRubberStore((s) => s.createFile);
  const deleteFile = useRubberStore((s) => s.deleteFile);
  const toggleStarFile = useRubberStore((s) => s.toggleStarFile);
  const moveFileToFolder = useRubberStore((s) => s.moveFileToFolder);
  const createFolder = useRubberStore((s) => s.createFolder);
  const updateFolder = useRubberStore((s) => s.updateFolder);
  const deleteFolder = useRubberStore((s) => s.deleteFolder);
  const setCommandPaletteOpen = useRubberStore((s) => s.setCommandPaletteOpen);

  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('recent');
  const [filesLayout, setFilesLayout] = useState<'table' | 'grid'>('table');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [draggingFileId, setDraggingFileId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [wsOpen, setWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');

  const [folderModal, setFolderModal] = useState<{
    mode: 'create' | 'edit';
    folder?: RubberFolder | null;
  } | null>(null);

  const isDark = theme === 'dark';

  const currentFolder = useMemo(
    () => (currentFolderId ? folders.find((f) => f.id === currentFolderId) || null : null),
    [folders, currentFolderId]
  );

  const breadcrumbs = useMemo(() => {
    const chain: RubberFolder[] = [];
    let cur = currentFolder;
    while (cur) {
      chain.unshift(cur);
      cur = cur.parentId ? folders.find((f) => f.id === cur!.parentId) || null : null;
    }
    return chain;
  }, [currentFolder, folders]);

  const visibleFolders = useMemo(() => {
    if (filter === 'favourites') return [];
    const q = query.trim().toLowerCase();
    return folders
      .filter((fl) => (q ? true : fl.parentId === currentFolderId))
      .filter((fl) => !q || fl.name.toLowerCase().includes(q))
      .sort((a, b) =>
        sort === 'za' ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name)
      );
  }, [folders, currentFolderId, filter, query, sort]);

  const visibleFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files
      .filter((f) => {
        if (filter === 'favourites') return Boolean(f.starred);
        if (q) return f.title.toLowerCase().includes(q);
        return (f.folderId ?? null) === currentFolderId;
      })
      .filter((f) => !q || f.title.toLowerCase().includes(q))
      .sort((a, b) => {
        if (sort === 'az') return a.title.localeCompare(b.title);
        if (sort === 'za') return b.title.localeCompare(a.title);
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [files, currentFolderId, filter, query, sort]);

  const countFolderStats = (folderId: string) => {
    const subFiles = files.filter((f) => f.folderId === folderId).length;
    const subFolders = folders.filter((fl) => fl.parentId === folderId).length;
    return { subFiles, subFolders };
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveFolder = (data: { name: string; color: FolderColor; folderType: FolderType }) => {
    if (!folderModal) return;
    if (folderModal.mode === 'create') {
      createFolder(data.name, currentFolderId, data.color, data.folderType);
    } else if (folderModal.folder) {
      updateFolder(folderModal.folder.id, {
        name: data.name,
        color: data.color,
        folderType: data.folderType,
      });
    }
    setFolderModal(null);
  };

  const renderTree = (parentId: string | null, depth = 0) => {
    const kids = folders.filter((f) => f.parentId === parentId);
    if (kids.length === 0) return null;
    return kids.map((fl) => {
      const pal = getFolderPalette(fl.color);
      const { subFiles, subFolders } = countFolderStats(fl.id);
      const isExpanded = expandedIds.has(fl.id);
      const isActive = filter === 'all' && currentFolderId === fl.id;
      const isOver = dropTarget === fl.id;

      return (
        <div key={fl.id}>
          <div
            onClick={() => {
              setFilter('all');
              setCurrentFolderId(fl.id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (draggingFileId) setDropTarget(fl.id);
            }}
            onDragLeave={() => {
              if (dropTarget === fl.id) setDropTarget(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (draggingFileId) moveFileToFolder(draggingFileId, fl.id);
              setDraggingFileId(null);
              setDropTarget(null);
            }}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            className={`group flex items-center justify-between pr-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${
              isOver
                ? 'bg-blue-500/15 ring-1 ring-blue-500/50'
                : isActive
                ? isDark
                  ? 'bg-white/12 text-white font-medium shadow-2xs'
                  : 'bg-white text-zinc-900 font-medium shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : isDark
                ? 'text-zinc-300 hover:bg-white/6'
                : 'text-zinc-600 hover:bg-black/[0.04]'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(fl.id);
                }}
                className={`p-0.5 rounded ${subFolders > 0 ? 'opacity-70 hover:opacity-100' : 'opacity-0 pointer-events-none'}`}
              >
                {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              <FolderIcon
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: pal.swatch, fill: `${pal.swatch}33` }}
              />
              <span className="truncate">{fl.name}</span>
            </div>
            <span className="text-[10.5px] text-zinc-400 tabular-nums shrink-0 ml-1">
              {subFiles + subFolders}
            </span>
          </div>
          {isExpanded && renderTree(fl.id, depth + 1)}
        </div>
      );
    });
  };

  return (
    <div className={`h-full w-full flex overflow-hidden ${isDark ? 'text-zinc-100' : 'text-zinc-900'}`}>
      {/* Left Frosted Sidebar */}
      <aside
        className={`hidden md:flex flex-col w-60 shrink-0 border-r p-3 gap-3 select-none backdrop-blur-2xl ${
          isDark
            ? 'bg-zinc-950/45 border-white/8'
            : 'bg-white/50 border-black/[0.06]'
        }`}
      >
        {/* Search Input */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs transition-colors ${
            isDark
              ? 'bg-white/6 border-white/10 text-zinc-400 hover:bg-white/10'
              : 'bg-white/80 border-black/[0.07] text-zinc-500 hover:bg-white shadow-2xs'
          }`}
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${isDark ? 'bg-white/8' : 'bg-black/[0.05]'}`}>
            ⌘K
          </span>
        </button>

        {/* Primary Links */}
        <nav className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setCurrentFolderId(null);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (draggingFileId) setDropTarget('__ROOT__');
            }}
            onDragLeave={() => {
              if (dropTarget === '__ROOT__') setDropTarget(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (draggingFileId) moveFileToFolder(draggingFileId, null);
              setDraggingFileId(null);
              setDropTarget(null);
            }}
            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-all ${
              dropTarget === '__ROOT__'
                ? 'bg-blue-500/15 ring-1 ring-blue-500/50'
                : filter === 'all' && currentFolderId === null
                ? isDark
                  ? 'bg-white/12 text-white font-medium'
                  : 'bg-white text-zinc-900 font-medium shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : isDark
                ? 'text-zinc-300 hover:bg-white/6'
                : 'text-zinc-600 hover:bg-black/[0.04]'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => setFilter('favourites')}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all ${
              filter === 'favourites'
                ? isDark
                  ? 'bg-white/12 text-white font-medium'
                  : 'bg-white text-zinc-900 font-medium shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : isDark
                ? 'text-zinc-300 hover:bg-white/6'
                : 'text-zinc-600 hover:bg-black/[0.04]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Star className="w-3.5 h-3.5" />
              <span>Favourites</span>
            </span>
            <span className="text-[10.5px] text-zinc-400 tabular-nums">
              {files.filter((f) => f.starred).length}
            </span>
          </button>
        </nav>

        {/* Folders Tree */}
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/8">
          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Folders
            </span>
            <button
              type="button"
              onClick={() => setFolderModal({ mode: 'create' })}
              className={`p-0.5 rounded hover:bg-black/10 ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-500 hover:text-zinc-900'}`}
              title="New Folder"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">{renderTree(null)}</div>
        </div>

        {/* Bottom Mini Workspace Card + Switcher */}
        <div className="relative shrink-0">
          {wsOpen && (
            <div
              className={`absolute bottom-14 left-0 right-0 rounded-2xl border p-2 space-y-1.5 z-30 ${
                isDark ? 'glass-panel-dark text-zinc-100' : 'glass-panel-light text-zinc-900'
              }`}
            >
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Workspaces
              </div>
              <div className="max-h-36 overflow-y-auto no-scrollbar space-y-0.5">
                {workspaces.map((ws) => {
                  const active = ws.id === activeWorkspaceId;
                  return (
                    <div
                      key={ws.id}
                      onClick={() => {
                        switchWorkspace(ws.id);
                        setCurrentFolderId(null);
                        setFilter('all');
                        setWsOpen(false);
                      }}
                      className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                        active
                          ? isDark
                            ? 'bg-white/14 text-white font-medium'
                            : 'bg-zinc-900 text-white font-medium'
                          : isDark
                          ? 'hover:bg-white/8 text-zinc-300'
                          : 'hover:bg-black/5 text-zinc-700'
                      }`}
                    >
                      <span className="truncate">{displayWorkspaceName(ws)}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {active && <Check className="w-3 h-3" />}
                        {workspaces.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteWorkspace(ws.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-red-400"
                            title="Delete Workspace"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newWsName.trim()) return;
                  createWorkspace(newWsName.trim());
                  setNewWsName('');
                  setCurrentFolderId(null);
                  setFilter('all');
                  setWsOpen(false);
                }}
                className="flex items-center gap-1 pt-1 border-t border-black/[0.06] dark:border-white/8"
              >
                <input
                  type="text"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="New workspace..."
                  className={`flex-1 min-w-0 px-2 py-1 rounded-lg border text-[11px] outline-none ${
                    isDark
                      ? 'bg-white/6 border-white/10 text-zinc-100'
                      : 'bg-white border-black/10 text-zinc-900'
                  }`}
                />
                <button
                  type="submit"
                  className={`p-1 rounded-lg ${
                    isDark ? 'bg-white text-zinc-900' : 'bg-zinc-900 text-white'
                  }`}
                  title="Create Workspace"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          <button
            type="button"
            onClick={() => setWsOpen((v) => !v)}
            className={`w-full flex items-center justify-between gap-2 p-2 rounded-xl border text-left transition-colors ${
              isDark
                ? 'bg-white/[0.05] border-white/10 hover:bg-white/[0.08]'
                : 'bg-white/80 border-black/[0.06] hover:bg-white shadow-[0_2px_8px_rgba(15,23,42,0.05)]'
            }`}
            title="Switch or create workspace"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {googleUser?.picture ? (
                <img
                  src={googleUser.picture}
                  alt={googleUser.name || googleUser.email}
                  className="w-7 h-7 rounded-full object-cover shrink-0 border border-black/10 dark:border-white/15"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <RubberLogo className="w-7 h-7 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">
                  {displayWorkspaceName(activeWorkspace)}
                </div>
                <div className="text-[10.5px] text-zinc-500">
                  {files.length} {files.length === 1 ? 'file' : 'files'} · {folders.length} folders
                </div>
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`flex-1 h-full overflow-y-auto no-scrollbar ${isDark ? 'bg-zinc-950/20' : 'bg-white/45'}`}>
        <div className="max-w-5xl mx-auto px-6 sm:px-8 py-6 space-y-7">
          {/* Top Breadcrumbs & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-sm font-medium">
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setCurrentFolderId(null);
                }}
                className={`transition-colors ${
                  currentFolderId || filter === 'favourites'
                    ? 'text-zinc-400 hover:text-zinc-700'
                    : isDark
                    ? 'text-white font-semibold'
                    : 'text-zinc-900 font-semibold'
                }`}
              >
                {filter === 'favourites' ? 'Favourites' : 'All Docs'}
              </button>
              {filter === 'all' &&
                breadcrumbs.map((crumb, idx) => (
                  <span key={crumb.id} className="flex items-center gap-1.5">
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                    <button
                      type="button"
                      onClick={() => setCurrentFolderId(crumb.id)}
                      className={
                        idx === breadcrumbs.length - 1
                          ? isDark
                            ? 'text-white font-semibold'
                            : 'text-zinc-900 font-semibold'
                          : 'text-zinc-400 hover:text-zinc-700'
                      }
                    >
                      {crumb.name}
                    </button>
                  </span>
                ))}
            </div>

            <div className="flex items-center gap-2">
              <div
                className={`hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${
                  isDark
                    ? 'bg-white/6 border-white/10 text-zinc-100'
                    : 'bg-white/85 border-black/[0.07] text-zinc-900 shadow-2xs'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter..."
                  className="bg-transparent outline-none w-28"
                />
              </div>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortType)}
                aria-label="Sort documents"
                className={`px-2.5 py-1.5 rounded-xl border text-xs outline-none ${
                  isDark
                    ? 'bg-white/6 border-white/10 text-zinc-200'
                    : 'bg-white/85 border-black/[0.07] text-zinc-800 shadow-2xs'
                }`}
              >
                <option value="recent">Recent</option>
                <option value="az">Name A–Z</option>
                <option value="za">Name Z–A</option>
              </select>

              <button
                type="button"
                onClick={() => setFolderModal({ mode: 'create' })}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-white/6 border-white/10 text-zinc-200 hover:bg-white/12'
                    : 'bg-white/85 border-black/[0.08] text-zinc-800 hover:bg-white shadow-2xs'
                }`}
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>New Folder</span>
              </button>

              <button
                type="button"
                onClick={() => createFile(currentFolderId, 'Untitled Document')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium shadow-xs transition-colors ${
                  isDark
                    ? 'bg-white text-zinc-900 hover:bg-zinc-200'
                    : 'bg-zinc-900 text-white hover:bg-zinc-800'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Document</span>
              </button>
            </div>
          </div>

          {/* 3D Layered Folders Section */}
          {visibleFolders.length > 0 && (
            <section className="space-y-3.5">
              <h2 className="text-lg font-semibold tracking-tight">Folders</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {visibleFolders.map((folder) => {
                  const { subFiles, subFolders } = countFolderStats(folder.id);
                  const isOver = dropTarget === folder.id;
                  const badge =
                    folder.folderType === 'design'
                      ? 'UI Kit'
                      : subFiles > 0
                      ? `${subFiles} ${subFiles === 1 ? 'file' : 'files'}`
                      : undefined;
                  return (
                    <div
                      key={folder.id}
                      onClick={() => setCurrentFolderId(folder.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (draggingFileId) setDropTarget(folder.id);
                      }}
                      onDragLeave={() => {
                        if (dropTarget === folder.id) setDropTarget(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggingFileId) moveFileToFolder(draggingFileId, folder.id);
                        setDraggingFileId(null);
                        setDropTarget(null);
                      }}
                      className={`group relative rounded-2xl border p-4 flex flex-col items-center text-center cursor-pointer transition-all hover:-translate-y-0.5 ${
                        isOver
                          ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/40'
                          : isDark
                          ? 'bg-white/[0.04] border-white/8 hover:bg-white/[0.07] hover:border-white/15'
                          : 'bg-zinc-100/75 border-black/[0.04] hover:bg-white hover:shadow-[0_10px_28px_-10px_rgba(15,23,42,0.14)]'
                      }`}
                    >
                      {/* Hover Edit / Delete */}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFolderModal({ mode: 'edit', folder });
                          }}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isDark
                              ? 'bg-zinc-900/80 text-zinc-300 hover:text-white'
                              : 'bg-white/90 text-zinc-600 hover:text-zinc-900 shadow-xs'
                          }`}
                          title="Edit Folder (Name, Color, Type)"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteFolder(folder.id);
                          }}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isDark
                              ? 'bg-zinc-900/80 text-zinc-300 hover:text-red-400'
                              : 'bg-white/90 text-zinc-600 hover:text-red-500 shadow-xs'
                          }`}
                          title="Delete Folder"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      <FolderGraphic
                        color={folder.color}
                        folderType={folder.folderType}
                        badgeText={badge}
                        size="md"
                      />
                      <div className="text-sm font-semibold mt-1.5 truncate max-w-full">
                        {folder.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5">
                        {subFiles} {subFiles === 1 ? 'file' : 'files'}
                        {subFolders > 0 ? ` · ${subFolders} ${subFolders === 1 ? 'subfolder' : 'subfolders'}` : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Files Section (Table or Grid) */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">Files</h2>
              <div
                className={`flex items-center p-0.5 rounded-xl border ${
                  isDark ? 'bg-white/6 border-white/10' : 'bg-white/80 border-black/[0.07]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setFilesLayout('table')}
                  className={`p-1.5 rounded-lg ${
                    filesLayout === 'table'
                      ? isDark
                        ? 'bg-white/14 text-white'
                        : 'bg-zinc-900 text-white'
                      : 'text-zinc-400'
                  }`}
                  title="Table View"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFilesLayout('grid')}
                  className={`p-1.5 rounded-lg ${
                    filesLayout === 'grid'
                      ? isDark
                        ? 'bg-white/14 text-white'
                        : 'bg-zinc-900 text-white'
                      : 'text-zinc-400'
                  }`}
                  title="Grid View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {visibleFiles.length === 0 ? (
              <div
                className={`rounded-2xl border border-dashed p-10 text-center ${
                  isDark ? 'border-white/10 text-zinc-400' : 'border-zinc-300 text-zinc-500'
                }`}
              >
                <p className="text-sm font-medium mb-1">
                  {query.trim() ? 'No matching files' : 'No files here yet'}
                </p>
                <p className="text-xs text-zinc-500">
                  Create a new document or drag a file into a folder.
                </p>
              </div>
            ) : filesLayout === 'table' ? (
              <div
                className={`rounded-2xl border overflow-hidden ${
                  isDark
                    ? 'bg-white/[0.03] border-white/8'
                    : 'bg-white/95 border-black/[0.06] shadow-[0_6px_24px_-8px_rgba(15,23,42,0.06)]'
                }`}
              >
                <div
                  className={`grid grid-cols-[1fr_110px_90px_68px] items-center px-4 py-2.5 text-[11px] font-medium border-b ${
                    isDark
                      ? 'bg-white/[0.03] border-white/8 text-zinc-400'
                      : 'bg-zinc-50/90 border-black/[0.06] text-zinc-500'
                  }`}
                >
                  <span>Name</span>
                  <span>Updated</span>
                  <span>Elements</span>
                  <span className="text-right">Actions</span>
                </div>
                <div className={`divide-y ${isDark ? 'divide-white/6' : 'divide-black/[0.05]'}`}>
                  {visibleFiles.map((doc: RubberFile) => {
                    const isActive = doc.id === activeFileId;
                    return (
                      <div
                        key={doc.id}
                        draggable
                        onDragStart={() => setDraggingFileId(doc.id)}
                        onDragEnd={() => {
                          setDraggingFileId(null);
                          setDropTarget(null);
                        }}
                        onClick={() => openFile(doc.id)}
                        className={`group grid grid-cols-[1fr_110px_90px_68px] items-center px-4 py-3 text-xs cursor-pointer transition-colors ${
                          isActive
                            ? isDark
                              ? 'bg-blue-500/10'
                              : 'bg-blue-50/60'
                            : isDark
                            ? 'hover:bg-white/[0.04]'
                            : 'hover:bg-zinc-50/90'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-3">
                          <FileText className="w-4 h-4 text-zinc-400 shrink-0" />
                          <span className="font-medium truncate">{doc.title}</span>
                        </div>
                        <span className="text-zinc-500">{formatRelativeTime(doc.updatedAt)}</span>
                        <span className="text-zinc-500 tabular-nums">{doc.elements.length}</span>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleStarFile(doc.id);
                            }}
                            className={`p-1 rounded transition-colors ${
                              doc.starred
                                ? 'text-amber-400'
                                : 'opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-amber-400'
                            }`}
                            title="Favourite"
                          >
                            <Star className="w-3.5 h-3.5" fill={doc.starred ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteFile(doc.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded text-zinc-400 hover:text-red-500 transition-opacity"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {visibleFiles.map((doc: RubberFile) => {
                  const isActive = doc.id === activeFileId;
                  return (
                    <div
                      key={doc.id}
                      draggable
                      onDragStart={() => setDraggingFileId(doc.id)}
                      onDragEnd={() => {
                        setDraggingFileId(null);
                        setDropTarget(null);
                      }}
                      onClick={() => openFile(doc.id)}
                      className={`group rounded-2xl border p-4 cursor-pointer transition-all ${
                        isActive
                          ? isDark
                            ? 'bg-blue-500/10 border-blue-500/40'
                            : 'bg-blue-50/50 border-blue-400/60'
                          : isDark
                          ? 'bg-white/[0.04] border-white/8 hover:border-white/15'
                          : 'bg-white/95 border-black/[0.06] hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-zinc-400 shrink-0" />
                          <span className="text-sm font-semibold truncate">{doc.title}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStarFile(doc.id);
                          }}
                          className={`p-1 rounded ${
                            doc.starred
                              ? 'text-amber-400'
                              : 'opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-amber-400'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" fill={doc.starred ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {formatRelativeTime(doc.updatedAt)} · {doc.elements.length} elements
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Create / Edit Folder Modal */}
      {folderModal && (
        <FolderModal
          mode={folderModal.mode}
          initial={folderModal.folder}
          isDark={isDark}
          onClose={() => setFolderModal(null)}
          onSave={handleSaveFolder}
          onDelete={
            folderModal.mode === 'edit' && folderModal.folder
              ? () => {
                  const id = folderModal.folder!.id;
                  if (currentFolderId === id) setCurrentFolderId(folderModal.folder!.parentId ?? null);
                  deleteFolder(id);
                  setFolderModal(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
