import { Suspense, lazy, useEffect, useRef } from 'react';
import { CanvasPane } from './components/CanvasPane';
import { DocumentPane } from './components/DocumentPane';
import { PropertiesPanel } from './components/PropertiesPanel';
import { TopBar } from './components/TopBar';
import { WorkspaceLoader } from './components/WorkspaceLoader';
import { useRubberStore } from './store/useRubberStore';

const AiChatPanel = lazy(() =>
  import('./components/AiChatPanel').then((m) => ({ default: m.AiChatPanel }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const DslPanel = lazy(() =>
  import('./components/DslPanel').then((m) => ({ default: m.DslPanel }))
);
const ExportModal = lazy(() =>
  import('./components/ExportModal').then((m) => ({ default: m.ExportModal }))
);
const HomeView = lazy(() =>
  import('./components/HomeView').then((m) => ({ default: m.HomeView }))
);
const IconPickerModal = lazy(() =>
  import('./components/IconPickerModal').then((m) => ({ default: m.IconPickerModal }))
);
const WireframeDrawer = lazy(() =>
  import('./components/WireframeDrawer').then((m) => ({ default: m.WireframeDrawer }))
);

export function App() {
  const activeWorkspaceId = useRubberStore((s) => s.activeWorkspaceId);
  const showHome = useRubberStore((s) => s.showHome);
  const viewMode = useRubberStore((s) => s.viewMode);
  const splitRatio = useRubberStore((s) => s.splitRatio);
  const setSplitRatio = useRubberStore((s) => s.setSplitRatio);
  const theme = useRubberStore((s) => s.theme);
  const setCommandPaletteOpen = useRubberStore((s) => s.setCommandPaletteOpen);
  const isCommandPaletteOpen = useRubberStore((s) => s.isCommandPaletteOpen);
  const isDslOpen = useRubberStore((s) => s.isDslOpen);
  const isExportOpen = useRubberStore((s) => s.isExportOpen);
  const isIconPickerOpen = useRubberStore((s) => s.isIconPickerOpen);
  const isWireframeOpen = useRubberStore((s) => s.isWireframeOpen);
  const setExportOpen = useRubberStore((s) => s.setExportOpen);
  const isAiChatOpen = useRubberStore((s) => s.isAiChatOpen);
  const setAiChatOpen = useRubberStore((s) => s.setAiChatOpen);
  const undo = useRubberStore((s) => s.undo);
  const redo = useRubberStore((s) => s.redo);

  const mainRef = useRef<HTMLDivElement>(null);
  const draggingSplitRef = useRef(false);

  // Prefetch secondary lazy chunks during browser idle time so modals/drawers open instantaneously
  useEffect(() => {
    const prefetch = () => {
      void import('./components/CommandPalette');
      void import('./components/WireframeDrawer');
      void import('./components/IconPickerModal');
      void import('./components/DslPanel');
      void import('./components/SettingsModal');
      void import('./components/ExportModal');
      void import('./components/AiChatPanel');
      void import('./components/HomeView');
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(prefetch, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = setTimeout(prefetch, 600);
    return () => clearTimeout(t);
  }, []);

  // Global keyboard shortcuts (Ctrl+K, Ctrl+E, Ctrl+Z, Ctrl+Y)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      } else if (k === 'j') {
        e.preventDefault();
        setAiChatOpen(!isAiChatOpen);
      } else if (k === 'e') {
        e.preventDefault();
        setExportOpen(true);
      } else if (k === 'z' && !e.shiftKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !(e.target as HTMLElement)?.isContentEditable) {
          e.preventDefault();
          undo();
        }
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !(e.target as HTMLElement)?.isContentEditable) {
          e.preventDefault();
          redo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAiChatOpen, redo, setAiChatOpen, setCommandPaletteOpen, setExportOpen, undo]);

  // Split-pane resizer
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingSplitRef.current || !mainRef.current) return;
      const rect = mainRef.current.getBoundingClientRect();
      const ratio = (e.clientX - rect.left) / rect.width;
      setSplitRatio(ratio);
    };
    const onUp = () => {
      draggingSplitRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [setSplitRatio]);

  const isDark = theme === 'dark';

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden ${
        isDark
          ? 'rubber-ambient-dark text-zinc-100'
          : 'theme-light rubber-ambient-light text-zinc-900'
      }`}
    >
      <WorkspaceLoader key={activeWorkspaceId} />
      <TopBar />

      <main ref={mainRef} className="flex-1 flex min-h-0 overflow-hidden relative">
        {showHome && (
          <Suspense fallback={null}>
            <HomeView />
          </Suspense>
        )}

        <section
          style={{
            width: viewMode === 'both' ? `${splitRatio * 100}%` : '100%',
          }}
          className={`h-full min-w-0 overflow-hidden ${
            showHome || viewMode === 'canvas' ? 'hidden' : ''
          }`}
        >
          <DocumentPane />
        </section>

        <div
          onMouseDown={() => {
            draggingSplitRef.current = true;
          }}
          className={`group relative w-px h-full cursor-col-resize shrink-0 transition-colors ${
            showHome || viewMode !== 'both' ? 'hidden' : ''
          } ${
            isDark
              ? 'bg-white/10 hover:bg-blue-400'
              : 'bg-black/[0.08] hover:bg-blue-500'
          }`}
          title="Drag to resize panes"
        >
          <div className="absolute inset-y-0 -left-1.5 -right-1.5 z-10" />
        </div>

        <section
          className={`flex-1 h-full min-w-0 relative overflow-hidden ${
            showHome || viewMode === 'document' ? 'hidden' : ''
          }`}
        >
          <CanvasPane />
          {isDslOpen && (
            <Suspense fallback={null}>
              <DslPanel />
            </Suspense>
          )}
        </section>
      </main>

      <Suspense fallback={null}>
        {isCommandPaletteOpen && <CommandPalette />}
        {isExportOpen && <ExportModal />}
        {isIconPickerOpen && <IconPickerModal />}
        {isAiChatOpen && <AiChatPanel />}
        {isWireframeOpen && <WireframeDrawer />}
      </Suspense>
      <PropertiesPanel />
    </div>
  );
}

export default App;
