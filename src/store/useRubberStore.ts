import { create } from 'zustand';
import { loadNativeVault, saveNativeVault } from '../utils/tauriBridge';
import type {
  CanvasElement,
  ConnectorStyle,
  DslDiagram,
  FolderColor,
  FolderType,
  RubberFile,
  RubberFolder,
  RubberWorkspace,
  ThemeMode,
  ToolType,
  ViewMode,
  Viewport,
} from '../types/rubber';

const STORAGE_KEY = 'rubber_vault_v2';

const INITIAL_DOC_HTML = `
<h1>Rubber Workspace</h1>
<p>Welcome to <strong>Rubber</strong> — an open-source, local-first alternative to Eraser.io. Write technical specs on the left and sketch architectures or wireframes on the right.</p>
<ul>
  <li><p>Press <code>Ctrl+K</code> for the Command Palette</p></li>
  <li><p>Press <code>F</code> on the canvas to draw a <strong>Figure</strong> container</p></li>
  <li><p>Click <strong>DSL</strong> on the canvas toolbar to generate diagrams from text</p></li>
</ul>
<h2>System Architecture</h2>
<div data-type="figure-embed" data-figure-id="fig-1"></div>
<p>Use <code>Ctrl+E</code> anytime to export as PNG, SVG, Markdown, or <code>.rubber.json</code>.</p>
`;

const INITIAL_ELEMENTS: CanvasElement[] = [
  {
    id: 'fig-1',
    type: 'figure',
    title: 'Figure 1',
    x: 80,
    y: 80,
    width: 620,
    height: 360,
    stroke: '#3f3f46',
    fill: 'rgba(24, 24, 27, 0.55)',
    strokeWidth: 1.5,
    zIndex: 0,
  },
  {
    id: 'el-1',
    type: 'rect',
    figureId: 'fig-1',
    x: 130,
    y: 160,
    width: 150,
    height: 76,
    stroke: '#60a5fa',
    fill: 'rgba(59, 130, 246, 0.12)',
    strokeWidth: 1.5,
    text: 'Web Client\n(React + Canvas)',
    fontSize: 13,
    zIndex: 1,
  },
  {
    id: 'el-2',
    type: 'rect',
    figureId: 'fig-1',
    x: 340,
    y: 160,
    width: 150,
    height: 76,
    stroke: '#a78bfa',
    fill: 'rgba(139, 92, 246, 0.12)',
    strokeWidth: 1.5,
    text: 'DSL & Layout\n(ELK / Rust WASM)',
    fontSize: 13,
    zIndex: 2,
  },
  {
    id: 'el-3',
    type: 'rect',
    figureId: 'fig-1',
    x: 530,
    y: 160,
    width: 130,
    height: 76,
    stroke: '#34d399',
    fill: 'rgba(16, 185, 129, 0.12)',
    strokeWidth: 1.5,
    text: 'Local Store\n(.rubber.json)',
    fontSize: 13,
    zIndex: 3,
  },
  {
    id: 'el-4',
    type: 'arrow',
    figureId: 'fig-1',
    x: 280,
    y: 198,
    width: 60,
    height: 0,
    points: [
      { x: 0, y: 0 },
      { x: 60, y: 0 },
    ],
    stroke: '#a1a1aa',
    fill: 'transparent',
    strokeWidth: 1.5,
    zIndex: 4,
  },
  {
    id: 'el-5',
    type: 'arrow',
    figureId: 'fig-1',
    x: 490,
    y: 198,
    width: 40,
    height: 0,
    points: [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
    ],
    stroke: '#a1a1aa',
    fill: 'transparent',
    strokeWidth: 1.5,
    zIndex: 5,
  },
  {
    id: 'el-6',
    type: 'text',
    figureId: 'fig-1',
    x: 130,
    y: 310,
    width: 480,
    height: 36,
    stroke: '#a1a1aa',
    fill: 'transparent',
    strokeWidth: 1,
    text: 'Local-first architecture — web first, portable to Rust + Tauri on Windows.',
    fontSize: 13,
    zIndex: 6,
  },
];

const DEFAULT_DSL = `// Rubber Diagram-as-Code
title System Overview

API Gateway [icon: server, color: blue] > Auth Service [icon: shield, color: purple]: Verify JWT
Auth Service > User DB [icon: database, color: green]: Query user
API Gateway > Worker Queue [icon: layers, color: orange]: Enqueue job
Worker Queue --> Cache [icon: zap, color: yellow]: Invalidate`;

interface VaultSnapshot {
  workspaces?: RubberWorkspace[];
  activeWorkspaceId?: string;
  files: RubberFile[];
  folders: RubberFolder[];
  activeFileId: string;
}

const DEFAULT_WORKSPACE: RubberWorkspace = {
  id: 'ws-default',
  name: 'Rubber Workspace',
  createdAt: new Date().toISOString(),
};

function createDefaultVault(): VaultSnapshot {
  const now = new Date().toISOString();
  const folders: RubberFolder[] = [
    {
      id: 'fld-arch',
      name: 'Architecture',
      parentId: null,
      color: 'blue',
      folderType: 'architecture',
      createdAt: now,
    },
    {
      id: 'fld-specs',
      name: 'Design Specs',
      parentId: null,
      color: 'lavender',
      folderType: 'design',
      createdAt: now,
    },
  ];

  const files: RubberFile[] = [
    {
      version: 1,
      id: 'doc-rubber-arch',
      title: 'RUBBER ARCHITECTURE',
      folderId: 'fld-arch',
      starred: true,
      updatedAt: now,
      documentHtml: INITIAL_DOC_HTML,
      elements: INITIAL_ELEMENTS,
      dslDiagrams: [{ id: 'dsl-1', title: 'System Overview', code: DEFAULT_DSL }],
    },
    {
      version: 1,
      id: 'doc-api-gateway',
      title: 'API Gateway & Auth',
      folderId: 'fld-arch',
      starred: false,
      updatedAt: new Date(Date.now() - 3600_000).toISOString(),
      documentHtml:
        '<h1>API Gateway & Auth</h1><p>JWT verification, rate limiting, and upstream service routing.</p>',
      elements: [],
      dslDiagrams: [{ id: 'dsl-1', title: 'Auth Flow', code: DEFAULT_DSL }],
    },
    {
      version: 1,
      id: 'doc-roadmap',
      title: 'Rust Windows Port Roadmap',
      folderId: null,
      starred: true,
      updatedAt: new Date(Date.now() - 86400_000).toISOString(),
      documentHtml:
        '<h1>Rust Windows Port Roadmap</h1><ul><li><p>Phase 1: Web workspace (Tiptap + Canvas + ELK DSL)</p></li><li><p>Phase 2: Tauri v2 Windows app + native filesystem</p></li><li><p>Phase 3: Rust WASM DSL & layout engine</p></li></ul>',
      elements: [],
      dslDiagrams: [{ id: 'dsl-1', title: 'Diagram 1', code: DEFAULT_DSL }],
    },
  ];

  return {
    workspaces: [DEFAULT_WORKSPACE],
    activeWorkspaceId: DEFAULT_WORKSPACE.id,
    files,
    folders,
    activeFileId: files[0].id,
  };
}

function loadVault(): VaultSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as VaultSnapshot;
      if (parsed && Array.isArray(parsed.files) && parsed.files.length > 0) {
        return {
          ...parsed,
          workspaces:
            Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0
              ? parsed.workspaces
              : [DEFAULT_WORKSPACE],
          activeWorkspaceId: parsed.activeWorkspaceId || DEFAULT_WORKSPACE.id,
        };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return createDefaultVault();
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSnapshot: string | null = null;

function flushVaultPersist() {
  if (!pendingSnapshot) return;
  const raw = pendingSnapshot;
  pendingSnapshot = null;
  try {
    localStorage.setItem(STORAGE_KEY, raw);
    void saveNativeVault(raw);
  } catch {
    // ignore quota errors
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', flushVaultPersist);
}

function persistVault(
  files: RubberFile[],
  folders: RubberFolder[],
  activeFileId: string,
  workspaces?: RubberWorkspace[],
  activeWorkspaceId?: string,
  immediate = false
) {
  try {
    const prevRaw = pendingSnapshot ?? localStorage.getItem(STORAGE_KEY);
    const prev = prevRaw ? (JSON.parse(prevRaw) as Partial<VaultSnapshot>) : {};
    pendingSnapshot = JSON.stringify({
      workspaces: workspaces ?? prev.workspaces ?? [DEFAULT_WORKSPACE],
      activeWorkspaceId: activeWorkspaceId ?? prev.activeWorkspaceId ?? DEFAULT_WORKSPACE.id,
      files,
      folders,
      activeFileId,
    });
    if (persistTimer) clearTimeout(persistTimer);
    if (immediate) {
      flushVaultPersist();
    } else {
      persistTimer = setTimeout(flushVaultPersist, 260);
    }
  } catch {
    // ignore quota errors
  }
}

interface RubberState {
  workspaces: RubberWorkspace[];
  activeWorkspaceId: string;
  files: RubberFile[];
  folders: RubberFolder[];
  activeFileId: string;
  docTrail: string[];
  file: RubberFile; // active file mirror for convenience
  showHome: boolean;
  googleUser: { name: string; email: string; picture: string } | null;

  viewMode: ViewMode;
  theme: ThemeMode;
  activeTool: ToolType;
  connectorStyle: ConnectorStyle;
  pendingIcon: string;
  selectedIds: string[];
  viewport: Viewport;
  splitRatio: number;
  isDslOpen: boolean;
  isAiChatOpen: boolean;
  isWireframeOpen: boolean;
  snapToGrid: boolean;
  isCommandPaletteOpen: boolean;
  isExportOpen: boolean;
  isIconPickerOpen: boolean;
  isSettingsOpen: boolean;
  history: CanvasElement[][];
  historyIndex: number;

  setShowHome: (show: boolean) => void;
  hydrateFromNativeVault: () => Promise<void>;
  setGoogleUser: (user: { name: string; email: string; picture: string } | null) => void;
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string) => void;
  renameWorkspace: (workspaceId: string, name: string) => void;
  deleteWorkspace: (workspaceId: string) => void;
  openFile: (fileId: string) => void;
  openLinkedFile: (fileId: string) => void;
  createFile: (folderId?: string | null, title?: string) => void;
  deleteFile: (fileId: string) => void;
  toggleStarFile: (fileId: string) => void;
  moveFileToFolder: (fileId: string, folderId: string | null) => void;
  createFolder: (
    name: string,
    parentId?: string | null,
    color?: FolderColor,
    folderType?: FolderType
  ) => void;
  updateFolder: (
    folderId: string,
    patch: Partial<Pick<RubberFolder, 'name' | 'color' | 'folderType' | 'description'>>
  ) => void;
  deleteFolder: (folderId: string) => void;

  setViewMode: (mode: ViewMode) => void;
  setTheme: (theme: ThemeMode) => void;
  setActiveTool: (tool: ToolType) => void;
  setConnectorStyle: (style: ConnectorStyle) => void;
  setPendingIcon: (iconName: string) => void;
  setSelectedIds: (ids: string[]) => void;
  setViewport: (vp: Partial<Viewport>) => void;
  setSplitRatio: (ratio: number) => void;
  setDslOpen: (open: boolean) => void;
  setAiChatOpen: (open: boolean) => void;
  setWireframeOpen: (open: boolean) => void;
  setSnapToGrid: (snap: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setExportOpen: (open: boolean) => void;
  setIconPickerOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;

  setTitle: (title: string) => void;
  setDocumentHtml: (html: string) => void;
  setElements: (elements: CanvasElement[], pushHistory?: boolean) => void;
  addElement: (el: CanvasElement) => void;
  updateElement: (id: string, patch: Partial<CanvasElement>, pushHistory?: boolean) => void;
  deleteSelected: () => void;
  undo: () => void;
  redo: () => void;
  updateDslCode: (id: string, code: string) => void;
  loadFile: (file: RubberFile) => void;
  resetWorkspace: () => void;
}

const initialVault = loadVault();
const initialActiveFile =
  initialVault.files.find((f) => f.id === initialVault.activeFileId) || initialVault.files[0];

function updateActiveFileInState(
  s: RubberState,
  updater: (f: RubberFile) => RubberFile,
  extra?: Partial<RubberState>
): Partial<RubberState> {
  const nextFile = updater(s.file);
  const nextFiles = s.files.map((f) => (f.id === nextFile.id ? nextFile : f));
  persistVault(nextFiles, s.folders, s.activeFileId);
  return { file: nextFile, files: nextFiles, ...extra };
}

export const useRubberStore = create<RubberState>((set, get) => ({
  workspaces: initialVault.workspaces || [DEFAULT_WORKSPACE],
  activeWorkspaceId: initialVault.activeWorkspaceId || DEFAULT_WORKSPACE.id,
  files: initialVault.files,
  folders: initialVault.folders,
  activeFileId: initialActiveFile.id,
  docTrail: [initialActiveFile.id],
  file: initialActiveFile,
  showHome: false,
  googleUser: null,

  viewMode: 'both',
  theme: 'dark',
  activeTool: 'select',
  connectorStyle: 'zigzag',
  pendingIcon: '',
  selectedIds: [],
  viewport: { x: 40, y: 40, zoom: 1 },
  splitRatio: 0.44,
  isDslOpen: false,
  isAiChatOpen: false,
  isWireframeOpen: false,
  snapToGrid: false,
  isCommandPaletteOpen: false,
  isExportOpen: false,
  isIconPickerOpen: false,
  isSettingsOpen: false,
  history: [initialActiveFile.elements],
  historyIndex: 0,

  setShowHome: (showHome) => set({ showHome }),
  hydrateFromNativeVault: async () => {
    const raw = await loadNativeVault();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<VaultSnapshot>;
      if (!Array.isArray(parsed.files) || parsed.files.length === 0) return;
      const nextWorkspaces =
        Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0
          ? parsed.workspaces
          : [DEFAULT_WORKSPACE];
      const nextWsId = parsed.activeWorkspaceId || nextWorkspaces[0].id;
      const nextActive =
        parsed.files.find((f) => f.id === parsed.activeFileId) || parsed.files[0];
      localStorage.setItem(STORAGE_KEY, raw);
      set({
        workspaces: nextWorkspaces,
        activeWorkspaceId: nextWsId,
        files: parsed.files,
        folders: Array.isArray(parsed.folders) ? parsed.folders : [],
        activeFileId: nextActive.id,
        docTrail: [nextActive.id],
        file: nextActive,
        history: [nextActive.elements],
        historyIndex: 0,
      });
    } catch {
      // ignore invalid native vault JSON
    }
  },
  setGoogleUser: (googleUser) => set({ googleUser }),

  switchWorkspace: (workspaceId) =>
    set((s) => {
      const wsFiles = s.files.filter((f) => (f.workspaceId ?? 'ws-default') === workspaceId);
      const nextActive = wsFiles[0] || s.file;
      persistVault(s.files, s.folders, nextActive.id, s.workspaces, workspaceId);
      return {
        activeWorkspaceId: workspaceId,
        activeFileId: nextActive.id,
        docTrail: [nextActive.id],
        file: nextActive,
        selectedIds: [],
        history: [nextActive.elements],
        historyIndex: 0,
      };
    }),

  createWorkspace: (name) =>
    set((s) => {
      const trimmed = name.trim();
      if (!trimmed) return s;
      const ws: RubberWorkspace = {
        id: `ws-${Date.now()}`,
        name: trimmed,
        createdAt: new Date().toISOString(),
      };
      const starterDoc: RubberFile = {
        version: 1,
        id: `doc-${Date.now()}`,
        title: `${trimmed} Overview`,
        workspaceId: ws.id,
        folderId: null,
        starred: false,
        updatedAt: new Date().toISOString(),
        documentHtml: `<h1>${trimmed}</h1><p>Welcome to your new Rubber workspace.</p>`,
        elements: [],
        dslDiagrams: [{ id: 'dsl-1', title: 'Diagram 1', code: DEFAULT_DSL }],
      };
      const nextWorkspaces = [...s.workspaces, ws];
      const nextFiles = [starterDoc, ...s.files];
      persistVault(nextFiles, s.folders, starterDoc.id, nextWorkspaces, ws.id);
      return {
        workspaces: nextWorkspaces,
        activeWorkspaceId: ws.id,
        files: nextFiles,
        activeFileId: starterDoc.id,
        docTrail: [starterDoc.id],
        file: starterDoc,
        selectedIds: [],
        history: [[]],
        historyIndex: 0,
      };
    }),

  renameWorkspace: (workspaceId, name) =>
    set((s) => {
      const trimmed = name.trim();
      if (!trimmed) return s;
      const nextWorkspaces = s.workspaces.map((w) =>
        w.id === workspaceId ? { ...w, name: trimmed } : w
      );
      persistVault(s.files, s.folders, s.activeFileId, nextWorkspaces, s.activeWorkspaceId);
      return { workspaces: nextWorkspaces };
    }),

  deleteWorkspace: (workspaceId) =>
    set((s) => {
      if (s.workspaces.length <= 1) return s;
      const nextWorkspaces = s.workspaces.filter((w) => w.id !== workspaceId);
      const nextFiles = s.files.filter((f) => (f.workspaceId ?? 'ws-default') !== workspaceId);
      const nextFolders = s.folders.filter((fl) => (fl.workspaceId ?? 'ws-default') !== workspaceId);
      const nextWsId =
        s.activeWorkspaceId === workspaceId ? nextWorkspaces[0].id : s.activeWorkspaceId;
      const nextFile =
        nextFiles.find((f) => (f.workspaceId ?? 'ws-default') === nextWsId) || nextFiles[0] || s.file;
      persistVault(nextFiles, nextFolders, nextFile.id, nextWorkspaces, nextWsId);
      return {
        workspaces: nextWorkspaces,
        activeWorkspaceId: nextWsId,
        files: nextFiles,
        folders: nextFolders,
        activeFileId: nextFile.id,
        docTrail: [nextFile.id],
        file: nextFile,
      };
    }),

  openFile: (fileId) =>
    set((s) => {
      const target = s.files.find((f) => f.id === fileId);
      if (!target) return { showHome: false };
      persistVault(s.files, s.folders, target.id);
      const existingIdx = s.docTrail.indexOf(target.id);
      const nextTrail =
        existingIdx >= 0 && s.docTrail.length > 1
          ? s.docTrail.slice(0, existingIdx + 1)
          : [target.id];
      return {
        activeFileId: target.id,
        docTrail: nextTrail,
        file: target,
        showHome: false,
        selectedIds: [],
        history: [target.elements],
        historyIndex: 0,
        viewport: { x: 40, y: 40, zoom: 1 },
      };
    }),

  openLinkedFile: (fileId) =>
    set((s) => {
      const target = s.files.find((f) => f.id === fileId);
      if (!target) return { showHome: false };
      persistVault(s.files, s.folders, target.id);
      const baseTrail = s.docTrail.length > 0 ? s.docTrail : [s.activeFileId];
      const existingIdx = baseTrail.indexOf(target.id);
      const nextTrail =
        existingIdx >= 0
          ? baseTrail.slice(0, existingIdx + 1)
          : [...baseTrail, target.id].slice(-6);
      return {
        activeFileId: target.id,
        docTrail: nextTrail,
        file: target,
        showHome: false,
        selectedIds: [],
        history: [target.elements],
        historyIndex: 0,
        viewport: { x: 40, y: 40, zoom: 1 },
      };
    }),

  createFile: (folderId = null, title = 'Untitled Document') =>
    set((s) => {
      const newFile: RubberFile = {
        version: 1,
        id: `doc-${Date.now()}`,
        title,
        workspaceId: s.activeWorkspaceId,
        folderId,
        starred: false,
        updatedAt: new Date().toISOString(),
        documentHtml: `<h1>${title}</h1><p>Start writing or sketch on the canvas...</p>`,
        elements: [],
        dslDiagrams: [{ id: 'dsl-1', title: 'Diagram 1', code: DEFAULT_DSL }],
      };
      const nextFiles = [newFile, ...s.files];
      persistVault(nextFiles, s.folders, newFile.id);
      return {
        files: nextFiles,
        activeFileId: newFile.id,
        docTrail: [newFile.id],
        file: newFile,
        showHome: false,
        selectedIds: [],
        history: [[]],
        historyIndex: 0,
        viewport: { x: 40, y: 40, zoom: 1 },
      };
    }),

  deleteFile: (fileId) =>
    set((s) => {
      const remaining = s.files.filter((f) => f.id !== fileId);
      const wsRemaining = remaining.filter(
        (f) => (f.workspaceId ?? 'ws-default') === s.activeWorkspaceId
      );
      if (wsRemaining.length === 0) {
        const fallback: RubberFile = {
          version: 1,
          id: `doc-${Date.now()}`,
          title: 'Untitled',
          workspaceId: s.activeWorkspaceId,
          folderId: null,
          updatedAt: new Date().toISOString(),
          documentHtml: '<h1>Untitled</h1><p></p>',
          elements: [],
          dslDiagrams: [{ id: 'dsl-1', title: 'Diagram 1', code: DEFAULT_DSL }],
        };
        const nextFiles = [fallback, ...remaining];
        persistVault(nextFiles, s.folders, fallback.id);
        return {
          files: nextFiles,
          activeFileId: fallback.id,
          docTrail: [fallback.id],
          file: fallback,
          history: [[]],
          historyIndex: 0,
        };
      }
      const nextActive =
        s.activeFileId === fileId
          ? wsRemaining[0]
          : remaining.find((f) => f.id === s.activeFileId) || wsRemaining[0];
      const cleanedTrail = s.docTrail.filter((id) => id !== fileId);
      persistVault(remaining, s.folders, nextActive.id);
      return {
        files: remaining,
        activeFileId: nextActive.id,
        docTrail: cleanedTrail.length > 0 ? cleanedTrail : [nextActive.id],
        file: nextActive,
        history: [nextActive.elements],
        historyIndex: 0,
      };
    }),

  toggleStarFile: (fileId) =>
    set((s) => {
      const nextFiles = s.files.map((f) =>
        f.id === fileId ? { ...f, starred: !f.starred } : f
      );
      const nextActive = nextFiles.find((f) => f.id === s.activeFileId) || s.file;
      persistVault(nextFiles, s.folders, s.activeFileId);
      return { files: nextFiles, file: nextActive };
    }),

  moveFileToFolder: (fileId, folderId) =>
    set((s) => {
      const nextFiles = s.files.map((f) =>
        f.id === fileId ? { ...f, folderId, updatedAt: new Date().toISOString() } : f
      );
      const nextActive = nextFiles.find((f) => f.id === s.activeFileId) || s.file;
      persistVault(nextFiles, s.folders, s.activeFileId);
      return { files: nextFiles, file: nextActive };
    }),

  createFolder: (name, parentId = null, color = 'blue', folderType = 'general') =>
    set((s) => {
      const trimmed = name.trim();
      if (!trimmed) return s;
      const folder: RubberFolder = {
        id: `fld-${Date.now()}`,
        name: trimmed,
        parentId,
        workspaceId: s.activeWorkspaceId,
        color,
        folderType,
        createdAt: new Date().toISOString(),
      };
      const nextFolders = [...s.folders, folder];
      persistVault(s.files, nextFolders, s.activeFileId);
      return { folders: nextFolders };
    }),

  updateFolder: (folderId, patch) =>
    set((s) => {
      const nextFolders = s.folders.map((fl) =>
        fl.id === folderId ? { ...fl, ...patch } : fl
      );
      persistVault(s.files, nextFolders, s.activeFileId);
      return { folders: nextFolders };
    }),

  deleteFolder: (folderId) =>
    set((s) => {
      const target = s.folders.find((fl) => fl.id === folderId);
      const parentId = target?.parentId ?? null;
      const nextFolders = s.folders
        .filter((fl) => fl.id !== folderId)
        .map((fl) => (fl.parentId === folderId ? { ...fl, parentId } : fl));
      const nextFiles = s.files.map((f) =>
        f.folderId === folderId ? { ...f, folderId: parentId } : f
      );
      const nextActive = nextFiles.find((f) => f.id === s.activeFileId) || s.file;
      persistVault(nextFiles, nextFolders, s.activeFileId);
      return { folders: nextFolders, files: nextFiles, file: nextActive };
    }),

  setViewMode: (viewMode) => set({ viewMode, showHome: false }),
  setTheme: (theme) => set({ theme }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setConnectorStyle: (connectorStyle) => set({ connectorStyle }),
  setPendingIcon: (pendingIcon) => set({ pendingIcon }),
  setSelectedIds: (selectedIds) => set({ selectedIds }),
  setViewport: (vp) => set((s) => ({ viewport: { ...s.viewport, ...vp } })),
  setSplitRatio: (splitRatio) =>
    set({ splitRatio: Math.max(0.2, Math.min(0.8, splitRatio)) }),
  setDslOpen: (isDslOpen) =>
    set((s) => ({
      isDslOpen,
      ...(isDslOpen ? { isAiChatOpen: false, isIconPickerOpen: false, isWireframeOpen: false } : {}),
      isCommandPaletteOpen: s.isCommandPaletteOpen,
    })),
  setAiChatOpen: (isAiChatOpen) =>
    set(() => ({
      isAiChatOpen,
      ...(isAiChatOpen ? { isDslOpen: false, isIconPickerOpen: false, isWireframeOpen: false } : {}),
    })),
  setWireframeOpen: (isWireframeOpen) =>
    set(() => ({
      isWireframeOpen,
      ...(isWireframeOpen ? { isDslOpen: false, isAiChatOpen: false, isIconPickerOpen: false } : {}),
    })),
  setSnapToGrid: (snapToGrid) => set({ snapToGrid }),
  setCommandPaletteOpen: (isCommandPaletteOpen) => set({ isCommandPaletteOpen }),
  setExportOpen: (isExportOpen) => set({ isExportOpen }),
  setIconPickerOpen: (isIconPickerOpen) =>
    set((s) => ({
      isIconPickerOpen,
      pendingIcon: isIconPickerOpen ? '' : s.pendingIcon,
    })),
  setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),

  setTitle: (title) =>
    set((s) =>
      updateActiveFileInState(s, (f) => ({
        ...f,
        title,
        updatedAt: new Date().toISOString(),
      }))
    ),

  setDocumentHtml: (documentHtml) =>
    set((s) =>
      updateActiveFileInState(s, (f) => ({
        ...f,
        documentHtml,
        updatedAt: new Date().toISOString(),
      }))
    ),

  setElements: (elements, pushHistory = true) =>
    set((s) => {
      if (!pushHistory) {
        return updateActiveFileInState(s, (f) => ({
          ...f,
          elements,
          updatedAt: new Date().toISOString(),
        }));
      }
      const nextHistory = s.history.slice(0, s.historyIndex + 1);
      nextHistory.push(elements);
      if (nextHistory.length > 60) nextHistory.shift();
      return updateActiveFileInState(
        s,
        (f) => ({
          ...f,
          elements,
          updatedAt: new Date().toISOString(),
        }),
        {
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
        }
      );
    }),

  addElement: (el) => {
    const { file, setElements } = get();
    setElements([...file.elements, el], true);
  },

  updateElement: (id, patch, pushHistory = false) => {
    const { file, setElements } = get();
    const next = file.elements.map((el) => (el.id === id ? { ...el, ...patch } : el));
    setElements(next, pushHistory);
  },

  deleteSelected: () => {
    const { file, selectedIds, setElements } = get();
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const deletedFigs = file.elements.filter(
      (el) => el.type === 'figure' && idSet.has(el.id)
    );
    const next = file.elements.filter((el) => {
      if (idSet.has(el.id)) return false;
      if (el.figureId && idSet.has(el.figureId)) return false;
      if (deletedFigs.length > 0 && el.type !== 'figure') {
        const cx = el.x + el.width / 2;
        const cy = el.y + el.height / 2;
        const insideDeletedFig = deletedFigs.some(
          (f) => cx >= f.x && cx <= f.x + f.width && cy >= f.y && cy <= f.y + f.height
        );
        if (insideDeletedFig) return false;
      }
      return true;
    });
    setElements(next, true);
    set({ selectedIds: [] });
  },

  undo: () =>
    set((s) => {
      if (s.historyIndex <= 0) return s;
      const idx = s.historyIndex - 1;
      const elements = s.history[idx];
      return updateActiveFileInState(
        s,
        (f) => ({ ...f, elements, updatedAt: new Date().toISOString() }),
        { historyIndex: idx, selectedIds: [] }
      );
    }),

  redo: () =>
    set((s) => {
      if (s.historyIndex >= s.history.length - 1) return s;
      const idx = s.historyIndex + 1;
      const elements = s.history[idx];
      return updateActiveFileInState(
        s,
        (f) => ({ ...f, elements, updatedAt: new Date().toISOString() }),
        { historyIndex: idx, selectedIds: [] }
      );
    }),

  updateDslCode: (id, code) =>
    set((s) =>
      updateActiveFileInState(s, (f) => {
        const existing = f.dslDiagrams.find((d) => d.id === id);
        const dslDiagrams: DslDiagram[] = existing
          ? f.dslDiagrams.map((d) => (d.id === id ? { ...d, code } : d))
          : [...f.dslDiagrams, { id, title: 'Diagram', code }];
        return { ...f, dslDiagrams, updatedAt: new Date().toISOString() };
      })
    ),

  loadFile: (loaded) =>
    set((s) => {
      const scoped: RubberFile = {
        ...loaded,
        workspaceId: loaded.workspaceId ?? s.activeWorkspaceId,
      };
      const exists = s.files.some((f) => f.id === scoped.id);
      const nextFiles = exists
        ? s.files.map((f) => (f.id === scoped.id ? scoped : f))
        : [scoped, ...s.files];
      persistVault(nextFiles, s.folders, scoped.id);
      return {
        files: nextFiles,
        activeFileId: scoped.id,
        file: scoped,
        showHome: false,
        selectedIds: [],
        history: [scoped.elements],
        historyIndex: 0,
        viewport: { x: 40, y: 40, zoom: 1 },
      };
    }),

  resetWorkspace: () => {
    get().createFile(null, 'UNTITLED');
  },
}));
