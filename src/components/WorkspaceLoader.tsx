import { useEffect, useState } from 'react';
import { ensureExtendedIconsLoaded, findIcon } from '../icons/catalog';
import { useRubberStore } from '../store/useRubberStore';
import { isTauriDesktop, showMainWindow } from '../utils/tauriBridge';
import { RubberLogo } from './RubberLogo';

interface LoadStage {
  progress: number;
  label: string;
}

export function WorkspaceLoader() {
  const activeWorkspaceId = useRubberStore((s) => s.activeWorkspaceId);
  const workspaces = useRubberStore((s) => s.workspaces);
  const hydrateFromNativeVault = useRubberStore((s) => s.hydrateFromNativeVault);
  const theme = useRubberStore((s) => s.theme);
  const isDark = theme === 'dark';

  const isDesktop = isTauriDesktop();
  const [visible, setVisible] = useState(!isDesktop);
  const [fading, setFading] = useState(false);
  const [stage, setStage] = useState<LoadStage>({
    progress: 24,
    label: 'Preparing workspace…',
  });

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);

  useEffect(() => {
    let cancelled = false;

    const preloadSceneAssets = async () => {
      await hydrateFromNativeVault();
      if (cancelled) return;

      const state = useRubberStore.getState();
      const curFiles = state.files.filter(
        (f) => (f.workspaceId ?? 'ws-default') === state.activeWorkspaceId
      );
      const curElements = state.file.elements;

      const needsExtendedIcons = curElements.some(
        (el) => el.iconName && !findIcon(el.iconName)
      );
      if (needsExtendedIcons) {
        setStage({
          progress: 52,
          label: `Loading ${curFiles.length} ${curFiles.length === 1 ? 'file' : 'files'}…`,
        });
        await ensureExtendedIconsLoaded();
        if (cancelled) return;
      } else {
        setStage({
          progress: 60,
          label: `Loading ${curFiles.length} ${curFiles.length === 1 ? 'file' : 'files'}…`,
        });
      }

      setStage({ progress: 86, label: 'Initializing canvas…' });
      const urls = new Set<string>();
      for (const el of curElements) {
        if (el.imageUrl) urls.add(el.imageUrl);
        if (el.iconName) {
          const entry = findIcon(el.iconName);
          if (entry?.svgBody) {
            const vb = entry.viewBox || '0 0 24 24';
            urls.add(
              `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" style="color:${entry.color}">${entry.svgBody}</svg>`
              )}`
            );
          }
        }
      }

      await Promise.allSettled(
        Array.from(urls).map(
          (src) =>
            new Promise<void>((resolve) => {
              const img = new Image();
              img.onload = () => resolve();
              img.onerror = () => resolve();
              img.src = src;
            })
        )
      );
      if (cancelled) return;

      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (cancelled) return;

      if (isDesktop) {
        setVisible(false);
        await showMainWindow();
        return;
      }

      setStage({ progress: 100, label: 'Ready' });
      setFading(true);
      setTimeout(() => {
        if (!cancelled) setVisible(false);
      }, 300);
    };

    void preloadSceneAssets();

    return () => {
      cancelled = true;
    };
    // WorkspaceLoader is keyed by activeWorkspaceId in App.tsx, so run once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-2xl transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${
        isDark
          ? 'rubber-ambient-dark text-zinc-100'
          : 'rubber-ambient-light text-zinc-900'
      }`}
    >
      <div className="relative flex flex-col items-center text-center px-6">
        {/* Subtle ambient halo */}
        <div
          className={`absolute -top-8 w-36 h-36 rounded-full blur-3xl pointer-events-none ${
            isDark ? 'bg-indigo-500/15' : 'bg-indigo-400/20'
          }`}
        />

        <div
          className={`relative w-12 h-12 rounded-2xl border flex items-center justify-center mb-4 ${
            isDark
              ? 'glass-panel-dark'
              : 'glass-panel-light'
          }`}
        >
          <RubberLogo className="w-7 h-7" />
        </div>

        <div className="text-[15px] font-semibold tracking-tight">
          {activeWs?.name || 'Rubber'}
        </div>

        <div
          className={`mt-4 h-[2px] w-44 rounded-full overflow-hidden ${
            isDark ? 'bg-white/10' : 'bg-black/10'
          }`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-400 to-violet-400 transition-all duration-300 ease-out"
            style={{ width: `${stage.progress}%` }}
          />
        </div>

        <div
          className={`mt-2.5 text-[11.5px] tracking-wide ${
            isDark ? 'text-zinc-500' : 'text-zinc-500'
          }`}
        >
          {stage.label}
        </div>
      </div>
    </div>
  );
}
